// ============================================================
// main.js — Entry point: Multi-Tab, 3D Scene, 2D Charts, KaTeX
// ============================================================

import {
    PARAM_GROUPS, PARAM_CONFIGS, getDefaultParams, clampParam,
    steadyState, dailyEnergy, energyWithDt
} from './physics.js';
import { SolarScene, INSPECT_INFO } from './scene3d.js';
import { fitCanvas, ChartSuite } from './charts.js';
import { renderMateriTab, renderLaporanTab } from './materials.js';

// === State Global ===
const P = getDefaultParams();
let jam = 12;
let running = false;
let simSpeed = 2;
let lastFrameTime = null;
let lastTableKey = '';
let activeInspectKey = null;
let activeTab = 'simulasi';
let lastMouseClient = { x: 0, y: 0 };

const $ = id => document.getElementById(id);

function formatClock(t) {
    const mins = Math.round(t * 60) % 1440;
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
}

// ================================================================
// RENDER MATH (KaTeX) UNTUK TAB MATERI & LAPORAN
// ================================================================
function renderMathTypesetting() {
    if (typeof window.renderMathInElement !== 'function') return;
    const opts = {
        delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$',  right: '$',  display: false }
        ],
        throwOnError: false
    };
    window.renderMathInElement($('tab-materi'), opts);
    window.renderMathInElement($('tab-laporan'), opts);
}

// ================================================================
// BANGUN UI KONTROL & READOUTS
// ================================================================
const GROUP_EXTRAS = {
    1: `<button type="button" class="group-action" data-cam-jump="cutaway">Bedah 5 Lapis</button>`,
    2: `<button type="button" class="group-action" data-cam-jump="thermal">Mode Thermal</button>`,
    3: `<button type="button" class="group-action" data-cam-jump="stress">Kamera Pijakan</button>`,
    4: `<span id="euler-group-pill" class="group-status-pill">-</span>`
};

function formatNum(v) {
    if (!Number.isFinite(v)) return '0';
    return String(Number(v.toFixed(4)));
}

function buildStepperHTML(id, val, unit, hardMin, hardMax, step) {
    return `<div class="num-stepper">` +
        `<button type="button" class="step-btn" data-step-target="${id}" data-dir="-1" data-step="${step}" title="Kurangi (Shift+Klik: 5x)">&minus;</button>` +
        `<input id="${id}" class="num-input" type="number" min="${hardMin}" max="${hardMax}" step="any" value="${val}" inputmode="decimal">` +
        (unit ? `<span class="num-unit">${unit}</span>` : '') +
        `<button type="button" class="step-btn" data-step-target="${id}" data-dir="1" data-step="${step}" title="Tambah (Shift+Klik: 5x)">+</button>` +
    `</div>`;
}

function buildControls() {
    $('controls').innerHTML = PARAM_GROUPS.map((g, idx) =>
        `<section class="param-group" data-group="${idx}">` +
        `<div class="group-head"><h3>${g[0]}</h3>${GROUP_EXTRAS[idx] || ''}</div>` +
        `<div class="ctl">` +
        g[1].map(c => {
            const sub = c[0] === 't'
                ? `${formatClock(c[5])} &middot; rentang ${c[7]}–${c[8]}`
                : `def: ${c[5]} &middot; ${c[7]}–${c[8]}`;
            return `<div class="num-row" id="row-${c[0]}">` +
                `<label class="num-meta" for="${c[0]}">` +
                    `<span class="num-title">${c[1]}</span>` +
                    `<small class="num-hint" id="v${c[0]}">${sub}</small>` +
                `</label>` +
                buildStepperHTML(c[0], c[5], c[6], c[7], c[8], c[4]) +
            `</div>`;
        }).join('') + `</div></section>`
    ).join('');

    const eulerQuick = $('euler-quick');
    if (eulerQuick) {
        const dtbCfg = PARAM_CONFIGS.find(c => c[0] === 'dtb');
        const cpCfg  = PARAM_CONFIGS.find(c => c[0] === 'Cp');
        eulerQuick.innerHTML = [
            ['dtb-q', 'Cepat Ubah Δt Kasar', dtbCfg],
            ['Cp-q',  'Kapasitas Kalor C',    cpCfg]
        ].map(([qid, label, c]) =>
            `<div class="euler-quick-item">` +
            `<label class="euler-quick-label" for="${qid}">${label}</label>` +
            buildStepperHTML(qid, c[5], c[6], c[7], c[8], c[4]) +
            `</div>`
        ).join('');
    }
}

