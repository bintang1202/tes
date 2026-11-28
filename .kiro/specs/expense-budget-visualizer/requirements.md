# Requirements Document

## Introduction

Expense & Budget Visualizer adalah aplikasi web berbasis browser yang memungkinkan pengguna mencatat pengeluaran harian, memvisualisasikan distribusi pengeluaran per kategori melalui pie chart, dan melihat ringkasan bulanan. Aplikasi ini tidak memerlukan backend server — seluruh data disimpan di Local Storage browser. Aplikasi dibangun menggunakan HTML, CSS murni, dan Vanilla JavaScript, dengan Chart.js sebagai satu-satunya dependensi eksternal untuk visualisasi grafik.

## Glossary

- **Aplikasi**: Expense & Budget Visualizer, yaitu aplikasi web yang dijelaskan dalam dokumen ini.
- **Transaksi**: Satu catatan pengeluaran yang terdiri dari nama item, jumlah uang, kategori, dan tanggal.
- **Kategori**: Label pengelompokan transaksi. Kategori default adalah Food, Transport, dan Fun.
- **Daftar_Transaksi**: Komponen antarmuka yang menampilkan seluruh transaksi yang telah dimasukkan.
- **Formulir_Input**: Komponen antarmuka yang digunakan pengguna untuk memasukkan data transaksi baru.
- **Pie_Chart**: Visualisasi grafik lingkaran yang menampilkan proporsi pengeluaran per kategori.
- **Ringkasan_Bulanan**: Tampilan yang menyajikan total dan rincian pengeluaran untuk bulan dan tahun tertentu.
- **Local_Storage**: API penyimpanan data bawaan browser yang digunakan untuk menyimpan transaksi dan preferensi pengguna secara persisten.
- **Validator**: Mekanisme validasi data pada Formulir_Input sebelum transaksi disimpan.
- **Statistik_Utama**: Bagian antarmuka di bagian atas halaman yang menampilkan total pengeluaran keseluruhan, total bulan ini, dan kategori teratas.
- **Tema**: Skema warna tampilan aplikasi, yaitu mode terang (light) atau mode gelap (dark).

---

## Requirements

### Requirement 1: Input Transaksi

**User Story:** Sebagai pengguna, saya ingin mengisi formulir pengeluaran dengan nama item, jumlah, dan kategori, agar saya dapat mencatat transaksi baru dengan mudah.

#### Acceptance Criteria

1. THE Formulir_Input SHALL menyediakan kolom teks untuk nama item dengan batas maksimal 40 karakter.
2. THE Formulir_Input SHALL menyediakan kolom angka untuk jumlah pengeluaran dengan nilai minimum 0,01 dan nilai maksimum 1.000.000.
3. THE Formulir_Input SHALL menyediakan dropdown kategori yang menampilkan seluruh kategori yang tersedia.
4. WHEN pengguna mengirimkan formulir, THE Validator SHALL memvalidasi seluruh kolom sebelum transaksi disimpan.
5. IF nama item kosong atau kurang dari 2 karakter, THEN THE Validator SHALL menampilkan pesan kesalahan pada kolom nama item.
6. IF jumlah tidak diisi, bukan angka, bernilai nol, negatif, atau melebihi 1.000.000, THEN THE Validator SHALL menampilkan pesan kesalahan pada kolom jumlah.
7. IF tidak ada kategori yang dipilih, THEN THE Validator SHALL menampilkan pesan kesalahan pada kolom kategori.
8. WHEN formulir berhasil divalidasi dan dikirimkan, THE Aplikasi SHALL menambahkan transaksi baru ke Daftar_Transaksi dan mengosongkan kolom nama item serta jumlah.
9. WHEN transaksi berhasil ditambahkan, THE Aplikasi SHALL menampilkan notifikasi toast selama 2.800 milidetik yang mengonfirmasi penambahan transaksi.

---

### Requirement 2: Daftar Transaksi

**User Story:** Sebagai pengguna, saya ingin melihat semua transaksi yang telah saya masukkan dalam sebuah daftar, agar saya dapat meninjau dan mengelola riwayat pengeluaran saya.

#### Acceptance Criteria

