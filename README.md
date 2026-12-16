# POS Toko Yasmin

Aplikasi web **Point of Sale (POS) Kasir** modern, cepat, dan responsif untuk **Toko Yasmin** menggunakan **React + TypeScript + Tailwind CSS** dengan penyimpanan **Google Sheets** (via Google Apps Script Web App) dan **offline-first `localStorage`** agar data tetap aman saat refresh atau koneksi terputus.

## Struktur Folder

```text
c:\POS_MDM\
├── google-apps-script/
│   └── Code.gs                 # Backend Google Apps Script untuk Google Sheets
├── src/
│   ├── components/
│   │   ├── POSView.tsx         # Layar Kasir Utama (pencarian, keranjang, checkout)
│   │   ├── ProductsView.tsx    # Manajemen Produk, Stok Masuk/Opname & Riwayat Stok
│   │   ├── ReportsView.tsx     # Riwayat Transaksi, Void & Laporan Omzet + Ekspor CSV
│   │   ├── SettingsView.tsx    # Pengaturan Toko, Pajak, PIN & Koneksi Google Sheets
│   │   ├── ReceiptModal.tsx    # Struk Digital (Cetak Thermal, Unduh, Bagikan)
│   │   └── PinModal.tsx        # Modal PIN Mode Admin (default: 1234)
│   ├── context/
│   │   └── POSContext.tsx      # State global, persistensi localStorage & antrean sync
│   ├── data/
│   │   └── seedData.ts         # Data awal produk contoh Toko Yasmin
│   ├── services/
│   │   └── googleSheetsService.ts # Klien API Google Apps Script
│   ├── types/
│   │   └── pos.ts              # Definisi tipe TypeScript
│   ├── utils/
│   │   └── format.ts           # Format Rupiah (Rp), Tanggal Indonesia & Ekspor CSV
│   ├── App.tsx                 # Layout utama & navigasi
│   ├── index.css               # Konfigurasi Tailwind & style cetak struk
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## Cara Menjalankan di Lokal

1. Pastikan **Node.js** sudah terpasang (`node -v`).
2. Install dependensi (jika belum):
   ```bash
   npm install
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka URL yang muncul di terminal (biasanya `http://localhost:5173`).

## Menghubungkan ke Google Sheets

1. Buat Google Sheets baru di Google Drive Anda.
2. Buka menu **Ekstensi → Apps Script**.
3. Salin seluruh isi file `google-apps-script/Code.gs`, tempel ke editor Apps Script, lalu simpan.
4. Klik **Deploy → New deployment → Web app**, atur:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
5. Salin URL Web App yang dihasilkan.
6. Di aplikasi POS, masuk ke **Mode Admin** (PIN default: `1234`) → tab **Pengaturan** → tempel URL Web App → klik **Uji Koneksi**, **Simpan Pengaturan**, lalu **Unggah Semua Data Lokal ke Sheet**.

## Shortcut Keyboard Kasir

- `F2` : Fokus langsung ke kotak pencarian / scan barcode
- `Enter` (di kotak pencarian) : Tambah produk otomatis jika SKU/barcode cocok persis
- `F9` atau `Ctrl + Enter` : Proses transaksi jika keranjang & pembayaran valid