const HERO_SPECS = [
    { id: 'pwr',  title: 'Daya Sesaat',      accent: '#d68cff' },
    { id: 'temp', title: 'Suhu & Efisiensi', accent: '#f06565' },
    { id: 'eng',  title: 'Energi Harian',    accent: '#4dc982' },
    { id: 'mech', title: 'Tegangan Pijakan', accent: '#38bdf8' }
];

const SECONDARY_SPECS = [
    { id: 'I',    label: 'I insiden',          color: '#e3a73b' },
    { id: 'Ie',   label: 'I tertransmisi',     color: '#38bdf8' },
    { id: 'Qa',   label: 'Q serap',            color: '#e3a73b' },
    { id: 'Qk',   label: 'Q konduksi (tanah)', color: '#d68cff' },
    { id: 'Qc',   label: 'Q konveksi (udara)', color: '#ff9f43' },
    { id: 'Ltot', label: 'Rugi daya total',    color: '#f06565' },
    { id: 'Lopt', label: 'Rugi optik',         color: '#38bdf8' },
    { id: 'Lsuh', label: 'Rugi suhu',          color: '#ff9f43' },
    { id: 'Tmc',  label: 'T maks komposit',    color: '#f06565' },
    { id: 'Tmb',  label: 'T maks telanjang',   color: '#e3a73b' },
    { id: 'dT',   label: 'Selisih T maks',     color: '#4dc982' },
    { id: 'Eb',   label: 'E panel telanjang',  color: '#8e9fb4' },
    { id: 'sf',   label: 'Faktor keamanan',    color: '#38bdf8' }
];

function buildReadoutCards() {
    $('hero-kpis').innerHTML = HERO_SPECS.map(h =>
        `<div class="kpi" id="kpi-${h.id}" style="--accent:${h.accent}">` +
        `<div class="kpi-top"><span>${h.title}</span><span id="kpi-tag-${h.id}"></span></div>` +
        `<div class="kpi-val" id="kpi-val-${h.id}">-</div>` +
        `<div class="kpi-sub" id="kpi-sub-${h.id}">-</div>` +
        `<div class="kpi-meter"><div class="kpi-meter-fill" id="kpi-bar-${h.id}" style="width:0%"></div></div>` +
        `</div>`
    ).join('');

    $('readouts').innerHTML = SECONDARY_SPECS.map(k =>
        `<div class="k" style="--kc:${k.color}"><small>${k.label}</small><b id="ro-${k.id}">-</b></div>`
    ).join('');

    $('bar').innerHTML =
        `<div id="bar-real" style="width:0%;background:#4dc982"></div>` +
        `<div id="bar-temp" style="width:0%;background:#f06565"></div>` +
        `<div id="bar-opt" style="width:0%;background:#38bdf8"></div>`;
}

// ================================================================
// INIT CANVAS, CHARTS & 3D SCENE
// ================================================================
let ctxMain, ctxValid, ctxStab;
let chartSuite;
let scene3d;

function initCanvases() {
    ctxMain  = fitCanvas($('chart-main'),  920, 546);
    ctxValid = fitCanvas($('chart-valid'), 920, 214);
    ctxStab  = fitCanvas($('chart-stab'),  920, 214);
    chartSuite = new ChartSuite(ctxMain, ctxValid, ctxStab);
}

