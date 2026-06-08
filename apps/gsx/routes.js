'use strict';
const express = require('express');
const https = require('https');
const router = express.Router();

const API_BASE = 'https://api.flexvalg.dk/internalApi/v1/services/593/AppleGSX';
const API_KEY  = process.env.GSX_API_KEY;

/**
 * Repairs JSON strings that contain unescaped quotes inside string values.
 * Scans character-by-character; when inside a string and a `"` is found,
 * looks ahead to decide if it's a legitimate string-end (followed by `:`, `,`, `}`, `]`)
 * or an unescaped quote within the value (followed by anything else).
 */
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
        // Look ahead: is this a proper string-end?
        const rest = str.slice(i + 1).replace(/^\s+/, '');
        const isProperEnd =
          rest.length === 0  ||
          rest[0] === ':'    ||   // key followed by value
          rest[0] === '}'    ||   // end of object
          rest[0] === ']'    ||   // end of array
          /^,\s*["{\[tfn0-9\-]/.test(rest); // comma followed by a valid JSON value/key

        if (isProperEnd) {
          inString = false;
          out.push(c);
        } else {
          out.push('\\', c); // escape the rogue quote
        }
      }
    } else {
      out.push(c);
    }
  }
  return out.join('');
}

/**
 * Handles double-encoded JSON from the external API.
 * Returns a parsed object, or null if parsing fails completely.
 */
function decodeApiResponse(raw) {
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }

  // Not double-encoded — return as-is
  if (typeof parsed !== 'string') return parsed;

  // Double-encoded: try straight inner parse first
  try { return JSON.parse(parsed); } catch {}

  // Inner JSON is malformed (e.g. unescaped quotes in configDescription)
  const repaired = repairUnescapedQuotes(parsed);

  // Strip any trailing garbage (e.g. stray `"` after the closing `}}`)
  const trimmed = repaired.replace(/[^}\]]*$/, s => {
    // Keep only until the last } or ]
    const last = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
    return last >= 0 ? s.slice(0, last + 1) : '';
  });

  try { return JSON.parse(trimmed); } catch(e) {
    const m = e.message.match(/position (\d+)/);
    if (m) {
      const pos = parseInt(m[1]);
      console.error('[GSX] repair failed at pos', pos, ':', JSON.stringify(trimmed.slice(Math.max(0,pos-40), pos+40)));
    } else {
      console.error('[GSX] repair failed:', e.message);
    }
  }

  return null;
}

router.get('/gsx', (req, res) => {
  const deviceid = req.query.deviceid || req.query.serial;
  if (!deviceid) return res.status(400).json({ error: 'deviceid krävs' });

  const url = new URL(API_BASE);
  url.searchParams.set('deviceid', deviceid);

  const options = {
    hostname: url.hostname,
    path: url.pathname + url.search,
    method: 'GET',
    headers: { ApiKey: API_KEY },
  };

  const request = https.request(options, (apiRes) => {
    let data = '';
    apiRes.on('data', (chunk) => (data += chunk));
    apiRes.on('end', () => {
      const decoded = decodeApiResponse(data);
      if (decoded && typeof decoded === 'object') {
        res.status(apiRes.statusCode).json(decoded);
      } else {
        // Could not parse at all — pass raw through so frontend can still display something
        res.status(apiRes.statusCode)
           .setHeader('Content-Type', 'application/json')
           .send(data);
      }
    });
  });

  request.on('error', (err) => res.status(500).json({ error: err.message }));
  request.end();
});

module.exports = router;
module.exports.API_KEY = API_KEY;

// ── E-post via Microsoft Graph ────────────────────────────────────────────────
const graphState = require('../../config/graph-state');

