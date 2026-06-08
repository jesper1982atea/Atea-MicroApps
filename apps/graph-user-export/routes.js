'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const graphState = require('../../config/graph-state');

const appPublic = path.join(__dirname, 'public');

router.get(['/', '/index.html'], (req, res) => {
  try {
    let html = fs.readFileSync(path.join(appPublic, 'index.html'), 'utf8');
    const token = graphState.graphToken.token || '';

    // 1. Token bridge: set / clear localStorage so React picks it up on init
    const bridge = `<script>
(function(){
  var t = ${JSON.stringify(token)};
  window.__ateaServerToken = t || null;
  try {
    if (t) {
      localStorage.setItem('graph_token', t);
      localStorage.setItem('graph_token_verified', '1');
    } else {
      localStorage.removeItem('graph_token');
      localStorage.removeItem('graph_token_verified');
    }
  } catch(e) {}
}());
</script>`;

    // 2. If NO token: inject a full-screen gate over the React app
    const noTokenGate = token ? '' : `<script>
document.addEventListener('DOMContentLoaded', function() {
  if (window.__ateaServerToken) return; // token appeared between script runs
  var overlay = document.createElement('div');
  overlay.id = 'ateaNoTokenGate';
  overlay.style.cssText = [
    'position:fixed','inset:0','z-index:9999',
    'display:flex','flex-direction:column','align-items:center','justify-content:center',
    'gap:20px','background:var(--atea-bg,#F4F5F4)','padding:32px','text-align:center',
    'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif'
  ].join(';');
  overlay.innerHTML = [
    '<div style="font-size:3rem">🔐</div>',
    '<h2 style="font-size:1.4rem;font-weight:700;color:#1E2832;margin:0">Inloggning krävs</h2>',
    '<p style="color:#6B7280;max-width:380px;line-height:1.6;margin:0">',
      'För att använda Graph User Export behöver du logga in med ett Microsoft Graph-token. ',
      'Gå till Inställningar, klistra in ditt token och kom sedan tillbaka hit.',
    '</p>',
    '<a href="/app/admin/" style="',
      'display:inline-flex;align-items:center;gap:8px;padding:12px 28px;',
      'background:#008A00;color:white;border-radius:8px;text-decoration:none;',
      'font-weight:600;font-size:0.95rem;transition:opacity 0.15s',
    '" onmouseover="this.style.opacity=0.85" onmouseout="this.style.opacity=1">',
      '⚙️ Gå till Inställningar',
    '</a>',
    '<p style="font-size:0.8rem;color:#9CA3AF;margin:0">',
      'När du har loggat in, ladda om den här sidan.',
    '</p>'
  ].join('');
  document.body.appendChild(overlay);
});
</script>`;

    html = html.replace('</head>', bridge + '</head>');
    if (noTokenGate) {
      html = html.replace('</body>', noTokenGate + '</body>');
    }
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch {
    res.sendFile(path.join(appPublic, 'index.html'));
  }
});

router.use(express.static(appPublic));
router.get('*', (req, res) => res.sendFile(path.join(appPublic, 'index.html')));

module.exports = router;
