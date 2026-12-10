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

Simulator menghubungkan 4 domain fisika dalam satu alur waktu berkesinambungan selama 24 jam:

1. **Optik Material Komposit (Hukum Beer–Lambert)**

   $$
   \tau = e^{-\alpha \cdot d}, \qquad I_{\text{efektif}}(t) = I_{\text{matahari}}(t) \cdot \tau
   $$

   Menghitung atenuasi intensitas radiasi surya yang melewati lapisan pelindung komposit setebal $d$ dengan koefisien absorpsi $\alpha$.

2. **Termodinamika Permukaan & Interaksi Tanah**

   $$
   Q_{\text{absorpsi}}(t) = Q_{\text{konduksi}}(t) + Q_{\text{konveksi}}(t)
   $$

   Menentukan suhu operasional panel $T_{\text{panel}}(t)$ dari kesetimbangan kalor radiasi yang terserap ($\alpha_{\text{panel}} I_{\text{efektif}}$), pelepasan kalor konduksi ke tanah dangkal ($k/\Delta z$), dan konveksi ke udara atmosfer ($h_c$). Tersedia dua model batas tanah: **Sinus Terpotong** dan **Gelombang Teredam terhadap kedalaman $\Delta z$**.

3. **Konversi Fotovoltaik & Energi Harian**

   $$
   \eta_{\text{aktual}}(t) = \max\!\Bigl(0,\; \eta_0 \bigl[1 - \gamma\bigl(T_{\text{panel}}(t) - 25^\circ\text{C}\bigr)\bigr]\Bigr), \qquad E_{\text{harian}} = \int_0^{24} P(t)\,dt
   $$

   Menghitung degradasi efisiensi akibat kenaikan suhu serta mengintegrasikan daya listrik harian menggunakan **Aturan Trapesium**.

4. **Mekanika Beban Titik (*Point Load*)**

   $$
   \sigma = \frac{m \cdot g \cdot f_{\text{dinamis}}}{A_{\text{kontak}}} \le \sigma_{\text{izin}}
   $$

   Menguji ketahanan komposit terhadap tekanan pijakan pejalan kaki (Sepatu Datar $150\text{ cm}^2$, Hak Balok $10\text{ cm}^2$, dan Stiletto $1\text{ cm}^2$).

5. **Validasi & Uji Stabilitas Numerik**  
   Membandingkan solusi neraca kalor menggunakan **Metode Bisection** terhadap rumus tertutup ($\Sigma Q = 0$), memvalidasi integrasi **Trapesium vs Solusi Analitik**, serta menguji kondisi stabilitas skema **Euler Eksplisit** ($\Delta t < \Delta t_{\text{krit}} = \frac{2C}{U + h_c}$) terhadap **Euler Implisit** yang stabil tanpa syarat.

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
    1. Profil Suhu ($^\circ\text{C}$), Efek Komposit, & Efisiensi Panel ($\%$)
    2. Daya Listrik Keluaran per $\text{m}^2$ ($\text{W/m}^2$)
    3. Energi Harian vs Tebal Komposit ($\text{mm} \rightarrow \text{Wh/m}^2$)
    4. Validasi Kekekalan Energi: $Q_{\text{serap}}$ vs $Q_{\text{konduksi}} + Q_{\text{konveksi}}$ + tabel galat Bisection & Trapesium
    5. Uji Stabilitas Euler Eksplisit: Suhu Panel untuk beberapa variasi $\Delta t$ vs Referensi Euler Implisit + tabel kestabilan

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
   - Pilih tombol **`Stiletto (1 cm²)`** pada *Alas Kaki Cepat* dan pindah ke kamera **`Uji Pijakan`** untuk melihat lonjakan tegangan tekan ($\sigma$) pada bidang kontak sempit.
   - Masuk ke kategori **`Euler Δt`**, naikkan nilai **`Δt Kasar`** melebihi nilai batas kritis ($\Delta t_{\text{krit}}$), lalu gulir ke grafik ke-5 (**Uji Stabilitas Numerik**) untuk mengamati osilasi divergen skema Euler Eksplisit dibandingkan kestabilan Euler Implisit.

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
