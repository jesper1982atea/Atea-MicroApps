'use strict';
const express    = require('express');
const router     = express.Router();
const graphState = require('../../config/graph-state');

// ── SharePoint config ─────────────────────────────────────────────────────────
const SP_HOSTNAME  = 'atea.sharepoint.com';
const SP_SITE_PATH = '/sites/SE-Sommarleveranser2020';
const SP_LIST_NAME = 'Projektplaneringen 1.0';
const GRAPH_BASE   = 'https://graph.microsoft.com/v1.0';

// ── Cache ─────────────────────────────────────────────────────────────────────
let cachedData = null;
let cachedMeta = null;
let cachedAt   = 0;
const CACHE_TTL = 5 * 60 * 1000;

let spSiteId = null;
let spListId = null;

// ── SharePoint field name → our canonical column name mapping ─────────────────
// SharePoint internal names encode spaces as _x0020_ and may differ from display names.
// This map is built from known column names in the list.
const SP_FIELD_MAP = {
  // Identity / common
  'Title':                          'Kundnamn',
  'Kundnamn':                       'Kundnamn',
  'ProjektID':                      'ProjektID',
  'Gjort_x0020_val':                'Gjort val',
  'GjortVal':                       'Gjort val',

  // Status columns
  'Status_x0020_ASG':               'Status ASG',
  'StatusASG':                      'Status ASG',
  'Status_x0020_CR':                'Status CR',
  'StatusCR':                       'Status CR',
  'Status_x0020_PS':                'Status PS',
  'StatusPS':                       'Status PS',
  'Status_x0020_ink_x00f6_p':       'Status inköp',
  'Statusinköp':                    'Status inköp',
  'Status_x0020_ink_x00F6_p':       'Status inköp',

  // Volume
  'Total_x0020_Volym':              'Total Volym',
  'TotalVolym':                     'Total Volym',
  'OrderTotQty':                    'OrderTotQty',

  // Vendor / product
  'Leverant_x00f6_r':               'Leverantör',
  'Leverant_x00F6_r':               'Leverantör',
  'Leverantör':                     'Leverantör',
  'Artnr_x0020_Systemenhet':        'Artnr Systemenhet',
  'ARTNRSYSTEMENHET_X002B_FYSISKATI': 'Artnr Systemenhet',
  'Art_x0020_nr_x0020_tillbeh_x00f6_r': 'Art nr tillbehör',
  'Art_x0020_nr_x0020_tillbeh_x00F6_r': 'Art nr tillbehör',
  'Konfigtj_x00e4_nst_x002f_er_x0020_eller_x0020_produktorder': 'Konfigtjänst/er eller produktorder',
  'Tj_x00e4_nsteinneh_x00e5_ll':    'Tjänsteinnehåll',

  // Delivery
  '_x00d6_nskad_x0020_Leveransstart': 'Önskad Leveransstart',
  '_x00d6_nskad_x0020_Leveransslut':  'Önskad Leveransslut',
  'ÖnskadLeveransstart':            'Önskad Leveransstart',
  'ÖnskadLeveransslut':             'Önskad Leveransslut',
  'Leveransplan':                   'Leveransplan',
  'Leveranss_x00e4_tt':             'Leveranssätt',
  'Leveranstj_x00e4_nst':           'Leveranstjänst',
  'Specialtransport':               'Specialtransport',
  'FETA':                           'FETA',
  'MonDate':                        'MonDate',
  'Number_x0020_MonDate':           'Number MonDate',
  'NumberMonDate':                  'Number MonDate',
  'Ny_x0020_tid_x0020_inlev_x0020_h_x00e5_rdvara_x002f_tillbeh_x00f6_r_x0020__x0028_vecka_x0029_': 'Ny tid inlev hårdvara/tillbehör (vecka)',
  'Ny_x0020_tid_x0020_inlev': 'Ny tid inlev hårdvara/tillbehör (vecka)',

  // Order
  'K2_x002f_K3_x002f_Skarp_x0020_order': 'K2/K3/Skarp order',
  'Orderl_x00e4_ggning':            'Orderläggning',
  'Inleverans_x0020_av_x0020_h_x00e5_rdvara': 'Inleverans av hårdvara och tillbehör',
  'ASG':                            'ASG',

  // Responsible
  'Ansvarig_x0020_Aff_x00e4_rss_x00e4_kring': 'Ansvarig Affärssäkring',
  'AnsvarigAffärssäkring':          'Ansvarig Affärssäkring',
  'Ansvarig_x0020_Customer_x0020_Relations': 'Ansvarig Customer Relations',
  'AnsvarigCustomerRelations':      'Ansvarig Customer Relations',
  'Land_x0020__x002f__x0020_Region': 'Land / Region',
  'LandRegion':                     'Land / Region',
  'Logistik_x0020__x0020_Center':   'Logistik  Center',
  'LogistikCenter':                 'Logistik  Center',
  'Uppdragsgivare':                 'Uppdragsgivare',

  // Progress / pct
  'DeliveredPct':                   'DeliveredPct',
  'DelivQty':                       'DelivQty',
  'UnconfPct':                      'UnconfPct',
  'EstPct':                         'EstPct',
  'TrackPct':                       'TrackPct',

  // Tech / pilot
  'Image_x0020_klar':               'Image klar',
  'HW_x0020_Pilot':                 'HW Pilot',
  'Pilot_x0020_1_x0020_start':      'Pilot 1 start',
  'Pilot_x0020_2_x0020_start':      'Pilot 2 start',
  'Tj_x00e4_nst_x002f_Pilot_x0020_Godk_x00e4_nd': 'Tjänst/Pilot Godkänd',
  'Kaptest_x0020_HW':               'Kaptest HW',
  'Kaptest':                        'Kaptest',
  'Produktion_x0020_Start_x002d_Slut': 'Produktion Start-Slut',
  'Redo_x0020_f_x00f6_r_x0020_reservation': 'Redo för reservation',
  'Googlelicens_x0020_OK_x003f_':   'Googlelicens OK?',

  // Audit
  '_x00c4_ndrat':                   'Ändrat',
  '_x00c4_ndrades_x0020_av':        'Ändrades av',
};

