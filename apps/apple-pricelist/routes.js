'use strict';
const express    = require('express');
const router     = express.Router();
const path       = require('path');
const fs         = require('fs');
const XLSX       = require('xlsx');
const graphState = require('../../config/graph-state');

// ── OneDrive sharing link ─────────────────────────────────────────────────────
const ONEDRIVE_SHARE_URL = 'https://atea-my.sharepoint.com/:x:/r/personal/jesper_andersson_atea_se/Documents/Apple-PriceList/Kopia%20av%20Price%20List%20(Sweden)_L597287A-en_GB%20(6)%2020260304.xlsx?d=w830f767d805a4661bf28ac9ff97208f6&csf=1&web=1&e=6Dymi2';
const ONEDRIVE_FILENAME  = 'price-list-onedrive.xlsx';

function encodeShareUrl(url) {
  const b64 = Buffer.from(url).toString('base64')
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return 'u!' + b64;
}

// ── Category → tab mapping ────────────────────────────────────────────────────
const TAB_MAP = {
  'Mac':                           'mac',
  'MacBook Air':                   'mac',
  'MacBook Pro':                   'mac',
  'MacBook Neo':                   'mac',
  'iMac':                          'mac',
  'Mac mini':                      'mac',
  'Mac Studio':                    'mac',
  'Mac Components':                'mac',
  'Apple Mac Accessories':         'mac',
  'Mac AppleCare':                 'mac',
  'Mac AppleCare for Enterprise':  'mac',
  'iPhone':                        'iphone',
  'iPhone 15':                     'iphone',
  'iPhone 16':                     'iphone',
  'iPhone 16 Plus':                'iphone',
  'iPhone 16e':                    'iphone',
  'iPhone 17':                     'iphone',
  'iPhone 17 Pro':                 'iphone',
  'iPhone 17 Pro Max':             'iphone',
  'iPhone 17e':                    'iphone',
  'iPhone Air':                    'iphone',
  'iPhone Demo':                   'iphone',
  'Apple iPhone Accessories':      'iphone',
  'iPhone AppleCare':              'iphone',
  'iPhone AppleCare for Enterprise': 'iphone',
  'iPad':                          'ipad',
  'iPad Air':                      'ipad',
  'iPad Pro':                      'ipad',
  'iPad mini':                     'ipad',
  'iPad Demo':                     'ipad',
  'Apple iPad Accessories':        'ipad',
  'iPad AppleCare':                'ipad',
  'iPad AppleCare for Enterprise': 'ipad',
};

// ── Caches & sync state ───────────────────────────────────────────────────────
let _cache         = null;
let _customerCache = null;
let _syncState     = { syncing: false, lastSyncAt: null, lastError: null };

// ── Resolve data directory ────────────────────────────────────────────────────
function dataDir() {
  return process.pkg
    ? path.dirname(process.execPath)
    : path.join(__dirname, '..', '..', 'apple-pricelist');
}

function onedriveFilePath() {
  return path.join(dataDir(), ONEDRIVE_FILENAME);
}

