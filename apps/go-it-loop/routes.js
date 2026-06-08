'use strict';
const express  = require('express');
const path     = require('path');
const fs       = require('fs');
const https    = require('https');
const XLSX     = require('xlsx');
const PptxGenJS = require('pptxgenjs');

const router = express.Router();

const DATA_DIR = process.pkg
  ? path.join(path.dirname(process.execPath), 'GoITLoop')
  : path.join(__dirname, '../../GoITLoop');

const GSX_API_BASE = 'https://api.flexvalg.dk/internalApi/v1/services/593/AppleGSX';
const GSX_API_KEY  = process.env.GSX_API_KEY;

// ── File parse cache (5 min TTL) ─────────────────────────────────────────────
const fileCache = new Map();
const FILE_TTL  = 5 * 60 * 1000;

// ── GSX result cache (24h TTL – purchase dates don't change) ─────────────────
const gsxCache = new Map();
const GSX_TTL       = 24 * 60 * 60 * 1000;
const CONFIG_DIR    = process.pkg
  ? path.join(path.dirname(process.execPath), 'config')
  : path.join(__dirname, '../../config');
const GSX_DISK_CACHE = path.join(CONFIG_DIR, 'gsx-cache.json');

// Load persisted cache from disk at startup
(function loadGsxDiskCache() {
  try {
    if (fs.existsSync(GSX_DISK_CACHE)) {
      const saved = JSON.parse(fs.readFileSync(GSX_DISK_CACHE, 'utf8'));
      let loaded = 0;
      for (const [serial, entry] of Object.entries(saved)) {
        if (entry.cachedAt && Date.now() - entry.cachedAt < GSX_TTL) {
          gsxCache.set(serial, entry);
          loaded++;
        }
      }
      if (loaded) console.log(`[GoITLoop] GSX disk cache: ${loaded} entries loaded`);
    }
  } catch (e) {
    console.warn('[GoITLoop] Could not load GSX disk cache:', e.message);
  }
})();

function saveGsxDiskCache() {
  try {
    if (!fs.existsSync(CONFIG_DIR)) fs.mkdirSync(CONFIG_DIR, { recursive: true });
    const obj = {};
    for (const [serial, entry] of gsxCache.entries()) obj[serial] = entry;
    fs.writeFileSync(GSX_DISK_CACHE, JSON.stringify(obj));
  } catch (e) {
    console.warn('[GoITLoop] Could not save GSX disk cache:', e.message);
  }
}

function excelDateToJS(serial) {
  if (typeof serial !== 'number') return null;
  return new Date(Math.round((serial - 25569) * 86400 * 1000));
}

function loadFile(filename) {
  const hit = fileCache.get(filename);
  if (hit && Date.now() - hit.cachedAt < FILE_TTL) return hit.rows;

  const filePath = path.join(DATA_DIR, filename);
  const wb = XLSX.readFile(filePath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(ws);

  const rows = raw.map(r => ({
    manufacturer:  (r['Manufacturer'] || '').trim(),
    productType:   (r['Product Type'] || '').trim(),
    model:         (r['Model'] || '').trim(),
    serialNumber:  (r['Serial Number'] || '').trim(),
    grade:         (r['Grade'] || '').trim(),
    gradeReason:   (r['Grade Reason'] || '').trim(),
    outcome:       (r['Outcome'] || '').trim(),
    loopService:   (r['Loop Service'] || '').trim(),
    batteryHealth: (r['Battery Health'] || '').trim(),
    storage:       (r['Storage'] || '').trim(),
    memory:        (r['Memory'] || '').trim(),
    processor:     (r['Processor'] || '').trim(),
    date:          excelDateToJS(r['Date']),
    customer:      (r['Delivery Name'] || '').trim(),
    city:          (r['Delivery City'] || '').trim(),
  }));

  fileCache.set(filename, { rows, cachedAt: Date.now() });
  return rows;
}

function applyFilters(rows, q) {
  return rows.filter(r => {
    if (q.manufacturer && r.manufacturer !== q.manufacturer) return false;
    if (q.productType  && r.productType  !== q.productType)  return false;
    if (q.grade        && r.grade        !== q.grade)        return false;
    if (q.outcome      && r.outcome      !== q.outcome)      return false;
    if (q.customer     && r.customer     !== q.customer)     return false;
    if (q.financeOnly  && !r.loopService.includes('FINANCE')) return false;
    if (q.dateFrom && r.date && r.date < new Date(q.dateFrom)) return false;
    if (q.dateTo   && r.date && r.date > new Date(q.dateTo))   return false;
    return true;
  });
}

function countBy(rows, key) {
  const map = {};
  for (const r of rows) {
    const v = r[key] || '(okänd)';
    map[v] = (map[v] || 0) + 1;
  }
  return map;
}

function topN(map, n = 25) {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, count]) => ({ name, count }));
}

