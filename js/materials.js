// ============================================================
// materials.js — Konten Tab "Materi & Persamaan" & "Laporan & Tim"
// Sumber: Laporan Proyek & Tugas 3–10 Kelompok 5 (Fisika 5C UPI)
// ============================================================

export function renderMateriTab(container) {
    container.innerHTML = `
    <div class="edu-layout">
        <aside class="edu-toc" aria-label="Daftar Isi Materi">
            <div class="toc-title">Daftar Isi Materi</div>
            <nav class="toc-links">
                <a href="#sec-intro">1. Konsep Multi-Fisika</a>
                <a href="#sec-optik">2. Optik (Beer-Lambert)</a>
                <a href="#sec-termal">3. Keseimbangan Kalor &amp; Tanah</a>
                <a href="#sec-pv">4. Fotovoltaik &amp; Energi Harian</a>
                <a href="#sec-mekanik">5. Mekanika Beban Titik</a>
                <a href="#sec-aljabar">6. Aljabar Linier &amp; Gauss</a>
                <a href="#sec-lu-gs">7. Dekomposisi LU &amp; Gauss-Seidel</a>
                <a href="#sec-numerik">8. Validasi &amp; Stabilitas Euler</a>
                <a href="#sec-komparasi">9. Perbandingan Algoritma</a>
                <a href="#sec-kuis">10. Uji Pemahaman</a>
            </nav>
        </aside>

        <article class="edu-body">
            <header class="edu-header">
                <span class="edu-kicker">Landasan Teori &amp; Metode Numerik</span>
                <h2>Pemodelan Multi-Fisika Solar Pavement Pejalan Kaki</h2>
                <p>
                    Halaman ini merangkum seluruh persamaan fisika, penurunan model termal-optik-mekanik,
                    serta fondasi algoritma numerik yang mendasari prototipe simulator pada tab Simulasi 3D.
                </p>
            </header>

            <!-- 1. KONSEP MULTI-FISIKA -->
            <section id="sec-intro" class="edu-sec">
                <h3>1. Konsep Dasar &amp; Pendekatan Multi-Fisika</h3>
                <p>
                    <em>Solar pavement</em> (trotoar surya) menanamkan modul sel surya fotovoltaik (PV) di bawah permukaan
                    pijakan publik. Berbeda dengan jalan raya niaga yang menanggung beban kendaraan berat, implementasi pada
                    kawasan pejalan kaki (trotoar, taman, area kampus) memiliki beban dinamis total lebih kecil, namun rentan
                    terhadap <strong>tekanan titik (<em>point load</em>)</strong> dari alas kaki berluas kontak sempit dan
                    <strong>degradasi termal</strong> akibat terperangkapnya panas di bawah lapisan pelindung.
                </p>
                <div class="edu-grid-3">
                    <div class="edu-box">
                        <span class="edu-tag">Domain I</span>
                        <h4>Optik &amp; Mekanik Komposit</h4>
                        <p>Lapisan polimer/epoksi berpenguat serat meneruskan cahaya tampak sekaligus berfungsi sebagai pelindung benturan dan penahan panas inframerah (<em>passive thermal blocking</em>).</p>
                    </div>
                    <div class="edu-box">
                        <span class="edu-tag">Domain II</span>
                        <h4>Termodinamika Geofisika</h4>
                        <p>Berbeda dari <em>Floating PV</em> (pendinginan air) atau <em>BIPV</em> (sirkulasi udara selubung gedung), trotoar surya mengandalkan lapisan tanah dangkal sebagai <em>heat sink</em> konduksi.</p>
                    </div>
                    <div class="edu-box">
                        <span class="edu-tag">Domain III</span>
                        <h4>Konversi Fotovoltaik</h4>
                        <p>Kenaikan suhu operasional panel di atas suhu standar laboratorium ($T_{\\text{ref}} = 25^\\circ\\text{C}$) menurunkan efisiensi konversi sel surya secara linear.</p>
                    </div>
                </div>
            </section>

            <!-- 2. OPTIK -->
            <section id="sec-optik" class="edu-sec">
                <h3>2. Optik Material Komposit (Hukum Beer-Lambert)</h3>
                <p>
                    Ketika radiasi matahari $I_{\\text{matahari}}(t)$ mengenai permukaan trotoar surya, sebagian intensitas cahaya
                    mengalami atenuasi eksponensial saat melewati lapisan komposit dengan ketebalan $d$ dan koefisien absorpsi optik $\\alpha$.
                </p>
                <div class="eq-card">
                    <div class="eq-label">Transmitansi Optik &amp; Radiasi Efektif</div>
                    <div class="eq-math">$$\\tau = e^{-\\alpha \\cdot d}, \\qquad I_{\\text{efektif}}(t) = I_{\\text{matahari}}(t) \\cdot \\tau$$</div>
                    <div class="eq-vars">
                        <span><b>$\\tau$</b> : transmitansi optik komposit (tanpa satuan, $0 < \\tau \\le 1$)</span>
                        <span><b>$\\alpha$</b> : koefisien absorpsi optik komposit ($\\text{m}^{-1}$)</span>
                        <span><b>$d$</b> : ketebalan lapisan pelindung komposit ($\\text{m}$, pada slider $1\\text{–}30\\text{ mm}$)</span>
                        <span><b>$I_{\\text{matahari}}(t)$</b> : radiasi surya insiden pada jam $t$ ($\\text{W/m}^2$)</span>
                    </div>
                </div>
                <p class="edu-note">
                    <strong>Trade-off Optik–Mekanik:</strong> Semakin tebal $d$, struktur komposit lebih kuat dan efek peredaman panas meningkat,
                    tetapi nilai $\\tau$ menurun sehingga rugi daya optik (<em>optical loss</em>) semakin besar. Pada simulator,
                    radiasi matahari harian dimodelkan sebagai gelombang sinus siang hari:
                    $I_{\\text{matahari}}(t) = \\max\\bigl(0,\\; I_{\\text{maks}} \\sin\\tfrac{\\pi(t-6)}{12}\\bigr)$ untuk $t \\in [6, 18]$ jam.
                </p>
            </section>

            <!-- 3. TERMAL -->
            <section id="sec-termal" class="edu-sec">
                <h3>3. Termodinamika Permukaan &amp; Interaksi Termal Tanah</h3>
                <p>
                    Pada kondisi tunak semu (<em>quasi-steady state</em>), kesetimbangan neraca energi kalor pada modul PV
                    menyatakan bahwa total fluks kalor yang diserap panel seimbang dengan laju pelepasan kalor konduksi ke tanah
                    dasar (Hukum Fourier) dan konveksi ke udara atmosfer (Hukum Pendinginan Newton):
                </p>
                <div class="eq-card">
                    <div class="eq-label">Keseimbangan Kalor &amp; Komponen Fluks Panas</div>
                    <div class="eq-math">$$\\sum Q = 0 \\implies Q_{\\text{absorpsi}}(t) = Q_{\\text{konduksi}}(t) + Q_{\\text{konveksi}}(t)$$</div>
                    <div class="eq-math">$$\\begin{aligned}
                        Q_{\\text{absorpsi}}(t) &= I_{\\text{efektif}}(t) \\cdot A \\cdot \\alpha_{\\text{panel}} \\\\
                        Q_{\\text{konduksi}}(t) &= \\frac{k \\cdot A}{\\Delta z}\\bigl(T_{\\text{panel}}(t) - T_{\\text{tanah}}(t)\\bigr) \\\\
                        Q_{\\text{konveksi}}(t) &= h_c \\cdot A\\bigl(T_{\\text{panel}}(t) - T_{\\text{udara}}(t)\\bigr)
                    \\end{aligned}$$</div>
                </div>

                <p>
                    Menyusun kembali persamaan neraca fluks kalor menghasilkan persamaan aljabar linear tertutup untuk suhu operasional panel $T_{\\text{panel}}(t)$:
                </p>
                <div class="eq-card">
                    <div class="eq-label">Suhu Operasional Panel (Solusi Tunak Semu)</div>
                    <div class="eq-math">$$T_{\\text{panel}}(t) = \\frac{\\alpha_{\\text{panel}} I_{\\text{efektif}}(t) + \\dfrac{k}{\\Delta z} T_{\\text{tanah}}(t) + h_c T_{\\text{udara}}(t)}{\\dfrac{k}{\\Delta z} + h_c}$$</div>
                    <div class="eq-math">$$T_{\\text{panel}}(t) = T_{\\text{udara}}(t) + \\frac{Q_{\\text{absorpsi}}(t) - Q_{\\text{konduksi}}(t)}{h_c \\cdot A}$$</div>
                    <div class="eq-vars">
                        <span><b>$\\alpha_{\\text{panel}}$</b> : absorptivitas permukaan sel PV ($0{,}5\\text{–}1{,}0$)</span>
                        <span><b>$k$</b> : konduktivitas termal komposit ($\\text{W/m}\\cdot\\text{K}$)</span>
                        <span><b>$\\Delta z$</b> : kedalaman efektif tanah ($\\text{m}$)</span>
                        <span><b>$h_c$</b> : koefisien konveksi udara ambien ($\\text{W/m}^2\\cdot\\text{K}$)</span>
                    </div>
                </div>

                <p>Simulator menyediakan dua model suhu tanah batas bawah:</p>
                <div class="eq-card">
                    <div class="eq-label">Model Suhu Tanah &amp; Udara Harian</div>
                    <div class="eq-math">$$T_{\\text{tanah,0}}(t) = T_{\\min} + (T_{\\text{maks}} - T_{\\min})\\max\\!\\left(0, \\sin\\frac{\\pi(t-7)}{14}\\right)$$</div>
                    <div class="eq-math">$$T_{\\text{tanah,1}}(\\Delta z, t) = \\frac{T_{\\min}+T_{\\text{maks}}}{2} + \\frac{T_{\\text{maks}}-T_{\\min}}{2} e^{-\\Delta z / D_d} \\cos\\!\\left(\\omega(t-14) - \\frac{\\Delta z}{D_d}\\right)$$</div>
                    <div class="eq-vars">
                        <span><b>$D_d$</b> : kedalaman redaman termal harian, $D_d = \\sqrt{2\\alpha_t / \\omega_s}$</span>
                        <span><b>$\\omega$</b> : frekuensi sudut harian ($2\\pi / 24\\text{ rad/jam}$)</span>
                    </div>
                </div>
            </section>

            <!-- 4. PV & ENERGI -->
            <section id="sec-pv" class="edu-sec">
                <h3>4. Fisika Fotovoltaik, Daya Sesaat &amp; Energi Harian</h3>
                <p>
                    Efisiensi konversi sel surya berkurang ketika suhu panel $T_{\\text{panel}}(t)$ melebihi suhu acuan uji standar
                    $T_{\\text{ref}} = 25^\\circ\\text{C}$. Daya listrik keluaran per satuan luas kemudian diintegrasikan selama 24 jam
                    menggunakan aturan trapesium untuk memperoleh total energi harian.
                </p>
                <div class="eq-card">
                    <div class="eq-label">Degradasi Efisiensi, Daya Sesaat &amp; Energi Harian</div>
                    <div class="eq-math">$$\\eta_{\\text{aktual}}(t) = \\max\\!\\Bigl(0,\\; \\eta_0 \\cdot \\bigl[1 - \\gamma\\bigl(T_{\\text{panel}}(t) - T_{\\text{ref}}\\bigr)\\bigr]\\Bigr)$$</div>
                    <div class="eq-math">$$P(t) = I_{\\text{efektif}}(t) \\cdot \\eta_{\\text{aktual}}(t), \\qquad E_{\\text{harian}} = \\int_{0}^{24} P(t)\\,dt \\approx \\Delta t\\left[\\frac{P(t_0)+P(t_N)}{2} + \\sum_{i=1}^{N-1} P(t_i)\\right]$$</div>
                    <div class="eq-vars">
                        <span><b>$\\eta_0$</b> : efisiensi standar panel pada kondisi STC ($25^\\circ\\text{C}$, $1000\\text{ W/m}^2$)</span>
                        <span><b>$\\gamma$</b> : koefisien degradasi suhu ($\\approx 0{,}4\\% / ^\\circ\\text{C}$ untuk silikon kristalin)</span>
                        <span><b>$E_{\\text{harian}}$</b> : energi listrik harian per meter persegi ($\\text{Wh/m}^2\\text{/hari}$)</span>
                    </div>
                </div>
            </section>

            <!-- 5. MEKANIKA -->
            <section id="sec-mekanik" class="edu-sec">
                <h3>5. Verifikasi Ketahanan Mekanik Beban Titik (Point Load)</h3>
                <p>
                    Pada trotoar pejalan kaki, gaya berat manusia terpusat pada luas bidang kontak alas kaki $A_{\\text{kontak}}$
                    dan diperkuat oleh faktor dinamis $f_{\\text{dinamis}}$ saat melangkah atau berlari. Struktur komposit dinyatakan
                    aman apabila tegangan tekan aktual tidak melampaui tegangan tekan izin material ($\\sigma_{\\text{izin}}$).
                </p>
                <div class="eq-card">
                    <div class="eq-label">Tegangan Tekan &amp; Kriteria Keamanan Struktural</div>
                    <div class="eq-math">$$\\sigma = \\frac{F_{\\text{pijakan}}}{A_{\\text{kontak}}} = \\frac{m \\cdot g \\cdot f_{\\text{dinamis}}}{A_{\\text{kontak}}}, \\qquad \\sigma \\le \\sigma_{\\text{izin}}$$</div>
                </div>
                <table class="edu-table">
                    <thead>
                        <tr><th>Profil Alas Kaki</th><th>Luas Kontak $A_{\\text{kontak}}$</th><th>Tegangan $\\sigma$ ($m=70\\text{ kg}, f_d=1$)</th><th>Karakteristik Beban</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>Sepatu Datar (Sneakers)</td><td>$150\\text{ cm}^2$ ($1{,}5\\times 10^{-2}\\text{ m}^2$)</td><td>$0{,}046\\text{ MPa}$</td><td>Beban tersebar merata, risiko retak sangat rendah</td></tr>
                        <tr><td>Hak Balok (Block Heel)</td><td>$10\\text{ cm}^2$ ($1{,}0\\times 10^{-3}\\text{ m}^2$)</td><td>$0{,}687\\text{ MPa}$</td><td>Konsentrasi tegangan sedang pada area tumit</td></tr>
                        <tr><td>Stiletto</td><td>$1\\text{ cm}^2$ ($1{,}0\\times 10^{-4}\\text{ m}^2$)</td><td>$6{,}867\\text{ MPa}$</td><td>Tekanan titik ekstrem ($150\\times$ lipat sepatu datar)</td></tr>
                    </tbody>
                </table>
            </section>

            <!-- 6. ALJABAR LINIER & GAUSS -->
            <section id="sec-aljabar" class="edu-sec">
                <h3>6. Fondasi Aljabar Linier: Eliminasi Gauss &amp; Partial Pivoting</h3>
                <p>
                    Dalam pemodelan fisika komputasi—baik pada sistem gaya mekanik multi-benda maupun diskritisasi perpindahan panas
                    pada banyak simpul kedalaman—persoalan sering dirumuskan sebagai sistem persamaan aljabar linier $[A]\\{X\\} = \\{B\\}$.
                    Metode <strong>Eliminasi Gauss dengan Scaled Partial Pivoting</strong> menyelesaikan sistem melalui tiga tahap:
                </p>
                <ol class="edu-list">
                    <li><strong>Pembentukan Matriks Teraugmentasi $[A|B]$ &amp; Vektor Skala $s_i$:</strong> Mencatat elemen absolut terbesar di tiap baris, $s_i = \\max_j |a_{ij}|$, agar perbandingan pivot adil.</li>
                    <li><strong>Partial Pivoting &amp; Eliminasi Maju:</strong> Memilih baris $p \\ge k$ dengan rasio $|a_{pk}/s_p|$ terbesar, menukar baris jika $p \\ne k$, lalu mengenolkan elemen di bawah diagonal dengan faktor pengali $f_{ik} = a_{ik}/a_{kk}$.</li>
                    <li><strong>Substitusi Mundur (<em>Back Substitution</em>):</strong> Menghitung solusi dari baris terbawah ke baris teratas:</li>
                </ol>
                <div class="eq-card">
                    <div class="eq-label">Rumus Substitusi Mundur Eliminasi Gauss</div>
                    <div class="eq-math">$$x_n = \\frac{b_n}{a_{nn}}, \\qquad x_i = \\frac{b_i - \\displaystyle\\sum_{j=i+1}^{n} a_{ij} x_j}{a_{ii}} \\quad (i = n-1, \\dots, 1)$$</div>
                </div>

                <details class="edu-details">
                    <summary>Implementasi Python &amp; Studi Kasus Tugas 3 (Example 9.3, Penerjun Payung, Truk Derek)</summary>
                    <div class="edu-details-body">
                        <p>Pada sistem 3 kendaraan (Truk Derek $2000\\text{ kg}$ + Mobil A $1000\\text{ kg}$ + Mobil B $1000\\text{ kg}$) dari Hukum II Newton $\\sum F = ma$, diperoleh sistem $[A]\\{X\\} = \\{B\\}$ untuk $[a,\\, T,\\, R]^T$ dengan hasil $a = 3{,}25\\text{ m/s}^2$, $T = 7500\\text{ N}$, dan $R = 3750\\text{ N}$.</p>
<pre class="code-block"><code># Tahap Eliminasi Maju &amp; Substitusi Mundur (Tugas 3 Kelompok 5)
for k in range(n - 1):
    for i in range(k + 1, n):
        faktor = A[i][k] / A[k][k]
        for j in range(k, n):
            A[i][j] -= faktor * A[k][j]
        b[i] -= faktor * b[k]

x = [0.0] * n
x[n - 1] = b[n - 1] / A[n - 1][n - 1]
for i in range(n - 2, -1, -1):
    sigma = sum(A[i][j] * x[j] for j in range(i + 1, n))
    x[i] = (b[i] - sigma) / A[i][i]</code></pre>
                    </div>
                </details>
            </section>

            <!-- 7. DEKOMPOSISI LU, NORMA & GAUSS-SEIDEL -->
            <section id="sec-lu-gs" class="edu-sec">
                <h3>7. Dekomposisi LU, Angka Kondisi &amp; Metode Gauss-Seidel</h3>
                <p>
                    Bila matriks koefisien $[A]$ tetap namun vektor stimulus $\\{B\\}$ berubah-ubah (misalnya variasi fluks cuaca pada banyak skenario),
                    <strong>Dekomposisi LU</strong> memfaktorkan $[A]$ menjadi matriks segitiga bawah $[L]$ dan segitiga atas $[U]$ cukup sekali saja:
                </p>
                <div class="eq-card">
                    <div class="eq-label">Faktorisasi LU, Inversi Matriks &amp; Stimulus-Respon</div>
                    <div class="eq-math">$$[A] = [L][U], \\qquad [L]\\{D\\} = \\{B\\} \\;\\text{(Substitusi Maju)} \\;\\longrightarrow\\; [U]\\{X\\} = \\{D\\} \\;\\text{(Substitusi Mundur)}$$</div>
                    <div class="eq-math">$$\\text{Beban komputasi: Dekomposisi } \\approx \\frac{n^3}{3} + O(n^2)\\text{ flops}, \\quad \\text{Substitusi } \\approx n^2\\text{ flops}$$</div>
                    <div class="eq-math">$$\\{X\\} = [A]^{-1}\\{B\\} \\implies \\Delta x_i = a_{ij}^{-1}\\,\\Delta b_j \\quad (\\text{Prinsip Superposisi &amp; Proporsionalitas})$$</div>
                </div>

                <div class="edu-grid-2">
                    <div class="eq-card">
                        <div class="eq-label">Variasi Dekomposisi Khusus</div>
                        <ul class="edu-mini-list">
                            <li><strong>Doolittle:</strong> Elemen diagonal $[L]$ bernilai $l_{ii} = 1$.</li>
                            <li><strong>Crout:</strong> Elemen diagonal $[U]$ bernilai $u_{ii} = 1$, mendukung penyimpanan <em>in-place</em> di dalam memori $[A]$.</li>
                            <li><strong>Cholesky:</strong> Untuk matriks simetris positif definit, $[A] = [L][L]^T$; hemat memori dan waktu komputasi hingga $50\\%$ tanpa perlu pivoting.</li>
                            <li><strong>Matriks Pita &amp; Thomas (TDMA):</strong> Lebar pita $\\text{BW} = 2\\,\\text{HBW} + 1$; sistem tridiagonal ($\\text{BW} = 3$) diselesaikan efisien dalam $O(n)$ operasi.</li>
                        </ul>
                    </div>

                    <div class="eq-card">
                        <div class="eq-label">Norma, Angka Kondisi &amp; Penghalusan Iteratif</div>
                        <div class="eq-math">$$\\|x\\|_2 = \\sqrt{\\sum_{i=1}^n x_i^2}, \\qquad \\|x\\|_\\infty = \\max_i |x_i|$$</div>
                        <div class="eq-math">$$\\|A\\|_F = \\sqrt{\\sum_{i,j} a_{ij}^2}, \\qquad \\|A\\|_\\infty = \\max_i \\sum_{j=1}^n |a_{ij}|$$</div>
                        <div class="eq-math">$$\\text{Cond}[A] = \\|A\\|\\cdot\\|A^{-1}\\| \\ge 1, \\qquad \\frac{\\|\\Delta X\\|}{\\|X\\|} \\le \\text{Cond}[A]\\frac{\\|\\Delta A\\|}{\\|A\\|}$$</div>
                        <p class="edu-mini-note">Untuk sistem <em>ill-conditioned</em>, gunakan <strong>Iterative Refinement</strong>: hitung residual $\{E\}=\{B\}-[A]\{\\tilde{X}\}$ dalam presisi ganda, selesaikan $[A]\\{\\Delta X\\}=\\{E\\}$, lalu perbarui $\\{X\\}=\\{\\tilde{X}\\}+\\{\\Delta X\\}$.</p>
                    </div>
                </div>

                <div class="eq-card">
                    <div class="eq-label">Metode Iteratif Gauss-Seidel &amp; Relaksasi ($\\lambda$)</div>
                    <p>Untuk matriks besar dan jarang (<em>sparse</em>) seperti diskritisasi PDE 2D/3D, metode Gauss-Seidel memperbarui variabel langsung di dalam satu iterasi. Konvergensi terjamin bila matriks dominan secara diagonal ($|a_{ii}| > \\sum_{j\\ne i}|a_{ij}|$):</p>
                    <div class="eq-math">$$x_i^{\\text{baru}} = \\frac{b_i - \\displaystyle\\sum_{j \\ne i} a_{ij} x_j}{a_{ii}}, \\qquad x_i = \\lambda\\, x_i^{\\text{baru}} + (1 - \\lambda)\\, x_i^{\\text{lama}}$$</div>
                    <div class="eq-vars">
                        <span><b>$\\lambda = 1$</b> : Gauss-Seidel standar</span>
                        <span><b>$0 < \\lambda < 1$</b> : <em>Underrelaxation</em> (meredam osilasi/sistem divergen)</span>
                        <span><b>$1 < \\lambda < 2$</b> : <em>Overrelaxation / SOR</em> (mempercepat konvergensi)</span>
                    </div>
                </div>
            </section>

            <!-- 8. VALIDASI & STABILITAS -->
            <section id="sec-numerik" class="edu-sec">
                <h3>8. Validasi Fisis, Bisection &amp; Stabilitas Numerik Euler</h3>
                <p>
                    Untuk memastikan tidak ada galat logika komputasi, simulasi memverifikasi solusi aljabar tertutup $T_{\\text{panel}}$
                    menggunakan metode numerik <strong>Bisection</strong> pada fungsi residual:
                </p>
                <div class="eq-card">
                    <div class="eq-label">Verifikasi Akar Bisection &amp; Persamaan Transien Euler</div>
                    <div class="eq-math">$$f(T_{\\text{panel}}) = Q_{\\text{absorpsi}} - Q_{\\text{konduksi}}(T_{\\text{panel}}) - Q_{\\text{konveksi}}(T_{\\text{panel}}) = 0$$</div>
                    <div class="eq-math">$$C_{\\text{panel}} \\frac{dT_{\\text{panel}}}{dt} = Q_{\\text{absorpsi}} - \\frac{k}{\\Delta z}(T_{\\text{panel}} - T_{\\text{tanah}}) - h_c(T_{\\text{panel}} - T_{\\text{udara}})$$</div>
                    <div class="eq-math">$$\\Delta t_{\\text{krit}} = \\frac{2\\, C_{\\text{panel}}}{\\dfrac{k}{\\Delta z} + h_c} \\qquad \\Bigl(\\text{Euler Eksplisit stabil jika } \\Delta t < \\Delta t_{\\text{krit}}\\Bigr)$$</div>
                </div>
                <p class="edu-note">
                    Ketika langkah waktu $\\Delta t$ melebihi $\\Delta t_{\\text{krit}}$, metode Euler Eksplisit ($T^{n+1} = T^n + \\frac{\\Delta t}{C}\\sum Q^n$)
                    mengalami osilasi tak terkendali hingga divergen. Sebaliknya, skema <strong>Euler Implisit</strong> tetap stabil tanpa batas langkah waktu (<em>unconditionally stable</em>).
                </p>
            </section>

            <!-- 9. PERBANDINGAN ALGORITMA -->
            <section id="sec-komparasi" class="edu-sec">
                <h3>9. Perbandingan Algoritma Alternatif &amp; Trade-Off Komputasi</h3>
                <p>
                    Berdasarkan kajian literatur (Chapra &amp; Canale; Duffie &amp; Beckman; Burden &amp; Faires), berikut pemetaan
                    skema numerik yang digunakan saat ini dibanding algoritma alternatif berorde lebih tinggi:
                </p>
                <div class="table-scroll">
                    <table class="edu-table">
                        <thead>
                            <tr>
                                <th>Sub-Model</th>
                                <th>Skema Saat Ini</th>
                                <th>Alternatif Literatur</th>
                                <th>Orde Galat &amp; Stabilitas</th>
                                <th>Biaya Komputasi &amp; Trade-Off</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Suhu Transien $T_{\\text{panel}}(t)$</td>
                                <td>Euler Eksplisit / Implisit</td>
                                <td>Runge-Kutta Orde 4 (RK4)</td>
                                <td>Euler $O(\\Delta t)$ vs RK4 $O(\\Delta t^4)$; daerah stabilitas RK4 jauh lebih lebar</td>
                                <td>$4\\times$ evaluasi fluks per langkah, namun butuh jauh lebih sedikit langkah untuk galat $\\varepsilon = 10^{-4}$</td>
                            </tr>
                            <tr>
                                <td>Konduksi Tanah</td>
                                <td>Tunak Semu 1-Lapis ($\\Delta z$ tetap)</td>
                                <td>Crank-Nicolson 1D PDE + TDMA</td>
                                <td>$O(\\Delta t^2 + \\Delta z^2)$, stabil tanpa syarat untuk semua $\\Delta t$</td>
                                <td>$O(N \\cdot M)$ dengan $M$ simpul kedalaman; menangkap efek kapasitas kalor &amp; <em>time lag</em> tanah</td>
                            </tr>
                            <tr>
                                <td>Keseimbangan Kalor Non-Linear</td>
                                <td>Eliminasi Aljabar Linear / Bisection</td>
                                <td>Iterasi Newton-Raphson</td>
                                <td>Konvergensi kuadratik ($\\epsilon_{k+1} \\propto \\epsilon_k^2$) termasuk radiasi $Q_{\\text{rad}} = \\varepsilon\\sigma_{SB}A(T^4 - T_{\\text{langit}}^4)$</td>
                                <td>Hanya 3–5 sub-iterasi/langkah ($O(kN)$); koreksi fisika paling signifikan pada suhu panel tinggi</td>
                            </tr>
                            <tr>
                                <td>Integrasi Energi Harian</td>
                                <td>Kaidah Trapesium</td>
                                <td>Kaidah Simpson 1/3</td>
                                <td>Trapesium $O(\\Delta t^2)$ vs Simpson $O(\\Delta t^4)$ (efektif $O(\\Delta t^2)$ karena titik patah terbit/terbenam)</td>
                                <td>Kompleksitas tetap $O(N)$, selisih waktu eksekusi $< 0{,}1\\text{ ms}$</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <!-- 10. KUIS INTERAKTIF -->
            <section id="sec-kuis" class="edu-sec">
                <h3>10. Uji Pemahaman Konsep</h3>
                <p>Coba jawab 4 pertanyaan singkat berikut untuk menguji pemahaman mengenai model Solar Pavement dan metode numeriknya.</p>
                <div id="quiz-box" class="quiz-box"></div>
            </section>
        </article>
    </div>
    `;

    initQuiz(container.querySelector('#quiz-box'));
}