1. THE Daftar_Transaksi SHALL menampilkan nama item, jumlah, kategori, dan tanggal untuk setiap transaksi.
2. THE Daftar_Transaksi SHALL menampilkan transaksi terbaru di posisi paling atas (urutan kronologis terbalik).
3. THE Daftar_Transaksi SHALL memiliki tinggi maksimum dengan kemampuan scroll vertikal ketika jumlah transaksi melebihi kapasitas tampilan.
4. WHEN pengguna mengklik tombol hapus pada sebuah transaksi, THE Aplikasi SHALL menghapus transaksi tersebut dari Daftar_Transaksi dan Local_Storage.
5. WHEN transaksi dihapus, THE Aplikasi SHALL menampilkan notifikasi toast selama 2.800 milidetik yang mengonfirmasi penghapusan.
6. WHEN Daftar_Transaksi kosong, THE Aplikasi SHALL menampilkan pesan empty state sebagai pengganti daftar.
7. WHEN pengguna mengklik tombol "Clear All", THE Aplikasi SHALL menampilkan dialog konfirmasi sebelum menghapus seluruh transaksi.
8. IF pengguna mengonfirmasi penghapusan semua transaksi, THEN THE Aplikasi SHALL menghapus seluruh transaksi dari Daftar_Transaksi dan Local_Storage.

---

### Requirement 3: Statistik Utama

**User Story:** Sebagai pengguna, saya ingin melihat ringkasan pengeluaran di bagian atas halaman, agar saya dapat memahami kondisi keuangan saya secara sekilas.

#### Acceptance Criteria

1. THE Statistik_Utama SHALL menampilkan total seluruh pengeluaran dari semua transaksi yang tersimpan.
2. THE Statistik_Utama SHALL menampilkan total pengeluaran khusus untuk bulan dan tahun kalender saat ini.
3. THE Statistik_Utama SHALL menampilkan nama kategori dengan total pengeluaran tertinggi beserta jumlahnya.
4. WHEN transaksi ditambahkan atau dihapus, THE Statistik_Utama SHALL memperbarui ketiga nilai secara otomatis tanpa memuat ulang halaman.
5. IF tidak ada transaksi yang tersimpan, THEN THE Statistik_Utama SHALL menampilkan nilai $0,00 untuk total pengeluaran dan total bulan ini, serta tanda "—" untuk kategori teratas.

---

### Requirement 4: Visualisasi Pie Chart

**User Story:** Sebagai pengguna, saya ingin melihat pie chart yang menampilkan distribusi pengeluaran per kategori, agar saya dapat memahami pola pengeluaran saya secara visual.

#### Acceptance Criteria

1. THE Pie_Chart SHALL menampilkan proporsi pengeluaran setiap kategori sebagai segmen pada grafik donat (doughnut chart).
2. THE Pie_Chart SHALL menggunakan warna berbeda untuk setiap kategori, konsisten dengan warna yang digunakan pada Daftar_Transaksi dan Ringkasan_Bulanan.
3. WHEN pengguna mengarahkan kursor ke segmen chart, THE Pie_Chart SHALL menampilkan tooltip yang memuat jumlah pengeluaran dan persentase kategori tersebut.
4. WHEN transaksi ditambahkan atau dihapus, THE Pie_Chart SHALL memperbarui data dan tampilan grafik secara otomatis.
5. THE Pie_Chart SHALL menampilkan legenda kustom di bawah grafik yang memuat nama kategori beserta persentasenya.
6. IF tidak ada transaksi yang tersimpan, THEN THE Pie_Chart SHALL menampilkan teks "No spending data yet" sebagai pengganti grafik.

---

### Requirement 5: Manajemen Kategori Kustom

**User Story:** Sebagai pengguna, saya ingin dapat menambahkan kategori pengeluaran sendiri, agar saya dapat menyesuaikan pencatatan pengeluaran dengan kebutuhan saya.

#### Acceptance Criteria