function showInspectInfo(key, s, params) {
    activeInspectKey = key;
    const card = $('inspect-card');
    const hint = $('inspect-hint');

    if (!key || !INSPECT_INFO[key]) {
        card.classList.add('hidden');
        hint.classList.remove('hidden');
        return;
    }

    const info = INSPECT_INFO[key];
    hint.classList.add('hidden');
    card.classList.remove('hidden');

    $('inspect-title').textContent = `[${info.icon}] ${info.title}`;
    $('inspect-what').textContent = info.what;
    $('inspect-physics').textContent = info.physics;

    if (s && params) {
        const tau = Math.exp(-params.al * params.d / 1000);
        const sgm = params.m * 9.81 * params.fd / (params.A * 1e-4) / 1e6;
        const ok = sgm <= params.sg;

        const liveByKey = {
            solar:      `Live: T_panel = ${s.Tp.toFixed(1)} °C · η = ${(s.eta * 100).toFixed(2)}% · P = ${s.Pw.toFixed(1)} W/m²`,
            composite:  `Live: d = ${params.d} mm · τ = ${tau.toFixed(3)} · I_lolos = ${s.Ie.toFixed(0)} W/m²`,
            cutaway:    `Live: Q_serap = ${s.Qa.toFixed(0)} W/m² = Q_konv (${s.Qc.toFixed(0)}) + Q_kond (${s.Qk.toFixed(0)})`,
            ground:     `Live: T_tanah = ${s.Tg.toFixed(1)} °C (Δz = ${params.dz} m) · Q_kond = ${s.Qk.toFixed(0)} W/m²`,
            pedestrian: `Live: m = ${params.m} kg · A = ${params.A} cm² → σ = ${sgm.toFixed(2)} MPa (${ok ? 'Aman' : 'Retak'})`,
            powerbox:   `Live: P_keluar = ${s.Pw.toFixed(1)} W/m² · Jam = ${formatClock(params.t)} WIB`,
            streetlight:`Live: ${params.t >= 6 && params.t <= 18 ? 'Siang (Siaga / Isi Baterai)' : 'Malam (Lampu LED Menyala)'}`,
            road:       `Live: T_udara = ${s.Tu.toFixed(1)} °C · h_konv = ${params.hc} W/m²·K`
        };
        $('inspect-live').textContent = liveByKey[key] || '';
    }
}

function initScene() {
    scene3d = new SolarScene($('scene-container'), (key, s, params) => {
        showInspectInfo(key, s, params);
    });
}

// ================================================================
// BACA PARAMETER & UPDATE READOUTS
// ================================================================
function readParams() {
    PARAM_CONFIGS.forEach(c => {
        const id = c[0];
        if (id === 't') {
            P.t = jam;
        } else {
            const parsed = parseFloat($(id).value);
            if (Number.isFinite(parsed)) P[id] = clampParam(id, parsed);
        }
        const hintEl = $('v' + id);
        if (hintEl) {
            hintEl.textContent = id === 't'
                ? `${formatClock(P.t)} · rentang ${c[7]}–${c[8]}`
                : `def: ${c[5]} · ${c[7]}–${c[8]}`;
        }
        const rowEl = $('row-' + id);
        if (rowEl) rowEl.classList.toggle('is-modified', Math.abs(P[id] - c[5]) > 1e-6);
    });
    if ($('dtb-q') && document.activeElement !== $('dtb-q')) $('dtb-q').value = formatNum(P.dtb);
    if ($('Cp-q') && document.activeElement !== $('Cp-q'))   $('Cp-q').value  = formatNum(P.Cp);
    P.mode = +$('mode').value;
}

function updateHudClock(s) {
    const t = P.t;
    const phase = (t >= 6 && t < 9) ? 'Pagi'
        : (t >= 9 && t < 15.5) ? 'Siang'
        : (t >= 15.5 && t <= 18.2) ? 'Sore'
        : 'Malam';
    $('hud-clock').textContent = `${phase} ${formatClock(t)} · ${s.I.toFixed(0)} W/m²`;
}

