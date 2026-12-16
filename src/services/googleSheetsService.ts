import {
  PendingSyncItem,
  Product,
  StockHistory,
  StoreSettings,
  Transaction,
} from '../types/pos';

/**
 * Menguji koneksi ke Google Apps Script Web App URL.
 */
export async function pingGoogleSheet(webAppUrl: string): Promise<{ ok: boolean; message: string }> {
  if (!webAppUrl.trim()) {
    return { ok: false, message: 'URL Google Apps Script belum diisi.' };
  }
  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${webAppUrl.trim()}${separator}action=ping`, {
      method: 'GET',
    });
    const data = await res.json();
    if (data.ok) {
      return { ok: true, message: data.message || 'Terhubung ke Google Sheets!' };
    }
    return { ok: false, message: data.error || 'Respons tidak valid dari Google Sheets.' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal menghubungi Google Sheets: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * Menarik seluruh data terbaru dari Google Sheets.
 */
export async function pullFromGoogleSheet(webAppUrl: string): Promise<{
  ok: boolean;
  products?: Product[];
  transactions?: Transaction[];
  stockHistory?: StockHistory[];
  settings?: Partial<StoreSettings>;
  error?: string;
}> {
  if (!webAppUrl.trim()) {
    return { ok: false, error: 'URL Web App kosong.' };
  }
  try {
    const separator = webAppUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${webAppUrl.trim()}${separator}action=pull_all`, {
      method: 'GET',
    });
    const data = await res.json();
    if (!data.ok) {
      return { ok: false, error: data.error || 'Gagal memuat data.' };
    }
    return {
      ok: true,
      products: data.products || [],
      transactions: data.transactions || [],
      stockHistory: data.stockHistory || [],
      settings: data.settings || {},
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Mengirim mutasi data ke Google Apps Script.
 * Menggunakan Content-Type text/plain agar terhindar dari CORS preflight di Apps Script.
 */
export async function pushActionToGoogleSheet(
  webAppUrl: string,
  action: PendingSyncItem['action'] | 'sync_all',
  payload: unknown
): Promise<{ ok: boolean; error?: string }> {
  if (!webAppUrl.trim()) {
    return { ok: false, error: 'URL Web App belum dikonfigurasi.' };
  }
  try {
    const res = await fetch(webAppUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({ action, payload }),
    });
    const data = await res.json();
    if (!data.ok) {
      return { ok: false, error: data.error || 'Gagal menyimpan ke Google Sheets.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
