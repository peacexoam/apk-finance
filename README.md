# APK Finance — Offline Personal Finance & Budget Tracker

Aplikasi mobile pencatat keuangan pribadi **100% offline** (React Native + Expo + TypeScript + SQLite) berdasarkan desain Figma.

## Fitur Utama (Rencana & Arsitektur)
- **Home:** Ringkasan total saldo, riwayat transaksi terbaru, dan ringkasan budget.
- **Transactions:** Daftar transaksi per tanggal, pencarian, filter, serta tambah/edit/hapus transaksi (`Pemasukan`, `Pengeluaran`, `Transfer` antar akun).
- **Budgets:** Monitoring batas anggaran per kategori dengan indikator `Still Safe`, `Near Limit`, dan `Over Budget`.
- **Analytics:** Grafik pemasukan vs pengeluaran (`Harian`, `Mingguan`, `Bulanan`, `Tahunan`).
- **Accounts:** Manajemen dompet/rekening (`Dompet Tunai`, `Rekening Bank`, `E-Wallet`), saldo masing-masing, dan transfer antar akun.
- **Edit My Profile:** Pengaturan profil lokal, notifikasi, dan `Turn Dark Theme`.

## Struktur Proyek
```text
src/
├── db/          # Skema & inisialisasi SQLite offline
├── navigation/  # Bottom Tabs (5 menu) & Stack Navigator
├── screens/     # Halaman-halaman aplikasi
├── theme/       # Token warna (Light & Dark), spacing, typography
├── types/       # Model data TypeScript
└── utils/       # Formatter Rupiah, tanggal Indonesia, status budget
```

## Cara Menjalankan
```bash
npm install
npx expo start
```
Scan QR code menggunakan aplikasi **Expo Go** di Android atau iPhone.

## Roadmap Pengembangan Bertahap
- **Hari 1 (Pondasi Awal):** Setup Expo + TypeScript, Theme Tokens, Data Models, SQLite Schema, 5-Tab Navigation, dan Dokumentasi.
- **Hari 2:** Repository/CRUD SQLite (`accounts`, `categories`, `transactions`, `profile`) + Context/State Management.
- **Hari 3:** Implementasi UI `Home` & `Accounts` + Form Tambah/Transfer Akun.
- **Hari 4:** Implementasi UI `Transactions` + Modal Tambah/Edit/Hapus Transaksi.
- **Hari 5:** Implementasi UI `Budgets` + Form Tambah/Edit Kategori Budget.
- **Hari 6:** Implementasi UI `Analytics` (Chart) + `Edit My Profile` (Dark Mode & Export CSV/Backup).