function updateReadouts(s, e, B) {
    const f = (n, d = 0) => n.toFixed(d);
    const sgm = P.m * 9.81 * P.fd / (P.A * 1e-4) / 1e6;
    const ok  = sgm <= P.sg;
    const Lk  = e[0] > 0 ? (e[0] - e[1]) / e[0] * 100 : 0;
    const Lp  = e[0] > 0 ? (e[1] - e[2]) / e[0] * 100 : 0;
    const dE  = B[2] > 0 ? (B[2] - e[2]) / B[2] * 100 : 0;
    const pctReal = e[0] > 0 ? e[2] / e[0] * 100 : 0;

    $('kpi-val-pwr').textContent = `${f(s.Pw, 1)} W/m²`;
    $('kpi-tag-pwr').textContent = s.Pi > 0 ? `${f(s.Pw / s.Pi * 100)}% ideal` : 'Malam';
    $('kpi-sub-pwr').textContent = `Ideal STC: ${f(s.Pi, 1)} W/m²`;
    $('kpi-bar-pwr').style.width = `${Math.min(100, s.Pw / 250 * 100)}%`;

    $('kpi-val-temp').textContent = `${f(s.Tp, 1)} °C`;
    $('kpi-tag-temp').textContent = `η = ${f(s.eta * 100, 2)}%`;
    $('kpi-sub-temp').textContent = `Udara: ${f(s.Tu, 1)}°C · Tanah: ${f(s.Tg, 1)}°C`;
    $('kpi-bar-temp').style.width = `${Math.min(100, Math.max(0, (s.Tp - 15) / 55 * 100))}%`;

    $('kpi-val-eng').textContent = `${f(e[2])} Wh/m²`;
    $('kpi-tag-eng').textContent = `${f(pctReal, 1)}% efisien`;
    $('kpi-sub-eng').textContent = `Tanpa komposit: ${f(B[2])} Wh/m²`;
    $('kpi-bar-eng').style.width = `${Math.min(100, pctReal)}%`;

    const mechCard = $('kpi-mech');
    mechCard.classList.toggle('danger', !ok);
    mechCard.classList.toggle('safe', ok);
    $('kpi-val-mech').textContent = `${f(sgm, 2)} MPa`;
    $('kpi-val-mech').style.color = ok ? 'var(--gn)' : 'var(--rd)';
    $('kpi-tag-mech').textContent = ok ? 'Aman' : 'Overload';
    $('kpi-sub-mech').textContent = `Batas izin: ${P.sg} MPa (SF ${f(P.sg / sgm, 1)}×)`;
    $('kpi-bar-mech').style.width = `${Math.min(100, sgm / P.sg * 100)}%`;
    $('kpi-bar-mech').style.backgroundColor = ok ? (sgm / P.sg > 0.4 ? 'var(--am)' : 'var(--gn)') : 'var(--rd)';

    $('ro-I').textContent    = `${f(s.I)} W/m²`;
    $('ro-Ie').textContent   = `${f(s.Ie)} W/m²`;
    $('ro-Qa').textContent   = `${f(s.Qa)} W/m²`;
    $('ro-Qk').textContent   = `${f(s.Qk)} W/m²`;
    $('ro-Qc').textContent   = `${f(s.Qc)} W/m²`;
    $('ro-Ltot').textContent = `${f(Lk + Lp, 1)} %`;
    $('ro-Lopt').textContent = `${f(Lk, 1)} %`;
    $('ro-Lsuh').textContent = `${f(Lp, 1)} %`;
    $('ro-Tmc').textContent  = `${f(e[3], 1)} °C`;
    $('ro-Tmb').textContent  = `${f(B[3], 1)} °C`;
    $('ro-dT').textContent   = `${f(B[3] - e[3], 1)} °C`;
    $('ro-Eb').textContent   = `${f(B[2])} Wh/m²`;
    $('ro-sf').textContent   = `${f(P.sg / sgm, 1)} ×`;

    $('bar-total').textContent = `Ideal ${f(e[0])} Wh/m² (100%)`;
    $('bar-real').style.width  = `${pctReal}%`;
    $('bar-temp').style.width  = `${Lp}%`;
    $('bar-opt').style.width   = `${Lk}%`;

    $('legend').innerHTML =
        `<span style="color:#4dc982">■ Energi Riil (${f(pctReal, 1)}%)</span> &nbsp; ` +
        `<span style="color:#f06565">■ Rugi Suhu Panel (${f(Lp, 1)}%)</span> &nbsp; ` +
        `<span style="color:#38bdf8">■ Rugi Optik Komposit (${f(Lk, 1)}%)</span>`;

    $('analysis').innerHTML =
        `<b>Analisis Fisik:</b> Komposit menurunkan suhu panel maksimum sebesar ${f(B[3] - e[3], 1)} °C, ` +
        `namun energi harian ${dE >= 0 ? 'turun' : 'naik'} ${f(Math.abs(dE), 1)}% dibanding panel tanpa pelindung. ` +
        `Tegangan tekan σ = m·g·f_d/A tidak memuat parameter d, sehingga tebal aman dibatasi oleh syarat σ izin.`;

    const dockStatus = $('dock-status');
    if (dockStatus) {
        dockStatus.textContent = `${ok ? 'Aman' : 'Overload'} · ${f(sgm, 2)} MPa`;
        dockStatus.classList.toggle('danger', !ok);
    }
    document.querySelectorAll('.preset').forEach(b => {
        b.classList.toggle('preset-active', Math.abs(P.A - (+b.dataset.a)) < 0.01);
    });
}

