/**
 * Google Apps Script Backend untuk POS Toko Yasmin
 * -------------------------------------------------
 * Cara pasang:
 * 1. Buka Google Sheets baru (misal beri nama: "Database POS Toko Yasmin").
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus kode default, tempel seluruh isi file ini, lalu Simpan.
 * 4. Klik "Deploy" -> "New deployment" -> Type: "Web app".
 * 5. Execute as: "Me" | Who has access: "Anyone".
 * 6. Salin URL Web App yang muncul, lalu tempel ke menu Pengaturan di aplikasi POS Toko Yasmin.
 */

const SHEET_PRODUCTS = 'Produk';
const SHEET_TRANSACTIONS = 'Transaksi';
const SHEET_STOCK_HISTORY = 'RiwayatStok';
const SHEET_SETTINGS = 'Pengaturan';
const SHEET_CASHIERS = 'AkunKasir';

const TRANSACTION_HEADERS = [
  'id',
  'receiptNo',
  'createdAt',
  'cashierName',
  'itemsJson',
  'subtotal',
  'discountType',
  'discountValue',
  'discountAmount',
  'taxEnabled',
  'taxRate',
  'taxAmount',
  'total',
  'paymentMethod',
  'amountPaid',
  'change',
  'status',
  'customerName',
  'customerPhone',
  'debtAmount',
  'paidAt',
  'voidReason',
  'voidedAt',
];

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f1f5f9');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f1f5f9');
  } else {
    // Tambahkan kolom baru otomatis jika sheet sudah ada dari versi sebelumnya
    const lastCol = sheet.getLastColumn();
    const existingHeaders = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    headers.forEach((h) => {
      if (existingHeaders.indexOf(h) === -1) {
        const nextCol = sheet.getLastColumn() + 1;
        const cell = sheet.getRange(1, nextCol);
        cell.setValue(h).setFontWeight('bold').setBackground('#f1f5f9');
      }
    });
  }
  return sheet;
}

function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateSheet(ss, SHEET_PRODUCTS, [
    'id',
    'name',
    'sku',
    'barcode',
    'category',
    'price',
    'costPrice',
    'stock',
    'minStock',
    'unit',
    'imageUrl',
    'updatedAt',
  ]);
  getOrCreateSheet(ss, SHEET_TRANSACTIONS, TRANSACTION_HEADERS);
  getOrCreateSheet(ss, SHEET_STOCK_HISTORY, [
    'id',
    'productId',
    'productName',
    'type',
    'qtyChange',
    'stockBefore',
    'stockAfter',
    'note',
    'createdAt',
    'actor',
  ]);
  getOrCreateSheet(ss, SHEET_SETTINGS, ['key', 'value']);
  getOrCreateSheet(ss, SHEET_CASHIERS, ['id', 'name', 'username', 'password']);
  return ss;
}

function buildProductRow(p) {
  return [
    p.id,
    p.name,
    p.sku,
    p.barcode || '',
    p.category || 'Umum',
    Number(p.price) || 0,
    Number(p.costPrice) || 0,
    Number(p.stock) || 0,
    Number(p.minStock) || 0,
    p.unit || 'pcs',
    p.imageUrl || '',
    p.updatedAt || new Date().toISOString(),
  ];
}

function buildTransactionRow(tx, fallbackStatus) {
  return [
    tx.id,
    tx.receiptNo,
    tx.createdAt,
    tx.cashierName || 'Kasir',
    JSON.stringify(tx.items || []),
    Number(tx.subtotal) || 0,
    tx.discountType || 'nominal',
    Number(tx.discountValue) || 0,
    Number(tx.discountAmount) || 0,
    Boolean(tx.taxEnabled),
    Number(tx.taxRate) || 0,
    Number(tx.taxAmount) || 0,
    Number(tx.total) || 0,
    tx.paymentMethod || 'Tunai',
    Number(tx.amountPaid) || 0,
    Number(tx.change) || 0,
    tx.status || fallbackStatus || 'selesai',
    tx.customerName || '',
    tx.customerPhone || '',
    Number(tx.debtAmount) || 0,
    tx.paidAt || '',
    tx.voidReason || '',
    tx.voidedAt || '',
  ];
}

