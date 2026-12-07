// ============================================================
// physics.js — Mesin Fisika Solar Pavement
// Beer-Lambert → Keseimbangan Kalor → η(T) → P(t) → Energi
// ============================================================

export const PI = Math.PI;
const w = 2 * PI / 24;
const Dd = Math.sqrt(2 * 5e-7 / (2 * PI / 86400));

// Konfigurasi parameter [id, label, recMin, recMax, step, default, unit, hardMin, hardMax]
export const PARAM_GROUPS = [
    ["Waktu & Lingkungan", [
        ["t",  "Jam Simulasi",       0,   24,   0.25, 12,   "",       0,    24],
        ["Im", "Irradiansi Maks",    400, 1100, 50,   1000, "W/m²",   0,    5000],
        ["Tn", "Suhu Tanah Min",     15,  25,   1,    22,   "°C",     -20,  60],
        ["Tx", "Suhu Tanah Maks",    28,  45,   1,    35,   "°C",     -20,  80],
        ["Un", "Suhu Udara Min",     15,  28,   1,    24,   "°C",     -20,  60],
        ["Ux", "Suhu Udara Maks",    28,  42,   1,    33,   "°C",     -20,  80]
    ]],
    ["Komposit Pelindung", [
        ["d",  "Tebal d",            1,   30,   0.5,  10,   "mm",     0.1,  200],
        ["al", "α Optik",            1,   100,  1,    15,   "/m",     0,    500],
        ["k",  "k Komposit",         0.1, 3,    0.05, 1,    "W/m·K",  0.01, 50],
        ["dz", "Δz Tanah",           0.02,0.5,  0.01, 0.1,  "m",      0.005,5],
        ["sg", "σ Izin Komposit",    10,  200,  5,    120,  "MPa",    0.5,  2000]
    ]],
    ["Panel PV & Perpindahan Kalor", [
        ["e0", "η₀ (STC)",           10,  25,   0.5,  20,   "%",      0,    100],
        ["g",  "Koef. Suhu γ",       0.2, 0.6,  0.05, 0.4,  "%/°C",   0,    2],
        ["ap", "α Panel Absorptivitas",0.5,1,    0.05, 0.9,  "",       0,    1],
        ["hc", "h Konveksi Udara",    5,  50,   1,    25,   "W/m²·K", 0.1,  200]
    ]],
    ["Beban Mekanik Pejalan Kaki", [
        ["m",  "Massa Orang",         30, 150,  5,    70,   "kg",     1,    2000],
        ["fd", "Faktor Dinamis",      1,   3,   0.1,  1,    "",       0.1,  20],
        ["A",  "Luas Kontak",         0.5, 200, 0.5,  150,  "cm²",    0.05, 10000]
    ]],
    ["Uji Stabilitas Euler (Δt)", [
        ["Cp",  "Kapasitas Kalor C",  5,   200, 5,    50,   "kJ/m²·K",1,    2000],
        ["dtb", "Δt Kasar",           5,   120, 5,    60,   "mnt",    1,    360]
    ]]
];

export const PARAM_CONFIGS = PARAM_GROUPS.flatMap(g => g[1]);
const PARAM_MAP = Object.fromEntries(PARAM_CONFIGS.map(c => [c[0], c]));

export function clampParam(id, val) {
    const c = PARAM_MAP[id];
    if (!c) return Number.isFinite(val) ? val : 0;
    if (!Number.isFinite(val)) return c[5];
    return Math.max(c[7], Math.min(c[8], val));
}

export function getDefaultParams() {
    const P = { mode: 0 };
    PARAM_CONFIGS.forEach(c => { P[c[0]] = c[5]; });
    return P;
}

// --- Fungsi fisika inti ---

export function irradiance(t, Im) {
    return Math.max(0, Im * Math.sin(PI * (t - 6) / 12));
}

export function airTemp(t, Un, Ux) {
    return (Un + Ux) / 2 + (Ux - Un) / 2 * Math.cos(w * (t - 14));
}

export function groundTemp(z, t, P) {
    if (!P.mode) return P.Tn + (P.Tx - P.Tn) * Math.max(0, Math.sin(PI * (t - 7) / 14));
    const m = (P.Tn + P.Tx) / 2, a = (P.Tx - P.Tn) / 2;
    return m + a * Math.exp(-z / Dd) * Math.cos(w * (t - 14) - z / Dd);
}