function buildCustomerStats(rows, n = 25) {
  // Group all rows by customer
  const byCustomer = {};
  for (const r of rows) {
    const cust = r.customer || '(okänd)';
    if (!byCustomer[cust]) byCustomer[cust] = [];
    byCustomer[cust].push(r);
  }

  return Object.entries(byCustomer)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, n)
    .map(([name, custRows]) => {
      const count = custRows.length;

      // Grade counts + pct
      const gradeCounts = {};
      for (const r of custRows) {
        const g = r.grade || '?';
        gradeCounts[g] = (gradeCounts[g] || 0) + 1;
      }
      const grades = Object.fromEntries(
        Object.entries(gradeCounts).map(([g, c]) => [g, { count: c, pct: Math.round(c / count * 100) }])
      );

      // Top 3 product types
      const typeCounts = {};
      for (const r of custRows) {
        const t = r.productType || '(okänd)';
        typeCounts[t] = (typeCounts[t] || 0) + 1;
      }
      const topTypes = Object.entries(typeCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([type, c]) => ({ type, count: c }));

      // Finance: any row with FINANCE in loopService
      const financeCount = custRows.filter(r => r.loopService.includes('FINANCE')).length;
      const isFinance = financeCount > 0;

      // Outcome breakdown
      const reused   = custRows.filter(r => r.outcome.toLowerCase().includes('reused')).length;
      const recycled = custRows.filter(r => r.outcome.toLowerCase() === 'recycled').length;

      return { name, count, grades, topTypes, isFinance, financeCount, reused, recycled };
    });
}

function repairUnescapedQuotes(str) {
  let inString = false;
  let escaped  = false;
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (escaped) { out.push(c); escaped = false; continue; }
    if (c === '\\' && inString) { out.push(c); escaped = true; continue; }
    if (c === '"') {
      if (!inString) {
        inString = true;
        out.push(c);
      } else {
        const rest = str.slice(i + 1).replace(/^\s+/, '');
        const isProperEnd =
          rest.length === 0 || rest[0] === ':' || rest[0] === '}' || rest[0] === ']' ||
          /^,\s*["{\[tfn0-9\-]/.test(rest);
        if (isProperEnd) { inString = false; out.push(c); }
        else { out.push('\\', c); }
      }
    } else {
      out.push(c);
    }
  }
  return out.join('');
}

function decodeGsxResponse(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }
  if (typeof parsed !== 'string') return parsed;
  try { return JSON.parse(parsed); } catch {}
  const repaired = repairUnescapedQuotes(parsed);
  const trimmed  = repaired.replace(/[^}\]]*$/, s => {
    const last = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
    return last >= 0 ? s.slice(0, last + 1) : '';
  });
  try { return JSON.parse(trimmed); } catch { return null; }
}