function syncCashiersSheet(ss, accounts) {
  if (!Array.isArray(accounts)) return;
  const cSheet = ss.getSheetByName(SHEET_CASHIERS);
  if (!cSheet) return;
  if (cSheet.getLastRow() > 1) {
    cSheet.getRange(2, 1, cSheet.getLastRow() - 1, 4).clearContent();
  }
  accounts.forEach((acc, idx) => {
    cSheet.getRange(idx + 2, 1, 1, 4).setValues([
      [acc.id || '', acc.name || '', acc.username || '', acc.password || ''],
    ]);
  });
}

function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx];
    });
    return obj;
  });
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const ss = initSheets();
    const action = (e && e.parameter && e.parameter.action) || 'pull_all';

    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Koneksi Google Sheets POS Toko Yasmin aktif!' });
    }

    const rawProducts = sheetToObjects(ss.getSheetByName(SHEET_PRODUCTS));
    const products = rawProducts.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      sku: String(p.sku),
      barcode: String(p.barcode || ''),
      category: String(p.category || 'Umum'),
      price: Number(p.price) || 0,
      costPrice: Number(p.costPrice) || 0,
      stock: Number(p.stock) || 0,
      minStock: Number(p.minStock) || 0,
      unit: String(p.unit || 'pcs'),
      imageUrl: p.imageUrl ? String(p.imageUrl) : undefined,
      updatedAt: String(p.updatedAt || new Date().toISOString()),
    }));

    const rawTx = sheetToObjects(ss.getSheetByName(SHEET_TRANSACTIONS));
    const transactions = rawTx.map((t) => ({
      id: String(t.id),
      receiptNo: String(t.receiptNo),
      createdAt: String(t.createdAt),
      cashierName: String(t.cashierName),
      items: JSON.parse(t.itemsJson || '[]'),
      subtotal: Number(t.subtotal) || 0,
      discountType: String(t.discountType || 'nominal'),
      discountValue: Number(t.discountValue) || 0,
      discountAmount: Number(t.discountAmount) || 0,
      taxEnabled: t.taxEnabled === true || t.taxEnabled === 'true',
      taxRate: Number(t.taxRate) || 0,
      taxAmount: Number(t.taxAmount) || 0,
      total: Number(t.total) || 0,
      paymentMethod: String(t.paymentMethod || 'Tunai'),
      amountPaid: Number(t.amountPaid) || 0,
      change: Number(t.change) || 0,
      status: String(t.status || 'selesai'),
      customerName: t.customerName ? String(t.customerName) : undefined,
      customerPhone: t.customerPhone ? String(t.customerPhone) : undefined,
      debtAmount: t.debtAmount !== '' && t.debtAmount !== undefined ? Number(t.debtAmount) || 0 : undefined,
      paidAt: t.paidAt ? String(t.paidAt) : undefined,
      voidReason: t.voidReason ? String(t.voidReason) : undefined,
      voidedAt: t.voidedAt ? String(t.voidedAt) : undefined,
      syncedToSheet: true,
    }));

    const rawHistory = sheetToObjects(ss.getSheetByName(SHEET_STOCK_HISTORY));
    const stockHistory = rawHistory.map((h) => ({
      id: String(h.id),
      productId: String(h.productId),
      productName: String(h.productName),
      type: String(h.type),
      qtyChange: Number(h.qtyChange) || 0,
      stockBefore: Number(h.stockBefore) || 0,
      stockAfter: Number(h.stockAfter) || 0,
      note: String(h.note || ''),
      createdAt: String(h.createdAt),
      actor: String(h.actor || 'Admin'),
    }));

    const settingsRows = sheetToObjects(ss.getSheetByName(SHEET_SETTINGS));
    const settings = {};
    settingsRows.forEach((row) => {
      if (row.key) {
        try {
          settings[row.key] = JSON.parse(row.value);
        } catch (_) {
          settings[row.key] = row.value;
        }
      }
    });

    return jsonResponse({
      ok: true,
      products,
      transactions,
      stockHistory,
      settings,
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function upsertRowById(sheet, idValue, rowArray) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(idValue)) {
      sheet.getRange(i + 1, 1, 1, rowArray.length).setValues([rowArray]);
      return;
    }
  }
  sheet.appendRow(rowArray);
}