1. THE Aplikasi SHALL menyediakan tiga kategori default: Food, Transport, dan Fun, yang tersedia saat aplikasi pertama kali dibuka.
2. WHEN pengguna mengklik tombol "New" pada formulir, THE Formulir_Input SHALL menampilkan kolom inline untuk memasukkan nama kategori baru.
3. WHEN pengguna menambahkan kategori baru, THE Validator SHALL memvalidasi bahwa nama kategori minimal 2 karakter, belum ada sebelumnya (tidak peka huruf besar-kecil), dan total kategori tidak melebihi 10.
4. IF nama kategori baru tidak valid, THEN THE Validator SHALL menampilkan pesan kesalahan yang sesuai.
5. WHEN kategori baru berhasil ditambahkan, THE Aplikasi SHALL menampilkan kategori tersebut pada dropdown Formulir_Input dan pada tampilan chip kategori.
6. THE Aplikasi SHALL menampilkan seluruh kategori sebagai chip berwarna di panel manajemen kategori.
7. WHEN pengguna menghapus sebuah kategori kustom, THE Aplikasi SHALL memeriksa apakah kategori tersebut masih digunakan oleh transaksi yang ada.
8. IF kategori yang akan dihapus masih digunakan oleh transaksi, THEN THE Aplikasi SHALL menampilkan notifikasi toast yang meminta pengguna menghapus transaksi terkait terlebih dahulu.
9. THE Aplikasi SHALL melindungi tiga kategori default dari penghapusan oleh pengguna.

---

### Requirement 6: Ringkasan Bulanan

**User Story:** Sebagai pengguna, saya ingin melihat ringkasan pengeluaran untuk bulan dan tahun tertentu, agar saya dapat melacak tren pengeluaran dari waktu ke waktu.

#### Acceptance Criteria

1. THE Ringkasan_Bulanan SHALL menyediakan dropdown untuk memilih bulan (Januari–Desember) dan dropdown untuk memilih tahun.
2. THE Ringkasan_Bulanan SHALL menampilkan seluruh tahun yang memiliki data transaksi beserta tahun berjalan sebagai pilihan pada dropdown tahun.
3. WHEN pengguna memilih bulan dan tahun, THE Ringkasan_Bulanan SHALL memfilter transaksi sesuai periode yang dipilih dan menampilkan total serta rincian per kategori.
4. THE Ringkasan_Bulanan SHALL mengurutkan rincian per kategori dari jumlah pengeluaran tertinggi ke terendah.
5. THE Ringkasan_Bulanan SHALL menampilkan jumlah transaksi pada setiap baris kategori.
6. IF tidak ada transaksi pada bulan dan tahun yang dipilih, THEN THE Ringkasan_Bulanan SHALL menampilkan pesan "No transactions this month."
7. WHEN transaksi baru ditambahkan atau dihapus, THE Ringkasan_Bulanan SHALL memperbarui tampilan sesuai pilihan bulan dan tahun yang sedang aktif.

---

### Requirement 7: Persistensi Data dengan Local Storage

**User Story:** Sebagai pengguna, saya ingin data pengeluaran saya tetap tersimpan setelah saya menutup atau me-refresh browser, agar saya tidak kehilangan riwayat transaksi.

#### Acceptance Criteria

1. WHEN transaksi ditambahkan, THE Aplikasi SHALL menyimpan seluruh data transaksi ke Local_Storage secara langsung.
2. WHEN transaksi dihapus, THE Aplikasi SHALL memperbarui data di Local_Storage secara langsung.
3. WHEN aplikasi dimuat, THE Aplikasi SHALL membaca seluruh transaksi dan kategori dari Local_Storage dan menampilkannya tanpa memerlukan tindakan dari pengguna.
4. WHEN kategori baru ditambahkan atau dihapus, THE Aplikasi SHALL menyimpan perubahan daftar kategori ke Local_Storage secara langsung.
5. WHEN preferensi tema diubah, THE Aplikasi SHALL menyimpan pilihan tema (terang atau gelap) ke Local_Storage.
6. WHEN aplikasi dimuat, THE Aplikasi SHALL menerapkan tema yang tersimpan di Local_Storage secara otomatis.
7. IF data di Local_Storage rusak atau tidak dapat di-parse, THEN THE Aplikasi SHALL menggunakan nilai default (daftar transaksi kosong dan kategori default) tanpa menampilkan error kepada pengguna.

---

### Requirement 8: Dark/Light Mode

