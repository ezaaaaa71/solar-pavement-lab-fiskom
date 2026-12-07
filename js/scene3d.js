// ============================================================
// scene3d.js — Realistic Interactive 3D Solar Pavement Scene
// Simulasi kehidupan nyata: trotoar surya, jalan raya & kendaraan,
// pejalan kaki + uji alas kaki, gardu baterai & smart totem,
// bedah lapisan 3D (exploded cutaway), mode thermal, & raycasting
// ============================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ========= DATA INSPEKSI KOMPONEN (KLIK UNTUK PENJELASAN) =========

export const INSPECT_INFO = {
    solar: {
        icon: 'PV',
        title: 'Ubin Panel Surya (PV Monokristalin)',
        what: 'Modul sel surya silikon yang ditanam di bawah permukaan trotoar untuk mengubah cahaya matahari yang lolos dari komposit menjadi energi listrik.',
        physics: 'Efisiensi turun saat panel memanas: η = η₀ [1 − γ (T_panel − 25°C)], daya keluaran P = I_eff · η.'
    },
    composite: {
        icon: 'OPT',
        title: 'Lapisan Komposit Pelindung (Transparan)',
        what: 'Lapisan polimer/resin berpenguat serat berkekuatan tinggi di atas sel surya agar tahan diinjak pejalan kaki sekaligus memblokir sebagian panas (passive thermal blocking).',
        physics: 'Hukum Beer-Lambert: I_eff = I · exp(−α · d), serta tahan beban tekan σ = (m · g · f_d) / A ≤ σ_izin.'
    },
    cutaway: {
        icon: 'STR',
        title: 'Penampang Bedah 5 Lapisan Trotoar Surya',
        what: 'Potongan melintang struktur trotoar surya dari atas ke bawah: (1) Komposit Pelindung, (2) Sel Surya PV, (3) Perekat Enkapsulan, (4) Fondasi Beton, dan (5) Tanah.',
        physics: 'Kalor terserap Q_serap diseimbangkan oleh konveksi udara ke atas Q_konv dan konduksi ke tanah Q_kond.'
    },
    ground: {
        icon: 'GEO',
        title: 'Lapisan Tanah Bawah Permukaan (Δz)',
        what: 'Tanah di bawah fondasi trotoar yang berfungsi sebagai penyerap panas dangkal (shallow geothermal heat sink) melalui konduksi termal.',
        physics: 'Fluks konduksi: Q_kond = (k / Δz) · (T_panel − T_tanah). Warna berubah dari biru (sejuk) ke merah (hangat).'
    },
    pedestrian: {
        icon: 'MEK',
        title: 'Pejalan Kaki & Uji Beban Titik (Point Load)',
        what: 'Simulasi beban pijakan kaki manusia di atas komposit trotoar. Alas kaki berbeda menghasilkan luas kontak A yang sangat berbeda.',
        physics: 'Tegangan tekan: σ = F / A = (m · g · f_d) / A. Stiletto (1 cm²) memberi tekanan lokal jauh lebih tinggi dibanding sepatu datar (150 cm²).'
    },
    powerbox: {
        icon: 'HUB',
        title: 'Inverter, Baterai & Papan Monitor Daya',
        what: 'Unit kontrol di tepi trotoar yang menampung listrik DC dari trotoar surya, menyimpannya di baterai, lalu menyuplai lampu jalan, bangku charger, dan papan monitor.',
        physics: 'Total energi harian E = ∫ P(t) dt selama 24 jam (metode trapezoid & analitik).'
    },
    streetlight: {
        icon: 'LED',
        title: 'Lampu Jalan LED Otomatis',
        what: 'Penerangan trotoar yang memanfaatkan energi tersimpan dari Solar Pavement dan menyala otomatis saat senja hingga malam hari.',
        physics: 'Menunjukkan pemanfaatan langsung energi listrik harian hasil simulasi di ruang publik.'
    },
    road: {
        icon: 'ENV',
        title: 'Jalan Raya & Lingkungan Perkotaan',
        what: 'Konteks lokasi pemasangan Solar Pavement di kawasan pejalan kaki tepi jalan raya perkotaan.',
        physics: 'Konveksi udara sekitar h · (T_panel − T_udara) dipengaruhi oleh kecepatan angin dan suhu udara ambien.'
    }
};

// ========= CAMERA PRESETS =========

export const CAMERA_PRESETS = {
    overview: { pos: [7.8, 5.4, 9.2],    target: [0.2, 0.5, 0.0] },
    cutaway:  { pos: [1.1, 1.65, 3.6],   target: [-0.98, 0.32, 1.34] },
    stress:   { pos: [2.75, 1.05, -0.35],target: [0.15, 0.34, -0.1] },
    energy:   { pos: [4.6, 2.2, 4.2],    target: [1.7, 0.85, 1.6] }
};

// ========= PROCEDURAL TEXTURES =========

function createSolarCellTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#0d1f4d');
    g.addColorStop(0.5, '#132a63');
    g.addColorStop(1, '#091536');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);

    // 4x4 wafer cells with chamfered corners
    const cell = 64;
    for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
            const cx = col * cell, cy = r * cell;
            x.fillStyle = '#11255a';
            x.fillRect(cx + 2, cy + 2, cell - 4, cell - 4);
            // Finger lines
            x.strokeStyle = 'rgba(180,210,255,0.16)';
            x.lineWidth = 1;
            for (let f = 8; f < cell - 4; f += 7) {
                x.beginPath(); x.moveTo(cx + 3, cy + f); x.lineTo(cx + cell - 3, cy + f); x.stroke();
            }
            // Busbars
            x.fillStyle = 'rgba(210,225,245,0.5)';
            x.fillRect(cx + cell * 0.32, cy + 2, 1.5, cell - 4);
            x.fillRect(cx + cell * 0.68, cy + 2, 1.5, cell - 4);
            // Chamfered corner diamonds
            x.fillStyle = '#b0c4de';
            x.beginPath();
            x.arc(cx, cy, 3.5, 0, Math.PI * 2);
            x.fill();
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createSidewalkTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#9aa0a8';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
        const v = 130 + Math.random() * 45;
        x.fillStyle = `rgba(${v},${v},${v},0.28)`;
        x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    x.strokeStyle = 'rgba(65,70,78,0.45)';
    x.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 12);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createTactileTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#eab308';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#ca8a04';
    for (let i = 6; i < 64; i += 14) {
        x.fillRect(4, i, 56, 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 28);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createCurbTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#e2e8f0'; x.fillRect(0, 0, 64, 128);
    x.fillStyle = '#1e293b'; x.fillRect(0, 128, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 14);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createBuildingTexture(baseColor, floors, winsPerRow, night) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = baseColor; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 400; i++) {
        x.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
        x.fillRect(Math.random() * 256, Math.random() * 512, 4, 4);
    }
    const fh = 512 / floors, ww = 256 / winsPerRow, pad = 0.2;
    for (let f = 0; f < floors; f++) {
        for (let w = 0; w < winsPerRow; w++) {
            const isGround = f === floors - 1;
            const lit = night ? (isGround || Math.random() > 0.35) : false;
            x.fillStyle = lit
                ? `hsl(${35 + Math.random() * 16},85%,${isGround ? 65 : 52 + Math.random() * 20}%)`
                : (night ? 'rgba(15,23,42,0.85)' : 'rgba(120,175,215,0.55)');
            const wx = w * ww + ww * pad;
            const wy = f * fh + fh * 0.16;
            const rectW = ww * (1 - 2 * pad);
            const rectH = isGround ? fh * 0.72 : fh * 0.52;
            x.fillRect(wx, wy, rectW, rectH);
            x.strokeStyle = 'rgba(30,41,59,0.5)';
            x.lineWidth = 1.5;
            x.strokeRect(wx, wy, rectW, rectH);
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function createGrassTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#336b3c'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
        x.fillStyle = `hsl(${108 + Math.random() * 28},${38 + Math.random() * 25}%,${22 + Math.random() * 18}%)`;
        x.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(16, 16);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

// ========= HELPERS =========

function makeLabel(text, cls) {
    const d = document.createElement('div');
    d.className = cls || 'label-3d';
    d.innerHTML = text;
    return new CSS2DObject(d);
}

function tempToColor(temp, min = 15, max = 55) {
    const t = Math.max(0, Math.min(1, (temp - min) / (max - min)));
    return new THREE.Color().setHSL((1 - t) * 0.65, 0.85, 0.36 + t * 0.16);
}

function tagInspectable(obj, key) {
    obj.traverse(child => {
        child.userData.inspectKey = key;
    });
}

// ========= MAIN SCENE CLASS =========

export class SolarScene {
    constructor(container, onInspect = null) {
        this.container = container;
        this.onInspect = onInspect;
        this.options = {
            showLabels: true,
            explodeCutaway: false,
            thermalMode: false,
            showFlows: true
        };
        this._explodeT = 0;
        this._lastState = null;
        this._lastP = null;
        this._batterySoc = 0.65;
        this._camAnim = null;
        this._selectedKey = null;
        this._pulseAmt = 0;
        this._pulseColor = new THREE.Color(0x38bdf8);
        this._eulerInfo = { kr: 60, stable: true };
        this._tmpStart = new THREE.Vector3();
        this._tmpEnd = new THREE.Vector3();
        this._tmpVec = new THREE.Vector3();

        const W = container.clientWidth || 640;
        const H = container.clientHeight || 540;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87ceeb);
        this.scene.fog = new THREE.Fog(0x87ceeb, 26, 62);

        this.camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 120);
        this.camera.position.set(...CAMERA_PRESETS.overview.pos);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(W, H);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;
        container.appendChild(this.renderer.domElement);

        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(W, H);
        Object.assign(this.labelRenderer.domElement.style, {
            position: 'absolute', top: '0', left: '0', pointerEvents: 'none', zIndex: '5'
        });
        container.appendChild(this.labelRenderer.domElement);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.target.set(...CAMERA_PRESETS.overview.target);
        this.controls.minDistance = 2.0;
        this.controls.maxDistance = 24;
        this.controls.maxPolarAngle = Math.PI * 0.485;

        // Raycaster untuk klik objek
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this._downPos = { x: 0, y: 0 };
        this._setupPointerEvents();

        // Build all 3D modules
        this._setupLights();
        this._createEnvironment();
        this._createSolarPanels();
        this._createCutaway();
        this._createPowerStation();
        this._createBuildings();
        this._createTrees();
        this._createPedestrians();
        this._createTraffic();
        this._createStreetFurniture();
        this._createCloudsAndStars();
        this._createSun();
        this._createParticlesAndArrows();
        this._createLabels();

        window.addEventListener('resize', () => this._onResize());
        if (typeof ResizeObserver !== 'undefined') {
            this._resizeObs = new ResizeObserver(() => this._onResize());
            this._resizeObs.observe(container);
        }
    }

    // ==================== POINTER / RAYCASTING ====================

    _setupPointerEvents() {
        const el = this.renderer.domElement;
        el.addEventListener('pointerdown', e => {
            this._downPos = { x: e.clientX, y: e.clientY };
            this._camAnim = null; // user takes manual control
        });
        el.addEventListener('pointermove', e => {
            const rect = el.getBoundingClientRect();
            this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const hits = this.raycaster.intersectObjects(this.scene.children, true);
            const found = hits.find(h => h.object.visible && h.object.userData.inspectKey);
            el.style.cursor = found ? 'pointer' : 'grab';
        });
        el.addEventListener('pointerup', e => {
            const dist = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
            if (dist > 6) return; // drag camera, not a click
            const rect = el.getBoundingClientRect();
            this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const hits = this.raycaster.intersectObjects(this.scene.children, true);
            const found = hits.find(h => h.object.visible && h.object.userData.inspectKey);
            if (found && this.onInspect) {
                this._selectedKey = found.object.userData.inspectKey;
                this.onInspect(this._selectedKey, this._lastState, this._lastP);
            } else if (this.onInspect && this._selectedKey) {
                this._selectedKey = null;
                this.onInspect(null, this._lastState, this._lastP);
            }
        });
    }

    setCameraPreset(name) {
        const preset = CAMERA_PRESETS[name];
        if (!preset) return;
        this._camAnim = {
            toPos: new THREE.Vector3(...preset.pos),
            toTarget: new THREE.Vector3(...preset.target),
            progress: 0
        };
        if (name === 'cutaway') {
            this.options.explodeCutaway = true;
        }
    }

    setOption(key, val) {
        this.options[key] = val;
        if (key === 'showLabels') {
            this.labelRenderer.domElement.style.display = val ? 'block' : 'none';
        }
        if (this._lastState && this._lastP) {
            this.update(this._lastState, this._lastP, this._eulerInfo);
        }
    }

    triggerPulse(colorHex = 0x38bdf8) {
        this._pulseAmt = 1.0;
        this._pulseColor.setHex(colorHex);
    }

    // ==================== LIGHTING ====================

    _setupLights() {
        this.ambient = new THREE.AmbientLight(0x6688aa, 0.55);
        this.scene.add(this.ambient);
        this.hemi = new THREE.HemisphereLight(0x87ceeb, 0x3a7d44, 0.35);
        this.scene.add(this.hemi);
        this.dirLight = new THREE.DirectionalLight(0xfff1dc, 1.3);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.set(2048, 2048);
        const sc = this.dirLight.shadow.camera;
        sc.near = 0.5; sc.far = 40;
        sc.left = sc.bottom = -13; sc.right = sc.top = 13;
        this.dirLight.shadow.bias = -0.0005;
        this.scene.add(this.dirLight);
        this.sunPoint = new THREE.PointLight(0xfff0a0, 2, 40);
        this.scene.add(this.sunPoint);
    }

    // ==================== ENVIRONMENT ====================

    _createEnvironment() {
        const swTex = createSidewalkTexture();
        const grassTex = createGrassTexture();
        const tactTex = createTactileTexture();
        const curbTex = createCurbTexture();

        // Taman / Rumput dasar
        const grass = new THREE.Mesh(
            new THREE.PlaneGeometry(70, 70),
            new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, color: 0x458b4e })
        );
        grass.rotation.x = -Math.PI / 2;
        grass.position.y = -0.06;
        grass.receiveShadow = true;
        this.scene.add(grass);

        // Trotoar utama (sidewalk)
        const sw = new THREE.Mesh(
            new THREE.BoxGeometry(4.8, 0.15, 22),
            new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.85, color: 0xcbd5e1 })
        );
        sw.position.set(-0.1, 0.015, 0);
        sw.receiveShadow = true;
        this.scene.add(sw);

        // Guiding block kuning (tactile paving Indonesia) di sisi kiri trotoar
        const tactile = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.01, 22),
            new THREE.MeshStandardMaterial({ map: tactTex, roughness: 0.7 })
        );
        tactile.position.set(-1.95, 0.092, 0);
        tactile.receiveShadow = true;
        this.scene.add(tactile);

        // Kanstin / Curb hitam-putih
        const curb = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.18, 22),
            new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.75 })
        );
        curb.position.set(2.38, 0.02, 0);
        curb.castShadow = true; curb.receiveShadow = true;
        this.scene.add(curb);

        // Jalan raya aspal (2 lajur)
        const roadGroup = new THREE.Group();
        const road = new THREE.Mesh(
            new THREE.PlaneGeometry(8.8, 24),
            new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.92 })
        );
        road.rotation.x = -Math.PI / 2;
        road.position.set(6.9, -0.045, 0);
        road.receiveShadow = true;
        roadGroup.add(road);

        // Marka tengah putus-putus
        const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        for (let z = -10; z <= 10; z += 2.4) {
            const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.005, 1.2), dashMat);
            dash.position.set(6.9, -0.038, z);
            roadGroup.add(dash);
        }

        // Garis tepi putih
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
        [2.7, 11.1].forEach(x => {
            const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.005, 24), edgeMat);
            line.position.set(x, -0.038, 0);
            roadGroup.add(line);
        });

        // Zebra cross di ujung depan (z = 4.6)
        const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
        for (let x = 3.2; x <= 10.6; x += 0.75) {
            const strip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.006, 2.2), zebraMat);
            strip.position.set(x, -0.036, 4.8);
            roadGroup.add(strip);
        }

        // Trotoar seberang jalan
        const oppSw = new THREE.Mesh(
            new THREE.BoxGeometry(3.2, 0.14, 24),
            new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.85, color: 0x94a3b8 })
        );
        oppSw.position.set(12.8, 0.01, 0);
        oppSw.receiveShadow = true;
        roadGroup.add(oppSw);

        tagInspectable(roadGroup, 'road');
        this.scene.add(roadGroup);
    }

    // ==================== SOLAR PAVEMENT TILES ====================

    _createSolarPanels() {
        const cellTex = createSolarCellTexture();
        this.solarTiles = [];
        this.pvMat = new THREE.MeshStandardMaterial({
            map: cellTex, roughness: 0.18, metalness: 0.65,
            color: 0xffffff, emissive: 0x001133, emissiveIntensity: 0
        });

        // Area modul solar pavement: 3 kolom x 4 baris (kecuali sudut depan-kiri utk cutaway)
        const S = 0.94, G = 0.05, x0 = -1.45, z0 = -2.1;
        this.pvGroup = new THREE.Group();
        this.compGroup = new THREE.Group();
        this.compTiles = [];
        this.tileModules = [];

        this.compMat = new THREE.MeshPhysicalMaterial({
            color: 0x7dd3fc, transparent: true, opacity: 0.24,
            roughness: 0.06, metalness: 0.05, clearcoat: 0.9, side: THREE.DoubleSide
        });

        for (let col = 0; col < 3; col++) {
            for (let row = 0; row < 4; row++) {
                if (col === 0 && row === 3) continue; // posisi cutaway di depan-kiri agar terbuka bersih
                const tx = x0 + col * (S + G) + S / 2;
                const tz = z0 + row * (S + G) + S / 2;

                const tile = new THREE.Mesh(new THREE.BoxGeometry(S, 0.025, S), this.pvMat);
                tile.position.set(tx, 0.085, tz);
                tile.castShadow = true;
                tile.receiveShadow = true;
                this.pvGroup.add(tile);
                this.solarTiles.push(tile);

                const cTile = new THREE.Mesh(new THREE.BoxGeometry(S, 0.02, S), this.compMat);
                cTile.position.set(tx, 0.1075, tz);
                this.compGroup.add(cTile);
                this.compTiles.push(cTile);

                this.tileModules.push({ pv: tile, comp: cTile, x: tx, z: tz, press: 0 });
            }
        }
        tagInspectable(this.pvGroup, 'solar');
        tagInspectable(this.compGroup, 'composite');
        this.scene.add(this.pvGroup);
        this.scene.add(this.compGroup);

        // Bingkai aluminium modular + strip LED indikator energi
        const fw = 3 * S + 2 * G, fh = 4 * S + 3 * G;
        const frameGroup = new THREE.Group();
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
        this.frameLedMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.2
        });
        const bar = (w, h, d, px, py, pz, mat = frameMat) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(px, py, pz);
            m.castShadow = true;
            frameGroup.add(m);
        };
        const cx = x0 + fw / 2, cz = z0 + fh / 2;
        bar(fw + 0.12, 0.05, 0.05, cx, 0.095, cz - fh / 2 - 0.025);
        bar(fw + 0.12, 0.05, 0.05, cx, 0.095, cz + fh / 2 + 0.025);
        bar(0.05, 0.05, fh + 0.10, cx - fw / 2 - 0.025, 0.095, cz);
        bar(0.05, 0.05, fh + 0.10, cx + fw / 2 + 0.025, 0.095, cz);
        // Strip LED tipis di tepi dalam bingkai
        bar(fw, 0.012, 0.015, cx, 0.118, cz + fh / 2 - 0.008, this.frameLedMat);
        bar(fw, 0.012, 0.015, cx, 0.118, cz - fh / 2 + 0.008, this.frameLedMat);
        bar(0.015, 0.012, fh, cx + fw / 2 - 0.008, 0.118, cz, this.frameLedMat);
        tagInspectable(frameGroup, 'solar');
        this.scene.add(frameGroup);

        // Grup efek pijakan mekanik (titik kontak, gelombang shockwave, & retakan overload)
        this.stressGroup = new THREE.Group();
        this.contactSpot = new THREE.Mesh(
            new THREE.CircleGeometry(0.16, 24),
            new THREE.MeshBasicMaterial({ color: 0x5fd68a, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        this.contactSpot.rotation.x = -Math.PI / 2;
        this.stressGroup.add(this.contactSpot);

        this.stressRing = new THREE.Mesh(
            new THREE.RingGeometry(0.14, 0.23, 32),
            new THREE.MeshBasicMaterial({ color: 0x5fd68a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        this.stressRing.rotation.x = -Math.PI / 2;
        this.stressGroup.add(this.stressRing);

        // Gelombang kejut sekunder (mengembang keluar saat melangkah)
        this.shockWave = new THREE.Mesh(
            new THREE.RingGeometry(0.20, 0.25, 32),
            new THREE.MeshBasicMaterial({ color: 0x5fd68a, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
        );
        this.shockWave.rotation.x = -Math.PI / 2;
        this.stressGroup.add(this.shockWave);

        // Pola retakan 3D saat σ > σ_izin (Overload)
        const crackPts = [];
        for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2 + (i % 2) * 0.18;
            const r1 = 0.03, r2 = 0.22 + (i % 3) * 0.08;
            const mx = Math.cos(ang + 0.15) * r2 * 0.55, mz = Math.sin(ang + 0.15) * r2 * 0.55;
            crackPts.push(
                Math.cos(ang) * r1, 0.004, Math.sin(ang) * r1,
                mx, 0.004, mz,
                mx, 0.004, mz,
                Math.cos(ang - 0.1) * r2, 0.004, Math.sin(ang - 0.1) * r2
            );
            if (i % 2 === 0) {
                crackPts.push(
                    mx, 0.004, mz,
                    Math.cos(ang + 0.42) * r2 * 0.85, 0.004, Math.sin(ang + 0.42) * r2 * 0.85
                );
            }
        }
        const crackGeo = new THREE.BufferGeometry();
        crackGeo.setAttribute('position', new THREE.Float32BufferAttribute(crackPts, 3));
        this.crackWeb = new THREE.LineSegments(
            crackGeo,
            new THREE.LineBasicMaterial({ color: 0xff2e2e, transparent: true, opacity: 0.95 })
        );
        this.crackWeb.visible = false;
        this.stressGroup.add(this.crackWeb);

        this.stressGroup.position.set(0.15, 0.12, 0.0);
        this.scene.add(this.stressGroup);
    }

    // ==================== CUTAWAY CROSS-SECTION (BEDAH 5 LAPISAN) ====================

    _createCutaway() {
        const S = 0.94, G = 0.05, x0 = -1.45, z0 = -2.1;
        const bx = x0 + S / 2, bz = z0 + 3 * (S + G) + S / 2;
        const W = 0.88;
        this.cutCenter = new THREE.Vector3(bx, 0.09, bz);

        // Bingkai lubang cutaway di trotoar (bebas z-fighting)
        const pitRim = new THREE.Mesh(
            new THREE.BoxGeometry(W + 0.08, 0.098, W + 0.08),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
        );
        pitRim.position.set(bx, 0.049, bz);
        this.scene.add(pitRim);

        const cellTex = createSolarCellTexture();

        const layerSpecs = [
            { id: 'comp',  name: '1. Komposit Pelindung', baseY: 0.128, explodeY: 0.78, h: 0.032, color: 0x64b5f6, op: 0.55, cls: 'label-cutaway-comp',   inspect: 'composite' },
            { id: 'pv',    name: '2. Panel Surya PV',     baseY: 0.104, explodeY: 0.58, h: 0.024, color: 0xffffff, op: 1.0,  cls: 'label-cutaway-pv',     inspect: 'solar', tex: cellTex },
            { id: 'eva',   name: '3. Perekat Enkapsulan', baseY: 0.088, explodeY: 0.40, h: 0.016, color: 0x94a3b8, op: 0.95, cls: 'label-cutaway-found',  inspect: 'cutaway' },
            { id: 'beton', name: '4. Fondasi Beton',      baseY: 0.062, explodeY: 0.22, h: 0.040, color: 0x64748b, op: 1.0,  cls: 'label-cutaway',        inspect: 'cutaway' },
            { id: 'tanah', name: '5. Tanah (Δz)',         baseY: 0.020, explodeY: 0.02, h: 0.065, color: 0x5d4037, op: 1.0,  cls: 'label-cutaway-ground', inspect: 'ground' }
        ];

        this.cutLayers = [];
        layerSpecs.forEach(L => {
            const mat = new THREE.MeshStandardMaterial({
                color: L.color,
                map: L.tex || null,
                roughness: L.id === 'comp' ? 0.1 : L.id === 'pv' ? 0.25 : 0.85,
                metalness: L.id === 'pv' ? 0.6 : 0.05,
                transparent: L.op < 1,
                opacity: L.op
            });
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, L.h, W), mat);
            mesh.position.set(bx, L.baseY, bz);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const wire = new THREE.LineSegments(
                new THREE.EdgesGeometry(new THREE.BoxGeometry(W, L.h, W)),
                new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.35 })
            );
            mesh.add(wire);

            tagInspectable(mesh, L.inspect);
            this.scene.add(mesh);

            const lbl = makeLabel(L.name, `label-3d ${L.cls} cut-label`);
            lbl.position.set(-W / 2 - 0.15, 0, 0);
            mesh.add(lbl);

            this.cutLayers.push({ ...L, mesh, mat, lbl });
        });

        // Garis panduan vertikal saat mode explode aktif
        const guidePts = [
            [bx - W / 2, -0.05, bz - W / 2], [bx - W / 2, 0.82, bz - W / 2],
            [bx + W / 2, -0.05, bz - W / 2], [bx + W / 2, 0.82, bz - W / 2]
        ];
        const gGeo = new THREE.BufferGeometry().setFromPoints(guidePts.map(p => new THREE.Vector3(...p)));
        this.cutGuides = new THREE.LineSegments(gGeo, new THREE.LineDashedMaterial({ color: 0x4cc9f0, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.6 }));
        this.cutGuides.computeLineDistances();
        this.cutGuides.visible = false;
        this.scene.add(this.cutGuides);
    }

    // ==================== POWER STATION, CONDUIT & SMART TOTEM ====================

    _createPowerStation() {
        const grp = new THREE.Group();

        // Pipa kabel transparan dari panel surya (x=1.4, z=0.2) ke gardu (x=2.05, z=1.5)
        const cablePts = [
            new THREE.Vector3(1.1, 0.09, 0.5),
            new THREE.Vector3(1.85, 0.09, 0.5),
            new THREE.Vector3(1.95, 0.1, 1.5),
            new THREE.Vector3(1.95, 0.4, 1.5)
        ];
        this.cableCurve = new THREE.CatmullRomCurve3(cablePts);
        const tubeGeo = new THREE.TubeGeometry(this.cableCurve, 28, 0.032, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8, transparent: true, opacity: 0.4, roughness: 0.25
        });
        grp.add(new THREE.Mesh(tubeGeo, tubeMat));

        // Pipa kabel ke lampu jalan & bangku
        const benchCablePts = [
            new THREE.Vector3(1.95, 0.11, 1.5),
            new THREE.Vector3(1.95, 0.11, 3.2),
            new THREE.Vector3(1.85, 0.25, 3.2)
        ];
        this.benchCurve = new THREE.CatmullRomCurve3(benchCablePts);
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(this.benchCurve, 16, 0.022, 6, false), tubeMat));

        // Box Inverter & Baterai di tepi trotoar
        const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 1.1, 0.55),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
        );
        box.position.set(1.95, 0.64, 1.5);
        box.castShadow = true;
        grp.add(box);

        // Panel depan baterai (bar level terlihat dari 2 sisi)
        this.batBarMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        this.batBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.55, 0.14), this.batBarMat);
        this.batBar.position.set(1.72, 0.55, 1.5);
        grp.add(this.batBar);
        this.batBarOuter = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.55, 0.14), this.batBarMat);
        this.batBarOuter.position.set(2.18, 0.55, 1.5);
        grp.add(this.batBarOuter);

        // Smart Digital Totem Display (menghadap ke kamera / pengguna!)
        const totemStand = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 1.85, 0.58),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 })
        );
        totemStand.position.set(1.95, 1.0, 2.25);
        totemStand.castShadow = true;
        grp.add(totemStand);

        // Layar LED dinamis (CanvasTexture)
        this.totemCanvas = document.createElement('canvas');
        this.totemCanvas.width = 256;
        this.totemCanvas.height = 384;
        this.totemTex = new THREE.CanvasTexture(this.totemCanvas);
        this.totemTex.colorSpace = THREE.SRGBColorSpace;
        const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(0.46, 0.85),
            new THREE.MeshBasicMaterial({ map: this.totemTex })
        );
        screen.rotation.y = Math.PI / 2;
        screen.position.set(2.03, 1.25, 2.25);
        grp.add(screen);

        // Layar sisi kiri (menghadap ke trotoar)
        const screenBack = new THREE.Mesh(
            new THREE.PlaneGeometry(0.46, 0.85),
            new THREE.MeshBasicMaterial({ map: this.totemTex })
        );
        screenBack.rotation.y = -Math.PI / 2;
        screenBack.position.set(1.87, 1.25, 2.25);
        grp.add(screenBack);

        tagInspectable(grp, 'powerbox');
        this.scene.add(grp);
    }

    _drawTotemScreen(state, P) {
        const c = this.totemCanvas, x = c.getContext('2d');
        x.fillStyle = '#07111e';
        x.fillRect(0, 0, 256, 384);

        x.strokeStyle = '#38bdf8';
        x.lineWidth = 4;
        x.strokeRect(8, 8, 240, 368);

        x.fillStyle = '#f6b94a';
        x.font = 'bold 18px sans-serif';
        x.fillText('SMART SOLAR', 22, 42);
        x.fillStyle = '#38bdf8';
        x.fillText('PAVEMENT HUB', 22, 66);

        x.fillStyle = '#1e293b';
        x.fillRect(20, 82, 216, 2);

        // Output Daya
        x.fillStyle = '#94a3b8'; x.font = '14px sans-serif';
        x.fillText('DAYA KELUARAN', 22, 114);
        x.fillStyle = state.Pw > 5 ? '#5fd68a' : '#94a3b8';
        x.font = 'bold 34px monospace';
        x.fillText(`${state.Pw.toFixed(1)} W/m²`, 22, 152);

        // Suhu & Efisiensi
        x.fillStyle = '#94a3b8'; x.font = '14px sans-serif';
        x.fillText('SUHU & EFISIENSI', 22, 192);
        x.fillStyle = '#e2e8f0'; x.font = 'bold 20px monospace';
        x.fillText(`${state.Tp.toFixed(1)}°C | ${(state.eta * 100).toFixed(1)}%`, 22, 220);

        // Baterai
        x.fillStyle = '#94a3b8'; x.font = '14px sans-serif';
        x.fillText(`BATERAI PENYIMPAN (${Math.round(this._batterySoc * 100)}%)`, 22, 260);
        x.strokeStyle = '#64748b'; x.lineWidth = 2;
        x.strokeRect(22, 272, 212, 24);
        x.fillStyle = state.Pw > 10 ? '#22c55e' : '#eab308';
        x.fillRect(26, 276, 204 * this._batterySoc, 16);

        // Status Mekanik & Stabilitas Euler
        const sgm = P.m * 9.81 * P.fd / (P.A * 1e-4) / 1e6;
        const ok = sgm <= P.sg;
        x.fillStyle = ok ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.28)';
        x.fillRect(22, 308, 212, 34);
        x.fillStyle = ok ? '#5fd68a' : '#ff6b6b';
        x.font = 'bold 14px sans-serif';
        x.fillText(`${ok ? 'AMAN' : 'OVERLOAD'} · ${sgm.toFixed(1)}/${P.sg} MPa`, 28, 330);

        const eulOk = this._eulerInfo ? this._eulerInfo.stable : true;
        x.fillStyle = eulOk ? '#38bdf8' : '#fbbf24';
        x.font = '12px monospace';
        x.fillText(`Euler Δt=${P.dtb}m: ${eulOk ? 'STABIL' : 'DIVERGEN'}`, 28, 362);

        this.totemTex.needsUpdate = true;
    }

    // ==================== BUILDINGS ====================

    _createBuildings() {
        this.buildings = [];
        const configs = [
            { x: -4.8, z: -5.2, w: 3.2, d: 2.8, h: 8.5, clr: '#64748b', fl: 7,  win: 4 },
            { x: -5.2, z: 0.2,  w: 3.4, d: 3.2, h: 12,  clr: '#475569', fl: 10, win: 5 },
            { x: -4.6, z: 5.5,  w: 3.0, d: 2.6, h: 6.8, clr: '#788596', fl: 6,  win: 4 },
            { x: -5.5, z: -9.5, w: 3.2, d: 2.8, h: 10,  clr: '#5a687a', fl: 8,  win: 4 },
            { x: -4.8, z: 9.8,  w: 3.0, d: 2.5, h: 7.5, clr: '#6c7a89', fl: 6,  win: 3 }
        ];
        configs.forEach(c => {
            const tD = createBuildingTexture(c.clr, c.fl, c.win, false);
            const tN = createBuildingTexture(c.clr, c.fl, c.win, true);
            const mat = new THREE.MeshStandardMaterial({ map: tD, roughness: 0.78 });
            const bld = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), mat);
            bld.position.set(c.x, c.h / 2, c.z);
            bld.castShadow = true; bld.receiveShadow = true;
            this.scene.add(bld);

            const roof = new THREE.Mesh(
                new THREE.BoxGeometry(c.w + 0.14, 0.1, c.d + 0.14),
                new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
            );
            roof.position.set(c.x, c.h + 0.05, c.z);
            this.scene.add(roof);

            // Kanopi toko di lantai dasar
            const canopy = new THREE.Mesh(
                new THREE.BoxGeometry(0.65, 0.06, c.d * 0.8),
                new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
            );
            canopy.position.set(c.x + c.w / 2 + 0.3, 1.35, c.z);
            canopy.castShadow = true;
            this.scene.add(canopy);

            this.buildings.push({ mat, tD, tN });
        });
    }

    // ==================== TREES ====================

    _createTrees() {
        const trees = [
            [12.4, -5.5, 1.0], [12.8, -0.8, 1.15], [12.3, 4.2, 0.95],
            [13.1, -9.2, 0.9], [12.2, 8.8, 1.05], [-3.0, -8.8, 0.7], [-2.8, 8.8, 0.65]
        ];
        trees.forEach(([tx, tz, sc]) => {
            const g = new THREE.Group();
            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.07 * sc, 0.12 * sc, 1.6 * sc, 8),
                new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 })
            );
            trunk.position.y = 0.8 * sc; trunk.castShadow = true; g.add(trunk);

            const cClr = new THREE.Color().setHSL(0.28 + Math.random() * 0.08, 0.55, 0.28 + Math.random() * 0.08);
            const cMat = new THREE.MeshStandardMaterial({ color: cClr, roughness: 0.85 });
            const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82 * sc, 1), cMat);
            crown.position.y = 2.05 * sc; crown.scale.y = 1.25; crown.castShadow = true; g.add(crown);

            const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 * sc, 1), cMat);
            c2.position.set(0.35 * sc, 1.65 * sc, 0.22 * sc); c2.castShadow = true; g.add(c2);

            const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 * sc, 1), cMat);
            c3.position.set(-0.28 * sc, 1.72 * sc, -0.26 * sc); c3.castShadow = true; g.add(c3);

            g.position.set(tx, 0, tz);
            this.scene.add(g);
        });
    }

    // ==================== PEDESTRIANS (TERMASUK SUBJEK UJI ALAS KAKI) ====================

    _createPedestrians() {
        this.pedestrians = [];
        const ppl = [
            { x: 0.15,  z: -0.1, spd: 0.52, dir: 1,  shirt: 0xf59e0b, pants: 0x1e293b, isTestSubject: true, minZ: -0.85, maxZ: 0.65 },
            { x: -1.5,  z: 4.5,  spd: 0.65, dir: -1, shirt: 0xe11d48, pants: 0x334155, minZ: -7.5, maxZ: 7.5 },
            { x: -0.95, z: -3.2, spd: 0.5,  dir: 1,  shirt: 0x0284c7, pants: 0x1e293b, minZ: -7.5, maxZ: 7.5 },
            { x: -1.6,  z: -6.0, spd: 0.6,  dir: 1,  shirt: 0x16a34a, pants: 0x3f2e21, minZ: -7.5, maxZ: 7.5 }
        ];
        ppl.forEach(p => {
            const g = new THREE.Group();
            const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.105, 0.125, 0.44, 10),
                new THREE.MeshStandardMaterial({ color: p.shirt, roughness: 0.65 })
            );
            body.position.y = 0.72; body.castShadow = true; g.add(body);

            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.09, 12, 10),
                new THREE.MeshStandardMaterial({ color: 0xffcc99, roughness: 0.5 })
            );
            head.position.y = 1.03; head.castShadow = true; g.add(head);

            const hair = new THREE.Mesh(
                new THREE.SphereGeometry(0.095, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
                new THREE.MeshStandardMaterial({ color: 0x271a14 })
            );
            hair.position.y = 1.04; g.add(hair);

            // Ransel kecil untuk variasi realistis
            const bag = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 0.28, 0.1),
                new THREE.MeshStandardMaterial({ color: 0x334155 })
            );
            bag.position.set(0, 0.74, -0.13); bag.castShadow = true; g.add(bag);

            // Kaki & Sepatu dengan pivot di pinggul
            const legMat = new THREE.MeshStandardMaterial({ color: p.pants });
            const shoeMat = new THREE.MeshStandardMaterial({ color: p.isTestSubject ? 0xef4444 : 0x1e293b });

            const makeLimb = (px) => {
                const hip = new THREE.Group();
                hip.position.set(px, 0.5, 0);
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.4, 8), legMat);
                leg.position.y = -0.2; leg.castShadow = true; hip.add(leg);
                const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.045, 0.13), shoeMat);
                shoe.position.set(0, -0.41, 0.025); shoe.castShadow = true; hip.add(shoe);
                // Hak tambahan (terlihat saat Hak Balok / Stiletto)
                const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, 0.055, 8), shoeMat);
                heel.position.set(0, -0.435, -0.025);
                heel.visible = false;
                hip.add(heel);
                g.add(hip);
                return { hip, shoe, heel };
            };
            const L = makeLimb(-0.055);
            const R = makeLimb(0.055);

            const armMat = new THREE.MeshStandardMaterial({ color: p.shirt });
            const makeArm = (px) => {
                const sh = new THREE.Group();
                sh.position.set(px, 0.9, 0);
                const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.36, 8), armMat);
                arm.position.y = -0.18; arm.castShadow = true; sh.add(arm);
                g.add(sh);
                return sh;
            };
            const lArm = makeArm(-0.145);
            const rArm = makeArm(0.145);

            g.position.set(p.x, 0.09, p.z);
            tagInspectable(g, 'pedestrian');
            this.scene.add(g);

            this.pedestrians.push({
                group: g, speed: p.spd, dir: p.dir, z: p.z, x: p.x,
                minZ: p.minZ, maxZ: p.maxZ,
                isTestSubject: !!p.isTestSubject,
                lHip: L.hip, rHip: R.hip, lShoe: L.shoe, rShoe: R.shoe,
                lHeel: L.heel, rHeel: R.heel,
                lArm, rArm
            });
        });
    }

    // ==================== TRAFFIC (MOBIL & BUS DI JALAN RAYA) ====================

    _createTraffic() {
        this.vehicles = [];
        const specs = [
            { x: 4.8, z: -8,  dir: 1,  spd: 2.2, clr: 0x38bdf8, len: 2.1, h: 0.7,  type: 'ev' },
            { x: 4.8, z: 3.0, dir: 1,  spd: 2.2, clr: 0xe2e8f0, len: 1.9, h: 0.65, type: 'sedan' },
            { x: 8.8, z: 7.0, dir: -1, spd: 1.8, clr: 0xf59e0b, len: 3.4, h: 1.3,  type: 'bus' },
            { x: 8.8, z: -4,  dir: -1, spd: 2.5, clr: 0xef4444, len: 1.9, h: 0.65, type: 'sedan' }
        ];
        specs.forEach(v => {
            const g = new THREE.Group();
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(0.95, v.h * 0.55, v.len),
                new THREE.MeshStandardMaterial({ color: v.clr, metalness: 0.5, roughness: 0.35 })
            );
            body.position.y = 0.25 + v.h * 0.27; body.castShadow = true; g.add(body);

            // Kabin atas
            const cabLen = v.type === 'bus' ? v.len * 0.92 : v.len * 0.52;
            const cab = new THREE.Mesh(
                new THREE.BoxGeometry(0.86, v.h * 0.5, cabLen),
                new THREE.MeshStandardMaterial({ color: v.type === 'bus' ? v.clr : 0x1e293b, roughness: 0.2, metalness: 0.3 })
            );
            cab.position.set(0, 0.25 + v.h * 0.72, v.type === 'bus' ? 0 : -0.1);
            cab.castShadow = true; g.add(cab);

            // 4 Roda
            const wMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
            const wheelPos = [[-0.48, 0.16, v.len * 0.32], [0.48, 0.16, v.len * 0.32],
                              [-0.48, 0.16, -v.len * 0.32], [0.48, 0.16, -v.len * 0.32]];
            wheelPos.forEach(([wx, wy, wz]) => {
                const w = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12), wMat);
                w.rotation.z = Math.PI / 2; w.position.set(wx, wy, wz); g.add(w);
            });

            // Lampu depan & belakang
            const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
            const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
            [-0.32, 0.32].forEach(lx => {
                const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), hlMat);
                hl.position.set(lx, 0.35, v.len / 2 + 0.01); g.add(hl);
                const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), tlMat);
                tl.position.set(lx, 0.35, -v.len / 2 - 0.01); g.add(tl);
            });

            // Sorot lampu malam (Spot/Point light ringan di depan mobil)
            const headGlow = new THREE.PointLight(0xfef08a, 0, 4.5, 2);
            headGlow.position.set(0, 0.4, v.len / 2 + 0.6);
            g.add(headGlow);

            g.position.set(v.x, -0.04, v.z);
            g.rotation.y = v.dir > 0 ? 0 : Math.PI;
            tagInspectable(g, 'road');
            this.scene.add(g);
            this.vehicles.push({ group: g, speed: v.spd, dir: v.dir, z: v.z, headGlow });
        });
    }

    // ==================== STREET FURNITURE ====================

    _createStreetFurniture() {
        this.streetLights = [];
        [[-1.9, -5.0], [-1.9, 3.0], [1.9, -2.5], [1.9, 6.2]].forEach(([lx, lz]) => {
            const g = new THREE.Group();
            const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 3.8, 10), poleMat);
            pole.position.y = 1.9; pole.castShadow = true; g.add(pole);

            const armDir = lx < 0 ? 1 : -1;
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 8), poleMat);
            arm.rotation.z = armDir * Math.PI / 2.4;
            arm.position.set(armDir * 0.28, 3.7, 0);
            g.add(arm);

            const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xffa000, emissiveIntensity: 0 });
            const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.16), lampMat);
            lamp.position.set(armDir * 0.58, 3.58, 0);
            g.add(lamp);

            const light = new THREE.PointLight(0xffb74d, 0, 14, 1.8);
            light.position.set(armDir * 0.58, 3.45, 0);
            g.add(light);

            g.position.set(lx, 0, lz);
            tagInspectable(g, 'streetlight');
            this.scene.add(g);
            this.streetLights.push({ lamp, light });
        });

        // Bangku Taman + LED Charger strip di bawahnya
        const benchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
        this.benchLeds = [];
        const makeBench = (bx, bz, rot) => {
            const bg = new THREE.Group();
            for (let i = 0; i < 3; i++) {
                const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.09), benchMat);
                plank.position.set(0, 0.42, -0.1 + i * 0.1); plank.castShadow = true; bg.add(plank);
            }
            for (let i = 0; i < 2; i++) {
                const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.08), benchMat);
                plank.position.set(0, 0.54 + i * 0.1, -0.15); plank.rotation.x = 0.15; bg.add(plank);
            }
            [-0.42, 0.42].forEach(fx => {
                const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.28), metalMat);
                leg.position.set(fx, 0.21, 0); bg.add(leg);
            });
            // Strip lampu LED di bawah bangku (menyala dari solar pavement)
            const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
            const led = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.02), ledMat);
            led.position.set(0, 0.39, 0.12); bg.add(led);
            this.benchLeds.push(ledMat);

            bg.position.set(bx, 0.09, bz); bg.rotation.y = rot;
            tagInspectable(bg, 'powerbox');
            this.scene.add(bg);
        };
        makeBench(1.75, 3.4, -Math.PI / 2);
        makeBench(-1.75, -3.5, Math.PI / 2);

        // Bollard pembatas trotoar (mencegah mobil naik ke panel surya)
        const bollardMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
        const reflectMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        [-2.4, -0.6, 1.2, 3.0].forEach(bz => {
            const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.65, 10), bollardMat);
            b.position.set(2.22, 0.41, bz); b.castShadow = true; this.scene.add(b);
            const r = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.07, 10), reflectMat);
            r.position.set(2.22, 0.64, bz); this.scene.add(r);
        });

        // Tempat sampah pilah (Hijau & Biru)
        [[1.75, -0.8, 0x16a34a], [1.75, -1.15, 0x0284c7]].forEach(([bx, bz, c]) => {
            const bin = new THREE.Mesh(
                new THREE.CylinderGeometry(0.11, 0.13, 0.48, 10),
                new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })
            );
            bin.position.set(bx, 0.33, bz); bin.castShadow = true; this.scene.add(bin);
        });
    }

    // ==================== CLOUDS & STARS ====================

    _createCloudsAndStars() {
        this.clouds = [];
        const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
        for (let i = 0; i < 6; i++) {
            const g = new THREE.Group();
            for (let j = 0; j < 4; j++) {
                const s = new THREE.Mesh(new THREE.SphereGeometry(0.35 + Math.random() * 0.45, 7, 5), cMat.clone());
                s.position.set((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.8);
                s.scale.y = 0.45; g.add(s);
            }
            g.position.set(-18 + Math.random() * 36, 10 + Math.random() * 4, -12 + Math.random() * 20);
            this.scene.add(g);
            this.clouds.push({ group: g, speed: 0.2 + Math.random() * 0.35 });
        }

        // Bintang di langit malam
        const starPts = [];
        for (let i = 0; i < 220; i++) {
            starPts.push((Math.random() - 0.5) * 70, 12 + Math.random() * 22, (Math.random() - 0.5) * 70);
        }
        const sGeo = new THREE.BufferGeometry();
        sGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
        this.starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.14, transparent: true, opacity: 0 });
        this.stars = new THREE.Points(sGeo, this.starMat);
        this.scene.add(this.stars);
    }

    // ==================== SUN ====================

    _createSun() {
        this.sunMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.65, 32, 32),
            new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        this.scene.add(this.sunMesh);
        this.sunGlow = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 24, 24),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.18 })
        );
        this.sunMesh.add(this.sunGlow);
    }

    // ==================== PARTICLES & HEAT ARROWS ====================

    _createParticlesAndArrows() {
        this.flowGroup = new THREE.Group();
        this.scene.add(this.flowGroup);

        // 1. Panah Konveksi (Oranye ke atas) & Konduksi (Ungu ke bawah)
        const makeA = (c) => {
            const g = new THREE.Group();
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), new THREE.MeshBasicMaterial({ color: c }));
            shaft.position.y = 0.45; g.add(shaft);
            const head = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), new THREE.MeshBasicMaterial({ color: c }));
            head.position.y = 0.96; g.add(head);
            return g;
        };
        this.convArrows = [];
        [[0.4, 0.5], [-0.4, 0.5], [0.4, -0.5], [-0.4, -0.5]].forEach(([ax, az]) => {
            const a = makeA(0xff9f43); a.position.set(ax, 0.12, az); this.flowGroup.add(a); this.convArrows.push(a);
        });
        this.condArrows = [];
        [[0.4, 0.5], [-0.4, 0.5], [0.4, -0.5], [-0.4, -0.5]].forEach(([ax, az]) => {
            const a = makeA(0xd68cff); a.position.set(ax, 0.08, az); a.rotation.x = Math.PI; this.flowGroup.add(a); this.condArrows.push(a);
        });

        // 2. Partikel Aliran Listrik di sepanjang kabel (panel -> inverter -> bangku)
        this.electronMeshes = [];
        const eGeo = new THREE.SphereGeometry(0.042, 8, 8);
        const eMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        for (let i = 0; i < 14; i++) {
            const m = new THREE.Mesh(eGeo, eMat);
            this.flowGroup.add(m);
            this.electronMeshes.push({ mesh: m, offset: i / 14, onBench: i >= 9 });
        }

        // 3. Garis Aliran Angin Konveksi (bereaksi terhadap h Konveksi Udara)
        this.windStreaks = [];
        const wGeo = new THREE.BoxGeometry(0.75, 0.012, 0.015);
        const wMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.4 });
        for (let i = 0; i < 12; i++) {
            const w = new THREE.Mesh(wGeo, wMat.clone());
            const y = 0.22 + (i % 4) * 0.14;
            const z = -1.8 + (i / 11) * 3.4;
            w.position.set(-1.5 + Math.random() * 3.0, y, z);
            this.flowGroup.add(w);
            this.windStreaks.push({ mesh: w, x: w.position.x, y, z, phase: Math.random() * 6 });
        }
    }

    // ==================== LABELS ====================

    _createLabels() {
        this.lblPanel = makeLabel('', 'label-3d label-panel');
        this.lblPanel.position.set(0.1, 0.28, 1.8);
        this.scene.add(this.lblPanel);

        this.lblConv = makeLabel('', 'label-3d label-conv');
        this.lblConv.position.set(0.72, 1.35, -1.15);
        this.flowGroup.add(this.lblConv);

        this.lblCond = makeLabel('', 'label-3d label-cond');
        this.lblCond.position.set(0.72, -0.22, -1.15);
        this.flowGroup.add(this.lblCond);

        this.lblSun = makeLabel('', 'label-3d label-sun');
        this.lblSun.position.set(0, 1.15, 0);
        this.sunMesh.add(this.lblSun);

        this.lblPower = makeLabel('', 'label-3d label-power');
        this.lblPower.position.set(1.95, 2.05, 2.25);
        this.scene.add(this.lblPower);

        this.lblStress = makeLabel('', 'label-3d label-stress');
        const testPed = this.pedestrians.find(p => p.isTestSubject);
        if (testPed) {
            testPed.group.add(this.lblStress);
            this.lblStress.position.set(0, 1.32, 0);
        }
    }

    // ================================================================
    // UPDATE PHYSICS VISUALS (dipanggil saat parameter / jam berubah)
    // ================================================================

    update(state, P, eulerInfo = null) {
        this._lastState = state;
        this._lastP = P;
        if (eulerInfo) this._eulerInfo = eulerInfo;

        const t = P.t, PI = Math.PI;
        const isDay = t >= 6 && t <= 18;
        const dayF = isDay ? Math.sin(PI * (t - 6) / 12) : 0;
        const goldenF = isDay ? Math.max(0, 1 - Math.abs(dayF - 0.25) * 4) : 0;
        const tau = Math.exp(-P.al * P.d / 1000);
        const irrFactor = Math.min(1.2, state.I / 1000);
        const pwrFactor = Math.min(1.2, state.Pw / 180);

        // Baterai SOC estimasi ilustrasi berdasarkan jam & daya
        this._batterySoc = Math.max(0.2, Math.min(0.98, 0.35 + 0.6 * Math.sin(PI * Math.max(0, Math.min(1, (t - 7) / 11)))));
        this.batBar.scale.y = this._batterySoc;
        this.batBarOuter.scale.y = this._batterySoc;
        this.batBarMat.color.setHex(this._batterySoc > 0.4 ? 0x22c55e : 0xf59e0b);

        // --- Langit & Bintang ---
        const skyClr = new THREE.Color();
        if (isDay) {
            const daySky = new THREE.Color().setHSL(0.56, 0.68, 0.28 + dayF * 0.36);
            const goldenSky = new THREE.Color(0xd97746);
            skyClr.copy(daySky).lerp(goldenSky, goldenF * 0.45);
        } else {
            skyClr.setHex(0x060b16);
        }
        this.scene.background.copy(skyClr);
        this.scene.fog.color.copy(skyClr);
        this.starMat.opacity = isDay ? Math.max(0, 0.35 - dayF * 1.5) : 0.85;

        // --- Pencahayaan Siang-Malam Alami (Pagi -> Siang Terang -> Senja -> Malam Gelap) ---
        const sA = PI * (t - 6) / 12, R = 13;
        this.sunMesh.visible = isDay;
        this.lblSun.element.style.display = isDay ? '' : 'none';
        if (isDay) {
            this.sunMesh.position.set(-R * Math.cos(sA), Math.max(0.6, R * Math.sin(sA)), -4.5);
            this.sunPoint.position.copy(this.sunMesh.position);
            this.dirLight.position.copy(this.sunMesh.position);
            this.sunMesh.scale.setScalar(0.85 + 0.35 * (P.Im / 1100));
            this.sunPoint.intensity = dayF * (1.5 + 1.4 * (P.Im / 1100));
            this.dirLight.intensity = 0.35 + dayF * (1.0 + 0.7 * (P.Im / 1100));
            this.dirLight.color.setRGB(1, 0.88 + 0.12 * dayF, 0.72 + 0.25 * dayF);
            this.ambient.intensity = 0.32 + dayF * 0.42;
            this.hemi.intensity = 0.18 + dayF * 0.25;
            this.lblSun.element.textContent = `I = ${state.I.toFixed(0)} W/m²`;
        } else {
            this.sunPoint.intensity = 0;
            this.dirLight.position.set(0, 9, 3);
            this.dirLight.intensity = 0.12;
            this.dirLight.color.setHex(0x64748b);
            this.ambient.intensity = 0.14;
            this.hemi.intensity = 0.06;
        }

        // --- Lampu Jalan & Mobil Malam ---
        const nightI = isDay ? Math.max(0, 1 - dayF * 3.5) : 1;
        this.streetLights.forEach(sl => {
            sl.light.intensity = nightI * 2.4;
            sl.lamp.material.emissiveIntensity = nightI * 1.4;
        });
        this.vehicles.forEach(v => { v.headGlow.intensity = nightI * 1.8; });
        this.benchLeds.forEach(m => {
            m.color.setHex(state.Pw > 5 || nightI > 0.2 ? 0x38bdf8 : 0x334155);
        });

        // --- Gedung siang/malam ---
        this.buildings.forEach(b => {
            const tex = isDay ? b.tD : b.tN;
            if (b.mat.map !== tex) { b.mat.map = tex; b.mat.needsUpdate = true; }
        });

        // --- Komposit & Panel PV (Tebal d, α optik, α panel, η₀, Thermal) ---
        const compScaleY = Math.min(3.4, Math.max(0.18, P.d / 10));
        const compTopY = 0.0975 + 0.02 * compScaleY;
        this.compTiles.forEach(ct => {
            ct.scale.y = compScaleY;
        });

        if (this.options.thermalMode) {
            this.compMat.opacity = 0.36;
            this.pvMat.color.copy(tempToColor(state.Tp, 20, 62));
            this.pvMat.emissive.copy(tempToColor(state.Tp, 20, 62));
            this.pvMat.emissiveIntensity = 0.45;
            this.pvMat.roughness = 0.25;
            this.compMat.color.copy(tempToColor((state.Tp + state.Tu) / 2, 20, 55));
        } else {
            // Beer-Lambert: opacity & warna komposit mengikuti τ = exp(-α * d)
            this.compMat.opacity = Math.min(0.84, 0.10 + (1 - tau) * 0.78);
            this.compMat.color.setRGB(
                0.49 - (1 - tau) * 0.34,
                0.83 - (1 - tau) * 0.48,
                0.99 - (1 - tau) * 0.58
            );
            // Absorptivitas panel (ap 0.5..1.0): makin tinggi makin gelap & menyerap panas
            const apNorm = (P.ap - 0.5) / 0.5;
            this.pvMat.roughness = 0.08 + apNorm * 0.42;
            const tint = 1.0 - apNorm * 0.38;
            this.pvMat.color.setRGB(tint, tint, tint);

            // Emissive PV memadukan energi listrik (biru-cyan) & panas panel (> 40°C oranye-merah)
            const hotF = Math.max(0, Math.min(1, (state.Tp - 40) / 28));
            this.pvMat.emissive.setRGB(
                hotF * 0.38,
                0.06 * pwrFactor + hotF * 0.09,
                0.24 * pwrFactor * (1 - hotF * 0.5)
            );
            this.pvMat.emissiveIntensity = 0.25 + pwrFactor * 0.55 + hotF * 0.4;
        }

        // LED strip bingkai Solar Pavement: berubah warna & kecerahan sesuai output P(t)
        if (this.frameLedMat) {
            if (state.Pw > 3) {
                this.frameLedMat.color.setHSL(0.45 - pwrFactor * 0.1, 0.9, 0.5);
                this.frameLedMat.emissive.copy(this.frameLedMat.color);
                this.frameLedMat.emissiveIntensity = 0.35 + pwrFactor * 1.1;
            } else {
                this.frameLedMat.color.setHex(0x1e293b);
                this.frameLedMat.emissive.setHex(0x0f172a);
                this.frameLedMat.emissiveIntensity = 0.2;
            }
        }

        // --- Cutaway 5 Lapisan ---
        this.cutLayers.forEach(L => {
            if (L.id === 'comp') {
                const compCutScale = Math.min(3.2, Math.max(0.2, P.d / 10));
                L.mesh.scale.y = compCutScale;
                L.baseY = 0.116 + 0.016 * compCutScale;
                L.mat.opacity = Math.min(0.88, 0.20 + (1 - tau) * 0.68);
                L.lbl.element.textContent = `1. Komposit d=${P.d}mm (τ=${tau.toFixed(2)})`;
                if (this.options.thermalMode) L.mat.color.copy(tempToColor((state.Tp + state.Tu) / 2, 20, 55));
                else L.mat.color.copy(this.compMat.color);
            } else if (L.id === 'pv') {
                L.lbl.element.textContent = `2. Panel PV (${state.Tp.toFixed(1)}°C)`;
                if (this.options.thermalMode) {
                    L.mat.color.copy(tempToColor(state.Tp, 20, 62));
                } else {
                    L.mat.color.copy(this.pvMat.color);
                }
            } else if (L.id === 'tanah') {
                L.mesh.scale.y = Math.min(2.6, Math.max(0.35, 0.65 + P.dz * 1.5));
                L.mat.color.copy(tempToColor(state.Tg, 15, 42));
                L.lbl.element.textContent = `5. Tanah ${state.Tg.toFixed(1)}°C (Δz=${P.dz}m)`;
            }
        });

        // --- Panah Konveksi & Konduksi ---
        this.flowGroup.visible = this.options.showFlows;
        this.lblConv.element.style.display = this.options.showFlows ? '' : 'none';
        this.lblCond.element.style.display = this.options.showFlows ? '' : 'none';
        const surfY = compTopY;
        const convS = Math.min(1.25, Math.abs(state.Qc) / 70);
        this.convArrows.forEach(a => {
            a.position.y = surfY;
            a.scale.set(1, Math.max(0.05, convS), 1);
            a.visible = convS > 0.04;
            a.rotation.x = state.Qc < 0 ? Math.PI : 0;
        });
        const condS = Math.min(1.25, Math.abs(state.Qk) / 70);
        this.condArrows.forEach(a => {
            a.position.y = 0.08;
            a.scale.set(1, Math.max(0.05, condS), 1);
            a.visible = condS > 0.04;
            a.rotation.x = state.Qk < 0 ? 0 : Math.PI;
        });

        // --- Subjek Uji Alas Kaki, Massa, Faktor Dinamis & Retakan ---
        const sgm = P.m * 9.81 * P.fd / (P.A * 1e-4) / 1e6;
        const ok = sgm <= P.sg;
        const stressRatio = sgm / P.sg;
        const ringColor = !ok ? 0xff3b3b : (stressRatio > 0.3 ? 0xf6b94a : 0x5fd68a);

        this.contactSpot.material.color.setHex(ringColor);
        this.stressRing.material.color.setHex(ringColor);
        this.shockWave.material.color.setHex(ringColor);
        this.crackWeb.visible = !ok;

        const areaScale = Math.max(0.24, Math.min(1.55, Math.sqrt(P.A / 150)));
        this.contactSpot.scale.setScalar(areaScale);

        const testPed = this.pedestrians.find(p => p.isTestSubject);
        if (testPed) {
            // Skala tubuh proporsional dengan Massa Orang (clamped aman untuk angka ekstrem)
            const massScaleW = Math.max(0.65, Math.min(1.9, 0.78 + ((P.m - 30) / 120) * 0.56));
            const massScaleH = Math.max(0.85, Math.min(1.25, 0.94 + ((P.m - 30) / 120) * 0.12));
            testPed.group.scale.set(massScaleW, massScaleH, massScaleW);
            testPed.speed = Math.max(0.2, Math.min(4.2, 0.48 * (0.7 + P.fd * 0.75)));

            const isStiletto = P.A < 5;
            const isBlockHeel = P.A >= 5 && P.A < 100;
            [testPed.lHeel, testPed.rHeel].forEach(h => {
                h.visible = isStiletto || isBlockHeel;
                h.scale.set(isStiletto ? 0.45 : 1.6, 1, isStiletto ? 0.45 : 1.5);
            });
            [testPed.lShoe, testPed.rShoe].forEach(sh => {
                sh.scale.set(isStiletto ? 0.72 : 1.05, 1, 1);
            });
        }

        // --- Labels & Digital Totem ---
        this.lblPanel.element.innerHTML = `PV: <b>${state.Tp.toFixed(1)}°C</b> · η=<b>${(state.eta * 100).toFixed(1)}%</b>`;
        this.lblConv.element.textContent = `Q_konv: ${state.Qc.toFixed(0)} W/m²`;
        this.lblConv.position.set(0.72, surfY + convS + 0.22, -1.15);
        this.lblCond.element.textContent = `Q_kond: ${state.Qk.toFixed(0)} W/m²`;
        this.lblCond.position.set(0.72, -0.22, -1.15);
        this.lblPower.element.innerHTML = `Output: <b>${state.Pw.toFixed(1)} W/m²</b>`;

        const shoeLabel = P.A >= 100 ? 'Sepatu Datar' : P.A >= 5 ? 'Hak Balok' : 'Stiletto';
        this.lblStress.element.innerHTML = `${shoeLabel} · σ=<b>${sgm.toFixed(2)} MPa</b> (${ok ? 'Aman' : 'Retak'})`;
        this.lblStress.element.style.borderColor = ok ? (stressRatio > 0.3 ? '#f6b94a' : '#5fd68a') : '#ff3b3b';

        this._drawTotemScreen(state, P);
    }

    // ================================================================
    // CONTINUOUS 60FPS ANIMATION (berjalan terus meski jam di-pause)
    // ================================================================

    tick(dt) {
        dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
        const now = performance.now() / 1000;
        const state = this._lastState;
        const P = this._lastP;

        // 1. Smooth Camera Fly-To
        if (this._camAnim) {
            this._camAnim.progress = Math.min(1, this._camAnim.progress + dt * 2.2);
            const ease = 1 - Math.pow(1 - this._camAnim.progress, 3);
            this.camera.position.lerp(this._camAnim.toPos, ease * 0.18 + 0.02);
            this.controls.target.lerp(this._camAnim.toTarget, ease * 0.18 + 0.02);
            if (this._camAnim.progress >= 1) this._camAnim = null;
        }

        // 2. Smooth Explode / Bedah Lapisan Cutaway
        const targetExplode = this.options.explodeCutaway ? 1 : 0;
        this._explodeT += (targetExplode - this._explodeT) * Math.min(1, dt * 7);
        this.cutGuides.visible = this._explodeT > 0.05;
        this.cutLayers.forEach(L => {
            const curY = L.baseY + (L.explodeY - L.baseY) * this._explodeT;
            L.mesh.position.y = curY;
            const showCutLbl = this.options.showLabels && this._explodeT > 0.25;
            L.lbl.visible = showCutLbl;
            L.lbl.element.style.display = showCutLbl ? '' : 'none';
        });

        // 2.5 Efek Pulse saat slider diubah + Lendutan Mikro ubin terinjak
        if (this._pulseAmt > 0.005) {
            this._pulseAmt = Math.max(0, this._pulseAmt - dt * 2.4);
            if (this.frameLedMat) {
                this.frameLedMat.emissive.lerp(this._pulseColor, this._pulseAmt * 0.75);
                this.frameLedMat.emissiveIntensity += this._pulseAmt * 1.4;
            }
        }

        const compScaleY = P ? Math.max(0.2, P.d / 10) : 1;
        const compTopY = 0.0975 + 0.02 * compScaleY;
        const testPed = this.pedestrians.find(p => p.isTestSubject);
        const sgm = P ? P.m * 9.81 * P.fd / (P.A * 1e-4) / 1e6 : 0;
        const stressRatio = P ? Math.min(2.0, sgm / P.sg) : 0;
        let underFootPress = 0;

        this.tileModules.forEach(tm => {
            const onTile = testPed
                && Math.abs(testPed.x - tm.x) < 0.5
                && Math.abs(testPed.z - tm.z) < 0.5;
            const targetPress = onTile ? Math.min(0.022, 0.004 + stressRatio * 0.012) : 0;
            tm.press += (targetPress - tm.press) * Math.min(1, dt * 14);
            tm.pv.position.y = 0.085 - tm.press;
            tm.comp.position.y = (0.0975 + 0.01 * compScaleY) - tm.press;
            if (onTile) underFootPress = Math.max(underFootPress, tm.press);
        });

        // 3. Awan bergerak pelan + Garis Angin Konveksi (mengikuti h konveksi)
        const isDay = P ? (P.t >= 6 && P.t <= 18) : true;
        const dayF = P && isDay ? Math.sin(Math.PI * (P.t - 6) / 12) : 0;
        this.clouds.forEach(c => {
            c.group.position.x += c.speed * dt;
            if (c.group.position.x > 24) c.group.position.x = -24;
            c.group.children.forEach(ch => { ch.material.opacity = isDay ? 0.35 + dayF * 0.25 : 0.08; });
        });

        if (this.windStreaks) {
            const hNorm = P ? P.hc / 50 : 0.5;
            const windSpeed = 0.4 + hNorm * 3.8;
            this.windStreaks.forEach(w => {
                w.mesh.visible = this.options.showFlows;
                w.x += windSpeed * dt;
                if (w.x > 1.7) w.x = -1.6;
                w.mesh.position.set(w.x, w.y + compTopY - 0.11 + Math.sin(now * 3 + w.phase) * 0.025, w.z);
                w.mesh.scale.x = 0.4 + hNorm * 1.1;
                w.mesh.material.opacity = 0.1 + hNorm * 0.45;
            });
        }

        // 4. Pejalan Kaki berjalan di trotoar + Efek Pijakan Dinamis
        this.pedestrians.forEach(p => {
            p.z += p.speed * p.dir * dt;
            if (p.z > p.maxZ) { p.z = p.maxZ; p.dir = -1; }
            if (p.z < p.minZ) { p.z = p.minZ; p.dir = 1; }
            const walkFreq = 5 * p.speed;
            const bounce = Math.abs(Math.sin(now * walkFreq));
            const baseFootY = p.isTestSubject ? (compTopY - 0.068 * p.group.scale.y - underFootPress) : 0.09;
            p.group.position.z = p.z;
            p.group.position.y = baseFootY + 0.012 * bounce;
            p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;

            const swing = Math.sin(now * walkFreq) * 0.45;
            p.lHip.rotation.x = swing;
            p.rHip.rotation.x = -swing;
            p.lArm.rotation.x = -swing * 0.7;
            p.rArm.rotation.x = swing * 0.7;

            if (p.isTestSubject) {
                const surfPosY = compTopY + 0.005 - underFootPress;
                this.stressGroup.position.set(p.x, surfPosY, p.z);

                const baseScale = P ? Math.max(0.32, Math.min(1.55, Math.sqrt(P.A / 150))) : 1;
                const fdScale = P ? (0.85 + P.fd * 0.22) : 1;
                const pulse = 1 + 0.16 * Math.sin(now * walkFreq * 2);
                this.stressRing.scale.setScalar(baseScale * fdScale * pulse);

                // Shockwave ripple meluas terus setiap langkah
                const waveT = (now * (0.9 + (P ? P.fd * 0.45 : 0.4))) % 1;
                this.shockWave.scale.setScalar(baseScale * (0.7 + waveT * 1.45 * fdScale));
                this.shockWave.material.opacity = (1 - waveT) * (0.45 + Math.min(0.45, stressRatio * 0.4));

                if (this.crackWeb.visible) {
                    const crScale = 0.85 + 0.25 * Math.sin(now * 10);
                    this.crackWeb.scale.setScalar(crScale);
                }
            }
        });

        // 5. Lalu lintas mobil & bus di jalan raya
        this.vehicles.forEach(v => {
            v.z += v.speed * v.dir * dt;
            if (v.z > 12)  v.z = -12;
            if (v.z < -12) v.z = 12;
            v.group.position.z = v.z;
        });

        // 6. Aliran Listrik (Elektron di kabel)
        if (this.options.showFlows && state) {
            const pNorm = Math.min(1, state.Pw / 180);
            const hasPower = state.Pw > 1;
            this.electronMeshes.forEach(em => {
                em.mesh.visible = hasPower;
                if (!hasPower) return;
                em.offset = (((em.offset + dt * (0.25 + pNorm * 0.85)) % 1) + 1) % 1;
                const u = Math.min(0.9999, Math.max(0, em.offset));
                const pos = em.onBench
                    ? this.benchCurve.getPointAt(u)
                    : this.cableCurve.getPointAt(u);
                em.mesh.position.copy(pos);
            });
        }

        // 7. Sun glow pulse
        this.sunGlow.scale.setScalar(1 + 0.08 * Math.sin(now * 2.5));

        this.controls.update();
    }

    render() {
        this.renderer.render(this.scene, this.camera);
        if (this.options.showLabels) {
            this.labelRenderer.render(this.scene, this.camera);
        }
    }

    _onResize() {
        const W = this.container.clientWidth || 640;
        const H = this.container.clientHeight || 540;
        this.camera.aspect = W / H;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(W, H);
        this.labelRenderer.setSize(W, H);
    }
}