function deleteRowById(sheet, idValue) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(idValue)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function doPost(e) {
  try {
    const ss = initSheets();
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const payload = body.payload || {};

    if (action === 'upsert_product') {
      const sheet = ss.getSheetByName(SHEET_PRODUCTS);
      upsertRowById(sheet, payload.id, buildProductRow(payload));
      return jsonResponse({ ok: true });
    }

    if (action === 'delete_product') {
      const sheet = ss.getSheetByName(SHEET_PRODUCTS);
      deleteRowById(sheet, payload.id);
      return jsonResponse({ ok: true });
    }

    if (action === 'adjust_stock') {
      const pSheet = ss.getSheetByName(SHEET_PRODUCTS);
      const hSheet = ss.getSheetByName(SHEET_STOCK_HISTORY);
      if (payload.product) {
        upsertRowById(pSheet, payload.product.id, buildProductRow(payload.product));
      }
      if (payload.history) {
        const h = payload.history;
        hSheet.appendRow([
          h.id,
          h.productId,
          h.productName,
          h.type,
          Number(h.qtyChange) || 0,
          Number(h.stockBefore) || 0,
          Number(h.stockAfter) || 0,
          h.note || '',
          h.createdAt,
          h.actor || 'Admin',
        ]);
      }
      return jsonResponse({ ok: true });
    }

    if (action === 'create_transaction') {
      const txSheet = ss.getSheetByName(SHEET_TRANSACTIONS);
      const pSheet = ss.getSheetByName(SHEET_PRODUCTS);
      const hSheet = ss.getSheetByName(SHEET_STOCK_HISTORY);
      const tx = payload.transaction;

      upsertRowById(txSheet, tx.id, buildTransactionRow(tx, 'selesai'));

      (payload.updatedProducts || []).forEach((p) => {
        upsertRowById(pSheet, p.id, buildProductRow(p));
      });

      (payload.stockHistories || []).forEach((h) => {
        hSheet.appendRow([
          h.id,
          h.productId,
          h.productName,
          h.type,
          Number(h.qtyChange) || 0,
          Number(h.stockBefore) || 0,
          Number(h.stockAfter) || 0,
          h.note || '',
          h.createdAt,
          h.actor || 'Kasir',
        ]);
      });

      return jsonResponse({ ok: true });
    }

    if (action === 'pay_off_debt') {
      const txSheet = ss.getSheetByName(SHEET_TRANSACTIONS);
      const tx = payload.transaction || payload;
      upsertRowById(txSheet, tx.id, buildTransactionRow(tx, 'selesai'));
      return jsonResponse({ ok: true });
    }

    if (action === 'void_transaction') {
      const txSheet = ss.getSheetByName(SHEET_TRANSACTIONS);
      const pSheet = ss.getSheetByName(SHEET_PRODUCTS);
      const hSheet = ss.getSheetByName(SHEET_STOCK_HISTORY);
      const tx = payload.transaction;

      upsertRowById(txSheet, tx.id, buildTransactionRow(tx, 'void'));

      (payload.updatedProducts || []).forEach((p) => {
        upsertRowById(pSheet, p.id, buildProductRow(p));
      });

      (payload.stockHistories || []).forEach((h) => {
        hSheet.appendRow([
          h.id,
          h.productId,
          h.productName,
          h.type,
          Number(h.qtyChange) || 0,
          Number(h.stockBefore) || 0,
          Number(h.stockAfter) || 0,
          h.note || '',
          h.createdAt,
          h.actor || 'Admin',
        ]);
      });

      return jsonResponse({ ok: true });
    }

    if (action === 'save_settings') {
      const sSheet = ss.getSheetByName(SHEET_SETTINGS);
      Object.keys(payload).forEach((key) => {
        if (key === 'googleSheetWebAppUrl') return;
        upsertRowById(sSheet, key, [key, JSON.stringify(payload[key])]);
      });
      if (payload.cashierAccounts) {
        syncCashiersSheet(ss, payload.cashierAccounts);
      }
      return jsonResponse({ ok: true });
    }

    if (action === 'sync_all') {
      const pSheet = ss.getSheetByName(SHEET_PRODUCTS);
      (payload.products || []).forEach((p) => {
        upsertRowById(pSheet, p.id, buildProductRow(p));
      });
      const txSheet = ss.getSheetByName(SHEET_TRANSACTIONS);
      (payload.transactions || []).forEach((tx) => {
        upsertRowById(txSheet, tx.id, buildTransactionRow(tx, 'selesai'));
      });
      if (payload.settings) {
        const sSheet = ss.getSheetByName(SHEET_SETTINGS);
        Object.keys(payload.settings).forEach((key) => {
          if (key === 'googleSheetWebAppUrl') return;
          upsertRowById(sSheet, key, [key, JSON.stringify(payload.settings[key])]);
        });
        if (payload.settings.cashierAccounts) {
          syncCashiersSheet(ss, payload.settings.cashierAccounts);
        }
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
