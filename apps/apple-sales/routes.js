'use strict';
const express       = require('express');
const path          = require('path');
const { Worker }    = require('worker_threads');
const router        = express.Router();
const graphState    = require('../../config/graph-state');

const WORKER_PATH = path.join(__dirname, 'parser-worker.js');

// ── OneDrive folder (shared link to AppleSales/AppData) ───────────────────────
const ONEDRIVE_FOLDER_URL = 'https://atea-my.sharepoint.com/:f:/r/personal/jesper_andersson_atea_se/Documents/AppleSales/AppData?csf=1&web=1&e=stm2rJ';

function encodeShareUrl(url) {
  return 'u!' + Buffer.from(url).toString('base64').replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
}

async function graphGet(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
  if (!res.ok) { const b = await res.text(); throw new Error(`Graph ${res.status}: ${b.slice(0, 300)}`); }
  return res.json();
}

// ── File listing cache (5 min TTL) ────────────────────────────────────────────
let fileListCache = null;
let fileListCachedAt = 0;
const FILE_LIST_TTL_MS = 5 * 60 * 1000;

async function discoverFiles(token) {
  if (!token) return { noToken: true, sales: [], crt: [] };

  // Return cached list if still fresh
  if (fileListCache && Date.now() - fileListCachedAt < FILE_LIST_TTL_MS) return fileListCache;

  const encoded = encodeShareUrl(ONEDRIVE_FOLDER_URL);
  const root = await graphGet(`https://graph.microsoft.com/v1.0/shares/${encoded}/driveItem/children`, token);
  const items = root.value || [];

  const sales = [], crt = [];

  for (const item of items) {
    const name = item.name || '';
    if (item.folder && /^crt$/i.test(name)) {
      // Fetch crt subfolder — try shares API first, fall back to drives API
      let subItems = [];
      try {
        const sub = await graphGet(
          `https://graph.microsoft.com/v1.0/me/drive/items/${item.id}/children`, token
        );
        subItems = sub.value || [];
      } catch (_) {}
      for (const crtItem of subItems) {
        if (!/^Apple-crt-\d{4}\.xlsx?$/i.test(crtItem.name)) continue;
        const m = crtItem.name.match(/(\d{4})/);
        crt.push({
          name: crtItem.name,
          type: 'crt',
          year: m ? +m[1] : null,
          id: crtItem.id,
          downloadUrl: crtItem['@microsoft.graph.downloadUrl'],
          lastModified: crtItem.lastModifiedDateTime,
        });
      }
      continue;
    }
    if (!/^Apple-(Sales|Skola)-\d{4}\.xlsx?$/i.test(name)) continue;
    const type = /Skola/i.test(name) ? 'skola' : 'sales';
    const m = name.match(/(\d{4})/);
    sales.push({
      name,
      type,
      year: m ? +m[1] : null,
      id: item.id,
      downloadUrl: item['@microsoft.graph.downloadUrl'],
      lastModified: item.lastModifiedDateTime,
    });
  }

  sales.sort((a, b) => a.name.localeCompare(b.name));
  crt.sort((a, b) => a.name.localeCompare(b.name));

  fileListCache = { sales, crt };
  fileListCachedAt = Date.now();
  return fileListCache;
}

// ── In-memory parsed-data cache (keyed by OneDrive item ID) ──────────────────
const cache   = new Map(); // itemId → { rows, headers, meta, cachedAt, lastModified }
const pending = new Map(); // itemId → [ [resolve, reject] ]
const CACHE_TTL_MS = 15 * 60 * 1000;

async function parseOneDriveItem(item, fileType) {
  const cached = cache.get(item.id);
  if (cached) {
    // Invalidate if file was modified on OneDrive, otherwise use TTL
    const stillFresh = Date.now() - cached.cachedAt < CACHE_TTL_MS;
    const unchanged  = item.lastModified && cached.lastModified === item.lastModified;
    if (stillFresh || unchanged) return cached;
  }

  if (pending.has(item.id)) {
    return new Promise((resolve, reject) => pending.get(item.id).push([resolve, reject]));
  }

  pending.set(item.id, []);
  return new Promise(async (resolve, reject) => {
    try {
      // Download to in-memory buffer via pre-authenticated download URL
      const dlRes = await fetch(item.downloadUrl);
      if (!dlRes.ok) throw new Error(`Download felade: HTTP ${dlRes.status}`);
      const arrayBuf = await dlRes.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuf);

      const worker = new Worker(WORKER_PATH, {
        workerData: { fileBuffer: fileBuffer.buffer, fileType },
        transferList: [fileBuffer.buffer],
      });

      worker.on('message', (msg) => {
        const waiters = pending.get(item.id) || [];
        pending.delete(item.id);
        if (!msg.ok) {
          const err = new Error(msg.error);
          reject(err);
          waiters.forEach(([, r]) => r(err));
        } else {
          const result = { rows: msg.rows, headers: msg.headers, meta: msg.meta, cachedAt: Date.now(), lastModified: item.lastModified };
          cache.set(item.id, result);
          resolve(result);
          waiters.forEach(([r]) => r(result));
        }
      });
      worker.on('error', (err) => {
        const waiters = pending.get(item.id) || [];
        pending.delete(item.id);
        reject(err);
        waiters.forEach(([, r]) => r(err));
      });
    } catch (err) {
      const waiters = pending.get(item.id) || [];
      pending.delete(item.id);
      reject(err);
      waiters.forEach(([, r]) => r(err));
    }
  });
}