**User Story:** Sebagai pengguna, saya ingin dapat beralih antara mode terang dan mode gelap, agar tampilan aplikasi nyaman digunakan dalam berbagai kondisi pencahayaan.

#### Acceptance Criteria

1. THE Aplikasi SHALL menyediakan tombol toggle di header untuk beralih antara Tema terang dan Tema gelap.
2. WHEN pengguna mengklik tombol toggle, THE Aplikasi SHALL menerapkan skema warna yang sesuai ke seluruh elemen antarmuka secara instan.
3. WHEN Tema gelap aktif, THE Aplikasi SHALL menampilkan ikon matahari pada tombol toggle; WHEN Tema terang aktif, THE Aplikasi SHALL menampilkan ikon bulan.
4. WHEN pengguna mengklik tombol toggle, THE Aplikasi SHALL menyimpan preferensi Tema ke Local_Storage.
5. WHEN aplikasi dimuat, THE Aplikasi SHALL menerapkan Tema yang tersimpan secara otomatis sebelum halaman ditampilkan kepada pengguna.

---

### Requirement 9: Desain Responsif dan Antarmuka

**User Story:** Sebagai pengguna, saya ingin antarmuka yang bersih, modern, dan dapat digunakan di perangkat mobile maupun desktop, agar pengalaman penggunaan tetap nyaman di berbagai ukuran layar.

#### Acceptance Criteria

1. THE Aplikasi SHALL menampilkan layout dua kolom (formulir dan visualisasi) pada layar dengan lebar lebih dari 900 piksel.
2. WHEN lebar layar 900 piksel atau kurang, THE Aplikasi SHALL mengubah layout menjadi satu kolom secara otomatis.
3. WHEN lebar layar 680 piksel atau kurang, THE Aplikasi SHALL menampilkan Statistik_Utama dalam satu kolom secara vertikal.
4. THE Aplikasi SHALL menggunakan card dengan sudut melengkung (rounded corners) dan bayangan halus (subtle shadows) untuk setiap panel.
5. THE Aplikasi SHALL menampilkan warna kategori yang konsisten di seluruh komponen: Daftar_Transaksi, Pie_Chart, legenda, Ringkasan_Bulanan, dan chip kategori.
6. THE Aplikasi SHALL menampilkan animasi masuk (slide-in) pada setiap transaksi baru yang ditambahkan ke Daftar_Transaksi.
7. THE Aplikasi SHALL memastikan seluruh elemen interaktif memiliki atribut aria-label yang sesuai untuk aksesibilitas pembaca layar.
8. WHERE tombol hapus transaksi dirender, THE Aplikasi SHALL menyertakan atribut aria-label yang menyebutkan nama item yang akan dihapus.

---

### Requirement 10: Arsitektur Teknis

**User Story:** Sebagai pengembang, saya ingin kode aplikasi terorganisir dengan baik dalam struktur file yang jelas, agar aplikasi mudah dipelihara dan dikembangkan.

#### Acceptance Criteria

1. THE Aplikasi SHALL terdiri dari tepat satu file HTML (index.html), tepat satu file CSS (css/style.css), dan tepat satu file JavaScript (js/script.js).
2. THE Aplikasi SHALL menggunakan Vanilla JavaScript tanpa framework front-end (React, Vue, Angular, atau sejenisnya).
3. THE Aplikasi SHALL memuat Chart.js versi 4 melalui CDN sebagai satu-satunya dependensi eksternal.
4. THE Aplikasi SHALL tidak memerlukan server backend; seluruh fungsionalitas berjalan sepenuhnya di browser.
5. THE Aplikasi SHALL menggunakan CSS custom properties (variabel CSS) untuk mendefinisikan palet warna, tipografi, dan nilai spasi agar konsistensi tema terjaga.
6. THE Aplikasi SHALL menggunakan satu instance Chart.js yang diperbarui (bukan dibuat ulang) setiap kali data berubah, untuk mencegah kebocoran memori.
7. WHEN string yang bersumber dari pengguna dirender sebagai HTML, THE Aplikasi SHALL melakukan HTML escaping terhadap karakter khusus untuk mencegah serangan XSS.