function initQuiz(box) {
    if (!box) return;
    const questions = [
        {
            q: '1. Jika tebal komposit pelindung $d$ diperbesar dari $10\\text{ mm}$ menjadi $25\\text{ mm}$ (dengan $\\alpha > 0$), apa dampak optik dan termal utamanya?',
            opts: [
                'Transmitansi $\\tau$ turun (radiasi efektif berkurang), namun suhu maksimum panel lebih rendah (thermal blocking)',
                'Transmitansi $\\tau$ naik sehingga energi listrik harian selalu bertambah',
                'Tegangan tekan pijakan $\\sigma = F/A$ langsung mengecil secara otomatis'
            ],
            ans: 0,
            exp: 'Sesuai Hukum Beer-Lambert $\\tau = e^{-\\alpha d}$, ketebalan $d$ lebih besar melemahkan radiasi yang masuk sehingga panel lebih sejuk, sementara rumus $\\sigma = F/A_{\\text{kontak}}$ tidak memuat $d$.'
        },
        {
            q: '2. Manakah profil alas kaki yang berisiko paling besar menyebabkan retakan pada permukaan komposit trotoar surya?',
            opts: [
                'Sepatu datar ($A = 150\\text{ cm}^2$)',
                'Hak balok ($A = 10\\text{ cm}^2$)',
                'Stiletto ($A = 1\\text{ cm}^2$)'
            ],
            ans: 2,
            exp: 'Karena $\\sigma = F / A_{\\text{kontak}}$, luas kontak yang sangat kecil ($1\\text{ cm}^2$) menghasilkan tekanan titik $150\\times$ lebih besar dibanding sepatu datar.'
        },
        {
            q: '3. Dalam uji stabilitas Euler Eksplisit, apa yang terjadi apabila langkah waktu $\\Delta t > \\Delta t_{\\text{krit}} = \\frac{2C}{k/\\Delta z + h_c}$?',
            opts: [
                'Solusi suhu berosilasi dan divergen tak terkendali',
                'Solusi menjadi lebih akurat karena langkah waktu lebih besar',
                'Energi harian analitik ikut menjadi divergen'
            ],
            ans: 0,
            exp: 'Metode Euler Eksplisit hanya stabil bersyarat (conditionally stable). Melewati $\\Delta t_{\\text{krit}}$ membuat faktor pengali kesalahan lebih besar dari 1 sehingga solusi meledak.'
        },
        {
            q: '4. Mengapa Dekomposisi LU lebih efisien daripada Eliminasi Gauss standar jika $[A]$ tetap tetapi vektor ruas kanan $\\{B\\}$ berubah berkali-kali?',
            opts: [
                'Faktorisasi $[A]=[L][U]$ ($\\sim n^3/3$ flops) cukup dilakukan sekali, sisanya hanya substitusi ($n^2$ flops)',
                'Dekomposisi LU tidak membutuhkan matriks segitiga atas',
                'Dekomposisi LU menghindari semua operasi pembagian'
            ],
            ans: 0,
            exp: 'Dengan menyimpan $[L]$ dan $[U]$ satu kali, setiap variasi vektor $\\{B\\}$ baru hanya memerlukan substitusi maju dan mundur berbiaya $O(n^2)$.'
        }
    ];

    box.innerHTML = questions.map((item, qi) => `
        <div class="quiz-item" data-qi="${qi}">
            <div class="quiz-q">${item.q}</div>
            <div class="quiz-opts">
                ${item.opts.map((o, oi) => `<button type="button" class="quiz-opt" data-oi="${oi}">${o}</button>`).join('')}
            </div>
            <div class="quiz-fb hidden"></div>
        </div>
    `).join('');

    box.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.addEventListener('click', () => {
            const itemEl = btn.closest('.quiz-item');
            const qi = +itemEl.dataset.qi;
            const oi = +btn.dataset.oi;
            const qData = questions[qi];
            const fb = itemEl.querySelector('.quiz-fb');

            itemEl.querySelectorAll('.quiz-opt').forEach(b => b.classList.remove('correct', 'wrong'));
            if (oi === qData.ans) {
                btn.classList.add('correct');
                fb.innerHTML = `<strong>Benar.</strong> ${qData.exp}`;
                fb.className = 'quiz-fb ok';
            } else {
                btn.classList.add('wrong');
                fb.innerHTML = `<strong>Kurang tepat.</strong> ${qData.exp}`;
                fb.className = 'quiz-fb err';
            }
        });
    });
}