// Helper: get token or return noToken sentinel
function getToken() { return graphState.graphToken?.token || null; }

// ── Routes ────────────────────────────────────────────────────────────────────

// Require token helper — returns 401 JSON if missing
function requireToken(res) {
  const t = getToken();
  if (!t) { res.status(401).json({ noToken: true, error: 'Inget Graph-token. Logga in via Inställningar.' }); return null; }
  return t;
}

router.get('/apple-sales/files', async (req, res) => {
  const token = getToken();
  if (!token) return res.status(401).json({ noToken: true, sales: [], crt: [] });
  try {
    const result = await discoverFiles(token);
    // Strip downloadUrl from public response (pre-auth URL should stay server-side)
    const strip = e => ({ name: e.name, type: e.type, year: e.year, lastModified: e.lastModified });
    res.json({ sales: result.sales.map(strip), crt: result.crt.map(strip) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/summary', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  const { file, type } = req.query;
  if (!file || !type) return res.status(400).json({ error: 'file och type krävs' });
  try {
    const { sales, crt } = await discoverFiles(token);
    const entry = [...sales, ...crt].find(f => f.name === file);
    if (!entry) return res.status(404).json({ error: 'Filen hittades inte' });
    const { meta, headers } = await parseOneDriveItem(entry, entry.type);
    res.json({ file, type: entry.type, year: entry.year, meta, headers });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/data', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  const { file, type } = req.query;
  const page  = Math.max(1, parseInt(req.query.page)  || 1);
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit) || 100));
  if (!file || !type) return res.status(400).json({ error: 'file och type krävs' });
  try {
    const { sales, crt } = await discoverFiles(token);
    const entry = [...sales, ...crt].find(f => f.name === file);
    if (!entry) return res.status(404).json({ error: 'Filen hittades inte' });
    const { rows, headers, meta } = await parseOneDriveItem(entry, entry.type);
    const start = (page - 1) * limit;
    res.json({
      file, type: entry.type, year: entry.year, headers,
      rows: rows.slice(start, start + limit),
      pagination: { page, limit, total: rows.length, pages: Math.ceil(rows.length / limit) },
      meta,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/categories', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const { sales } = await discoverFiles(token);
    const cats = new Set();
    await Promise.all(sales.map(async e => {
      try {
        const { meta } = await parseOneDriveItem(e, e.type);
        if (meta.catBreakdown) Object.keys(meta.catBreakdown).forEach(c => cats.add(c));
      } catch (_) {}
    }));
    res.json({ categories: [...cats].sort() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/programs', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const { crt } = await discoverFiles(token);
    const progs = new Set();
    await Promise.all(crt.map(async e => {
      try {
        const { meta } = await parseOneDriveItem(e, e.type);
        if (meta.programBreakdown) Object.keys(meta.programBreakdown).forEach(p => progs.add(p));
      } catch (_) {}
    }));
    res.json({ programs: [...progs].sort() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/quarterly', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const catsParam = req.query.cats ? req.query.cats.split(',').map(s => s.trim()).filter(Boolean) : null;
    const { sales } = await discoverFiles(token);
    const results = [];
    await Promise.all(sales.map(async e => {
      try {
        const { rows } = await parseOneDriveItem(e, e.type);
        const filteredRows = catsParam ? rows.filter(r => catsParam.includes(r['catID_Level_4'])) : rows;
        const byQuarter = {};
        filteredRows.forEach(row => {
          const d = row['Fakturans Bokföringsdatum'];
          if (!d) return;
          const date = new Date(d);
          if (isNaN(date)) return;
          const yr = date.getFullYear();
          const q  = Math.floor(date.getMonth() / 3) + 1;
          const key = `${yr}-Q${q}-${e.type}`;
          if (!byQuarter[key]) byQuarter[key] = { year: yr, quarter: q, type: e.type, revenue: 0, margin: 0, qty: 0 };
          const rev = row['Radbelopp\n(SEK)'];
          const mar = row['TB\n(SEK)'];
          const qty = row['Antal'];
          byQuarter[key].revenue += (typeof rev === 'number' ? rev : 0);
          byQuarter[key].margin  += (typeof mar === 'number' ? mar : 0);
          byQuarter[key].qty     += (typeof qty === 'number' ? qty : 0);
        });
        results.push(...Object.values(byQuarter));
      } catch (_) {}
    }));
    results.sort((a, b) => a.year - b.year || a.quarter - b.quarter || a.type.localeCompare(b.type));
    res.json({ quarters: results });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/overview', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const { sales, crt } = await discoverFiles(token);
    const result = { sales: [], crt: [] };
    await Promise.all([
      ...sales.map(async e => {
        try { const { meta } = await parseOneDriveItem(e, e.type); result.sales.push({ name: e.name, type: e.type, year: e.year, meta }); }
        catch (err) { result.sales.push({ name: e.name, type: e.type, year: e.year, error: err.message }); }
      }),
      ...crt.map(async e => {
        try { const { meta } = await parseOneDriveItem(e, e.type); result.crt.push({ name: e.name, type: e.type, year: e.year, meta }); }
        catch (err) { result.crt.push({ name: e.name, type: e.type, year: e.year, error: err.message }); }
      }),
    ]);
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Apple Fiscal Year overview — Oct→Sep, FY year = year the Sep falls in
// e.g. Oct 2023 – Sep 2024 = FY2024
router.get('/apple-sales/fiscal-overview', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const { sales, crt } = await discoverFiles(token);

    // ── Sales: re-aggregate rows by Apple FY ──────────────────────────────
    const salesByFY = {};
    await Promise.all(sales.map(async e => {
      try {
        const { rows } = await parseOneDriveItem(e, e.type);
        rows.forEach(r => {
          const rawDate = r['Fakturans Bokföringsdatum'];
          const d = rawDate ? new Date(rawDate) : null;
          if (!d || isNaN(d)) return;
          const month = d.getMonth() + 1;
          const year  = d.getFullYear();
          const fy    = month >= 10 ? year + 1 : year; // Oct-Dec → next FY
          const type  = e.type;
          if (!salesByFY[fy])       salesByFY[fy] = {};
          if (!salesByFY[fy][type]) salesByFY[fy][type] = { revenue: 0, margin: 0, qty: 0, customers: new Set(), catBreakdown: {} };
          const b = salesByFY[fy][type];
          const rev = typeof r['Radbelopp\n(SEK)'] === 'number' ? r['Radbelopp\n(SEK)'] : 0;
          const mar = typeof r['TB\n(SEK)']         === 'number' ? r['TB\n(SEK)']         : 0;
          const qty = typeof r['Antal']             === 'number' ? r['Antal']             : 0;
          b.revenue += rev; b.margin += mar; b.qty += qty;
          if (r['CustomerName']) b.customers.add(r['CustomerName']);
          const cat = r['catID_Level_4'];
          if (cat) {
            if (!b.catBreakdown[cat]) b.catBreakdown[cat] = { revenue: 0, margin: 0, qty: 0 };
            b.catBreakdown[cat].revenue += rev;
            b.catBreakdown[cat].margin  += mar;
            b.catBreakdown[cat].qty     += qty;
          }
        });
      } catch (_) {}
    }));
    const salesResult = [];
    for (const [fy, types] of Object.entries(salesByFY)) {
      for (const [type, b] of Object.entries(types)) {
        salesResult.push({ year: +fy, type, meta: {
          totalRevenueSEK: b.revenue, totalMarginSEK: b.margin, totalQty: b.qty,
          customers: b.customers.size, catBreakdown: b.catBreakdown,
        }});
      }
    }

    // ── CRT: re-aggregate rows by Apple FY using Year+Quarter ─────────────
    // CRT files have 'Year' and 'Quarter' columns (Q4 = Oct-Dec → FY+1)
    const crtByFY = {};
    await Promise.all(crt.map(async e => {
      try {
        const { rows } = await parseOneDriveItem(e, e.type);
        rows.forEach(r => {
          const yr = typeof r['Year'] === 'number' ? r['Year'] : parseInt(r['Year'], 10);
          const q  = typeof r['Quarter'] === 'number' ? r['Quarter'] : parseInt(r['Quarter'], 10);
          if (isNaN(yr) || isNaN(q)) return;
          const fy = q === 4 ? yr + 1 : yr;
          if (!crtByFY[fy]) crtByFY[fy] = {
            totalQty: 0, totalPriceSEK: 0, totalRelateSEK: 0,
            programs: new Set(), productClasses: new Set(),
            programBreakdown: {}, productClassBreakdown: {},
          };
          const b     = crtByFY[fy];
          const qty   = typeof r['Quantity']          === 'number' ? r['Quantity']          : 0;
          const price = typeof r['Total Price (LC)']  === 'number' ? r['Total Price (LC)']  : 0;
          const reb   = typeof r['Total Rebate (LC)'] === 'number' ? r['Total Rebate (LC)'] : 0;
          const prog  = r['Program'];
          const pc    = r['Product Class'];
          b.totalQty += qty; b.totalPriceSEK += price; b.totalRelateSEK += reb;
          if (prog) b.programs.add(prog);
          if (pc)   b.productClasses.add(pc);
          if (prog) {
            if (!b.programBreakdown[prog]) b.programBreakdown[prog] = { revenue: 0, rebate: 0, qty: 0, productClassBreakdown: {} };
            b.programBreakdown[prog].revenue += price;
            b.programBreakdown[prog].rebate  += reb;
            b.programBreakdown[prog].qty     += qty;
            if (pc) {
              if (!b.programBreakdown[prog].productClassBreakdown[pc])
                b.programBreakdown[prog].productClassBreakdown[pc] = { revenue: 0, rebate: 0, qty: 0 };
              b.programBreakdown[prog].productClassBreakdown[pc].revenue += price;
              b.programBreakdown[prog].productClassBreakdown[pc].rebate  += reb;
              b.programBreakdown[prog].productClassBreakdown[pc].qty     += qty;
            }
          }
          if (pc) {
            if (!b.productClassBreakdown[pc]) b.productClassBreakdown[pc] = { revenue: 0, rebate: 0, qty: 0 };
            b.productClassBreakdown[pc].revenue += price;
            b.productClassBreakdown[pc].rebate  += reb;
            b.productClassBreakdown[pc].qty     += qty;
          }
        });
      } catch (_) {}
    }));
    const crtResult = Object.entries(crtByFY).map(([fy, b]) => ({
      year: +fy, meta: {
        totalQty: b.totalQty, totalPriceSEK: b.totalPriceSEK, totalRelateSEK: b.totalRelateSEK,
        programs: [...b.programs].sort(), productClasses: [...b.productClasses].sort(),
        programBreakdown: b.programBreakdown, productClassBreakdown: b.productClassBreakdown,
      }
    }));

    res.json({ sales: salesResult, crt: crtResult, fiscalYear: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/apple-sales/crt-quarterly', async (req, res) => {
  const token = requireToken(res); if (!token) return;
  try {
    const { crt } = await discoverFiles(token);
    const aggMap = {};
    await Promise.all(crt.map(async e => {
      try {
        const { rows } = await parseOneDriveItem(e, e.type);
        rows.forEach(r => {
          const q   = r['Quarter'];
          const yr  = r['Year'];
          if (!q || !yr) return;
          const pc   = r['Product Class'] || 'Unknown';
          const cust = (r['Customer Name'] || r['Major Account'] || 'Unknown').trim();
          const cid  = String(r['Customer SAPId'] || r['Customer Id'] || '').trim();
          const qty  = typeof r['Quantity'] === 'number' ? r['Quantity'] : 0;
          const price = typeof r['Total Price (LC)'] === 'number' ? r['Total Price (LC)'] : 0;
          const prog = r['Program'] || '';
          const key  = `${yr}|${q}|${pc}|${cust}`;
          if (!aggMap[key]) aggMap[key] = { year: +yr, quarter: +q, productClass: pc, customerName: cust, customerId: cid, program: prog, qty: 0, price: 0 };
          aggMap[key].qty   += qty;
          aggMap[key].price += price;
        });
      } catch (_) {}
    }));
    const rows = Object.values(aggMap).sort((a, b) => a.year - b.year || a.quarter - b.quarter || a.productClass.localeCompare(b.productClass));
    res.json({ rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Cache management ──────────────────────────────────────────────────────────
// Force a fresh file listing (invalidates OneDrive file list cache)
router.post('/apple-sales/refresh', (req, res) => {
  fileListCache = null;
  fileListCachedAt = 0;
  cache.clear();
  res.json({ ok: true, message: 'Cache rensad – nästa anrop hämtar från OneDrive' });
});

router.get('/apple-sales/status', (req, res) => {
  res.json({
    hasToken: !!getToken(),
    fileListCached: !!fileListCache,
    fileListCachedAt: fileListCachedAt ? new Date(fileListCachedAt).toISOString() : null,
    parsedFiles: cache.size,
  });
});

module.exports = router;