function updateTables(validData, stabData) {
    if (validData) {
        const ea = validData.ea;
        $('valid-table').innerHTML =
            `<div class="note" style="margin-top:12px">` +
            `Residual energi maks = <b>${validData.rm.toExponential(1)} W/m²</b> · ` +
            `Selisih T panel = <b>${validData.dm.toExponential(1)} °C</b> · ` +
            `E analitik = <b>${ea.toFixed(3)} Wh/m²</b></div>` +
            `<table><tr><th>Δt (jam)</th><th>E numerik (Wh/m²)</th><th>Galat Relatif</th></tr>` +
            [3, 2, 1, 0.5, 0.25, 0.1].map(h => {
                const en = energyWithDt(h, P);
                return `<tr><td>${h}</td><td>${en.toFixed(3)}</td><td>${(Math.abs(en - ea) / ea * 100).toExponential(2)} %</td></tr>`;
            }).join('') + '</table>';
    }
    if (stabData && stabData.tc) {
        const isStable = P.dtb < stabData.kr;
        const eulerPill = $('euler-group-pill');
        if (eulerPill) {
            eulerPill.textContent = `Δt_kr ${stabData.kr.toFixed(1)} mnt · ${isStable ? 'Stabil' : 'Divergen'}`;
            eulerPill.classList.toggle('bad', !isStable);
        }
        $('stab-table').innerHTML =
            `<div class="note" style="margin-top:12px">` +
            `τ termal = <b>${stabData.tc / 60 >= 1 ? (stabData.tc / 60).toFixed(1) + ' menit' : stabData.tc.toFixed(0) + ' detik'}</b> · ` +
            `Δt kritis = <b>${stabData.kr.toFixed(1)} menit</b></div>` +
            `<table><tr><th>Δt (menit)</th><th>Galat Maks (°C)</th><th>Status</th></tr>` +
            stabData.errResults.map(r =>
                `<tr><td>${r.dt}</td>` +
                `<td>${r.error >= 1e8 ? 'divergen (>1e8)' : r.error.toExponential(2)}</td>` +
                `<td style="color:var(--${r.stable ? 'gn' : 'rd'})">${r.stable ? 'stabil' : 'divergen'}</td></tr>`
            ).join('') + '</table>';
    }
}

// ================================================================
// MAIN UPDATE
// ================================================================
function update() {
    readParams();

    const s = steadyState(P.t, P);
    const e = dailyEnergy(P);
    const B = dailyEnergy(P, P.d, true);

    const chartStats = chartSuite.updateData(P);
    const tblKey = chartStats.stab ? chartStats.stab.key : '';
    if (tblKey !== lastTableKey) {
        lastTableKey = tblKey;
        updateTables(chartStats.valid, chartStats.stab);
    }

    if (chartStats.stab && chartStats.stab.kr !== undefined) {
        scene3d.update(s, P, { kr: chartStats.stab.kr, stable: P.dtb < chartStats.stab.kr });
    } else {
        scene3d.update(s, P);
    }
    updateHudClock(s);
    updateReadouts(s, e, B);

    if (activeInspectKey) {
        showInspectInfo(activeInspectKey, s, P);
    }
}