// ── Download from OneDrive via Graph API ──────────────────────────────────────
async function downloadFromOneDrive(token) {
  const shareEncoded = encodeShareUrl(ONEDRIVE_SHARE_URL);

  // Try shares API first (works for sharing links)
  let res = await fetch(
    `https://graph.microsoft.com/v1.0/shares/${shareEncoded}/driveItem/content`,
    { headers: { Authorization: `Bearer ${token}` }, redirect: 'follow' }
  );

  // Fallback: direct drive item ID (strip 'w' prefix from d= param)
  if (!res.ok) {
    const itemId = '830f767d805a4661bf28ac9ff97208f6';
    res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${itemId}/content`,
      { headers: { Authorization: `Bearer ${token}` }, redirect: 'follow' }
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Graph API ${res.status}: ${body.substring(0, 200)}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

// ── Auto-sync on startup ──────────────────────────────────────────────────────
// Wait 4s for server to fully start, then check if a sync is needed.
setTimeout(async () => {
  try {
    const token = graphState.graphToken.token;
    if (!token) return; // No token yet — user will trigger from UI

    const filePath = onedriveFilePath();
    const fileExists = fs.existsSync(filePath);
    const fileAge = fileExists
      ? (Date.now() - fs.statSync(filePath).mtimeMs) / 1000 / 3600
      : Infinity;

    // Auto-sync if file missing or older than 24 hours
    if (!fileExists || fileAge > 24) {
      console.log('🔄  Apple Prislista: auto-syncing from OneDrive...');
      await performSync(token);
    }
  } catch (e) {
    console.warn('⚠️  Apple Prislista auto-sync failed:', e.message);
  }
}, 4000);

async function performSync(token) {
  if (_syncState.syncing) throw new Error('Synkronisering pågår redan');
  _syncState.syncing = true;
  _syncState.lastError = null;
  try {
    const buf = await downloadFromOneDrive(token);
    const dir = dataDir();
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(onedriveFilePath(), buf);
    _cache = null; // invalidate cache so next read uses fresh file
    _syncState.lastSyncAt = new Date().toISOString();
    console.log('✅  Apple Prislista: OneDrive sync done');
    return { ok: true, syncedAt: _syncState.lastSyncAt };
  } finally {
    _syncState.syncing = false;
  }
}

// ── Parse price list Excel ────────────────────────────────────────────────────
function parseExcel() {
  if (_cache) return _cache;

  const dir = dataDir();
  let xlsxFile = null;

  // Prefer the OneDrive-synced file; fall back to any 'price*.xlsx' in dir
  const odPath = onedriveFilePath();
  if (fs.existsSync(odPath)) {
    xlsxFile = odPath;
  } else if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f =>
      f.toLowerCase().endsWith('.xlsx') && f.toLowerCase().includes('price')
    );
    if (files.length) xlsxFile = path.join(dir, files[0]);
  }

  if (!xlsxFile) return { error: 'Excel-fil hittades inte. Synka från OneDrive eller lägg en prislista i apple-pricelist/', tabs: {} };

  try {
    const wb   = XLSX.readFile(xlsxFile);
    const ws   = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    let headerIdx = rows.findIndex(r => r.some(c => c === 'Part Number'));
    if (headerIdx < 0) return { error: 'Kunde inte hitta rubrikraden', tabs: {} };

    const hdr = rows[headerIdx];
    const col = name => hdr.indexOf(name);
    const C = {
      flag:    col('Marketing Flag'),
      npi:     col('NPI'),
      reprice: col('Reprice Indicator'),
      partno:  col('Part Number'),
      upc:     col('UPC/EAN'),
      desc:    col('Description'),
      sapDesc: col('SAP Part Description'),
      alpInc:  col('ALP Inc VAT'),
      alpEx:   col('ALP Ex VAT'),
      levy:    col('Copyright Levy'),
      mpg:     col('Material Price Group'),
      basic:   col('Basic Material'),
      weightKg: col('Weight(kg)'),
      lengthCm: col('Length(cm)'),
      widthCm:  col('Width(cm)'),
      heightCm: col('Height(cm)'),
      coo:     col('COO'),
      multiQty:    col('Multi pack Qty'),
      masterQty:   col('Master Pack Qty'),
    };

    const tabs  = { mac: {}, iphone: {}, ipad: {} };
    let section = null;
    let tab     = null;

    for (let i = headerIdx + 1; i < rows.length; i++) {
      const row    = rows[i];
      const colA   = (row[0] || '').toString().trim();
      const partno = row[C.partno];

      if (colA && colA !== 'None' && !partno) {
        section = colA;
        tab     = TAB_MAP[colA] || null;
        continue;
      }

      if (!partno || !tab) continue;

      const item = {
        partNo:   partno,
        upc:      row[C.upc]     || null,
        desc:     row[C.desc]    || row[C.sapDesc] || '',
        sapDesc:  row[C.sapDesc] || null,
        alpInc:   row[C.alpInc]  != null ? Number(row[C.alpInc])  : null,
        alpEx:    row[C.alpEx]   != null ? Number(row[C.alpEx])   : null,
        levy:     row[C.levy]    != null ? Number(row[C.levy])    : null,
        npi:      !!(row[C.npi]),
        flag:     row[C.flag]    || '',
        mpg:      row[C.mpg]     || null,
        basic:    row[C.basic]   || null,
        weightKg: row[C.weightKg] != null ? Number(row[C.weightKg]) : null,
        lengthCm: row[C.lengthCm] != null ? Number(row[C.lengthCm]) : null,
        widthCm:  row[C.widthCm]  != null ? Number(row[C.widthCm])  : null,
        heightCm: row[C.heightCm] != null ? Number(row[C.heightCm]) : null,
        coo:      row[C.coo]     || null,
        multiQty: row[C.multiQty]  != null ? Number(row[C.multiQty])  : null,
        masterQty: row[C.masterQty] != null ? Number(row[C.masterQty]) : null,
        category: section,
      };

      if (!tabs[tab][section]) tabs[tab][section] = [];
      tabs[tab][section].push(item);
    }

    _cache = {
      tabs,
      fileName:   path.basename(xlsxFile),
      isOnedrive: path.basename(xlsxFile) === ONEDRIVE_FILENAME,
      parsedAt:   new Date().toISOString(),
      fileAge:    Math.round((Date.now() - fs.statSync(xlsxFile).mtimeMs) / 1000 / 3600),
    };
    return _cache;
  } catch (err) {
    return { error: err.message, tabs: {} };
  }
}

// ── Parse customer Excel ──────────────────────────────────────────────────────
function parseCustomers() {
  if (_customerCache) return _customerCache;

  const dir = dataDir();
  let xlsxFile = null;
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f =>
      f.toLowerCase().endsWith('.xlsx') && f.toLowerCase().includes('customer')
    );
    if (files.length) xlsxFile = path.join(dir, files[0]);
  }

  if (!xlsxFile) return { error: 'Kundfil hittades inte i apple-pricelist/', customers: [] };

  try {
    const wb   = XLSX.readFile(xlsxFile);
    const ws   = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

    const hdrIdx = rows.findIndex(r => r[0] === 'CUSTOMER ID');
    if (hdrIdx < 0) return { error: 'Kunde inte hitta rubrikraden i kundfilen', customers: [] };

    const customers = rows.slice(hdrIdx + 1)
      .filter(r => r[0] != null)
      .map(r => ({
        id:       r[0],
        name:     (r[1] || '').trim(),
        address:  (r[2] || '').trim(),
        city:     (r[3] || '').trim(),
        postCode: (r[5] || '').toString().trim(),
        country:  (r[6] || '').trim(),
        program:  (r[7] || '').trim(),
        salesRef: (r[8] || '').trim(),
      }));

    _customerCache = {
      customers,
      fileName: path.basename(xlsxFile),
      parsedAt: new Date().toISOString(),
      total: customers.length,
    };
    return _customerCache;
  } catch (err) {
    return { error: err.message, customers: [] };
  }
}

// ── Routes ────────────────────────────────────────────────────────────────────
router.get('/pricelist/data', (_req, res) => res.json(parseExcel()));

router.post('/pricelist/reload', (_req, res) => {
  _cache = null;
  _customerCache = null;
  res.json(parseExcel());
});

router.get('/pricelist/customers', (_req, res) => res.json(parseCustomers()));

router.get('/pricelist/onedrive-status', (_req, res) => {
  const filePath = onedriveFilePath();
  const fileExists = fs.existsSync(filePath);
  const fileMtime = fileExists ? fs.statSync(filePath).mtimeMs : null;
  const fileAgeHours = fileMtime ? Math.round((Date.now() - fileMtime) / 1000 / 3600) : null;
  res.json({
    hasToken:     !!graphState.graphToken.token,
    syncing:      _syncState.syncing,
    lastSyncAt:   _syncState.lastSyncAt || (fileExists ? new Date(fileMtime).toISOString() : null),
    lastError:    _syncState.lastError,
    fileExists,
    fileAgeHours,
    needsSync:    !fileExists || (fileAgeHours != null && fileAgeHours > 24),
  });
});

router.post('/pricelist/sync-from-onedrive', async (req, res) => {
  const token = graphState.graphToken.token;
  if (!token) return res.status(401).json({ error: 'Inget Graph-token. Gå till Inställningar och logga in.' });
  try {
    const result = await performSync(token);
    res.json(result);
  } catch (err) {
    _syncState.lastError = err.message;
    res.status(500).json({ error: err.message });
  }
});

// ── Apple part number batch lookup ────────────────────────────────────────────
// POST { queries: ["Pxx-MD4A4KN/A", "MGND3KN/A", ...] }
// Returns { matches: { "Pxx-MD4A4KN/A": { partNo, desc, category, tab, alpEx, alpInc }, ... } }
router.post('/pricelist/batch-lookup', (req, res) => {
  const queries = Array.isArray(req.body?.queries) ? req.body.queries.slice(0, 200) : [];
  if (!queries.length) return res.json({ matches: {} });

  const data = parseExcel();
  if (data.error) return res.json({ matches: {}, error: data.error });

  // Flatten all pricelist items into a single array
  const allItems = [];
  Object.entries(data.tabs).forEach(([tabName, sections]) => {
    Object.entries(sections).forEach(([section, items]) => {
      items.forEach(item => allItems.push({ ...item, tab: tabName }));
    });
  });

  // Build a quick lookup index: partNo (uppercase, no spaces) → item
  const index = new Map();
  allItems.forEach(item => {
    if (item.partNo) index.set(item.partNo.toUpperCase().replace(/\s/g, ''), item);
  });

  // Apple part number pattern: e.g. MD4A4KN/A, MGND3SE/A, Z0YJ001/A
  const APPLE_PART_RE = /[A-Z][A-Z0-9]{2,9}\/[A-Z0-9]{1,4}/g;

  const matches = {};
  queries.forEach(raw => {
    const q = String(raw || '').trim();
    if (!q || matches[q]) return;

    // Extract all Apple-style part number candidates from the string
    const upper = q.toUpperCase().replace(/\s/g, '');
    const candidates = [...upper.matchAll(APPLE_PART_RE)].map(m => m[0]);

    for (const candidate of candidates) {
      // Exact match first
      if (index.has(candidate)) { matches[q] = index.get(candidate); return; }
      // Substring match (candidate contains a pricelist partNo or vice versa)
      const hit = allItems.find(item =>
        item.partNo && (
          candidate.includes(item.partNo.toUpperCase().replace(/\s/g, '')) ||
          item.partNo.toUpperCase().replace(/\s/g, '').includes(candidate)
        )
      );
      if (hit) { matches[q] = hit; return; }
    }
  });

  res.json({ matches });
});

module.exports = router;
