# Panduan Mode Laptop (PWA / Desktop) & Mode Android (PWA / APK)

## 1. Cara Install sebagai Aplikasi di Laptop & HP Android (PWA - Tercepat)
Aplikasi sudah dilengkapi **PWA (`manifest.webmanifest` + `sw.js`)** sehingga bisa langsung di-install tanpa perlu Android Studio:

- **Di Laptop (Chrome / Microsoft Edge):**
  1. Jalankan `Jalankan-POS-Toko-Yasmin.bat` atau buka aplikasi di browser.
  2. Klik tombol **"Install App"** di pojok kanan atas aplikasi (atau ikon Install di bilah alamat browser).
  3. Aplikasi akan terbuka di jendela sendiri seperti aplikasi Windows asli dan bisa jalan **Offline**.

- **Di HP / Tablet Android (Google Chrome):**
  1. Buka URL aplikasi (misalnya hasil deploy gratis ke Vercel/Netlify, atau alamat IP lokal laptop di jaringan Wi-Fi yang sama: `npm run dev -- --host`).
  2. Tap menu titik tiga di Chrome → pilih **"Tambahkan ke Layar Utama / Install Aplikasi"**.
  3. Ikon **Toko Yasmin** akan muncul di layar HP Anda dan berjalan full-screen.

---

## 2. Cara Build File `.apk` Android Asli (Menggunakan Capacitor)
File konfigurasi `capacitor.config.ts` (`appId: com.tokoyasmin.pos`, `webDir: dist`) sudah disiapkan. Untuk menghasilkan file `.apk`:

1. Pastikan **Java JDK 17+** dan **Android Studio** sudah terpasang di Windows.
2. Buka terminal di `c:\POS_MDM`, install Capacitor & platform Android:
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   ```
3. Build aplikasi web lalu buat proyek Android:
   ```bash
   npm run build
   npx cap add android
   npx cap sync android
   ```
4. Buka proyek Android di Android Studio:
   ```bash
   npx cap open android
   ```
5. Di Android Studio, klik menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**. File `app-debug.apk` siap dipasang di HP/tablet Android.