// ================================================================
// HOVER TOOLTIP GRAFIK 2D
// ================================================================
function setupChartHover() {
    const tooltip = $('chart-tooltip');
    const mapping = [
        ['chart-main',  'main',  920, 546],
        ['chart-valid', 'valid', 920, 214],
        ['chart-stab',  'stab',  920, 214]
    ];
    mapping.forEach(([elId, which, lw, lh]) => {
        const cvs = $(elId);
        const handlePoint = (clientX, clientY) => {
            const r = cvs.getBoundingClientRect();
            const x = (clientX - r.left) / r.width * lw;
            const y = (clientY - r.top) / r.height * lh;
            lastMouseClient = { x: clientX, y: clientY };
            chartSuite.setHover(which, x, y);
        };
        const clearHover = () => {
            chartSuite.setHover(which, null, null);
            tooltip.classList.add('hidden');
        };
        cvs.addEventListener('mousemove', ev => handlePoint(ev.clientX, ev.clientY));
        cvs.addEventListener('mouseleave', clearHover);
        cvs.addEventListener('touchstart', ev => {
            if (ev.touches[0]) handlePoint(ev.touches[0].clientX, ev.touches[0].clientY);
        }, { passive: true });
        cvs.addEventListener('touchmove', ev => {
            if (ev.touches[0]) handlePoint(ev.touches[0].clientX, ev.touches[0].clientY);
        }, { passive: true });
        cvs.addEventListener('touchend', clearHover);
    });
}

function updateTooltipDOM(hoverInfo) {
    const tooltip = $('chart-tooltip');
    if (!hoverInfo || !hoverInfo.rows.length || activeTab !== 'simulasi') {
        tooltip.classList.add('hidden');
        return;
    }
    tooltip.classList.remove('hidden');
    tooltip.innerHTML =
        `<div class="tt-title">${hoverInfo.xLabel}</div>` +
        hoverInfo.rows.map(r =>
            `<div class="tt-row"><span><span class="tt-dot" style="background:${r.color}"></span>${r.name}</span>` +
            `<span class="tt-val">${r.valStr}</span></div>`
        ).join('');

    const pad = 16;
    const tw = tooltip.offsetWidth || 190;
    const th = tooltip.offsetHeight || 100;
    let left = lastMouseClient.x + pad;
    let top  = lastMouseClient.y + pad;
    if (left + tw > window.innerWidth - 10) left = lastMouseClient.x - tw - pad;
    if (top + th > window.innerHeight - 10) top = lastMouseClient.y - th - pad;
    tooltip.style.left = `${left}px`;
    tooltip.style.top  = `${top}px`;
}

// ================================================================
// TAB NAVIGATION
// ================================================================
function setupTabs() {
    const tabs = document.querySelectorAll('.nav-tab');
    const panels = {
        simulasi: $('tab-simulasi'),
        materi:   $('tab-materi'),
        laporan:  $('tab-laporan')
    };

    tabs.forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
            const target = tabBtn.dataset.tab;
            if (target === activeTab) return;
            activeTab = target;

            tabs.forEach(b => {
                const isAct = b === tabBtn;
                b.classList.toggle('active', isAct);
                b.setAttribute('aria-selected', String(isAct));
            });

            Object.entries(panels).forEach(([name, el]) => {
                const show = name === target;
                el.classList.toggle('active', show);
                el.hidden = !show;
            });

            $('chart-tooltip').classList.add('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });

            if (target === 'simulasi') {
                requestAnimationFrame(() => {
                    scene3d._onResize();
                    scene3d.render();
                    chartSuite.renderFrame(performance.now());
                });
            } else {
                renderMathTypesetting();
            }
        });
    });
}

// ================================================================
// PLAY / PAUSE & 60FPS LOOP
// ================================================================
function setPlayState(nextRunning) {
    running = nextRunning;
    $('play-btn').textContent = running ? 'Jeda Simulasi' : 'Putar Simulasi';
    $('play-btn').classList.toggle('playing', running);
    $('hud-play').textContent = running ? 'Jeda' : 'Putar';
    $('hud-play').classList.toggle('playing', running);
}

function mainLoop(ts) {
    if (lastFrameTime === null) lastFrameTime = ts;
    const dt = Math.max(0.001, Math.min(0.05, (ts - lastFrameTime) / 1000));
    lastFrameTime = ts;

    if (activeTab === 'simulasi') {
        try {
            if (running) {
                jam = (jam + dt * simSpeed) % 24;
                if (document.activeElement !== $('t')) $('t').value = jam.toFixed(2);
                update();
            }
            scene3d.tick(dt);
            scene3d.render();
            const hoverInfo = chartSuite.renderFrame(ts);
            updateTooltipDOM(hoverInfo);
        } catch (err) {
            console.error('[SolarPavement] Render loop error:', err);
        }
    }
    requestAnimationFrame(mainLoop);
}

