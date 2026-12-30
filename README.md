# Atlas Perdagangan

Atlas membantu membandingkan pasar ekspor dan impor berdasarkan produk HS enam digit. Layar utama membaca snapshot bulanan UN Comtrade yang disertakan di repositori. Demo dapat dijalankan tanpa akun atau API key. Antarmuka dan peta bekerja dari berkas lokal setelah build.

![Peta mitra dagang China untuk kopi hijau](docs/atlas.png)

## Menjalankan aplikasi

Gunakan Node.js 22 atau 24 dan npm. Dari direktori repositori, jalankan:

```sh
npm ci
npm start
```

Buka **http://localhost:4173**. Variabel lingkungan `PORT` dan `HOST` dapat mengubah alamat server. Gunakan server HTTP untuk membuka modul aplikasi. Di halaman **Sumber & riwayat**, **Buka simulasi** mengarah ke lingkungan data ilustrasi yang terpisah.

## Mencoba analisis pasar

1. Pilih **China**, **Kopi hijau (090111)**, **Beli dari**, dan **November 2024**. Baris resmi untuk seluruh mitra bernilai **US$49.343.140** dan **8.927.044 kg**. Panel menunjukkan perubahan nilai terhadap Oktober 2024 dan November 2023.
2. Pilih **Nilai · USD** atau **Volume · ton** di peta untuk mengubah ketebalan benang dan dasar peringkat mitra. Klik mitra untuk memeriksa nilai, berat bersih, nilai per ton, dan sumber. Daftar lengkap juga memuat mitra tanpa koordinat peta.
3. Pilih **Bandingkan pasar** untuk mengurutkan pelapor yang memiliki total resmi untuk produk, arus, dan bulan yang sama. Pilih negara dalam daftar untuk membuka jaringannya.
4. Buka **Peta panas**. Luas produk menunjukkan proporsinya dalam nilai produk tercakup di negara tersebut. Warna dan angka bertanda menunjukkan perubahan dibanding bulan kalender sebelumnya. Klik kotak untuk melihat basis perhitungan dan membuka peta mitranya.
5. Gunakan **Riwayat bulanan** untuk menelusuri seluruh bulan tersedia dan mengunduh seri total. **Ekspor CSV** di bagian atas mengunduh baris World dan bilateral dari pilihan aktif, disertai kode HS, waktu pengambilan, dan URL sumber. Saat mengimpor CSV ke spreadsheet, atur kolom HS sebagai teks agar angka nol di depan terjaga.

![Peta panas dari observasi resmi](docs/heatmap.png)

## Cakupan rilis v0.1.0

| Dimensi | Data yang disertakan |
| --- | --- |
| Pelapor | China, Indonesia, Brasil |
| Arus | Impor dan ekspor, seluruh mitra yang dikembalikan sumber |
| Produk | 090111 kopi belum disangrai tanpa dekafeinasi, 100630 beras setengah giling atau giling penuh, 120190 kedelai selain benih, 841510 AC untuk pemasangan tetap, 845011 mesin cuci otomatis penuh berkapasitas ≤10 kg |
| Periode | November 2023 sebagai pembanding tahunan, lalu Juni–November 2024 |
| Snapshot | 5.491 baris termasuk total World. Dari 210 kombinasi permintaan, 200 mengembalikan observasi |
| Katalog | 5.613 kode produk enam digit HS 2022 serta 220 negara/wilayah dalam referensi pelapor |

Katalog bisa ditelusuri melampaui cakupan snapshot. Pilihan yang belum memiliki laporan menampilkan keterangan kosong. Rilis ini adalah titik awal historis yang dapat direproduksi. Periksa bulan laporan dan cakupan sebelum menarik kesimpulan tentang kondisi pasar saat ini.

## Cara membaca angka

- **Total nasional** berasal dari baris mitra `0` (World). Rincian per mitra ditampilkan terpisah. Jangan menjumlahkan baris World dan rincian bilateral dalam CSV.
- **Berat bersih** disimpan dalam kg dan ditampilkan dalam ton metrik. Berat yang kosong, atau nol ketika nilai perdagangan positif, ditandai tidak tersedia. Estimasi berat dari sumber tetap ditandai.
- **Perubahan nilai** dihitung sebagai `(baru − lama) / lama × 100%`. Pembanding adalah bulan kalender sebelumnya atau bulan yang sama tahun sebelumnya. Periode hilang dan pembagi nol menghasilkan tanda **—**. Perubahan agregat di peta panas memerlukan kumpulan produk yang sama pada kedua bulan.
- **Nilai per ton** adalah rata-rata nilai perdagangan dibagi berat bersih. Mutu, komposisi produk dan basis penilaian impor/ekspor dapat memengaruhi hasilnya. Gunakan sebagai konteks untuk menilai pasar. Data ini merekam perdagangan yang dilaporkan dan tidak mengukur pesanan terbuka atau kekurangan pasokan.
- Hanya seri bulanan barang dengan klasifikasi HS 2022 yang diterima. Pemasok dan tujuan mengikuti pelaporan negara terpilih. Garis peta menghubungkan negara secara skematis dan tidak melacak rute kapal.

