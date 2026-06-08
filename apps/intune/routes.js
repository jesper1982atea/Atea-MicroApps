'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// GSX API key for combined intune+gsx lookup
const API_BASE = 'https://api.flexvalg.dk/internalApi/v1/services/593/AppleGSX';
const API_KEY  = process.env.GSX_API_KEY;

// ── Credential storage ────────────────────────────────────────────────────────
const INTUNE_CRED_FILE = process.pkg
  ? path.join(path.dirname(process.execPath), 'intune-credentials.json')
  : path.join(__dirname, '..', '..', 'config', 'intune-credentials.json');

let intuneTokenCache = { accessToken: null, expiresAt: 0 };

function readIntuneCreds() {
  if (!fs.existsSync(INTUNE_CRED_FILE)) return null;
  try { return JSON.parse(fs.readFileSync(INTUNE_CRED_FILE, 'utf8')); }
  catch { return null; }
}

async function getIntuneAccessToken(creds) {
  if (intuneTokenCache.accessToken && intuneTokenCache.expiresAt > Date.now() + 60000) {
    return intuneTokenCache.accessToken;
  }
  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    scope: 'https://graph.microsoft.com/.default',
  });
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(creds.tenantId)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.error || 'Token request failed');
  intuneTokenCache = { accessToken: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return data.access_token;
}

// ── Credential & token routes ─────────────────────────────────────────────────
router.get('/intune/status', (req, res) => {
  const creds = readIntuneCreds();
  res.json({
    configured: !!creds,
    tenantId: creds?.tenantId ?? null,
    clientId: creds?.clientId ?? null,
    tokenValid: intuneTokenCache.accessToken != null && intuneTokenCache.expiresAt > Date.now() + 60000,
    expiresAt: intuneTokenCache.expiresAt || null,
    enabled: creds?.enabled ?? false,
  });
});

router.post('/intune/credentials', (req, res) => {
  const { tenantId, clientId, clientSecret, clientSecretId, objectId, enabled } = req.body || {};
  if (!tenantId || !clientId || !clientSecret)
    return res.status(400).json({ error: 'tenantId, clientId och clientSecret krävs' });
  const dir = path.dirname(INTUNE_CRED_FILE);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(INTUNE_CRED_FILE, JSON.stringify(
    { tenantId, clientId, clientSecret, clientSecretId, objectId, enabled: !!enabled }, null, 2
  ), 'utf8');
  intuneTokenCache = { accessToken: null, expiresAt: 0 };
  res.json({ ok: true });
});

router.get('/intune/credentials', (req, res) => {
  const creds = readIntuneCreds();
  if (!creds) return res.json({ configured: false });
  res.json({ configured: true, tenantId: creds.tenantId, clientId: creds.clientId, hasSecret: !!creds.clientSecret, enabled: creds.enabled });
});

router.delete('/intune/credentials', (req, res) => {
  if (fs.existsSync(INTUNE_CRED_FILE)) fs.unlinkSync(INTUNE_CRED_FILE);
  intuneTokenCache = { accessToken: null, expiresAt: 0 };
  res.json({ ok: true });
});

