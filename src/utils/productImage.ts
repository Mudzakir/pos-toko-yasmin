import { Product } from '../types/pos';

/**
 * Mengompres file gambar yang dipilih pengguna menjadi Data URL JPEG berukuran kecil
 * agar tetap ringan disimpan di localStorage dan berjalan 100% offline.
 */
export function compressImageFile(file: File, maxSize = 240, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Menghasilkan ilustrasi SVG lokal yang rapi & offline-ready berdasarkan nama dan kategori produk.
 * Digunakan sebagai gambar bawaan apabila produk belum diberi foto asli.
 */
export function getDefaultProductVisual(product: Pick<Product, 'name' | 'category'>): string {
  const name = product.name.toLowerCase();
  const cat = product.category.toLowerCase();

  // Tabung Gas 12 Kg (Biru) & 3 Kg (Hijau Melon)
  if (name.includes('gas') || cat.includes('elpiji')) {
    const is3kg = name.includes('3kg') || name.includes('3 kg');
    const mainColor = is3kg ? '#16a34a' : '#2563eb';
    const label = is3kg ? '3KG' : '12KG';
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="44" y="16" width="32" height="12" rx="4" fill="#334155"/><rect x="54" y="26" width="12" height="8" fill="#475569"/><rect x="32" y="32" width="56" height="66" rx="20" fill="${mainColor}"/><rect x="40" y="94" width="40" height="10" rx="4" fill="#1e293b"/><text x="60" y="71" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="15" fill="#ffffff">${label}</text></svg>`
    );
  }

  // Bensin / Bahan Bakar
  if (name.includes('bensin') || cat.includes('bakar')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="30" y="24" width="46" height="72" rx="10" fill="#e11d48"/><rect x="38" y="34" width="30" height="22" rx="5" fill="#fecdd3"/><path d="M76 42h10l7 11v33a5 5 0 0 1-10 0V58h-7" fill="none" stroke="#be123c" stroke-width="5.5" stroke-linecap="round"/><rect x="26" y="94" width="54" height="8" rx="4" fill="#881337"/></svg>`
    );
  }

  // Beras / Tepung / Gula
  if (name.includes('beras') || name.includes('tepung') || name.includes('gula')) {
    const bag = name.includes('gula merah') ? '#92400e' : name.includes('tepung') ? '#ea580c' : '#d97706';
    const txt = name.includes('beras') ? 'BERAS' : name.includes('tepung') ? 'TEPUNG' : 'GULA';
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M36 22h48l-7 13H43z" fill="${bag}"/><rect x="30" y="33" width="60" height="66" rx="15" fill="${bag}"/><rect x="39" y="51" width="42" height="26" rx="7" fill="#ffffff" opacity="0.92"/><text x="60" y="68" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="10.5" fill="${bag}">${txt}</text></svg>`
    );
  }

  // Telur
  if (name.includes('telur')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><ellipse cx="44" cy="64" rx="19" ry="26" fill="#d97706"/><ellipse cx="76" cy="59" rx="19" ry="26" fill="#f59e0b"/><ellipse cx="60" cy="72" rx="19" ry="26" fill="#b45309"/></svg>`
    );
  }

  // Kecap / Botol Minuman
  if (name.includes('kecap') || name.includes('aqua') || name.includes('minerale') || name.includes('teh') || name.includes('susu') || cat.includes('minuman')) {
    const isKecap = name.includes('kecap');
    const isMilk = name.includes('milk') || name.includes('susu');
    const isTea = name.includes('teh');
    const isCoffee = name.includes('kopi') || name.includes('good day');
    if (isCoffee) {
      return svgToDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="32" y="30" width="56" height="64" rx="12" fill="#78350f"/><rect x="39" y="47" width="42" height="24" rx="6" fill="#fde68a"/><text x="60" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="12" fill="#78350f">KOPI</text></svg>`
      );
    }
    const bottle = isKecap ? '#3b0764' : isTea ? '#15803d' : isMilk ? '#1d4ed8' : '#0284c7';
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="51" y="14" width="18" height="11" rx="3" fill="#1e293b"/><path d="M49 25h22l9 20v51a9 9 0 0 1-9 9H49a9 9 0 0 1-9-9V45z" fill="${bottle}"/><rect x="43" y="53" width="34" height="24" rx="5" fill="#ffffff" opacity="0.92"/></svg>`
    );
  }

  // Mie Instan
  if (cat.includes('mie') || name.includes('mie')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="20" y="28" width="80" height="64" rx="12" fill="#ea580c"/><rect x="29" y="39" width="62" height="42" rx="8" fill="#fef08a"/><text x="60" y="65" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="14" fill="#c2410c">MIE</text></svg>`
    );
  }

  // Bumbu Dapur (Masako, Royco, Racik, Ladaku, Sasa, Santan)
  if (cat.includes('bumbu')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="28" y="20" width="64" height="80" rx="10" fill="#65a30d"/><rect x="35" y="40" width="50" height="34" rx="7" fill="#ffffff" opacity="0.94"/><text x="60" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="11.5" fill="#3f6212">BUMBU</text></svg>`
    );
  }

  // Rokok
  if (cat.includes('rokok')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="32" y="20" width="56" height="80" rx="10" fill="#1e293b"/><rect x="32" y="20" width="56" height="26" rx="10" fill="#dc2626"/><rect x="41" y="56" width="38" height="24" rx="5" fill="#ffffff" opacity="0.92"/></svg>`
    );
  }

  // Snack
  if (cat.includes('snack')) {
    return svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="26" y="20" width="68" height="80" rx="14" fill="#9333ea"/><circle cx="60" cy="60" r="20" fill="#fde047"/><text x="60" y="64" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="11" fill="#7e22ce">SNACK</text></svg>`
    );
  }

  // Default produk umum
  return svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="26" y="26" width="68" height="68" rx="14" fill="#1B3260"/><path d="M26 48h68" stroke="#ffffff" stroke-width="5" opacity="0.5"/></svg>`
  );
}
