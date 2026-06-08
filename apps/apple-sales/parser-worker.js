'use strict';
// Runs in a worker thread — parses one Excel file and posts result back
const { workerData, parentPort } = require('worker_threads');
const XLSX = require('xlsx');

function sumCol(rows, col) {
  return rows.reduce((s, r) => {
    const v = r[col];
    return s + (typeof v === 'number' ? v : 0);
  }, 0);
}

function computeMeta(rows, headers, fileType) {
  const meta = { rowCount: rows.length };

  if (fileType === 'crt') {
    const dates = rows.map(r => r['Invoice Date']).filter(Boolean).map(d => new Date(d)).filter(d => !isNaN(d));
    if (dates.length) {
      meta.dateFrom = new Date(Math.min(...dates)).toISOString().slice(0, 10);
      meta.dateTo   = new Date(Math.max(...dates)).toISOString().slice(0, 10);
    }
    meta.totalPriceSEK  = sumCol(rows, 'Total Price (LC)');
    meta.totalRelateSEK = sumCol(rows, 'Total Rebate (LC)');
    meta.totalQty       = sumCol(rows, 'Quantity');
    meta.programs       = [...new Set(rows.map(r => r['Program']).filter(Boolean))].sort();
    meta.productClasses = [...new Set(rows.map(r => r['Product Class']).filter(Boolean))].sort();

    // Per-program breakdown with nested product class sub-breakdown
    const programBreakdown = {};
    const productClassBreakdown = {};
    rows.forEach(r => {
      const prog = r['Program'];
      const pc   = r['Product Class'];
      if (!prog) return;
      if (!programBreakdown[prog]) programBreakdown[prog] = { revenue: 0, rebate: 0, qty: 0, productClassBreakdown: {} };
      const revN = typeof r['Total Price (LC)']  === 'number' ? r['Total Price (LC)']  : 0;
      const rebN = typeof r['Total Rebate (LC)'] === 'number' ? r['Total Rebate (LC)'] : 0;
      const qtyN = typeof r['Quantity']          === 'number' ? r['Quantity']          : 0;
      programBreakdown[prog].revenue += revN;
      programBreakdown[prog].rebate  += rebN;
      programBreakdown[prog].qty     += qtyN;
      if (pc) {
        if (!programBreakdown[prog].productClassBreakdown[pc])
          programBreakdown[prog].productClassBreakdown[pc] = { revenue: 0, rebate: 0, qty: 0 };
        programBreakdown[prog].productClassBreakdown[pc].revenue += revN;
        programBreakdown[prog].productClassBreakdown[pc].rebate  += rebN;
        programBreakdown[prog].productClassBreakdown[pc].qty     += qtyN;

        if (!productClassBreakdown[pc]) productClassBreakdown[pc] = { revenue: 0, rebate: 0, qty: 0 };
        productClassBreakdown[pc].revenue += revN;
        productClassBreakdown[pc].rebate  += rebN;
        productClassBreakdown[pc].qty     += qtyN;
      }
    });
    meta.programBreakdown      = programBreakdown;
    meta.productClassBreakdown = productClassBreakdown;
  } else {
    const dateCol = 'Fakturans Bokföringsdatum';
    const dates = rows.map(r => r[dateCol]).filter(Boolean).map(d => new Date(d)).filter(d => !isNaN(d));
    if (dates.length) {
      meta.dateFrom = new Date(Math.min(...dates)).toISOString().slice(0, 10);
      meta.dateTo   = new Date(Math.max(...dates)).toISOString().slice(0, 10);
    }
    meta.totalRevenueSEK = sumCol(rows, 'Radbelopp\n(SEK)');
    meta.totalMarginSEK  = sumCol(rows, 'TB\n(SEK)');
    meta.totalQty        = sumCol(rows, 'Antal');
    meta.customers       = [...new Set(rows.map(r => r['CustomerName']).filter(Boolean))].length;
    meta.productGroups   = [...new Set(rows.map(r => r['Under produktgrupp']).filter(Boolean))].sort();

    // Per-category breakdown
    const catBreakdown = {};
    rows.forEach(r => {
      const cat = r['catID_Level_4'];
      if (!cat) return;
      if (!catBreakdown[cat]) catBreakdown[cat] = { revenue: 0, margin: 0, qty: 0 };
      const rev = r['Radbelopp\n(SEK)']; const mar = r['TB\n(SEK)']; const qty = r['Antal'];
      catBreakdown[cat].revenue += typeof rev === 'number' ? rev : 0;
      catBreakdown[cat].margin  += typeof mar === 'number' ? mar : 0;
      catBreakdown[cat].qty     += typeof qty === 'number' ? qty : 0;
    });
    meta.catBreakdown = catBreakdown;
  }
  return meta;
}

try {
  const { filePath, fileBuffer, fileType } = workerData;

  const opts = {
    cellDates: fileType !== 'crt',
    dense: true,
    cellFormula: false,
    cellHTML: false,
    cellNF: false,
    cellStyles: false,
  };
  // Support both buffer (OneDrive streaming) and file path (legacy)
  const wb = fileBuffer
    ? XLSX.read(Buffer.from(fileBuffer), opts)
    : XLSX.readFile(filePath, opts);
  const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null });

  let headers, rows;
  if (fileType === 'crt') {
    const headerIdx = raw.findIndex(r => r[0] === 'Country ID/Region Id' && r[3] === 'Claim ID');
    if (headerIdx === -1) throw new Error('Kunde inte hitta header-rad i CRT-fil');
    headers = raw[headerIdx].map(h => (h == null ? '' : String(h).trim()));
    rows = raw.slice(headerIdx + 1)
      .filter(r => r.some(c => c != null))
      .map(r => { const o = {}; headers.forEach((h, i) => { o[h] = r[i] ?? null; }); return o; });
  } else {
    headers = raw[0].map(h => (h == null ? '' : String(h).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()));
    rows = raw.slice(1)
      .filter(r => r.some(c => c != null))
      .map(r => { const o = {}; headers.forEach((h, i) => { o[h] = r[i] ?? null; }); return o; });
  }

  const meta = computeMeta(rows, headers, fileType);
  parentPort.postMessage({ ok: true, rows, headers, meta });
} catch (err) {
  parentPort.postMessage({ ok: false, error: err.message });
}