router.post('/gsx/send-email', async (req, res) => {
  const token = graphState.graphToken?.token;
  if (!token) return res.status(401).json({ error: 'Inget Graph-token. Logga in via Inställningar.' });

  const { to, subject, rows } = req.body || {};
  if (!to || !Array.isArray(rows) || !rows.length) {
    return res.status(400).json({ error: 'Ange mottagare (to) och rows.' });
  }

  // Build HTML table for the email body
  const cols = Object.keys(rows[0]).filter(k => !k.startsWith('_'));
  const colLabels = {
    serialNumber: 'Serienummer', lookupStatus: 'Status',
    'device.productDescription': 'Produkt', 'device.configDescription': 'Konfiguration',
    'device.warrantyInfo.warrantyStatusDescription': 'Garantistatus',
    'device.warrantyInfo.purchaseDate': 'Inköpsdatum',
    'device.warrantyInfo.daysRemaining': 'Dagar kvar',
    'device.warrantyInfo.purchaseCountryDesc': 'Inköpsland',
    'device.depEnrolled': 'DEP',
  };
  // Prioritize key columns
  const PRIO = ['serialNumber','lookupStatus','device.productDescription','device.configDescription',
    'device.warrantyInfo.warrantyStatusDescription','device.warrantyInfo.purchaseDate',
    'device.warrantyInfo.daysRemaining','device.warrantyInfo.purchaseCountryDesc','device.depEnrolled'];
  const displayCols = [...PRIO.filter(c => cols.includes(c)), ...cols.filter(c => !PRIO.includes(c))].slice(0, 12);

  const thStyle = 'padding:8px 12px;background:#1a3a5c;color:#fff;text-align:left;font-size:13px;white-space:nowrap';
  const tdStyle = 'padding:7px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;vertical-align:top';
  const trEvenStyle = 'background:#f9fafb';

  const thead = displayCols.map(c => `<th style="${thStyle}">${colLabels[c] || c}</th>`).join('');
  const tbody = rows.map((r, i) => {
    const rowStyle = i % 2 === 1 ? trEvenStyle : '';
    const tds = displayCols.map(c => {
      let v = r[c];
      if (v == null) v = '–';
      if (c === 'lookupStatus') v = v === 'ok' ? '✓' : v === 'error' ? '⚠' : v;
      if (c === 'device.depEnrolled') v = v ? 'Ja' : v === false ? 'Nej' : '–';
      return `<td style="${tdStyle}">${String(v)}</td>`;
    }).join('');
    return `<tr style="${rowStyle}">${tds}</tr>`;
  }).join('');

  const html = `<!DOCTYPE html><html><body style="font-family:-apple-system,Arial,sans-serif;margin:0;padding:0;background:#f3f4f6">
<div style="max-width:900px;margin:24px auto;background:#fff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);overflow:hidden">
  <div style="background:#1a3a5c;padding:20px 28px">
    <h1 style="margin:0;color:#fff;font-size:20px">🍎 Apple GSX Lookup — ${rows.length} enhet${rows.length !== 1 ? 'er' : ''}</h1>
    <p style="margin:6px 0 0;color:#93b8d8;font-size:13px">Skickat ${new Date().toLocaleString('sv-SE')} via Atea Microapps</p>
  </div>
  <div style="overflow-x:auto;padding:0">
    <table style="width:100%;border-collapse:collapse">
      <thead><tr>${thead}</tr></thead>
      <tbody>${tbody}</tbody>
    </table>
  </div>
  <div style="padding:16px 28px;background:#f9fafb;border-top:1px solid #e5e7eb">
    <p style="margin:0;font-size:12px;color:#9ca3af">Data hämtad via Apple GSX API · Atea Microapps</p>
  </div>
</div></body></html>`;

  const mailPayload = {
    message: {
      subject: subject || `Apple GSX – ${rows.length} enhet${rows.length !== 1 ? 'er' : ''}`,
      body: { contentType: 'HTML', content: html },
      toRecipients: to.split(/[,;]+/).map(e => e.trim()).filter(Boolean)
        .map(emailAddr => ({ emailAddress: { address: emailAddr } })),
    },
    saveToSentItems: true,
  };

  try {
    const r = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(mailPayload),
    });
    if (!r.ok) {
      const errBody = await r.text();
      return res.status(r.status).json({ error: `Graph sendMail: ${r.status} – ${errBody.slice(0, 200)}` });
    }
    res.json({ ok: true, sent: to, rows: rows.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