function gsxFetch(serial) {
  return new Promise((resolve) => {
    const hit = gsxCache.get(serial);
    if (hit && Date.now() - hit.cachedAt < GSX_TTL) return resolve(hit.data);

    const url = new URL(GSX_API_BASE);
    url.searchParams.set('deviceid', serial);
    const options = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'GET',
      headers: { ApiKey: GSX_API_KEY },
    };

    const req = https.request(options, (apiRes) => {
      let raw = '';
      apiRes.on('data', c => (raw += c));
      apiRes.on('end', () => {
        try {
          const parsed = decodeGsxResponse(raw);
          const data = {
            productDescription: parsed?.device?.productDescription || null,
            purchaseDate:       parsed?.device?.warrantyInfo?.purchaseDate || null,
            warrantyStatus:     parsed?.device?.warrantyInfo?.warrantyStatusDescription || null,
            lookupStatus:       parsed?.lookupStatus || null,
          };
          gsxCache.set(serial, { data, cachedAt: Date.now() });
          resolve(data);
        } catch {
          resolve(null);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.setTimeout(8000, () => { req.destroy(); resolve(null); });
    req.end();
  });
}

// ── GET /go-it-loop/files ─────────────────────────────────────────────────────
router.get('/go-it-loop/files', (req, res) => {
  try {
    if (!fs.existsSync(DATA_DIR)) return res.json([]);
    const files = fs.readdirSync(DATA_DIR)
      .filter(f => /\.(xlsx|xls)$/i.test(f))
      .map(name => ({ name }));
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /go-it-loop/stats ─────────────────────────────────────────────────────
router.get('/go-it-loop/stats', (req, res) => {
  try {
    const { file, manufacturer, productType, grade, outcome, customer, financeOnly, dateFrom, dateTo } = req.query;
    if (!file) return res.status(400).json({ error: 'file krävs' });

    const allRows  = loadFile(file);
    const filtered = applyFilters(allRows, { manufacturer, productType, grade, outcome, customer, financeOnly, dateFrom, dateTo });

    const allManufacturers = [...new Set(allRows.map(r => r.manufacturer).filter(Boolean))].sort();
    const allProductTypes  = [...new Set(allRows.map(r => r.productType).filter(Boolean))].sort();
    const allGrades        = [...new Set(allRows.map(r => r.grade).filter(Boolean))].sort();
    const allOutcomes      = [...new Set(allRows.map(r => r.outcome).filter(Boolean))].sort();
    const allCustomers     = [...new Set(allRows.map(r => r.customer).filter(Boolean))].sort();

    const byManufacturer = topN(countBy(filtered, 'manufacturer'), 30);
    const byProductType  = topN(countBy(filtered, 'productType'), 20);
    const byModel        = topN(countBy(filtered, 'model'), 30);
    const byGrade        = topN(countBy(filtered, 'grade'), 10);
    const byOutcome      = topN(countBy(filtered, 'outcome'), 10);
    const byCustomer = buildCustomerStats(filtered, 25);

    const gradeReasonRaw = {};
    for (const r of filtered) {
      if (!r.grade) continue;
      if (!gradeReasonRaw[r.grade]) gradeReasonRaw[r.grade] = {};
      const reason = r.gradeReason || '(okänd)';
      gradeReasonRaw[r.grade][reason] = (gradeReasonRaw[r.grade][reason] || 0) + 1;
    }
    const byGradeReason = {};
    for (const [g, map] of Object.entries(gradeReasonRaw)) {
      byGradeReason[g] = topN(map, 20);
    }

    const monthMap = {};
    for (const r of filtered) {
      if (!r.date) continue;
      const key = r.date.toISOString().slice(0, 7);
      monthMap[key] = (monthMap[key] || 0) + 1;
    }
    const byMonth = Object.entries(monthMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, count]) => ({ month, count }));

    // Apple serials for GSX enrichment (max 200, sorted by date desc)
    const appleRows = filtered
      .filter(r => r.manufacturer.toLowerCase().includes('apple') && r.serialNumber && r.serialNumber !== 'MISSING')
      .sort((a, b) => (b.date || 0) - (a.date || 0))
      .map(r => ({
        serial:      r.serialNumber,
        model:       r.model,
        productType: r.productType,
        returnDate:  r.date ? r.date.toISOString().slice(0, 10) : null,
        grade:       r.grade,
        customer:    r.customer,
      }));

    const reused   = filtered.filter(r => r.outcome.toLowerCase().includes('reused')).length;
    const recycled = filtered.filter(r => r.outcome.toLowerCase() === 'recycled').length;
    const gradeA   = filtered.filter(r => r.grade === 'A').length;
    const gradeAB  = filtered.filter(r => r.grade === 'A' || r.grade === 'B').length;

    // Recycle drill-down: grade + grade reasons for Recycled items only
    const recycledRows = filtered.filter(r => r.outcome.toLowerCase() === 'recycled');
    const recycleByGrade = topN(countBy(recycledRows, 'grade'), 10);

    const recycleReasonRaw = {};
    for (const r of recycledRows) {
      if (!r.grade) continue;
      if (!recycleReasonRaw[r.grade]) recycleReasonRaw[r.grade] = {};
      const reason = r.gradeReason || '(okänd)';
      recycleReasonRaw[r.grade][reason] = (recycleReasonRaw[r.grade][reason] || 0) + 1;
    }
    const recycleByGradeReason = {};
    for (const [g, map] of Object.entries(recycleReasonRaw)) {
      recycleByGradeReason[g] = topN(map, 15);
    }
    // Flat top-20 reasons across all grades for recycled items
    const recycleAllReasonRaw = {};
    for (const r of recycledRows) {
      const key = `[${r.grade || '?'}] ${r.gradeReason || '(okänd)'}`;
      recycleAllReasonRaw[key] = (recycleAllReasonRaw[key] || 0) + 1;
    }
    const recycleTopReasons = topN(recycleAllReasonRaw, 20);

    res.json({
      total: filtered.length, reused, recycled, gradeA, gradeAB,
      filters: { manufacturers: allManufacturers, productTypes: allProductTypes, grades: allGrades, outcomes: allOutcomes, customers: allCustomers },
      byManufacturer, byProductType, byModel, byGrade, byGradeReason, byOutcome, byMonth, byCustomer,
      appleSerialCount: appleRows.length,
      appleSerials: appleRows,
      recycleByGrade,
      recycleByGradeReason,
      recycleTopReasons,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /go-it-loop/options – manufacturer → product types for wizard ─────────
router.get('/go-it-loop/options', (req, res) => {
  try {
    const { file, manufacturer } = req.query;
    if (!file) return res.status(400).json({ error: 'file krävs' });

    const allRows = loadFile(file);

    // All manufacturers with counts
    const mfMap = {};
    for (const r of allRows) {
      const m = r.manufacturer || '(okänd)';
      mfMap[m] = (mfMap[m] || 0) + 1;
    }
    const manufacturers = Object.entries(mfMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    // If manufacturer given → return product types for that manufacturer
    let productTypes = [];
    if (manufacturer) {
      const mfRows = allRows.filter(r => r.manufacturer === manufacturer);
      const ptMap = {};
      for (const r of mfRows) {
        const t = r.productType || '(okänd)';
        ptMap[t] = (ptMap[t] || 0) + 1;
      }
      productTypes = Object.entries(ptMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
    }

    res.json({ manufacturers, productTypes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /go-it-loop/gsx-lookup – batch GSX (max 100 serials) ────────────────
router.post('/go-it-loop/gsx-lookup', async (req, res) => {
  try {
    const { serials } = req.body || {};
    if (!Array.isArray(serials) || !serials.length)
      return res.status(400).json({ error: 'serials[] krävs' });

    const batch = [...new Set(serials.map(s => String(s).trim()).filter(Boolean))];
    const results = {};
    let fetched = 0;

    for (const serial of batch) {
      results[serial] = await gsxFetch(serial);
      fetched++;
      if (fetched % 5 === 0) await new Promise(r => setTimeout(r, 200));
    }

    // Persist updated cache to disk
    saveGsxDiskCache();

    res.json({ results, cached: batch.filter(s => {
      const h = gsxCache.get(s);
      return h && Date.now() - h.cachedAt < GSX_TTL;
    }).length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ── Extract Atea logo from template at startup ────────────────────────────────
let ateaLogoB64 = null;
(async () => {
  try {
    const JSZip = require('jszip');
    const tplPath = path.join(DATA_DIR, 'Presentation1.pptx');
    if (fs.existsSync(tplPath)) {
      const buf = fs.readFileSync(tplPath);
      const zip = await JSZip.loadAsync(buf);
      const logoBuf = await zip.files['ppt/media/image1.bin'].async('nodebuffer');
      ateaLogoB64 = 'data:image/png;base64,' + logoBuf.toString('base64');
    }
  } catch (e) { /* logo unavailable */ }
})();

// ── Template colors ────────────────────────────────────────────────────────────
const T = {
  dark:      '3C454A',   // primary text & bg accents
  green:     '008A00',   // Atea green – header bars
  white:     'FFFFFF',
  lightGray: 'F7F7F7',   // alternating table rows
  lineGray:  'DDE1E0',   // borders
  muted:     '737D85',
  goodGreen: '6CAC20',   // traffic light good
  warnYellow:'F6BD18',   // traffic light warning
  badRed:    'FF0000',   // traffic light bad
  blue:      '156082',   // accent – theme accent1
  orange:    'E97132',   // accent2
  gradeA:    '00A851',
  gradeB:    '1D6FA4',
  gradeC:    'F59E0B',
  gradeD:    'EF4444',
};
const GRADE_COLORS_MAP = { A: T.gradeA, B: T.gradeB, C: T.gradeC, D: T.gradeD };

function trafficLight(value, goodThreshold, warnThreshold, higherIsBetter = true) {
  if (higherIsBetter) {
    if (value >= goodThreshold) return T.goodGreen;
    if (value >= warnThreshold) return T.warnYellow;
    return T.badRed;
  } else {
    if (value <= goodThreshold) return T.goodGreen;
    if (value <= warnThreshold) return T.warnYellow;
    return T.badRed;
  }
}

function generateInsights(s, avgAge) {
  const total = s.total || 1;
  const reusePct   = s.reused / total * 100;
  const gradeABPct = s.gradeAB / total * 100;
  const gradeD     = s.byGrade.find(g => g.name === 'D');
  const gradeDPct  = (gradeD?.count || 0) / total * 100;
  const topModel   = s.byModel[0];
  const topReason  = s.recycleTopReasons?.[0];
  const insights   = [];

  // Reuse rate
  if (reusePct < 40) {
    insights.push({ color: T.badRed,    text: `Återbruksgraden är låg (${reusePct.toFixed(1)}%). Mer än 60% återvinns. Undersök om Grade C-enheter kan renoveras och säljas vidare istället för att återvinnas.` });
  } else if (reusePct < 60) {
    insights.push({ color: T.warnYellow, text: `Återbruksgraden är ${reusePct.toFixed(1)}%. Det finns potential att förbättra detta genom kortare avtalslängder och tidigare återtagning.` });
  } else {
    insights.push({ color: T.goodGreen, text: `God återbruksgrad (${reusePct.toFixed(1)}%). Affären fungerar väl — fokusera på att bibehålla och förstärka denna nivå.` });
  }

  // Grade D
  if (gradeDPct > 50) {
    insights.push({ color: T.badRed,    text: `${gradeDPct.toFixed(1)}% av enheterna är Grade D (EOL). Överväg att korta ned avtalslängden för att undvika att enheter når slutet av sin livscykel hos kund.` });
  } else if (gradeDPct > 25) {
    insights.push({ color: T.warnYellow, text: `${gradeDPct.toFixed(1)}% av enheterna är Grade D. Analysera vilka kunder som bidrar mest till Grade D för riktad dialog.` });
  }

  // Grade A+B
  if (gradeABPct > 65) {
    insights.push({ color: T.goodGreen, text: `${gradeABPct.toFixed(1)}% av enheterna är Grade A eller B — utmärkt skick och hög andrahandspotential på marknaden.` });
  } else if (gradeABPct < 40) {
    insights.push({ color: T.badRed,    text: `Endast ${gradeABPct.toFixed(1)}% Grade A+B. Uppmuntra kunder till bättre hantering och skydd av enheter under kontraktsperioden.` });
  }

  // Top recycle reason
  if (topReason) {
    const parts = topReason.name.match(/^\[([A-Z?])\]\s*(.*)/);
    const reason = parts ? parts[2] : topReason.name;
    insights.push({ color: T.blue, text: `Vanligaste återvinnsorsak: "${reason}" (${topReason.count} enheter, ${(topReason.count/s.recycled*100).toFixed(1)}% av återvunna). Kommunicera detta med kunden.` });
  }

  // Device age
  if (avgAge) {
    const age = parseFloat(avgAge);
    if (age > 5) {
      insights.push({ color: T.badRed,    text: `Snitt enhetsålder ${avgAge} år vid återlämning — enheterna är gamla. Kortare avtalscykler (3–4 år) ger bättre andrahandsvärde.` });
    } else if (age > 3.5) {
      insights.push({ color: T.warnYellow, text: `Snitt enhetsålder ${avgAge} år — inom acceptabel range. Bevaka att enskilda kunder inte håller enheter för länge.` });
    } else {
      insights.push({ color: T.goodGreen, text: `Snitt enhetsålder ${avgAge} år — enheter återtas i god tid och har starka förutsättningar för återbruk.` });
    }
  }

  // Top model
  if (topModel) {
    insights.push({ color: T.dark, text: `Vanligaste enhet: ${topModel.name} (${topModel.count} st). Säkerställ att det finns aktiv andrahandsmarknad för denna modell.` });
  }

  return insights.slice(0, 6);
}

// ── GET /go-it-loop/export-pptx ───────────────────────────────────────────────
router.get('/go-it-loop/export-pptx', async (req, res) => {
  try {
    const { file, manufacturer, productType, grade, outcome, customer, financeOnly, dateFrom, dateTo } = req.query;
    if (!file) return res.status(400).json({ error: 'file krävs' });

    const allRows  = loadFile(file);
    const filtered = applyFilters(allRows, { manufacturer, productType, grade, outcome, customer, financeOnly, dateFrom, dateTo });
    const s = (() => {
      const total    = filtered.length;
      const reused   = filtered.filter(r => r.outcome.toLowerCase().includes('reused')).length;
      const recycled = filtered.filter(r => r.outcome.toLowerCase() === 'recycled').length;
      const gradeA   = filtered.filter(r => r.grade === 'A').length;
      const gradeAB  = filtered.filter(r => r.grade === 'A' || r.grade === 'B').length;
      const byGrade    = topN(countBy(filtered, 'grade'), 10);
      const byModel    = topN(countBy(filtered, 'model'), 10);
      const byOutcome  = topN(countBy(filtered, 'outcome'), 8);
      const byCustomer = buildCustomerStats(filtered, 12);

      const recycledRows = filtered.filter(r => r.outcome.toLowerCase() === 'recycled');
      const recycleByGrade = topN(countBy(recycledRows, 'grade'), 10);
      const recycleAllReasonRaw = {};
      for (const r of recycledRows) {
        const key = `[${r.grade || '?'}] ${r.gradeReason || '(okänd)'}`;
        recycleAllReasonRaw[key] = (recycleAllReasonRaw[key] || 0) + 1;
      }
      const recycleTopReasons = topN(recycleAllReasonRaw, 15);
      return { total, reused, recycled, gradeA, gradeAB, byGrade, byModel, byOutcome, byCustomer, recycleByGrade, recycleTopReasons };
    })();

    // Device age from GSX cache
    const ageYears = [];
    for (const r of filtered) {
      if (!r.serialNumber || !r.date) continue;
      const gsx = gsxCache.get(r.serialNumber);
      if (!gsx?.data?.purchaseDate) continue;
      const purchase = new Date(gsx.data.purchaseDate);
      if (isNaN(purchase)) continue;
      const y = (r.date - purchase) / (365.25 * 24 * 3600 * 1000);
      if (y > 0 && y < 20) ageYears.push(y);
    }
    const avgAge = ageYears.length
      ? (ageYears.reduce((a, b) => a + b, 0) / ageYears.length).toFixed(1)
      : null;

    const insights = generateInsights(s, avgAge);

    const fmt   = n => Number(n).toLocaleString('sv-SE');
    const pct   = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–';
    const dateLabel = [dateFrom, dateTo].filter(Boolean).join(' – ') || 'Alla datum';
    const mfLabel   = manufacturer || 'Alla tillverkare';

    // ── Init pptx ─────────────────────────────────────────────────────────────
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5

    // ── Helpers ───────────────────────────────────────────────────────────────
    const FONT = 'Arial';

    function addLogo(slide) {
      if (ateaLogoB64) {
        slide.addImage({ data: ateaLogoB64, x: 0.28, y: 0.18, w: 1.3, h: 0.42 });
      }
    }

    function addPageHeader(slide, title, sub = '') {
      // Top green bar
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.85, fill: { color: T.dark } });
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 0.06, fill: { color: T.green } });
      addLogo(slide);
      slide.addText(title, { x: 1.8, y: 0.1, w: 8.5, h: 0.45, fontSize: 22, bold: true, color: T.white, fontFace: FONT });
      if (sub) slide.addText(sub, { x: 1.8, y: 0.52, w: 10, h: 0.28, fontSize: 10, color: 'AAAAAA', fontFace: FONT });
      // Date/filter badge top-right
      slide.addText(`${mfLabel}  ·  ${dateLabel}`, { x: 8.5, y: 0.57, w: 4.5, h: 0.25, fontSize: 8, color: '888888', fontFace: FONT, align: 'right' });
    }

    function tableHeaderRow(cols, colColors) {
      return cols.map((text, i) => ({
        text,
        options: {
          bold: true, color: T.white,
          fill: colColors?.[i] || T.green,
          fontFace: FONT, fontSize: 10,
          align: 'center', valign: 'middle',
          border: [
            { type: 'none' }, { type: 'none' },
            { pt: 1, color: T.lineGray, type: 'solid' },
            { type: 'none' },
          ],
        }
      }));
    }

    function tableCell(text, opts = {}) {
      return {
        text: String(text),
        options: {
          fontFace: FONT, fontSize: 10,
          color: opts.color || T.dark,
          bold: opts.bold || false,
          fill: opts.fill || T.white,
          align: opts.align || 'left',
          valign: 'middle',
          border: [
            { type: 'none' }, { type: 'none' },
            { pt: 1, color: T.lineGray, type: 'solid' },
            { type: 'none' },
          ],
          ...opts,
        }
      };
    }

    function altFill(i) { return i % 2 === 0 ? T.white : T.lightGray; }

    // ── SLIDE 1: TITEL ────────────────────────────────────────────────────────
    const s1 = pptx.addSlide();
    // Dark background hero
    s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: T.dark } });
    s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.45, h: 7.5, fill: { color: T.green } });
    s1.addShape(pptx.ShapeType.rect, { x: 0.45, y: 3.55, w: 12.88, h: 0.06, fill: { color: T.green } });

    addLogo(s1);

    s1.addText('Återtagsanalys', { x: 0.7, y: 1.1, w: 11, h: 0.6, fontSize: 18, color: '9BB8D4', fontFace: FONT, bold: false });
    s1.addText(mfLabel, { x: 0.7, y: 1.65, w: 11, h: 1.1, fontSize: 48, bold: true, color: T.white, fontFace: FONT });
    s1.addText(`${file}  ·  ${dateLabel}${financeOnly === '1' ? '  ·  FINANS' : ''}`, {
      x: 0.7, y: 2.85, w: 11, h: 0.4, fontSize: 13, color: '9BB8D4', fontFace: FONT,
    });

    // 3 hero KPI boxes
    const heroKpis = [
      { label: 'Återtagna enheter', value: fmt(s.total), color: T.green },
      { label: 'Återbruksgrad', value: pct(s.reused, s.total), color: trafficLight(s.reused/s.total*100, 60, 40) },
      { label: 'Grade A+B', value: pct(s.gradeAB, s.total), color: trafficLight(s.gradeAB/s.total*100, 65, 45) },
    ];
    heroKpis.forEach((kpi, i) => {
      const x = 0.7 + i * 4.1;
      s1.addShape(pptx.ShapeType.rect, { x, y: 3.85, w: 3.8, h: 1.5, fill: { color: '2A3540' } });
      s1.addShape(pptx.ShapeType.rect, { x, y: 3.85, w: 3.8, h: 0.06, fill: { color: kpi.color } });
      s1.addText(kpi.label, { x: x + 0.15, y: 3.95, w: 3.5, h: 0.3, fontSize: 10, color: '9BB8D4', fontFace: FONT });
      s1.addText(kpi.value, { x: x + 0.15, y: 4.23, w: 3.5, h: 0.8, fontSize: 36, bold: true, color: kpi.color, fontFace: FONT });
    });

    s1.addText(`Antal insikter: ${insights.length}  ·  Genererad ${new Date().toLocaleDateString('sv-SE')}`, {
      x: 0.7, y: 5.6, w: 11, h: 0.3, fontSize: 9, color: '555F65', fontFace: FONT,
    });

    // ── SLIDE 2: NYCKELTAL ────────────────────────────────────────────────────
    const s2 = pptx.addSlide();
    addPageHeader(s2, 'Nyckeltal', `${fmt(s.total)} enheter totalt`);

    const kpis = [
      { label: 'Återanvänds (Reuse)', value: fmt(s.reused), sub: pct(s.reused, s.total), color: trafficLight(s.reused/s.total*100, 60, 40) },
      { label: 'Återvinns (Recycle)', value: fmt(s.recycled), sub: pct(s.recycled, s.total), color: trafficLight(s.recycled/s.total*100, 30, 50, false) },
      { label: 'Grade A', value: fmt(s.gradeA), sub: pct(s.gradeA, s.total), color: T.gradeA },
      { label: 'Grade A+B', value: fmt(s.gradeAB), sub: pct(s.gradeAB, s.total), color: trafficLight(s.gradeAB/s.total*100, 65, 45) },
      { label: 'Totalt återtagna', value: fmt(s.total), sub: 'enheter', color: T.blue },
      ...(avgAge ? [{ label: 'Snitt enhetsålder', value: avgAge + ' år', sub: `${ageYears.length} GSX-uppslag`, color: trafficLight(parseFloat(avgAge), 3.5, 5, false) }] : []),
    ];

    kpis.forEach((kpi, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 0.3 + col * 4.3, y = 1.1 + row * 1.65;
      s2.addShape(pptx.ShapeType.rect, { x, y, w: 4.0, h: 1.45, fill: { color: T.white }, line: { color: T.lineGray, width: 1 } });
      s2.addShape(pptx.ShapeType.rect, { x, y, w: 4.0, h: 0.07, fill: { color: kpi.color } });
      s2.addText(kpi.label, { x: x + 0.15, y: y + 0.13, w: 3.7, h: 0.3, fontSize: 9, bold: true, color: T.muted, fontFace: FONT });
      s2.addText(kpi.value, { x: x + 0.15, y: y + 0.43, w: 3.7, h: 0.65, fontSize: 28, bold: true, color: kpi.color, fontFace: FONT });
      s2.addText(kpi.sub,   { x: x + 0.15, y: y + 1.1,  w: 3.7, h: 0.27, fontSize: 9, color: T.muted, fontFace: FONT });
    });

    // Insight callout box bottom
    if (insights[0]) {
      s2.addShape(pptx.ShapeType.rect, { x: 0.3, y: 4.55, w: 12.73, h: 0.75, fill: { color: 'F0F4F0' }, line: { color: T.lineGray, width: 1 } });
      s2.addShape(pptx.ShapeType.rect, { x: 0.3, y: 4.55, w: 0.07, h: 0.75, fill: { color: insights[0].color } });
      s2.addText('💡 ' + insights[0].text, { x: 0.55, y: 4.62, w: 12.3, h: 0.6, fontSize: 10, color: T.dark, fontFace: FONT, wrap: true });
    }

    // ── SLIDE 3: GRADE-FÖRDELNING ─────────────────────────────────────────────
    const s3 = pptx.addSlide();
    addPageHeader(s3, 'Grade-fördelning', 'Mål: maximera Grade A och B');

    // Bar chart
    const gradeChartData = [{ name: 'Enheter', labels: s.byGrade.map(d => 'Grade ' + d.name), values: s.byGrade.map(d => d.count) }];
    s3.addChart(pptx.ChartType.bar, gradeChartData, {
      x: 0.3, y: 1.1, w: 6.5, h: 4.6,
      barDir: 'col',
      chartColors: s.byGrade.map(d => GRADE_COLORS_MAP[d.name] || T.muted),
      showTitle: false, showLegend: false,
      showValue: true, dataLabelFontSize: 11, dataLabelColor: T.white, dataLabelBold: true,
      catAxisLabelFontSize: 13, catAxisLabelColor: T.dark,
      valAxisHidden: true, barGrouping: 'clustered',
    });

    // Grade table right side
    const gradeTableRows = [
      tableHeaderRow(['Grade', 'Antal', 'Andel', 'Återbruk', 'Återvinns']),
      ...s.byGrade.map((d, i) => {
        const gradeFiltered = filtered.filter(r => r.grade === d.name);
        const grReused   = gradeFiltered.filter(r => r.outcome.toLowerCase().includes('reused')).length;
        const grRecycled = gradeFiltered.filter(r => r.outcome.toLowerCase() === 'recycled').length;
        return [
          tableCell('Grade ' + d.name, { bold: true, color: GRADE_COLORS_MAP[d.name] || T.dark, fill: altFill(i) }),
          tableCell(fmt(d.count), { align: 'right', fill: altFill(i) }),
          tableCell(pct(d.count, s.total), { align: 'right', fill: altFill(i) }),
          tableCell(pct(grReused, d.count), { align: 'right', color: T.goodGreen, bold: true, fill: altFill(i) }),
          tableCell(pct(grRecycled, d.count), { align: 'right', color: T.badRed, fill: altFill(i) }),
        ];
      }),
      [
        tableCell('TOTALT', { bold: true, fill: T.lightGray }),
        tableCell(fmt(s.total), { align: 'right', bold: true, fill: T.lightGray }),
        tableCell('100%', { align: 'right', bold: true, fill: T.lightGray }),
        tableCell(pct(s.reused, s.total), { align: 'right', color: T.goodGreen, bold: true, fill: T.lightGray }),
        tableCell(pct(s.recycled, s.total), { align: 'right', color: T.badRed, fill: T.lightGray }),
      ],
    ];
    s3.addTable(gradeTableRows, {
      x: 7.1, y: 1.15, w: 5.9, rowH: 0.42,
      colW: [1.4, 1.0, 1.0, 1.2, 1.3],
      border: { type: 'solid', color: T.lineGray, pt: 1 },
      fontFace: FONT, fontSize: 10,
    });

    // ── SLIDE 4: ÅTERVINNS-ANALYS ─────────────────────────────────────────────
    const s4 = pptx.addSlide();
    addPageHeader(s4, 'Varför återvinns enheterna?', `${fmt(s.recycled)} enheter återvunna (${pct(s.recycled, s.total)} av totalt)`);

    const topReasons = s.recycleTopReasons.slice(0, 12);
    const reasonRows = [
      tableHeaderRow(['#', 'Grade', 'Anledning', 'Antal', 'Andel av återvunna']),
      ...topReasons.map((r, i) => {
        const parts = r.name.match(/^\[([A-Z?])\]\s*(.*)/);
        const g = parts ? parts[1] : '?';
        const reason = parts ? parts[2] : r.name;
        return [
          tableCell(String(i + 1), { align: 'center', color: T.muted, fill: altFill(i) }),
          tableCell('Grade ' + g, { bold: true, color: GRADE_COLORS_MAP[g] || T.dark, fill: altFill(i) }),
          tableCell(reason, { fill: altFill(i) }),
          tableCell(fmt(r.count), { align: 'right', bold: true, fill: altFill(i) }),
          tableCell(pct(r.count, s.recycled), { align: 'right', fill: altFill(i) }),
        ];
      }),
    ];
    s4.addTable(reasonRows, {
      x: 0.3, y: 1.15, w: 12.73, rowH: 0.38,
      colW: [0.5, 1.3, 7.5, 1.4, 2.03],
      border: { type: 'solid', color: T.lineGray, pt: 1 },
      fontFace: FONT, fontSize: 10,
    });

    // Grade breakdown of recycled (bottom bar)
    const rcGradeText = s.recycleByGrade.map(d =>
      `Grade ${d.name}: ${fmt(d.count)} (${pct(d.count, s.recycled)})`
    ).join('   ·   ');
    s4.addShape(pptx.ShapeType.rect, { x: 0.3, y: 6.45, w: 12.73, h: 0.65, fill: { color: T.lightGray }, line: { color: T.lineGray, width: 1 } });
    s4.addText(rcGradeText, { x: 0.45, y: 6.52, w: 12.43, h: 0.5, fontSize: 10, color: T.dark, fontFace: FONT });

    // ── SLIDE 5: TOPP MODELLER ────────────────────────────────────────────────
    const s5 = pptx.addSlide();
    addPageHeader(s5, 'Topp modeller', `De ${s.byModel.length} vanligaste modellerna`);

    const modelRows = [
      tableHeaderRow(['#', 'Modell', 'Antal', 'Andel', 'Återbruk', 'Återvinns']),
      ...s.byModel.map((d, i) => {
        const mRows = filtered.filter(r => r.model === d.name);
        const mReused   = mRows.filter(r => r.outcome.toLowerCase().includes('reused')).length;
        const mRecycled = mRows.filter(r => r.outcome.toLowerCase() === 'recycled').length;
        return [
          tableCell(String(i + 1), { align: 'center', color: T.muted, fill: altFill(i) }),
          tableCell(d.name, { bold: i === 0, fill: altFill(i) }),
          tableCell(fmt(d.count), { align: 'right', bold: true, fill: altFill(i) }),
          tableCell(pct(d.count, s.total), { align: 'right', fill: altFill(i) }),
          tableCell(pct(mReused, d.count), { align: 'right', color: T.goodGreen, bold: true, fill: altFill(i) }),
          tableCell(pct(mRecycled, d.count), { align: 'right', color: T.badRed, fill: altFill(i) }),
        ];
      }),
    ];
    s5.addTable(modelRows, {
      x: 0.3, y: 1.15, w: 12.73, rowH: 0.4,
      colW: [0.5, 5.5, 1.4, 1.3, 2.0, 2.03],
      border: { type: 'solid', color: T.lineGray, pt: 1 },
      fontFace: FONT, fontSize: 10,
    });

    // ── SLIDE 6: TOPP KUNDER ──────────────────────────────────────────────────
    const s6 = pptx.addSlide();
    addPageHeader(s6, 'Topp kunder', `De ${Math.min(s.byCustomer.length, 12)} största kunderna`);

    const custRows = [
      tableHeaderRow(['#', 'Kund', 'Finans', 'Enheter', 'Andel', 'Grade A+B', 'Återbruk']),
      ...s.byCustomer.slice(0, 12).map((c, i) => {
        const abPct = ((c.grades?.A?.count || 0) + (c.grades?.B?.count || 0)) / c.count * 100;
        const reusePctC = c.reused / c.count * 100;
        return [
          tableCell(String(i + 1), { align: 'center', color: T.muted, fill: altFill(i) }),
          tableCell(c.name, { fill: altFill(i) }),
          tableCell(c.isFinance ? '💳 Ja' : '–', { align: 'center', color: c.isFinance ? T.blue : T.muted, bold: c.isFinance, fill: altFill(i) }),
          tableCell(fmt(c.count), { align: 'right', bold: true, fill: altFill(i) }),
          tableCell(pct(c.count, s.total), { align: 'right', fill: altFill(i) }),
          tableCell(abPct.toFixed(1) + '%', { align: 'right', color: trafficLight(abPct, 65, 45), bold: true, fill: altFill(i) }),
          tableCell(reusePctC.toFixed(1) + '%', { align: 'right', color: trafficLight(reusePctC, 60, 40), bold: true, fill: altFill(i) }),
        ];
      }),
    ];
    s6.addTable(custRows, {
      x: 0.3, y: 1.15, w: 12.73, rowH: 0.38,
      colW: [0.5, 4.2, 1.1, 1.3, 1.2, 1.5, 2.93],
      border: { type: 'solid', color: T.lineGray, pt: 1 },
      fontFace: FONT, fontSize: 10,
    });

    // ── SLIDE 7: ENHETSÅLDER (om GSX-data finns) ──────────────────────────────
    if (ageYears.length > 0) {
      const s7 = pptx.addSlide();
      addPageHeader(s7, 'Enhetsålder', `Inköpsdatum (GSX) vs återlämnandedatum — ${ageYears.length} enheter`);

      const buckets   = ['0–1 år', '1–2 år', '2–3 år', '3–4 år', '4–5 år', '5+ år'];
      const bucketCnt = [0, 0, 0, 0, 0, 0];
      for (const y of ageYears) bucketCnt[Math.min(Math.floor(y), 5)]++;

      s7.addChart(pptx.ChartType.bar, [{ name: 'Enheter', labels: buckets, values: bucketCnt }], {
        x: 0.3, y: 1.1, w: 7.5, h: 4.8,
        barDir: 'col', chartColors: Array(6).fill(T.blue),
        showTitle: false, showLegend: false,
        showValue: true, dataLabelFontSize: 12,
        catAxisLabelFontSize: 12, valAxisHidden: true,
      });

      // Stats table right
      const ageStats = [
        tableHeaderRow(['Statistik', 'Värde']),
        [tableCell('Snitt ålder',   { fill: T.white }), tableCell(avgAge + ' år',                             { align: 'right', bold: true, color: trafficLight(parseFloat(avgAge), 3.5, 5, false) })],
        [tableCell('Kortaste',      { fill: T.lightGray }), tableCell(Math.min(...ageYears).toFixed(1) + ' år', { align: 'right', fill: T.lightGray })],
        [tableCell('Längsta',       { fill: T.white }), tableCell(Math.max(...ageYears).toFixed(1) + ' år',   { align: 'right' })],
        [tableCell('Antal uppslag', { fill: T.lightGray }), tableCell(String(ageYears.length),                 { align: 'right', fill: T.lightGray })],
      ];
      s7.addTable(ageStats, {
        x: 8.2, y: 1.2, w: 4.8, rowH: 0.55,
        colW: [2.8, 2.0],
        border: { type: 'solid', color: T.lineGray, pt: 1 },
        fontFace: FONT, fontSize: 12,
      });
    }

    // ── SLIDE 8: REKOMMENDATIONER ─────────────────────────────────────────────
    const s8 = pptx.addSlide();
    addPageHeader(s8, 'Rekommendationer & Insikter', 'Baserat på aktuell data — åtgärder för att förbättra återtagsaffären');

    insights.forEach((ins, i) => {
      const y = 1.2 + i * 0.95;
      s8.addShape(pptx.ShapeType.rect, { x: 0.3, y, w: 12.73, h: 0.82, fill: { color: T.white }, line: { color: T.lineGray, width: 1 } });
      s8.addShape(pptx.ShapeType.rect, { x: 0.3, y, w: 0.08, h: 0.82, fill: { color: ins.color } });
      // colored dot
      s8.addShape(pptx.ShapeType.ellipse, { x: 0.55, y: y + 0.28, w: 0.27, h: 0.27, fill: { color: ins.color } });
      s8.addText(ins.text, { x: 0.95, y: y + 0.08, w: 11.8, h: 0.65, fontSize: 11, color: T.dark, fontFace: FONT, wrap: true });
    });

    // ── Deliver ───────────────────────────────────────────────────────────────
    const buf = await pptx.write({ outputType: 'nodebuffer' });
    const fname = `GoITLoop-${mfLabel.replace(/[^a-zA-Z0-9]/g, '_')}-${new Date().toISOString().slice(0, 10)}.pptx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    res.send(buf);
  } catch (err) {
    console.error('PPT error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