export function steadyState(t, P, dm = null, bare = false) {
    if (dm === null) dm = P.d;
    const dz = Math.max(0.005, P.dz);
    const k  = Math.max(0.01, P.k);
    const hc = Math.max(0.1, P.hc);
    const I  = irradiance(t, Math.max(0, P.Im));
    const Ie = bare ? I : I * Math.exp(-Math.max(0, P.al) * Math.max(0, dm) / 1000);
    const Tg = groundTemp(dz, t, P);
    const Tu = airTemp(t, P.Un, P.Ux);
    const U  = k / dz;
    const Qa = P.ap * Ie;
    const Tp = (Qa + U * Tg + hc * Tu) / (U + hc);
    const eta = Math.max(0, P.e0 / 100 * (1 - P.g / 100 * (Tp - 25)));
    return { I, Ie, Tg, Tu, Tp, eta, Qa,
        Qk: U * (Tp - Tg), Qc: hc * (Tp - Tu),
        Pw: Ie * eta, Pi: I * P.e0 / 100 };
}

export function dailyEnergy(P, dm = null, bare = false) {
    if (dm === null) dm = P.d;
    let sI = 0, sIe = 0, sPw = 0, mxTp = -99;
    for (let i = 0; i <= 240; i++) {
        const s = steadyState(i / 10, P, dm, bare);
        const h = (i % 240) ? 1 : 0.5;
        sI += h * s.I; sIe += h * s.Ie; sPw += h * s.Pw;
        mxTp = Math.max(mxTp, s.Tp);
    }
    const e = P.e0 / 1000;
    return [sI * e, sIe * e, sPw / 10, mxTp];
}

export function numericalTp(Qa, Tg, Tu, P) {
    const U = P.k / P.dz;
    const f = y => Qa - U * (y - Tg) - P.hc * (y - Tu);
    let lo = Math.min(Tg, Tu) - 1, hi = Math.max(Tg, Tu) + Qa / (U + P.hc) + 1;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(m) > 0 ? lo = m : hi = m; }
    return (lo + hi) / 2;
}

export function analyticalEnergy(P) {
    const tau = Math.exp(-P.al * P.d / 1000), U = P.k / P.dz, dn = U + P.hc;
    const a = P.ap / dn, b = U / dn, c = P.hc / dn;
    const I1 = tau * P.Im * 24 / PI, I2 = 6 * tau * tau * P.Im * P.Im;
    const Ja = (P.Un + P.Ux) / 2 * I1 + (P.Ux - P.Un) / 2 * tau * P.Im * 6 * Math.sin(2 * PI / 3);
    let Jg;
    if (!P.mode) {
        const J = 0.5 * (84 / PI * (Math.sin(PI * 18 / 84) - Math.sin(PI * 7 / 84)) -
            84 / (13 * PI) * (Math.sin(PI * (13 * 18 - 84) / 84) - Math.sin(PI * (13 * 7 - 84) / 84)));
        Jg = P.Tn * I1 + (P.Tx - P.Tn) * tau * P.Im * J;
    } else {
        const z = P.dz / Dd;
        Jg = (P.Tn + P.Tx) / 2 * I1 + (P.Tx - P.Tn) / 2 * Math.exp(-z) * tau * P.Im * 6 * Math.sin(2 * PI / 3 + z);
    }
    return P.e0 / 100 * ((1 + 25 * P.g / 100) * I1 - P.g / 100 * (a * I2 + b * Jg + c * Ja));
}

export function energyWithDt(dt, P) {
    const step = Math.max(0.05, Number(dt) || 0.1);
    const n = Math.max(1, Math.round(24 / step)); let c = 0;
    for (let i = 0; i <= n; i++) c += (i % n ? 1 : 0.5) * steadyState(i * step, P).Pw;
    return c * step;
}

export function eulerMarch(dm, P, implicit = false) {
    const safeDm = Math.max(0.5, Number(dm) || 1);
    const dt = safeDm * 60, C = Math.max(100, P.Cp * 1000);
    const U = Math.max(0.01, P.k) / Math.max(0.005, P.dz), h = Math.max(0.1, P.hc);
    const n = Math.min(2880, Math.floor(1440 / safeDm));
    const s0 = steadyState(0, P);
    const y = [(U * s0.Tg + h * s0.Tu) / (U + h)];
    for (let i = 0; i < n; i++) {
        let v = y[i];
        if (implicit) {
            const s = steadyState((i + 1) * safeDm / 60, P);
            v = (v + dt / C * (s.Qa + U * s.Tg + h * s.Tu)) / (1 + dt * (U + h) / C);
        } else {
            const s = steadyState(i * safeDm / 60, P);
            v += dt / C * (s.Qa - U * (v - s.Tg) - h * (v - s.Tu));
        }
        y.push(Math.max(-5000, Math.min(1e9, v)));
    }
    return y;
}

export function interpolateEuler(arr, t, dm) {
    const i = Math.min(t * 60 / dm, arr.length - 1);
    const i0 = Math.floor(i), i1 = Math.min(i0 + 1, arr.length - 1);
    return arr[i0] + (arr[i1] - arr[i0]) * (i - i0);
}
