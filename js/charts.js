// ============================================================
// charts.js — Grafik 2D Interaktif & Animasi Real-Time 60 FPS
// Gradien area fill, morphing kurva, pulsing scanner dots,
// traveling energy bead, sumbu Y jelas, & hover crosshair tooltip
// ============================================================

import {
    steadyState, irradiance, dailyEnergy,
    numericalTp, analyticalEnergy,
    eulerMarch, interpolateEuler
} from './physics.js';

const N_SAMPLES = 120;
const W = 920;
const X0 = 56;
const X1 = W - 18;

// Setup canvas resolusi tinggi
export function fitCanvas(canvas, w = W, h = 700) {
    const r = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = w * r;
    canvas.height = h * r;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return ctx;
}

function hexToRgba(hex, alpha) {
    const h = hex.replace('#', '');
    const v = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${alpha})`;
}

function fmtClock(h) {
    const mins = Math.round(h * 60) % 1440;
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
}

// ================================================================
// CACHE & MORPH ENGINE PER CHART CANVAS
// ================================================================

function createChartState(ctx, w, h) {
    return {
        ctx, w, h,
        paramKey: '',
        panels: [],      // panel specs + current/prev/target sample arrays
        morphStart: 0,
        morphDur: 260,
        hover: null      // { normX, normY }
    };
}

function buildKey(P) {
    return [
        P.Im, P.Tn, P.Tx, P.Un, P.Ux,
        P.d, P.al, P.k, P.dz, P.sg,
        P.e0, P.g, P.ap, P.hc,
        P.m, P.fd, P.A, P.Cp, P.dtb, P.mode
    ].join('|');
}

function samplePanelLines(panelSpec, prevPanel) {
    const { x0, x1, lines } = panelSpec;
    return lines.map((l, idx) => {
        const target = new Float32Array(N_SAMPLES + 1);
        for (let j = 0; j <= N_SAMPLES; j++) {
            const v = x0 + (x1 - x0) * j / N_SAMPLES;
            const r = l.f(v);
            target[j] = (r == null || !isFinite(r)) ? NaN : r;
        }
        const prev = prevPanel && prevPanel.series[idx]
            ? new Float32Array(prevPanel.series[idx].display)
            : new Float32Array(target);
        return {
            ...l,
            target,
            prev,
            display: new Float32Array(prev)
        };
    });
}

function interpolateSeries(series, tEase) {
    for (let j = 0; j <= N_SAMPLES; j++) {
        const a = series.prev[j], b = series.target[j];
        if (Number.isNaN(b)) {
            series.display[j] = NaN;
        } else if (Number.isNaN(a)) {
            series.display[j] = b;
        } else {
            series.display[j] = a + (b - a) * tEase;
        }
    }
}

function sampleAtVal(series, x0, x1, val) {
    const f = Math.max(0, Math.min(1, (val - x0) / (x1 - x0))) * N_SAMPLES;
    const i0 = Math.floor(f), i1 = Math.min(N_SAMPLES, i0 + 1);
    const y0 = series.display[i0], y1 = series.display[i1];
    if (Number.isNaN(y0)) return NaN;
    if (Number.isNaN(y1)) return y0;
    return y0 + (y1 - y0) * (f - i0);
}

// ================================================================
// PANEL RENDERER (ANIMATED 60FPS)
// ================================================================

function renderPanel(ctx, p, nowMs, hover) {
    const { y, h, x0, x1, tickX, marker, markerFmt, title, isTime, series } = p;
    const px = v => X0 + (v - x0) / (x1 - x0) * (X1 - X0);
    const pw = X1 - X0;

    // 1. Background panel + shading malam hari untuk grafik 24 jam
    ctx.save();
    ctx.fillStyle = '#0b121c';
    ctx.fillRect(X0, y, pw, h);

    if (isTime) {
        ctx.fillStyle = 'rgba(4, 8, 16, 0.55)';
        ctx.fillRect(X0, y, px(6) - X0, h);
        ctx.fillRect(px(18), y, X1 - px(18), h);
        // Subtle noon highlight band
        const noonGrad = ctx.createLinearGradient(px(9), y, px(15), y);
        noonGrad.addColorStop(0, 'rgba(246, 185, 74, 0)');
        noonGrad.addColorStop(0.5, 'rgba(246, 185, 74, 0.045)');
        noonGrad.addColorStop(1, 'rgba(246, 185, 74, 0)');
        ctx.fillStyle = noonGrad;
        ctx.fillRect(px(9), y, px(15) - px(9), h);
    }

    // 2. Grid horizontal (3 baris) + label sumbu Y
    const refLine = series[0];
    ctx.strokeStyle = 'rgba(143, 160, 181, 0.13)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.fillStyle = '#6f839c';
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    [0, 0.5, 1].forEach(frac => {
        const gy = y + h - frac * h;
        ctx.beginPath(); ctx.moveTo(X0, gy); ctx.lineTo(X1, gy); ctx.stroke();
        const val = refLine.lo + frac * (refLine.hi - refLine.lo);
        ctx.fillText(Number.isInteger(val) ? val : val.toFixed(1), X0 - 7, gy);
    });

    // 3. Grid vertikal + label sumbu X
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let k = x0; k <= x1 + 1e-9; k += tickX) {
        const gx = px(k);
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
        const lbl = isTime ? `${String(Math.round(k)).padStart(2, '0')}:00`
            : (k % 1 === 0 ? k : k.toFixed(1));
        ctx.fillText(lbl, gx, y + h + 6);
    }
    ctx.setLineDash([]);

    // Border frame
    ctx.strokeStyle = '#243040';
    ctx.lineWidth = 1;
    ctx.strokeRect(X0, y, pw, h);

    // 4. Judul panel & legenda ringkas di atas kanan
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#e8eef6';
    ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, X0 + 2, y - 7);

    // Legenda horizontal
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'top';
    let lx = X0 + 10;
    series.forEach(s => {
        const label = `${s.n} [${s.lo}–${s.hi}]`;
        // Swatch bar
        ctx.fillStyle = s.c;
        ctx.fillRect(lx, y + 8, 10, 3);
        ctx.fillText(label, lx + 14, y + 5);
        lx += ctx.measureText(label).width + 26;
    });

    // 5. Area Fill + Kurva Data (di-clip ke dalam plot)
    ctx.save();
    ctx.beginPath();
    ctx.rect(X0, y, pw, h);
    ctx.clip();

    series.forEach(s => {
        const toPy = r => y + h - (r - s.lo) / (s.hi - s.lo) * h;

        // Gradient Area Fill untuk kurva utama (yang punya fill: true)
        if (s.fill) {
            const grad = ctx.createLinearGradient(0, y, 0, y + h);
            grad.addColorStop(0, hexToRgba(s.c, 0.24));
            grad.addColorStop(1, hexToRgba(s.c, 0.01));

            ctx.beginPath();
            let segStart = -1;
            for (let j = 0; j <= N_SAMPLES; j++) {
                const r = s.display[j];
                const vx = px(x0 + (x1 - x0) * j / N_SAMPLES);
                if (Number.isNaN(r)) {
                    if (segStart >= 0) {
                        const lastX = px(x0 + (x1 - x0) * (j - 1) / N_SAMPLES);
                        ctx.lineTo(lastX, y + h);
                        ctx.lineTo(segStart, y + h);
                        ctx.closePath();
                        ctx.fillStyle = grad;
                        ctx.fill();
                        ctx.beginPath();
                        segStart = -1;
                    }
                    continue;
                }
                const py = toPy(r);
                if (segStart < 0) {
                    segStart = vx;
                    ctx.moveTo(vx, py);
                } else {
                    ctx.lineTo(vx, py);
                }
            }
            if (segStart >= 0) {
                ctx.lineTo(X1, y + h);
                ctx.lineTo(segStart, y + h);
                ctx.closePath();
                ctx.fillStyle = grad;
                ctx.fill();
            }
        }

        // Stroke garis kurva
        ctx.strokeStyle = s.c;
        ctx.lineWidth = s.dash ? 1.8 : 2.4;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.setLineDash(s.dash ? [6, 4] : []);
        if (!s.dash) {
            ctx.shadowColor = hexToRgba(s.c, 0.45);
            ctx.shadowBlur = 6;
        }

        ctx.beginPath();
        let on = false;
        for (let j = 0; j <= N_SAMPLES; j++) {
            const r = s.display[j];
            if (Number.isNaN(r)) { on = false; continue; }
            const vx = px(x0 + (x1 - x0) * j / N_SAMPLES);
            const py = toPy(r);
            on ? ctx.lineTo(vx, py) : ctx.moveTo(vx, py);
            on = true;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);

        // Traveling Light Bead (titik cahaya berjalan di kurva utama)
        if (s.bead) {
            const prog = ((nowMs * 0.00022) % 1);
            const bxVal = x0 + (x1 - x0) * prog;
            const byVal = sampleAtVal(s, x0, x1, bxVal);
            if (!Number.isNaN(byVal)) {
                const bx = px(bxVal), by = toPy(byVal);
                ctx.beginPath();
                ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
                ctx.fillStyle = hexToRgba(s.c, 0.25);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
            }
        }
    });

    // 6. Garis Scanner Vertikal + Titik Berdenyut di posisi marker aktif
    if (marker != null) {
        const mx = px(marker);
        const scanGrad = ctx.createLinearGradient(0, y, 0, y + h);
        scanGrad.addColorStop(0, 'rgba(76, 201, 240, 0.95)');
        scanGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.55)');
        scanGrad.addColorStop(1, 'rgba(76, 201, 240, 0.25)');
        ctx.strokeStyle = scanGrad;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx, y + h); ctx.stroke();

        const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.005);
        series.forEach(s => {
            const val = sampleAtVal(s, x0, x1, marker);
            if (Number.isNaN(val)) return;
            const py = y + h - (val - s.lo) / (s.hi - s.lo) * h;
            if (py < y - 6 || py > y + h + 6) return;

            // Halo berdenyut
            ctx.beginPath();
            ctx.arc(mx, py, 5.5 + pulse * 3.5, 0, Math.PI * 2);
            ctx.fillStyle = hexToRgba(s.c, 0.22 - pulse * 0.1);
            ctx.fill();

            // Titik inti
            ctx.beginPath();
            ctx.arc(mx, py, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = s.c;
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#080d14';
            ctx.stroke();
        });
    }

    // 7. Interactive Hover Crosshair
    let hoveredInfo = null;
    if (hover && hover.y >= y && hover.y <= y + h && hover.x >= X0 && hover.x <= X1) {
        const hvVal = x0 + (hover.x - X0) / pw * (x1 - x0);
        const hx = px(hvVal);

        ctx.strokeStyle = 'rgba(246, 185, 74, 0.75)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(hx, y); ctx.lineTo(hx, y + h); ctx.stroke();
        ctx.setLineDash([]);

        const rows = [];
        series.forEach(s => {
            const val = sampleAtVal(s, x0, x1, hvVal);
            if (Number.isNaN(val)) return;
            const py = y + h - (val - s.lo) / (s.hi - s.lo) * h;
            if (py >= y - 4 && py <= y + h + 4) {
                ctx.beginPath();
                ctx.arc(hx, py, 4.5, 0, Math.PI * 2);
                ctx.fillStyle = '#0b121c';
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = s.c;
                ctx.stroke();
            }
            rows.push({
                name: s.n,
                color: s.c,
                valStr: `${val.toFixed(Math.abs(val) < 10 ? 2 : 1)}${s.unit || ''}`
            });
        });
        hoveredInfo = {
            xLabel: isTime ? `Jam ${fmtClock(hvVal)}` : (markerFmt ? markerFmt(hvVal) : hvVal.toFixed(1)),
            rows
        };
    }

    ctx.restore();

    // Badge nilai marker di atas garis scanner
    if (marker != null && markerFmt) {
        const mx = Math.max(X0 + 26, Math.min(X1 - 26, px(marker)));
        const tag = markerFmt(marker);
        ctx.font = '700 10.5px "IBM Plex Mono", monospace';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = 'rgba(15, 23, 36, 0.92)';
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 1;
        ctx.fillRect(mx - tw / 2, y + 23, tw, 17);
        ctx.strokeRect(mx - tw / 2, y + 23, tw, 17);
        ctx.fillStyle = '#4cc9f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, mx, y + 31.5);
    }

    ctx.restore();
    return hoveredInfo;
}

// ================================================================
// CHART MANAGER (MAIN, VALIDATION, STABILITY)
// ================================================================

export class ChartSuite {
    constructor(ctxMain, ctxValid, ctxStab) {
        this.main  = createChartState(ctxMain,  W, 840);
        this.valid = createChartState(ctxValid, W, 390);
        this.stab  = createChartState(ctxStab,  W, 560);
        this.lastStabStats = null;
        this.lastValidStats = null;
    }

    updateData(P) {
        const key = buildKey(P);
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const ss = v => steadyState(v, P);

        // --- 1. MAIN CHARTS (selalu update marker P.t & P.d; resample hanya jika key berubah) ---
        if (this.main.paramKey !== key) {
            const e = dailyEnergy(P);
            const B = dailyEnergy(P, P.d, true);
            const loT = Math.min(10, Math.floor((Math.min(P.Tn, P.Un) - 5) / 10) * 10);
            const hT = Math.max(loT + 20, Math.ceil((Math.max(B[3], P.Tx, P.Ux) + 5) / 10) * 10);
            const hiI = Math.max(1100, Math.ceil((P.Im + 50) / 100) * 100);
            const hiEta = Math.max(25, Math.ceil((P.e0 + 2) / 5) * 5);
            const loEta = hiEta > 25 ? 0 : 10;
            const hiP = Math.max(280, Math.ceil((P.Im * P.e0 / 100 + 20) / 50) * 50);
            const xMaxD = Math.max(30, Math.ceil((P.d + 5) / 10) * 10);
            const tickD = xMaxD <= 30 ? 5 : Math.ceil(xMaxD / 6 / 5) * 5;
            const hE = Math.ceil(Math.max(e[0], 100) / 100) * 100;

            const specs = [
                {
                    y: 30, h: 122, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '1. Radiasi Insiden vs Tertransmisi Komposit (W/m²)',
                    lines: [
                        { n: 'I insiden',      f: v => irradiance(v, P.Im), lo: 0, hi: hiI, c: '#f6b94a', unit: ' W/m²' },
                        { n: 'I tertransmisi', f: v => ss(v).Ie,            lo: 0, hi: hiI, c: '#4cc9f0', fill: true, bead: true, unit: ' W/m²' }
                    ]
                },
                {
                    y: 196, h: 122, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '2. Profil Suhu (°C) & Efisiensi Panel Aktual (%)',
                    lines: [
                        { n: 'T tanah', f: v => ss(v).Tg, lo: loT, hi: hT, c: '#5fd68a', unit: ' °C' },
                        { n: 'T udara', f: v => ss(v).Tu, lo: loT, hi: hT, c: '#6ea8ff', unit: ' °C' },
                        { n: 'T panel', f: v => ss(v).Tp, lo: loT, hi: hT, c: '#ff6b6b', fill: true, bead: true, unit: ' °C' },
                        { n: 'η %',     f: v => irradiance(v, P.Im) > 0 ? ss(v).eta * 100 : null, lo: loEta, hi: hiEta, c: '#e8eef6', dash: true, unit: ' %' }
                    ]
                },
                {
                    y: 362, h: 122, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '3. Daya Listrik Keluaran per m² (W/m²)',
                    lines: [
                        { n: 'P ideal',     f: v => ss(v).Pi,                      lo: 0, hi: hiP, c: '#8fa0b5', dash: true, unit: ' W/m²' },
                        { n: 'P telanjang', f: v => steadyState(v, P, 0, true).Pw, lo: 0, hi: hiP, c: '#f6b94a', dash: true, unit: ' W/m²' },
                        { n: 'P komposit',  f: v => ss(v).Pw,                      lo: 0, hi: hiP, c: '#d68cff', fill: true, bead: true, unit: ' W/m²' }
                    ]
                },
                {
                    y: 528, h: 122, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '4. Efek Thermal Blocking: Dengan vs Tanpa Komposit (°C)',
                    lines: [
                        { n: 'T + komposit', f: v => ss(v).Tp,                      lo: loT, hi: hT, c: '#ff6b6b', fill: true, unit: ' °C' },
                        { n: 'T telanjang',  f: v => steadyState(v, P, 0, true).Tp, lo: loT, hi: hT, c: '#ff9f43', dash: true, unit: ' °C' },
                        { n: 'T udara',      f: v => ss(v).Tu,                      lo: loT, hi: hT, c: '#6ea8ff', unit: ' °C' }
                    ]
                },
                {
                    y: 694, h: 122, x0: 0, x1: xMaxD, tickX: tickD, isTime: false,
                    marker: P.d, markerFmt: v => `d=${v.toFixed(1)}mm`,
                    title: '5. Energi Harian vs Tebal Komposit (mm → Wh/m²)',
                    lines: [
                        { n: 'E komposit',  f: v => dailyEnergy(P, Math.max(v, 0.01))[2], lo: 0, hi: hE, c: '#5fd68a', fill: true, bead: true, unit: ' Wh/m²' },
                        { n: 'E telanjang', f: () => B[2],                                lo: 0, hi: hE, c: '#f6b94a', dash: true, unit: ' Wh/m²' }
                    ]
                }
            ];

            this.main.panels = specs.map((sp, i) => ({
                ...sp,
                series: samplePanelLines(sp, this.main.panels[i])
            }));
            this.main.paramKey = key;
            this.main.morphStart = now;
        } else {
            this.main.panels.forEach((p, idx) => {
                p.marker = idx < 4 ? P.t : P.d;
            });
        }

        // --- 2. VALIDATION CHARTS ---
        if (this.valid.paramKey !== key) {
            const U = Math.max(0.01, P.k) / Math.max(0.005, P.dz);
            let rm = 0, dm = 0, mx = 0, qaMax = 0;
            for (let i = 0; i <= 240; i++) {
                const s = ss(i / 10);
                const y = numericalTp(s.Qa, s.Tg, s.Tu, P);
                rm = Math.max(rm, Math.abs(s.Qa - U * (y - s.Tg) - Math.max(0.1, P.hc) * (y - s.Tu)));
                dm = Math.max(dm, Math.abs(y - s.Tp));
                mx = Math.max(mx, s.Tp);
                qaMax = Math.max(qaMax, s.Qa);
            }
            const loT = Math.min(10, Math.floor((Math.min(P.Tn, P.Un) - 5) / 10) * 10);
            const hT = Math.max(loT + 20, Math.ceil((mx + 5) / 10) * 10);
            const hiQ = Math.max(1100, Math.ceil((qaMax + 100) / 100) * 100);
            const sum = v => {
                const s = ss(v), y = numericalTp(s.Qa, s.Tg, s.Tu, P);
                return [U * (y - s.Tg), Math.max(0.1, P.hc) * (y - s.Tu)];
            };

            const specs = [
                {
                    y: 32, h: 140, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '6. Hukum Kekekalan Energi: Q_serap vs Q_konduksi + Q_konveksi (W/m²)',
                    lines: [
                        { n: 'Q serap',     f: v => ss(v).Qa,              lo: -300, hi: hiQ, c: '#f6b94a', fill: true, bead: true, unit: ' W/m²' },
                        { n: 'Q kond+konv', f: v => sum(v)[0] + sum(v)[1], lo: -300, hi: hiQ, c: '#4cc9f0', dash: true, unit: ' W/m²' },
                        { n: 'Q kond',      f: v => sum(v)[0],             lo: -300, hi: hiQ, c: '#d68cff', unit: ' W/m²' },
                        { n: 'Q konv',      f: v => sum(v)[1],             lo: -300, hi: hiQ, c: '#ff9f43', unit: ' W/m²' }
                    ]
                },
                {
                    y: 222, h: 140, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '7. Validasi Bisection vs Rumus Analitik Tertutup (°C)',
                    lines: [
                        { n: 'Numerik (bisection)', f: v => numericalTp(ss(v).Qa, ss(v).Tg, ss(v).Tu, P), lo: loT, hi: hT, c: '#ff6b6b', fill: true, bead: true, unit: ' °C' },
                        { n: 'Analitik (tertutup)', f: v => ss(v).Tp,                                     lo: loT, hi: hT, c: '#e8eef6', dash: true, unit: ' °C' }
                    ]
                }
            ];

            this.valid.panels = specs.map((sp, i) => ({
                ...sp,
                series: samplePanelLines(sp, this.valid.panels[i])
            }));
            this.valid.paramKey = key;
            this.valid.morphStart = now;
            this.lastValidStats = { rm, dm, ea: analyticalEnergy(P) };
        } else {
            this.valid.panels.forEach(p => { p.marker = P.t; });
        }

        // --- 3. STABILITY CHARTS ---
        if (this.stab.paramKey !== key) {
            const U = Math.max(0.01, P.k) / Math.max(0.005, P.dz);
            const tc = Math.max(100, P.Cp * 1000) / (U + Math.max(0.1, P.hc));
            const kr = 2 * tc / 60;
            const dtCustom = Math.max(1, P.dtb);
            const ds = [1, 10, dtCustom];
            const ref = eulerMarch(1, P, true);
            const cl = ['#5fd68a', '#4cc9f0', '#ff6b6b'];

            const err = (y, d) => {
                let m = 0;
                for (let i = 0; i < y.length; i++) {
                    const refVal = interpolateEuler(ref, i * d / 60, 1);
                    const e = Math.abs(y[i] - refVal);
                    if (!isFinite(e)) return 1e8;
                    m = Math.max(m, e);
                }
                return Math.min(m, 1e8);
            };
            const run = ds.map(d => eulerMarch(d, P, false));
            const eta = y => Math.max(0, P.e0 / 100 * (1 - P.g / 100 * (y - 25)));
            const at = (a, t, dm) => interpolateEuler(a, t, dm);

            let mx = 0;
            for (let i = 0; i <= 240; i++) mx = Math.max(mx, ss(i / 10).Tp);
            const loT = Math.min(10, Math.floor((Math.min(P.Tn, P.Un) - 5) / 10) * 10);
            const hT = Math.max(loT + 20, Math.ceil((mx + 10) / 10) * 10);
            const hiP = Math.max(280, Math.ceil((P.Im * P.e0 / 100 + 20) / 50) * 50);
            const x1Dt = Math.max(120, Math.ceil(Math.max(dtCustom, kr <= 360 ? kr * 1.15 : 120) / 20) * 20);
            const tickDt = Math.ceil(x1Dt / 6 / 10) * 10;
            const lg = (d, impl) => Math.log10(Math.max(err(eulerMarch(d, P, impl), d), 1e-2));

            const specs = [
                {
                    y: 32, h: 134, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '8. Suhu Panel Euler Eksplisit untuk Beberapa Δt vs Referensi (°C)',
                    lines: [{ n: 'Ref implisit 1mnt', f: v => at(ref, v, 1), lo: loT, hi: hT, c: '#e8eef6', dash: true, unit: ' °C' }]
                        .concat(run.map((y, j) => ({
                            n: `Δt=${ds[j]}m ${ds[j] > kr ? '✗' : '✓'}`,
                            f: v => at(y, v, ds[j]), lo: loT, hi: hT, c: cl[j], fill: j === 0, unit: ' °C'
                        })))
                },
                {
                    y: 210, h: 134, x0: 0, x1: 24, tickX: 6, isTime: true,
                    marker: P.t, markerFmt: fmtClock,
                    title: '9. Daya Listrik P(t) untuk Beberapa Δt (W/m²)',
                    lines: run.map((y, j) => ({
                        n: `Δt=${ds[j]}m`,
                        f: v => ss(v).Ie * eta(at(y, v, ds[j])),
                        lo: 0, hi: hiP, c: cl[j], fill: j === 0, bead: j === 0, unit: ' W/m²'
                    }))
                },
                {
                    y: 388, h: 138, x0: 0, x1: x1Dt, tickX: tickDt, isTime: false,
                    marker: Math.min(kr, x1Dt), markerFmt: v => `Δt_kr=${v.toFixed(1)}m`,
                    title: '10. Peta Stabilitas: log₁₀ Galat Maks (°C) vs Δt (menit)',
                    lines: [
                        { n: 'Eksplisit', f: v => lg(Math.max(Math.round(v), 1), false), lo: -2, hi: 8, c: '#ff6b6b', fill: true, unit: '' },
                        { n: 'Implisit',  f: v => lg(Math.max(Math.round(v), 1), true),  lo: -2, hi: 8, c: '#5fd68a', dash: true, unit: '' }
                    ]
                }
            ];

            this.stab.panels = specs.map((sp, i) => ({
                ...sp,
                series: samplePanelLines(sp, this.stab.panels[i])
            }));
            this.stab.paramKey = key;
            this.stab.morphStart = now;

            const errResults = ds.map(d => ({
                dt: d,
                error: err(eulerMarch(d, P, false), d),
                stable: d < kr
            }));
            this.lastStabStats = { key, tc, kr, ds, errResults };
        } else {
            this.stab.panels.forEach((p, idx) => {
                if (idx < 2) p.marker = P.t;
            });
        }

        return {
            valid: this.lastValidStats,
            stab: this.lastStabStats
        };
    }

    setHover(which, x, y) {
        const target = this[which];
        if (!target) return;
        target.hover = (x == null || y == null) ? null : { x, y };
    }

    renderFrame(nowMs = performance.now()) {
        let activeHover = null;
        [
            ['main', this.main],
            ['valid', this.valid],
            ['stab', this.stab]
        ].forEach(([name, st]) => {
            const { ctx, w, h, panels, morphStart, morphDur, hover } = st;
            const rawT = Math.min(1, Math.max(0, (nowMs - morphStart) / morphDur));
            const ease = 1 - Math.pow(1 - rawT, 3);

            ctx.clearRect(0, 0, w, h);
            panels.forEach(p => {
                p.series.forEach(s => interpolateSeries(s, ease));
                const info = renderPanel(ctx, p, nowMs, hover);
                if (info) activeHover = { which: name, ...info };
            });
        });
        return activeHover;
    }
}