// ================================================================
// INIT
// ================================================================
let hudDeltaTimer = null;
function flashHudDelta(text) {
    const el = $('hud-delta');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(hudDeltaTimer);
    hudDeltaTimer = setTimeout(() => el.classList.add('hidden'), 1800);
}

function applyCameraPreset(cam) {
    document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === cam));
    scene3d.setCameraPreset(cam);
    if (cam === 'cutaway') {
        $('tog-explode').classList.add('active');
        showInspectInfo('cutaway', steadyState(P.t, P), P);
    } else if (cam === 'stress') {
        showInspectInfo('pedestrian', steadyState(P.t, P), P);
    } else if (cam === 'energy') {
        showInspectInfo('powerbox', steadyState(P.t, P), P);
    }
}

function init() {
    buildControls();
    buildReadoutCards();
    initCanvases();
    initScene();
    setupChartHover();

    // Render Tab Materi & Tab Laporan lalu render rumus KaTeX
    renderMateriTab($('tab-materi'));
    renderLaporanTab($('tab-laporan'));
    setupTabs();
    renderMathTypesetting();
    window.addEventListener('load', renderMathTypesetting);

    const pulseColorByParam = id => {
        if (['m', 'fd', 'A', 'sg'].includes(id)) return 0x4dc982;
        if (['d', 'al', 'k', 'dz'].includes(id)) return 0x38bdf8;
        if (['Im', 'e0', 'g', 'ap', 'hc', 't'].includes(id)) return 0xe3a73b;
        return 0xd68cff;
    };
    const cfgById = Object.fromEntries(PARAM_CONFIGS.map(c => [c[0], c]));
    const applyCustomValue = (paramId, rawVal, commit = false) => {
        const c = cfgById[paramId];
        if (!c) return;
        const num = typeof rawVal === 'number' ? rawVal : parseFloat(rawVal);
        if (!Number.isFinite(num)) {
            if (commit) $(paramId).value = formatNum(P[paramId]);
            return;
        }
        const clamped = clampParam(paramId, num);
        if (paramId === 't') jam = clamped;
        const fmt = formatNum(clamped);
        if (commit || document.activeElement !== $(paramId)) {
            $(paramId).value = fmt;
        }
        if (commit && paramId === 'dtb' && $('dtb-q')) $('dtb-q').value = fmt;
        if (commit && paramId === 'Cp' && $('Cp-q'))   $('Cp-q').value  = fmt;
        scene3d.triggerPulse(pulseColorByParam(paramId));
        update();
        const valTxt = c[0] === 't'
            ? `${formatClock(clamped)} (${fmt} jam)`
            : `${fmt}${c[6] ? ' ' + c[6] : ''}`;
        flashHudDelta(`${c[1]}: ${valTxt}`);
    };

    document.querySelectorAll('#controls .num-input, #euler-quick .num-input').forEach(el => {
        const baseId = el.id.replace(/-q$/, '');
        el.addEventListener('input', () => applyCustomValue(baseId, el.value, false));
        el.addEventListener('change', () => applyCustomValue(baseId, el.value, true));
        el.addEventListener('keydown', ev => {
            if (ev.key === 'Enter') {
                applyCustomValue(baseId, el.value, true);
                el.blur();
            }
        });
    });

    document.querySelectorAll('.step-btn').forEach(btn => {
        btn.addEventListener('click', ev => {
            const targetId = btn.dataset.stepTarget;
            const baseId = targetId.replace(/-q$/, '');
            const mult = ev.shiftKey ? 5 : 1;
            const delta = (+btn.dataset.step) * mult * (+btn.dataset.dir);
            const nextVal = Number((P[baseId] + delta).toFixed(4));
            applyCustomValue(baseId, nextVal, true);
        });
    });

    $('mode').addEventListener('change', el => {
        scene3d.triggerPulse(0xd68cff);
        update();
        flashHudDelta(el.target.options[el.target.selectedIndex].text);
    });

    // Filter kategori di sidebar panel kontrol
    document.querySelectorAll('.param-tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.param-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.group;
            document.querySelectorAll('#controls .param-group').forEach(sec => {
                sec.classList.toggle('hidden-group', target !== 'all' && sec.dataset.group !== target);
            });
            $('controls').scrollTop = 0;
        };
    });

    // Tombol fokus kamera kontekstual di header grup parameter
    document.querySelectorAll('#controls [data-cam-jump]').forEach(btn => {
        btn.onclick = () => {
            const action = btn.dataset.camJump;
            if (action === 'thermal') {
                const nextThermal = !scene3d.options.thermalMode;
                $('tog-thermal').classList.toggle('active', nextThermal);
                scene3d.setOption('thermalMode', nextThermal);
                if (!scene3d.options.showFlows) {
                    $('tog-flows').classList.add('active');
                    scene3d.setOption('showFlows', true);
                }
                flashHudDelta(nextThermal ? 'Mode Thermal Aktif' : 'Mode Normal');
            } else {
                applyCameraPreset(action);
            }
        };
    });

    // Reset semua parameter ke nilai default
    $('reset-btn').onclick = () => {
        setPlayState(false);
        PARAM_CONFIGS.forEach(c => { $(c[0]).value = c[5]; });
        jam = 12;
        $('mode').value = '0';
        scene3d.setOption('explodeCutaway', false);
        $('tog-explode').classList.remove('active');
        scene3d.setOption('thermalMode', false);
        $('tog-thermal').classList.remove('active');
        applyCameraPreset('overview');
        showInspectInfo(null);
        scene3d.triggerPulse(0x38bdf8);
        update();
        flashHudDelta('Parameter direset ke default');
    };

    document.querySelectorAll('.preset').forEach(b => {
        b.onclick = () => {
            applyCustomValue('A', +b.dataset.a, true);
            showInspectInfo('pedestrian', steadyState(P.t, P), P);
            flashHudDelta(`${b.textContent}`);
        };
    });

    $('play-btn').onclick = () => setPlayState(!running);
    $('hud-play').onclick = () => setPlayState(!running);
    $('sim-speed').onchange = e => { simSpeed = +e.target.value; };

    document.querySelectorAll('.cam-btn').forEach(btn => {
        btn.onclick = () => applyCameraPreset(btn.dataset.cam);
    });

    const bindToggle = (btnId, optKey) => {
        const btn = $(btnId);
        btn.onclick = () => {
            const next = !scene3d.options[optKey];
            btn.classList.toggle('active', next);
            scene3d.setOption(optKey, next);
        };
    };
    bindToggle('tog-labels', 'showLabels');
    bindToggle('tog-explode', 'explodeCutaway');
    bindToggle('tog-thermal', 'thermalMode');
    bindToggle('tog-flows', 'showFlows');

    const mobPinBtn = $('mob-pin-btn');
    if (mobPinBtn) {
        mobPinBtn.onclick = () => {
            const pinned = $('tab-simulasi').classList.toggle('pin-3d-mobile');
            mobPinBtn.classList.toggle('active', pinned);
            mobPinBtn.setAttribute('aria-pressed', String(pinned));
            mobPinBtn.textContent = pinned ? 'Lepas Pin 3D' : 'Sematkan 3D di Atas';
            requestAnimationFrame(() => {
                scene3d._onResize();
                scene3d.render();
            });
        };
    }

    $('inspect-close').onclick = () => showInspectInfo(null);

    update();
    scene3d.tick(0);
    scene3d.render();
    chartSuite.renderFrame(performance.now());
    lastFrameTime = null;
    requestAnimationFrame(mainLoop);
}

try {
    init();
} catch (err) {
    console.error('[SolarPavement] Init error:', err);
    const box = document.getElementById('scene-container');
    if (box) {
        const msg = document.createElement('div');
        msg.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:#f06565;font:600 13px sans-serif;z-index:30;';
        msg.textContent = 'Gagal memuat tampilan 3D: ' + (err?.message || err);
        box.appendChild(msg);
    }
}