router.post('/intune/token/refresh', async (req, res) => {
  try {
    intuneTokenCache = { accessToken: null, expiresAt: 0 };
    const creds = readIntuneCreds();
    if (!creds) return res.status(400).json({ error: 'Intune ej konfigurerat' });
    await getIntuneAccessToken(creds);
    res.json({ ok: true, expiresAt: intuneTokenCache.expiresAt });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Device routes ─────────────────────────────────────────────────────────────
const INTUNE_SELECT = 'id,deviceName,serialNumber,model,manufacturer,operatingSystem,osVersion,enrolledDateTime,lastSyncDateTime,complianceState,managedDeviceOwnerType,deviceEnrollmentType,azureADDeviceId,userDisplayName,emailAddress,managementAgent,imei,wiFiMacAddress,totalStorageSpaceInBytes,freeStorageSpaceInBytes,isEncrypted,isSupervised';

router.get('/intune/devices', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);

    const { os, cursor, search, compliance, serial, email, username } = req.query;
    const filters = [];

    if (!os || os === 'all') {
      filters.push("(operatingSystem eq 'macOS' or operatingSystem eq 'iOS' or operatingSystem eq 'iPadOS')");
    } else if (os === 'iPhone') {
      filters.push("operatingSystem eq 'iOS'");
    } else {
      filters.push(`operatingSystem eq '${os}'`);
    }

    if (compliance) filters.push(`complianceState eq '${compliance}'`);
    if (serial) filters.push(`serialNumber eq '${serial.trim().toUpperCase()}'`);
    if (email) filters.push(`emailAddress eq '${email.trim()}'`);
    if (username) filters.push(`contains(userDisplayName,'${username.trim().replace(/'/g, "''")}')`);

    let url = `https://graph.microsoft.com/v1.0/deviceManagement/managedDevices?$select=${INTUNE_SELECT}&$top=100&$filter=${encodeURIComponent(filters.join(' and '))}`;
    if (cursor) url += `&$skiptoken=${encodeURIComponent(cursor)}`;

    const headers = { Authorization: `Bearer ${token}` };
    if (username) { headers['ConsistencyLevel'] = 'eventual'; url += '&$count=true'; }

    const graphRes = await fetch(url, { headers });
    const graphData = await graphRes.json();
    if (!graphRes.ok) throw new Error(graphData.error?.message || 'Graph API error');

    let data = graphData.value || [];
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(d =>
        (d.deviceName || '').toLowerCase().includes(q) ||
        (d.serialNumber || '').toLowerCase().includes(q) ||
        (d.emailAddress || '').toLowerCase().includes(q) ||
        (d.userDisplayName || '').toLowerCase().includes(q)
      );
    }

    let nextCursor = null;
    if (graphData['@odata.nextLink']) {
      const match = graphData['@odata.nextLink'].match(/\$skiptoken=([^&]+)/i);
      if (match) nextCursor = decodeURIComponent(match[1]);
    }
    res.json({ data, nextCursor, total: data.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/search/department', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const { dept } = req.query;
    if (!dept) return res.status(400).json({ error: 'dept krävs' });
    const token = await getIntuneAccessToken(creds);
    const url = `https://graph.microsoft.com/v1.0/users?$filter=department eq '${encodeURIComponent(dept.trim().replace(/'/g, "''"))}'&$select=id,displayName,mail,userPrincipalName,department&$top=200&$count=true`;
    const usersRes = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, ConsistencyLevel: 'eventual' },
    });
    const usersData = await usersRes.json();
    if (!usersRes.ok) throw new Error(usersData.error?.message || 'Graph API error');
    const users = (usersData.value || []).map(u => ({ mail: u.mail || u.userPrincipalName, displayName: u.displayName }));
    res.json({ users });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/devices/:id', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const graphRes = await fetch(`https://graph.microsoft.com/v1.0/deviceManagement/managedDevices/${req.params.id}?$select=${INTUNE_SELECT}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await graphRes.json();
    if (!graphRes.ok) throw new Error(data.error?.message || 'Graph API error');
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/devices/:id/gsx', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const graphRes = await fetch(`https://graph.microsoft.com/v1.0/deviceManagement/managedDevices/${req.params.id}?$select=${INTUNE_SELECT}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const deviceData = await graphRes.json();
    if (!graphRes.ok) throw new Error(deviceData.error?.message || 'Graph API error');

    const serial = deviceData.serialNumber;
    let gsxData = null;
    if (serial) {
      const gsxUrl = `${API_BASE}?deviceid=${encodeURIComponent(serial)}`;
      const gsxRes = await fetch(gsxUrl, { headers: { ApiKey: API_KEY } });
      try {
        let text = await gsxRes.text();
        let parsed = JSON.parse(text);
        if (typeof parsed === 'string') parsed = JSON.parse(parsed.replace(/"$/, ''));
        gsxData = parsed;
      } catch {}
    }
    res.json({ intune: deviceData, gsx: gsxData });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Windows Autopilot routes ──────────────────────────────────────────────────
router.get('/intune/autopilot/devices', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    let url = `https://graph.microsoft.com/v1.0/deviceManagement/windowsAutopilotDeviceIdentities?$top=100`;
    let all = [];
    while (url) {
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      if (!r.ok) throw new Error(JSON.stringify(d));
      all = all.concat(d.value || []);
      url = d['@odata.nextLink'] || null;
    }
    res.json({ data: all, total: all.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/intune/autopilot/devices/:id/updateGroupTag', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const { groupTag } = req.body || {};
    if (groupTag === undefined) return res.status(400).json({ error: 'groupTag krävs' });
    const r = await fetch(
      `https://graph.microsoft.com/v1.0/deviceManagement/windowsAutopilotDeviceIdentities/${req.params.id}/updateDeviceProperties`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupTag }),
      }
    );
    if (r.status === 204 || r.status === 200) return res.json({ ok: true });
    const d = await r.json().catch(() => ({}));
    throw new Error(d.error?.message || `HTTP ${r.status}`);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/autopilot/profiles', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch('https://graph.microsoft.com/beta/deviceManagement/windowsAutopilotDeploymentProfiles?$top=100', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (!r.ok) {
      if (r.status === 403 || (d.error?.message || '').includes('Authorization_RequestDenied'))
        return res.status(403).json({ error: 'Saknar behörighet. Lägg till DeviceManagementServiceConfig.Read.All i App Registration.' });
      throw new Error(d.error?.message || JSON.stringify(d));
    }
    res.json({ data: d.value || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/autopilot/profiles/:id/assignments', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch(`https://graph.microsoft.com/beta/deviceManagement/windowsAutopilotDeploymentProfiles/${req.params.id}/assignments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || JSON.stringify(d));
    res.json({ data: d.value || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/intune/autopilot/profiles/:id/assignments', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const { target } = req.body || {};
    if (!target) return res.status(400).json({ error: 'target krävs' });
    const assignment = target.type === 'group'
      ? { '@odata.type': '#microsoft.graph.windowsAutopilotDeploymentProfileAssignment', target: { '@odata.type': '#microsoft.graph.groupAssignmentTarget', groupId: target.groupId } }
      : { '@odata.type': '#microsoft.graph.windowsAutopilotDeploymentProfileAssignment', target: { '@odata.type': '#microsoft.graph.allDevicesAssignmentTarget' } };
    const r = await fetch(`https://graph.microsoft.com/beta/deviceManagement/windowsAutopilotDeploymentProfiles/${req.params.id}/assignments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(assignment),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || JSON.stringify(d));
    res.json(d);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/intune/autopilot/profiles/:profileId/assignments/:assignmentId', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch(`https://graph.microsoft.com/beta/deviceManagement/windowsAutopilotDeploymentProfiles/${req.params.profileId}/assignments/${req.params.assignmentId}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.error?.message || `HTTP ${r.status}`);
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/autopilot/groups', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch('https://graph.microsoft.com/v1.0/groups?$select=id,displayName&$top=200&$count=true', {
      headers: { Authorization: `Bearer ${token}`, ConsistencyLevel: 'eventual' },
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Graph API error');
    res.json({ data: d.value || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Apple DEP routes ──────────────────────────────────────────────────────────
router.get('/intune/dep/settings', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch('https://graph.microsoft.com/v1.0/deviceManagement/depOnboardingSettings', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Graph API error');
    res.json({ data: d.value || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/dep/settings/:depId/profiles', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch(`https://graph.microsoft.com/v1.0/deviceManagement/depOnboardingSettings/${req.params.depId}/enrollmentProfiles?$top=100`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || 'Graph API error');
    res.json({ data: d.value || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intune/dep/settings/:depId/devices', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const select = 'id,serialNumber,description,enrollmentState,lastContactedDateTime,requestedEnrollmentProfileId,requestedEnrollmentProfileAssignmentDateTime,discoverySource';
    let url = `https://graph.microsoft.com/v1.0/deviceManagement/depOnboardingSettings/${req.params.depId}/importedAppleDeviceIdentities?$top=100&$select=${select}`;
    let all = [];
    while (url) {
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error?.message || 'Graph API error');
      all = all.concat(d.value || []);
      url = d['@odata.nextLink'] || null;
    }
    res.json({ data: all, total: all.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/intune/dep/settings/:depId/profiles/:profileId/assign', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const { deviceIds } = req.body || {};
    if (!deviceIds || !Array.isArray(deviceIds)) return res.status(400).json({ error: 'deviceIds array krävs' });
    const r = await fetch(`https://graph.microsoft.com/v1.0/deviceManagement/depOnboardingSettings/${req.params.depId}/enrollmentProfiles/${req.params.profileId}/updateDeviceProfileAssignment`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceIds }),
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.error?.message || `HTTP ${r.status}`);
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/intune/dep/settings/:depId/devices/:deviceId', async (req, res) => {
  try {
    const creds = readIntuneCreds();
    if (!creds || !creds.enabled) return res.status(400).json({ error: 'Intune ej konfigurerat eller aktiverat' });
    const token = await getIntuneAccessToken(creds);
    const r = await fetch(`https://graph.microsoft.com/v1.0/deviceManagement/depOnboardingSettings/${req.params.depId}/importedAppleDeviceIdentities/${req.params.deviceId}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.error?.message || `HTTP ${r.status}`);
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