// Array fields that should be parsed as JSON arrays in SharePoint (multi-value columns)
const ARRAY_FIELDS = new Set([
  'Leverantör', 'Konfigtjänst/er eller produktorder', 'Tjänsteinnehåll',
]);

// Fields to skip (SharePoint internal metadata)
const SP_SKIP_FIELDS = new Set([
  '@odata.etag','id','createdDateTime','lastModifiedDateTime','webUrl',
  'createdBy','lastModifiedBy','parentReference','contentType',
  'fields@odata.context','_UIVersionString','Attachments','Edit',
  'LinkTitleNoMenu','LinkTitle','DocIcon','ItemChildCount','FolderChildCount',
  'AppAuthor','AppEditor','CheckedOutUserId','SMTotalSize',
]);

// ── Graph helper ──────────────────────────────────────────────────────────────
async function graphGet(url, token) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Graph ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

// Fetch all pages of a paged Graph response
async function graphGetAll(url, token) {
  const items = [];
  let next = url;
  while (next) {
    const page = await graphGet(next, token);
    items.push(...(page.value || []));
    next = page['@odata.nextLink'] || null;
  }
  return items;
}

// ── SharePoint list fetcher ───────────────────────────────────────────────────
async function fetchFromSharePoint(token) {
  // Cache site + list IDs across calls
  if (!spSiteId) {
    const site = await graphGet(`${GRAPH_BASE}/sites/${SP_HOSTNAME}:${SP_SITE_PATH}`, token);
    spSiteId = site.id;
  }

  if (!spListId) {
    const lists = await graphGetAll(
      `${GRAPH_BASE}/sites/${spSiteId}/lists?$select=id,displayName&$top=200`,
      token
    );
    const found = lists.find(l =>
      l.displayName === SP_LIST_NAME ||
      l.displayName.toLowerCase() === SP_LIST_NAME.toLowerCase()
    );
    if (!found) {
      const names = lists.map(l => `"${l.displayName}"`).join(', ');
      throw new Error(`Lista "${SP_LIST_NAME}" hittades inte. Tillgängliga listor: ${names}`);
    }
    spListId = found.id;
  }

  const rawItems = await graphGetAll(
    `${GRAPH_BASE}/sites/${spSiteId}/lists/${spListId}/items?$expand=fields&$top=200`,
    token
  );

  return mapSharePointItems(rawItems);
}

// Build a lowercase lookup for case-insensitive fallback
const SP_FIELD_MAP_LOWER = Object.fromEntries(
  Object.entries(SP_FIELD_MAP).map(([k, v]) => [k.toLowerCase(), v])
);