## Memperluas dan memperbarui data

Konfigurasi dasar berada di [data/coverage.json](data/coverage.json). Kode pelapor mengikuti UN Comtrade, misalnya China 156, Indonesia 360, Brasil 76, dan Amerika Serikat 842. Pengambil data memanggil API di luar browser sehingga kunci akses tidak masuk ke situs.

```sh
npm run sync
npm run sync -- --reporters 156,360 --products 090111,100630 --periods 202410,202411 --flows M,X --refresh
npm run sync -- --recent 6 --refresh
npm run build
```

`--recent 6` mencoba enam bulan kalender yang sudah selesai. Negara dapat menerbitkan atau merevisi laporan belakangan. Tanpa `--refresh`, pengambilan yang sudah tersimpan dilewati. Jika respons mencapai batas endpoint, pengambil memecah permintaan per produk atau berhenti dengan pesan yang menjelaskan batasnya. Kegagalan jaringan sementara dicoba ulang. Berkas selesai ditulis secara atomik dan dapat digunakan kembali setelah interupsi.

API pratinjau dapat bekerja tanpa kredensial. Untuk akses terdaftar, simpan kunci sebagai variabel lingkungan **COMTRADE_API_KEY** pada mesin pengambil data atau sebagai GitHub Actions secret. Kunci dikirim lewat header. Hindari menaruhnya dalam commit atau URL. [Panduan API UN Comtrade](https://uncomtrade.org/docs/un-comtrade-api/)

Workflow **Refresh market snapshots** dapat dijalankan manual dari GitHub Actions. Untuk mengaktifkan jadwal bulanan, tetapkan repository variable `ATLAS_AUTO_SYNC=true`. Workflow memeriksa ulang enam bulan terakhir dan membuat commit bila arsip berubah. Repositori perlu mengizinkan penulisan oleh workflow ke cabang tujuan. Pengambilan berkala dan deployment dikendalikan secara terpisah.

## Riwayat aplikasi dan revisi data

- **Versi program** tercatat di [daftar commit](https://github.com/JackAprocat/Atlas/commits/main/), [tag rilis](https://github.com/JackAprocat/Atlas/tags), dan [CHANGELOG.md](CHANGELOG.md). Untuk membandingkan dua rilis secara lokal, gunakan `git diff TAG_A TAG_B`.
- **Riwayat pasar** mengikuti periode yang dilaporkan, misalnya `202411`.
- **Revisi data** tersimpan di `data/observations/PERIODE-PELAPOR-ARUS-HS.json`. Setiap perubahan baris menambah entri `revisions` berisi waktu UTC, URL permintaan dan data normalisasi. Analisis menggunakan revisi terakhir. **Sumber & riwayat** menunjukkan versi yang pernah diambil aplikasi untuk seri terpilih. Revisi sebelum pengambilan pertama tidak tersedia di arsip ini.

## Pengujian dan deployment

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:ui
```

Uji UI juga mendukung `BROWSER_PATH` untuk memakai Chromium atau Microsoft Edge yang sudah terpasang. GitHub Actions menjalankan pengujian pada push dan pull request. Hasil build tersedia sebagai artefak **atlas-static** jika pemeriksaan berhasil.

**Hosting statis** menggunakan build command `npm run build` dan direktori publikasi **dist/**. Semua URL aset relatif sehingga situs dapat dihosting pada subpath. Untuk **GitHub Pages**, pilih **GitHub Actions** sebagai sumber di **Settings → Pages**, lalu jalankan workflow **Deploy Atlas to Pages** secara manual. Snapshot yang berubah tampil pada situs setelah build dan deployment berikutnya. Untuk cakupan besar, ukuran `market.json` bertambah bersama riwayat revisi. Evaluasi pemuatan per periode atau penyimpanan basis data sebelum meningkatkan cakupan ke semua negara dan semua produk.

## Sumber

Referensi dan atribusi peta serta ikon tercantum di [assets/SOURCES.md](assets/SOURCES.md). Periksa ketentuan UN Comtrade sebelum memperluas distribusi atau menyediakan data mentah dalam jumlah besar. [Kebijakan distribusi UN Comtrade](https://uncomtrade.org/docs/re-dissemination-of-data/)

