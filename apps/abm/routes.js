'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();

// GSX API key shared with ABM's combined GSX lookup
const API_BASE = 'https://api.flexvalg.dk/internalApi/v1/services/593/AppleGSX';
const API_KEY  = process.env.GSX_API_KEY;

// ── Credential storage ────────────────────────────────────────────────────────
const CRED_FILE = process.pkg
  ? path.join(path.dirname(process.execPath), 'abm-credentials.json')
  : path.join(__dirname, '..', '..', 'config', 'abm-credentials.json');

let tokenCache = { accessToken: null, expiresAt: 0 };

function readCreds() {
  if (!fs.existsSync(CRED_FILE)) return null;
  try { return JSON.parse(fs.readFileSync(CRED_FILE, 'utf8')); }
  catch { return null; }
}

function abmBase(mode) {
  return mode === 'school'
    ? 'https://api-school.apple.com/v1'
    : 'https://api-business.apple.com/v1';
}

async function getAccessToken(creds) {
  if (!creds) throw new Error('ABM/ASM ej konfigurerat');
  if (tokenCache.accessToken && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.accessToken;
  }
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: 'https://account.apple.com/auth/oauth2/v2/token',
    exp: now + 3600, iat: now,
    sub: creds.clientId, jti: randomUUID(), iss: creds.clientId,
  };
  const assertion = jwt.sign(payload, creds.privateKey, {
    algorithm: 'ES256',
    header: { kid: creds.keyId },
  });
  const scope = creds.mode === 'school' ? 'school.api' : 'business.api';
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: creds.clientId,
    client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
    client_assertion: assertion,
    scope,
  });
  const resp = await fetch('https://account.apple.com/auth/oauth2/v2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Token-fel ${resp.status}: ${text}`);
  }
  const data = await resp.json();
  tokenCache.accessToken = data.access_token;
  tokenCache.expiresAt = Date.now() + (data.expires_in ?? 3600) * 1000;
  return tokenCache.accessToken;
}

async function abmProxy(req, res, abmPath, options = {}) {
  const creds = readCreds();
  const token = await getAccessToken(creds);
  const url = abmBase(creds.mode) + abmPath;
  const fetchOpts = {
    method: options.method || 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  };
  if (options.body) fetchOpts.body = JSON.stringify(options.body);
  const response = await fetch(url, fetchOpts);
  const data = await response.json();
  res.status(response.status).json(data);
}

// ── Credential & token routes ─────────────────────────────────────────────────
router.get('/abm/status', (req, res) => {
  const creds = readCreds();
  res.json({
    configured: !!creds,
    mode: creds?.mode ?? null,
    tokenValid: tokenCache.accessToken != null && tokenCache.expiresAt > Date.now() + 60_000,
    expiresAt: tokenCache.expiresAt || null,
  });
});

router.post('/abm/credentials', (req, res) => {
  const { mode, clientId, keyId, privateKey } = req.body || {};
  if (!mode || !clientId || !keyId || !privateKey)
    return res.status(400).json({ error: 'mode, clientId, keyId och privateKey krävs' });
  if (!['business', 'school'].includes(mode))
    return res.status(400).json({ error: 'mode måste vara business eller school' });
  const dir = path.dirname(CRED_FILE);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(CRED_FILE, JSON.stringify({ mode, clientId, keyId, privateKey }, null, 2), 'utf8');
  tokenCache = { accessToken: null, expiresAt: 0 };
  res.json({ ok: true });
});

router.get('/abm/credentials', (req, res) => {
  const creds = readCreds();
  if (!creds) return res.json({ configured: false });
  res.json({ configured: true, mode: creds.mode, clientId: creds.clientId, keyId: creds.keyId, hasKey: !!creds.privateKey });
});

router.delete('/abm/credentials', (req, res) => {
  if (fs.existsSync(CRED_FILE)) fs.unlinkSync(CRED_FILE);
  tokenCache = { accessToken: null, expiresAt: 0 };
  res.json({ ok: true });
});

router.post('/abm/token/refresh', async (req, res) => {
  try {
    tokenCache = { accessToken: null, expiresAt: 0 };
    const creds = readCreds();
    await getAccessToken(creds);
    res.json({ ok: true, expiresAt: tokenCache.expiresAt });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Proxy routes ──────────────────────────────────────────────────────────────
router.get('/abm/devices', async (req, res) => {
  try {
    const qs = new URLSearchParams();
    if (req.query.cursor) qs.set('cursor', req.query.cursor);
    if (req.query.limit) qs.set('limit', req.query.limit);
    if (req.query['filter[status]']) qs.set('filter[status]', req.query['filter[status]']);
    if (req.query['filter[productFamily]']) qs.set('filter[productFamily]', req.query['filter[productFamily]']);
    const qstr = qs.toString();
    await abmProxy(req, res, '/orgDevices' + (qstr ? '?' + qstr : ''));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/devices/:id', async (req, res) => {
  try { await abmProxy(req, res, `/orgDevices/${req.params.id}`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/devices/:id/applecare', async (req, res) => {
  try { await abmProxy(req, res, `/orgDevices/${req.params.id}/appleCareCoverage`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/devices/:id/assignedserver', async (req, res) => {
  try { await abmProxy(req, res, `/orgDevices/${req.params.id}/assignedServer`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/devices/:id/gsx', async (req, res) => {
  try {
    const creds = readCreds();
    const token = await getAccessToken(creds);
    const abmUrl = abmBase(creds.mode) + `/orgDevices/${req.params.id}`;
    const abmResp = await fetch(abmUrl, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const abmData = await abmResp.json();
    const serial = abmData?.data?.attributes?.serialNumber || req.params.id;
    const gsxUrl = new URL(API_BASE);
    gsxUrl.searchParams.set('deviceid', serial);
    const gsxResp = await fetch(gsxUrl.toString(), { headers: { ApiKey: API_KEY } });
    const gsxText = await gsxResp.text();
    let gsxData;
    try { gsxData = JSON.parse(gsxText); if (typeof gsxData === 'string') gsxData = JSON.parse(gsxData); }
    catch { gsxData = { rawResponse: gsxText }; }
    res.json({ abm: abmData, gsx: gsxData });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/mdmservers', async (req, res) => {
  try { await abmProxy(req, res, '/mdmServers'); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/mdmservers/:id', async (req, res) => {
  try { await abmProxy(req, res, `/mdmServers/${req.params.id}`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/mdmservers/:id/devices', async (req, res) => {
  try { await abmProxy(req, res, `/mdmServers/${req.params.id}/relationships/devices`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/abm/activities', async (req, res) => {
  try {
    const { activityType, mdmServerId, deviceIds } = req.body || {};
    if (!activityType || !deviceIds?.length)
      return res.status(400).json({ error: 'activityType och deviceIds krävs' });
    const body = {
      data: {
        type: 'orgDeviceActivities',
        attributes: { activityType },
        relationships: {
          devices: { data: deviceIds.map(id => ({ type: 'orgDevices', id })) },
          ...(mdmServerId ? { mdmServer: { data: { type: 'mdmServers', id: mdmServerId } } } : {}),
        },
      },
    };
    await abmProxy(req, res, '/orgDeviceActivities', { method: 'POST', body });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/abm/activities/:id', async (req, res) => {
  try { await abmProxy(req, res, `/orgDeviceActivities/${req.params.id}`); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
