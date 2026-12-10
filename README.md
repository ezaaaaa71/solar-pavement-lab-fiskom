# Solar Pavement Lab — Simulator Multi-Fisika Interaktif 3D

Website simulasi interaktif 3D berbasis web untuk memodelkan kinerja optik, termal geofisika, konversi fotovoltaik, ketahanan mekanik beban titik, serta validasi stabilitas numerik pada infrastruktur trotoar surya (*Solar Pavement*) pejalan kaki.

> **Demo Online (GitHub Pages):**  
> [https://ezaaaaa71.github.io/solar-pavement-lab-fiskom/](https://ezaaaaa71.github.io/solar-pavement-lab-fiskom/)

---

## Identitas Proyek & Tim Pengembang

Proyek ini disusun untuk memenuhi tugas akhir mata kuliah **Fisika Komputasi** pada **Program Studi Fisika, Fakultas Pendidikan Matematika dan Ilmu Pengetahuan Alam (FPMIPA), Universitas Pendidikan Indonesia (UPI)** tahun 2026.

- **Judul Penelitian:** Pemodelan Kinerja dan Efisiensi *Solar Pavement* untuk Infrastruktur Pejalan Kaki Berbasis Material Komposit dan Interaksi Termal Geofisika
- **Kelas / Kelompok:** Fisika 5C — Kelompok 5
- **Dosen Pengampu 1:** Prof. Lilik Hasanah, S.Si., M.Si.
- **Dosen Pengampu 2:** Mohammad Dharul Asmawan, M.Si.

| NIM | Nama Anggota | Peran & Kontribusi |
| :--- | :--- | :--- |
| `2409492` | **Kamila Mecca Dewi** | Perumusan persamaan fisika multi-domain dan landasan teori proyek |
| `2407119` | **Muhammad Al-Fatih** | Penyusunan dokumentasi laporan, pengolahan output komputasi, dan analisis |
| `2406384` | **Nurul Octaviani** | Perumusan persamaan fisika dan penyusunan diagram alir (*flowchart*) komputasi |
| `2404173` | **Reza Muhamad Ilham** | Implementasi kode program, pengujian stabilitas numerik, dan simulasi interaktif 3D |

---

## Gambaran Sistem & Model Multi-Fisika

Simulator menghubungkan domain optik, termal, fotovoltaik, mekanik, dan validasi numerik dalam satu alur waktu berkesinambungan selama 24 jam:

| Domain Fisika | Persamaan Utama | Penjelasan Singkat |
| :--- | :--- | :--- |
| **1. Optik (Beer–Lambert)** | **τ = e<sup>−α·d</sup>**<br>**I<sub>efektif</sub>(t) = I<sub>matahari</sub>(t) · τ** | Menghitung atenuasi intensitas radiasi surya melewati komposit setebal *d* dengan koefisien absorpsi *α*. |
| **2. Termodinamika & Tanah** | **Q<sub>absorpsi</sub>(t) = Q<sub>konduksi</sub>(t) + Q<sub>konveksi</sub>(t)** | Kesetimbangan kalor radiasi panel (**α<sub>panel</sub> · I<sub>efektif</sub>**), konduksi ke tanah (**k/Δz**), dan konveksi udara (**h<sub>c</sub>**) dengan dua model batas tanah: **Sinus Terpotong** dan **Gelombang Teredam terhadap kedalaman Δz**. |
| **3. Fotovoltaik & Energi** | **η<sub>aktual</sub>(t) = max(0, η<sub>0</sub> [1 − γ(T<sub>panel</sub> − 25 °C)])**<br>**E<sub>harian</sub> = ∫<sub>0</sub><sup>24</sup> P(t) dt** | Menghitung penurunan efisiensi sel surya akibat kenaikan suhu panel serta mengintegrasikan daya harian dengan **Aturan Trapesium**. |
| **4. Mekanika (*Point Load*)** | **σ = (m · g · f<sub>dinamis</sub>) / A<sub>kontak</sub> ≤ σ<sub>izin</sub>** | Menguji ketahanan struktur komposit terhadap tekanan pijakan pejalan kaki (Sepatu Datar **150 cm²**, Hak Balok **10 cm²**, dan Stiletto **1 cm²**). |
| **5. Validasi & Stabilitas** | **ΣQ = 0** *(Bisection)*<br>**Δt < Δt<sub>krit</sub> = 2C / (U + h<sub>c</sub>)** *(Euler)* | Membandingkan neraca kalor metode **Bisection** vs tertutup, integrasi **Trapesium vs Analitik**, serta uji kestabilan **Euler Eksplisit** terhadap **Euler Implisit** yang stabil tanpa syarat. |

---

## Fitur Utama Website

Aplikasi terbagi menjadi **3 tab utama** pada bilah navigasi atas:

### 1. Tab `Simulasi 3D`
- **Kanvas 3D Interaktif (Three.js):** Lingkungan perkotaan lengkap dengan trotoar surya, jalan raya & kendaraan, pejalan kaki beranimasi, gardu inverter/baterai, serta lampu jalan.
  - **4 Preset Kamera Cepat:** `Kota`, `Bedah Lapisan`, `Uji Pijakan`, dan `Aliran Energi`.
  - **Mode Visualisasi:** Toggle `Label 3D`, `Explode Lapisan` (membedah 5 susunan lapisan: Komposit Pelindung, Panel Surya PV, Perekat Enkapsulan, Fondasi Beton, dan Tanah), `Mode Thermal` (peta warna suhu & panas), serta `Aliran Kalor & Listrik`.
  - **Inspeksi Objek 3D:** Klik langsung komponen di kanvas (panel surya, komposit, penampang lapisan, tanah, pejalan kaki, baterai, lampu) untuk melihat penjelasan fisis serta nilai variabel secara *live*.
  - **Kontrol Waktu Real-Time:** Tombol `Putar`/`Jeda` dan pilihan kecepatan (`1x`, `2x`, `5x`) dari pukul `00:00` hingga `24:00`.
- **Panel Variabel Bebas (Sidebar Kanan):**
  - 20 parameter yang dapat disesuaikan secara langsung menggunakan *input* angka custom maupun tombol `+` / `-` (`Shift + Klik` untuk kelipatan `5x`), lengkap dengan filter kategori (`Semua`, `Lingkungan`, `Komposit`, `PV & Kalor`, `Pijakan`, `Euler Δt`), preset cepat alas kaki, dan tombol `Reset`.
- **Dashboard Output & 5 Grafik Inti Real-Time:**
  - **4 Kartu Hero KPI *Live*** langsung di bawah kanvas 3D, diikuti rincian parameter termal & bilah distribusi energi harian.
  - **5 Grafik Interaktif** dengan *hover crosshair tooltip* dan transisi animasi halus:
    1. Profil Suhu (°C), Efek Komposit, & Efisiensi Panel (%)
    2. Daya Listrik Keluaran per m² (W/m²)
    3. Energi Harian vs Tebal Komposit (mm → Wh/m²)
    4. Validasi Kekekalan Energi: Q<sub>serap</sub> vs Q<sub>konduksi</sub> + Q<sub>konveksi</sub> + tabel galat Bisection & Trapesium
    5. Uji Stabilitas Euler Eksplisit: Suhu Panel untuk beberapa variasi Δt vs Referensi Euler Implisit + tabel kestabilan

### 2. Tab `Materi & Persamaan`
Halaman referensi edukatif terstruktur (dirender rapi dengan **KaTeX**) yang memuat teori multi-fisika, persamaan lengkap, tabel komparasi mekanik, potongan algoritma eliminasi Gauss / LU / Gauss-Seidel / Runge-Kutta, serta kuis pemahaman interaktif.

### 3. Tab `Laporan & Tim`
Berisi identitas laporan proyek, rumusan masalah, kebaruan (*novelty*), diagram alir (*flowchart*) komputasi, daftar pustaka ilmiah, dan kredit aset 3D.

---

## Panduan Penggunaan Simulator

1. **Navigasi Kamera 3D:**
   - **Putar kamera:** Klik kiri + geser (*drag*) pada kanvas 3D.
   - **Perbesar / Perkecil (*Zoom*):** Gulir roda *mouse* (*scroll*).
   - **Geser posisi kamera (*Pan*):** Klik kanan + geser.
   - **Inspeksi fisis:** Klik salah satu objek di dalam simulasi (seperti ubin PV, pejalan kaki, gardu daya, atau lapisan tanah).
2. **Eksperimen Variabel Bebas (Panel Kanan):**
   - Ubah **Tebal `d`** atau **`α Optik`** pada kategori *Komposit* sambil menekan kamera **`Bedah Lapisan`** + **`Explode Lapisan`** untuk mengamati pengaruh ketebalan komposit terhadap transmitansi cahaya, suhu panel, dan energi harian.
   - Pilih tombol **`Stiletto (1 cm²)`** pada *Alas Kaki Cepat* dan pindah ke kamera **`Uji Pijakan`** untuk melihat lonjakan tegangan tekan (`σ`) pada bidang kontak sempit.
   - Masuk ke kategori **`Euler Δt`**, naikkan nilai **`Δt Kasar`** melebihi nilai batas kritis (`Δt_krit`), lalu gulir ke grafik ke-5 (**Uji Stabilitas Numerik**) untuk mengamati osilasi divergen skema Euler Eksplisit dibandingkan kestabilan Euler Implisit.

---

## Cara Menjalankan Secara Lokal

> **Penting:** Proyek ini menggunakan JavaScript ES Modules (`type="module"`) serta memuat model 3D berformat `.glb` secara asinkron. Membuka `index.html` secara langsung melalui protokol `file://` akan diblokir oleh kebijakan CORS *browser*. Jalankan melalui server HTTP lokal (*localhost*).

### Opsi 1 — Menggunakan Python (Paling Cepat)
1. *Clone* atau unduh repositori ini:
   ```bash
   git clone https://github.com/ezaaaaa71/solar-pavement-lab-fiskom.git
   cd solar-pavement-lab-fiskom
   ```
2. Jalankan HTTP server lokal pada port `8000`:
   ```bash
   python -m http.server 8000
   ```
3. Buka *browser* dan kunjungi:
   ```
   http://localhost:8000
   ```

### Opsi 2 — Menggunakan VS Code (*Live Server*)
1. Buka folder `solar-pavement-lab-fiskom` di **Visual Studio Code**.
2. Pastikan ekstensi **Live Server** (Ritwick Dey) sudah terpasang.
3. Klik kanan pada file `index.html`, lalu pilih **Open with Live Server**.

---

## Struktur Direktori Proyek

```text
solar-pavement-lab-fiskom/
├── index.html          # Struktur antarmuka utama (3 Tab & importmap Three.js / KaTeX)
├── README.md           # Dokumentasi proyek dan panduan penggunaan
├── css/
│   └── style.css       # Gaya tata letak responsif (desktop & mobile)
├── js/
│   ├── main.js         # Entry point, manajemen tab, kontrol variabel, KPI, dan loop animasi
│   ├── physics.js      # Mesin perhitungan fisika (Beer-Lambert, Bisection, Trapesium, Euler)
│   ├── scene3d.js      # Render adegan 3D kota, trotoar surya, animasi, & raycasting Three.js
│   ├── charts.js       # Render 5 grafik 2D interaktif & tooltip real-time
│   └── materials.js    # Konten materi teori KaTeX, kuis, laporan proyek, flowchart, & tim
└── assets/
    └── models/         # Aset model 3D low-poly (.glb) untuk lingkungan simulasi kota
```

---

## Pustaka & Kredit Aset

- **Three.js (`v0.160.0`):** Render grafis 3D WebGL, *OrbitControls*, *CSS2DRenderer*, dan *GLTFLoader*.
- **KaTeX (`v0.16.11`):** Render persamaan matematika pada tab *Materi & Persamaan* serta *Laporan & Tim*.
- **Poly Pizza ([poly.pizza](https://poly.pizza)):** Aset model 3D `.glb` lingkungan kota, kendaraan, pejalan kaki beranimasi, vegetasi, dan perlengkapan jalan di bawah lisensi **CC-BY / CC0** oleh para kreator termasuk **Quaternius**, **J-Toastie**, dan **Nick Slough**.
