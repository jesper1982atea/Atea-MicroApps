'use strict';
const express = require('express');
const router = express.Router();
const graphState = require('../../config/graph-state');

router.get('/graph/token/status', (req, res) => {
  const t = graphState.graphToken;
  res.json({ hasToken: !!t.token, setAt: t.setAt, profile: t.profile || null });
});

router.post('/graph/token', (req, res) => {
  const { token } = req.body || {};
  if (!token || typeof token !== 'string' || !token.trim())
    return res.status(400).json({ error: 'Token saknas.' });
  graphState.graphToken = { token: token.trim(), setAt: Date.now(), profile: null };
  fetchAndCacheProfile(graphState.graphToken.token).catch(() => {});
  res.json({ ok: true });
});

router.delete('/graph/token', (req, res) => {
  graphState.graphToken = { token: null, setAt: null, profile: null };
  res.json({ ok: true });
});

router.get('/graph/profile', async (req, res) => {
  const t = graphState.graphToken;
  if (!t.token) return res.status(401).json({ error: 'Inget token.' });
  if (t.profile) return res.json(t.profile);
  try { res.json(await fetchAndCacheProfile(t.token)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

async function fetchAndCacheProfile(token) {
  const headers = { Authorization: `Bearer ${token}` };
  const meRes = await fetch('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName,jobTitle', { headers });
  if (!meRes.ok) throw new Error(`Graph /me returned ${meRes.status}`);
  const me = await meRes.json();
  let photoDataUrl = null;
  try {
    const photoRes = await fetch('https://graph.microsoft.com/v1.0/me/photo/$value', { headers });
    if (photoRes.ok) {
      const b64 = Buffer.from(await photoRes.arrayBuffer()).toString('base64');
      photoDataUrl = `data:${photoRes.headers.get('content-type') || 'image/jpeg'};base64,${b64}`;
    }
  } catch { /* photo is optional */ }
  const profile = { displayName: me.displayName || '', email: me.mail || me.userPrincipalName || '', jobTitle: me.jobTitle || '', photo: photoDataUrl, fetchedAt: Date.now() };
  graphState.graphToken.profile = profile;
  return profile;
}

router.post('/graph/sendmail', async (req, res) => {
  const { to, subject, body, bodyType = 'Text' } = req.body || {};
  if (!graphState.graphToken.token)
    return res.status(401).json({ error: 'Inget Graph Explorer-token konfigurerat. Gå till Inställningar.' });
  if (!to || !subject || !body)
    return res.status(400).json({ error: 'to, subject och body krävs.' });
  try {
    const payload = {
      message: { subject, body: { contentType: bodyType, content: body }, toRecipients: to.split(',').map(addr => ({ emailAddress: { address: addr.trim() } })) },
      saveToSentItems: true,
    };
    const mailRes = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
      method: 'POST',
      headers: { Authorization: `Bearer ${graphState.graphToken.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (mailRes.status === 202) return res.json({ ok: true });
    const errData = await mailRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || `HTTP ${mailRes.status}`);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