// ============================================================
// TAB 3: LAPORAN PROYEK, FLOWCHART, TIM & DAFTAR PUSTAKA
// ============================================================

export function renderLaporanTab(container) {
    container.innerHTML = `
    <div class="report-wrap">
        <!-- Header Laporan -->
        <section class="card report-hero">
            <div class="edu-kicker">Laporan Proyek Fisika Komputasi · Tahun 2026</div>
            <h2>Pemodelan Kinerja dan Efisiensi Solar Pavement untuk Infrastruktur Pejalan Kaki Berbasis Material Komposit dan Interaksi Termal Geofisika</h2>
            <p class="report-meta">
                <strong>Program Studi Fisika</strong> · Fakultas Pendidikan Matematika dan Ilmu Pengetahuan Alam ·
                <strong>Universitas Pendidikan Indonesia (UPI)</strong>
            </p>
            <div class="advisor-row">
                <div class="advisor-pill"><span>Dosen Pengampu 1</span><strong>Prof. Lilik Hasanah S.Si., M.Si.</strong></div>
                <div class="advisor-pill"><span>Dosen Pengampu 2</span><strong>Mohammad Dharul Asmawan, M.Si.</strong></div>
                <div class="advisor-pill"><span>Kelas / Kelompok</span><strong>Fisika 5C — Kelompok 5</strong></div>
            </div>
        </section>

        <!-- Anggota Kelompok -->
        <section class="card">
            <h3>Anggota Kelompok 5 &amp; Pembagian Kontribusi</h3>
            <div class="team-grid">
                <div class="team-card">
                    <div class="team-nim">2409492</div>
                    <div class="team-name">Kamila Mecca Dewi</div>
                    <div class="team-role">Perumusan persamaan fisika multi-domain dan landasan teori proyek.</div>
                </div>
                <div class="team-card">
                    <div class="team-nim">2407119</div>
                    <div class="team-name">Muhammad Al-Fatih</div>
                    <div class="team-role">Penyusunan dokumentasi laporan, pengolahan output komputasi, dan analisis.</div>
                </div>
                <div class="team-card">
                    <div class="team-nim">2406384</div>
                    <div class="team-name">Nurul Octaviani</div>
                    <div class="team-role">Perumusan persamaan fisika dan penyusunan diagram alir (flowchart) komputasi.</div>
                </div>
                <div class="team-card">
                    <div class="team-nim">2404173</div>
                    <div class="team-name">Reza Muhamad Ilham</div>
                    <div class="team-role">Implementasi kode program, pengujian stabilitas numerik, dan simulasi interaktif.</div>
                </div>
            </div>
        </section>

        <!-- Rumusan Masalah & Tujuan -->
        <section class="edu-grid-2">
            <div class="card">
                <h3>Rumusan Masalah</h3>
                <ol class="edu-list">
                    <li>Bagaimana karakteristik transmitansi optik lapisan komposit memengaruhi radiasi efektif sel surya berdasarkan Hukum Beer-Lambert?</li>
                    <li>Bagaimana interaksi termal antara akumulasi kalor radiasi, konduksi ke tanah (<em>heat sink</em>), dan konveksi udara memengaruhi suhu panel serta degradasi efisiensi sepanjang hari?</li>
                    <li>Apakah ketebalan matriks komposit mampu menahan tegangan tekan ekstrem alas kaki (<em>point load</em>) agar tetap memenuhi $\\sigma \\le \\sigma_{\\text{izin}}$?</li>
                    <li>Berapa estimasi total energi harian ($\\text{Wh/m}^2\\text{/hari}$) serta persentase total rugi daya optik dan termal?</li>
                    <li>Bagaimana keandalan simulasi numerik ketika diuji validasi kekekalan energi, komparasi analitik eksak, dan stabilitas langkah waktu ($\\Delta t$)?</li>
                </ol>
            </div>
            <div class="card">
                <h3>Kebaruan Penelitian (Novelty)</h3>
                <ul class="edu-list">
                    <li><strong>Integrasi 3 Domain Fisika Simultan (Coupled Model):</strong> Menggabungkan atenuasi optik Beer-Lambert, neraca kalor permukaan, degradasi efisiensi PV, dan mekanika dalam satu alur waktu berkesinambungan.</li>
                    <li><strong>Pemodelan Tanah sebagai Heatsink Geothermal Dangkal:</strong> Mengatasi tantangan panas terperangkap di bawah trotoar melalui hukum konduksi Fourier ke tanah dasar.</li>
                    <li><strong>Reorientasi Beban Titik Pejalan Kaki:</strong> Mengkalibrasi ulang <em>sanity check</em> struktural khusus ruang publik (sepatu datar, hak balok, dan stiletto).</li>
                    <li><strong>Fungsi Ganda Passive Thermal Blocking:</strong> Mengevaluasi peran komposit bukan hanya sebagai pelindung benturan, melainkan juga penahan radiasi panas berlebih.</li>
                </ul>
            </div>
        </section>

        <!-- Flowchart SVG -->
        <section class="card">
            <h3>Diagram Alir Komputasi Simulator</h3>
            <p class="note" style="margin-bottom:14px">
                Alur pemrosesan parameter dari masukan lingkungan, iterasi 24 jam (optik → keseimbangan kalor → PV → daya), hingga integrasi energi harian dan pengecekan keamanan mekanik.
            </p>
            <div class="flowchart-wrap">
                <svg viewBox="0 0 820 350" class="flowchart-svg" role="img" aria-label="Diagram alir komputasi simulator solar pavement">
                    <defs>
                        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
                        </marker>
                    </defs>
                    <!-- Nodes Row 1 -->
                    <rect x="20" y="30" width="120" height="44" rx="22" class="fc-start"/>
                    <text x="80" y="56" class="fc-txt">Mulai</text>

                    <rect x="175" y="25" width="165" height="54" rx="8" class="fc-box"/>
                    <text x="257" y="47" class="fc-txt">Input Parameter</text>
                    <text x="257" y="65" class="fc-sub">Komposit, PV, Tanah, Beban</text>

                    <rect x="375" y="25" width="150" height="54" rx="8" class="fc-box"/>
                    <text x="450" y="47" class="fc-txt">Inisialisasi t = 0</text>
                    <text x="450" y="65" class="fc-sub">E_harian = 0, step Δt</text>

                    <polygon points="625,18 710,52 625,86 540,52" class="fc-dec"/>
                    <text x="625" y="56" class="fc-txt">t ≤ 24 jam?</text>

                    <!-- Row 2: Loop calculations -->
                    <rect x="545" y="122" width="160" height="48" rx="8" class="fc-proc"/>
                    <text x="625" y="143" class="fc-txt">Optik Beer-Lambert</text>
                    <text x="625" y="160" class="fc-sub">τ = exp(-α·d), I_eff = I·τ</text>

                    <rect x="345" y="122" width="165" height="48" rx="8" class="fc-proc"/>
                    <text x="427" y="143" class="fc-txt">Neraca Kalor ΣQ = 0</text>
                    <text x="427" y="160" class="fc-sub">Hitung T_panel, Q_kond, Q_konv</text>

                    <rect x="145" y="122" width="165" height="48" rx="8" class="fc-proc"/>
                    <text x="227" y="143" class="fc-txt">Fisika PV &amp; Daya P(t)</text>
                    <text x="227" y="160" class="fc-sub">η(T_panel), simpan P(t), t += Δt</text>

                    <!-- Row 3: Post processing -->
                    <rect x="20" y="218" width="210" height="54" rx="8" class="fc-box"/>
                    <text x="125" y="240" class="fc-txt">Integrasi Energi &amp; Validasi</text>
                    <text x="125" y="258" class="fc-sub">Trapezoid vs Analitik &amp; Uji Δt</text>

                    <polygon points="335,212 425,245 335,278 245,245" class="fc-dec"/>
                    <text x="335" y="249" class="fc-txt">σ ≤ σ_izin?</text>

                    <rect x="465" y="200" width="135" height="38" rx="8" class="fc-ok"/>
                    <text x="532" y="223" class="fc-txt">Struktur Aman</text>

                    <rect x="465" y="254" width="135" height="38" rx="8" class="fc-warn"/>
                    <text x="532" y="277" class="fc-txt">Struktur Retak</text>

                    <rect x="640" y="218" width="160" height="54" rx="8" class="fc-box"/>
                    <text x="720" y="240" class="fc-txt">Output 3D &amp; Grafik</text>
                    <text x="720" y="258" class="fc-sub">KPI, 10 Kurva, Selesai</text>

                    <!-- Arrows -->
                    <line x1="140" y1="52" x2="173" y2="52" class="fc-arr" marker-end="url(#arr)"/>
                    <line x1="340" y1="52" x2="373" y2="52" class="fc-arr" marker-end="url(#arr)"/>
                    <line x1="525" y1="52" x2="538" y2="52" class="fc-arr" marker-end="url(#arr)"/>
                    <line x1="625" y1="86" x2="625" y2="120" class="fc-arr" marker-end="url(#arr)"/>
                    <line x1="545" y1="146" x2="512" y2="146" class="fc-arr" marker-end="url(#arr)"/>
                    <line x1="345" y1="146" x2="312" y2="146" class="fc-arr" marker-end="url(#arr)"/>
                    <polyline points="227,122 227,100 580,100 580,72" class="fc-arr" fill="none" marker-end="url(#arr)"/>

                    <!-- Exit loop ("Tidak") to Post-processing -->
                    <polyline points="710,52 775,52 775,190 125,190 125,216" class="fc-arr" fill="none" marker-end="url(#arr)"/>
                    <line x1="230" y1="245" x2="243" y2="245" class="fc-arr" marker-end="url(#arr)"/>
                    <polyline points="425,245 445,245 445,219 463,219" class="fc-arr" fill="none" marker-end="url(#arr)"/>
                    <polyline points="425,245 445,245 445,273 463,273" class="fc-arr" fill="none" marker-end="url(#arr)"/>
                    <polyline points="600,219 620,219 620,245 638,245" class="fc-arr" fill="none" marker-end="url(#arr)"/>
                    <polyline points="600,273 620,273 620,245 638,245" class="fc-arr" fill="none" marker-end="url(#arr)"/>

                    <!-- Branch Labels -->
                    <text x="642" y="106" class="fc-lbl">Ya</text>
                    <text x="740" y="45" class="fc-lbl">Tidak</text>
                    <text x="444" y="212" class="fc-lbl">Ya</text>
                    <text x="442" y="286" class="fc-lbl">Tidak</text>
                </svg>
            </div>
        </section>

        <!-- Daftar Pustaka -->
        <section class="card">
            <h3>Daftar Pustaka</h3>
            <ol class="bib-list">
                <li>Akhter, M. A., Mondal, D., Debnath, A. K., Islam, M. A., &amp; Rabbi, M. S. (2025). Evaluation of mechanical and thermal performance of jute and coconut fiber-reinforced epoxy composites with rice husk ash for wall insulation applications. <em>Heliyon</em>, 11, Article e42211.</li>
                <li>Burden, R. L., &amp; Faires, J. D. <em>Numerical Analysis</em>. (Rujukan metode numerik integrasi Trapesium dan Simpson 1/3).</li>
                <li>Chapra, S. C., &amp; Canale, R. P. <em>Numerical Methods for Engineers</em>. McGraw-Hill. (Rujukan Bab 9–11: Eliminasi Gauss, Dekomposisi LU, Gauss-Seidel, RK4, dan Crank-Nicolson).</li>
                <li>Duffie, J. A., &amp; Beckman, W. A. <em>Solar Engineering of Thermal Processes</em>. Wiley. (Rujukan neraca energi termal surya dan radiasi non-linear Stefan-Boltzmann).</li>
                <li>Eko, A. J., Epaarachchi, J., Jayawickrama, J., &amp; Zeng, X. (2025). Type IV Composite Overwrapped Pressure Vessels: A review on material selection, manufacturing processes, and structural design. <em>International Journal of Hydrogen Energy</em>, 109, 551–573.</li>
                <li>Faraj, S. (2023). <em>Development of sustainable solar pavement slabs using lightweight foamed concrete and recycled materials</em> [Doctoral dissertation, University of Wollongong].</li>
                <li>Fligier, B., Nalluri, S., Moćko, B., Drabczyk, K., Kulesza-Matlak, G., Jajczak, K., &amp; Padhamnath, P. (2025). Development of low-cost, light weight c-Si photovoltaic modules with potential for applications in VIPV. <em>Solar Energy Materials and Solar Cells</em>, 292, Article 113801.</li>
                <li>Haq, M. A. U., Rahman, A., Alam, M. S., &amp; Mansur, A. A. (2026). Multi-scale simulation and optimization of semi-transparent perovskite solar cells for building-integrated photovoltaics under tropical conditions. <em>Results in Engineering</em>, 32, Article 112717.</li>
                <li>Parvizi, P., Jalilian, M., &amp; Dearn, K. D. (2025). Engineering reinforced epoxy composites for high-performance applications: A review on mechanical, thermal, and electrical properties. <em>Polymer Testing</em>, 146, Article 108761.</li>
                <li>Ramanan, C. J., Lim, K. H., &amp; Kurnia, J. C. (2026). Water cooling effect in solar cell temperature estimation for floating photovoltaics modeling. <em>Solar Energy</em>, 314, Article 114731.</li>
                <li>Sopeña, P., &amp; Sanner, N. (2025). Quasi-Bessel beams for precision laser drilling in heterogeneous composite materials (FR4 fiberglass epoxy). <em>Optics and Laser Technology</em>, 192, Article 114037.</li>
                <li>Stefani, B. V., Kim, M., Braga, M., Haegel, N. M., Deceglie, M., Ciesla, A., Bonilla, R. S., Altermatt, P. P., Holder, E., Hallam, B., Rüther, R., Wilson, G. J., &amp; Wright, M. (2026). Increasing specific power and the emergence of new markets for crystalline silicon photovoltaics. <em>Cell Reports Physical Science</em>, 7, Article 103208.</li>
            </ol>
        </section>

        <!-- Kredit Aset 3D Poly Pizza -->
        <section class="card">
            <h3>Kredit Aset 3D Visualisasi (Poly Pizza)</h3>
            <p>Model kendaraan, karakter pejalan kaki beranimasi, bangunan perkotaan, vegetasi, serta perlengkapan jalan raya pada kanvas 3D bersumber dari pustaka aset low-poly <strong>Poly Pizza</strong> (<a href="https://poly.pizza" target="_blank" rel="noopener">poly.pizza</a>) di bawah lisensi CC-BY / CC0 oleh kreator terkait, termasuk karya dari <strong>Quaternius</strong> (karakter &amp; paket kendaraan/bangunan), <strong>J-Toastie</strong> (perlengkapan jalan), dan <strong>Nick Slough</strong>.</p>
        </section>
    </div>
    `;
}