// Map raw SharePoint items → our canonical row format
function mapSharePointItems(items) {
  return items.map(item => {
    const fields = item.fields || {};
    const row = {};

    for (const [spKey, spVal] of Object.entries(fields)) {
      if (SP_SKIP_FIELDS.has(spKey)) continue;

      // Look up canonical name — exact first, then case-insensitive fallback
      const canonical = SP_FIELD_MAP[spKey]
        || SP_FIELD_MAP_LOWER[spKey.toLowerCase()]
        || spKey;
      let val = spVal;

      if (Array.isArray(val)) {
        row[canonical] = ARRAY_FIELDS.has(canonical) ? val.map(String) : val.join(', ');
      } else if (val === null || val === undefined) {
        row[canonical] = '';
      } else if (ARRAY_FIELDS.has(canonical) && typeof val === 'string') {
        row[canonical] = (() => {
          const t = val.trim();
          if (t.startsWith('[')) { try { return JSON.parse(t); } catch {} }
          return t ? [t] : [];
        })();
      } else {
        row[canonical] = String(val);
      }
    }
    return row;
  });
}

// ── CSV parser ────────────────────────────────────────────────────────────────
// (removed – app now requires Graph token / SharePoint)

// ── Build meta ────────────────────────────────────────────────────────────────
function buildMeta(rows) {
  const filterCols = [
    'Status ASG', 'Status CR', 'Status PS', 'Leverantör',
    'Land / Region', 'Logistik  Center', 'Ansvarig Affärssäkring',
    'Ansvarig Customer Relations', 'Uppdragsgivare',
  ];
  const meta = {};
  filterCols.forEach(col => {
    const vals = new Set();
    rows.forEach(r => {
      const v = r[col];
      if (Array.isArray(v)) v.forEach(x => x && vals.add(x.trim()));
      else if (v) vals.add(v);
    });
    meta[col] = [...vals].filter(Boolean).sort();
  });
  meta.totalProjects = rows.length;
  meta.totalVolume   = rows.reduce((s, r) => s + (parseInt(r['Total Volym']) || 0), 0);
  return meta;
}

// ── Main load (SharePoint only) ───────────────────────────────────────────────
async function loadData(forceRefresh = false) {
  if (!forceRefresh && cachedData && Date.now() - cachedAt < CACHE_TTL) {
    return { rows: cachedData, meta: cachedMeta };
  }

  const token = graphState.graphToken?.token;
  if (!token) {
    return { noToken: true, error: 'Inget Graph-token. Logga in via Inställningar.' };
  }

  const rows = await fetchFromSharePoint(token);
  const meta = buildMeta(rows);
  cachedData = rows; cachedMeta = meta; cachedAt = Date.now();
  return { rows, meta };
}

// ── Routes ────────────────────────────────────────────────────────────────────
router.get('/skolutrullning/data', async (_req, res) => {
  try {
    const result = await loadData();
    if (result.noToken) return res.status(401).json(result);
    if (result.error)   return res.status(500).json(result);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/skolutrullning/reload', async (_req, res) => {
  cachedData = null; cachedAt = 0; spSiteId = null; spListId = null;
  try {
    const result = await loadData(true);
    if (result.noToken) return res.status(401).json(result);
    if (result.error)   return res.status(500).json(result);
    res.json({ rows: result.rows.length, meta: result.meta });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Debug: show raw SharePoint field names
router.get('/skolutrullning/sp-fields', async (_req, res) => {
  const token = graphState.graphToken?.token;
  if (!token) return res.status(401).json({ error: 'Inget Graph-token.' });
  try {
    if (!spSiteId) {
      const site = await graphGet(`${GRAPH_BASE}/sites/${SP_HOSTNAME}:${SP_SITE_PATH}`, token);
      spSiteId = site.id;
    }
    if (!spListId) {
      const lists = await graphGetAll(`${GRAPH_BASE}/sites/${spSiteId}/lists?$select=id,displayName&$top=200`, token);
      const found = lists.find(l => l.displayName.toLowerCase() === SP_LIST_NAME.toLowerCase());
      if (!found) return res.status(404).json({ error: `Lista "${SP_LIST_NAME}" hittades inte.` });
      spListId = found.id;
    }
    const items = await graphGetAll(`${GRAPH_BASE}/sites/${spSiteId}/lists/${spListId}/items?$expand=fields&$top=3`, token);
    const fields = items[0]?.fields || {};
    const mapping = Object.keys(fields)
      .filter(k => !SP_SKIP_FIELDS.has(k))
      .map(k => ({ spField: k, canonical: SP_FIELD_MAP[k] || '(ej mappad)', sampleValue: String(fields[k] || '').slice(0, 60) }));
    res.json({ siteId: spSiteId, listId: spListId, fields: mapping });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;


