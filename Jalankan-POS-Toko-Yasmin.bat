@echo off
title POS Toko Yasmin - Server Lokal
cd /d "%~dp0"

echo ==================================================
echo        POS TOKO YASMIN - MENJALANKAN APLIKASI
echo ==================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js tidak ditemukan!
    echo Silakan pasang Node.js terlebih dahulu dari https://nodejs.org
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [INFO] Folder node_modules belum ada. Menginstall dependensi...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Gagal menginstall dependensi.
        pause
        exit /b 1
    )
)

echo [INFO] Menjalankan server POS Toko Yasmin di http://localhost:5173
echo [INFO] Browser akan terbuka otomatis. Jangan tutup jendela ini selama kasir digunakan.
echo.

call npm run dev -- --open --port 5173

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Aplikasi berhenti dengan error.
    pause
)
