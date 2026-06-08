/* shared.js — dark mode + language switching for all pages */
(function () {
  const TRANSLATIONS = {
    sv: {
      nav_gsx: 'Apple GSX',
      nav_abm: 'ABM/ASM',
      nav_intune: 'Intune',
      nav_api_docs: 'API Docs',
      nav_instructions: 'Instruktioner',
      nav_admin: 'Admin',

      // index.html
      page_gsx_title: 'Apple GSX Lookup – Atea',
      gsx_paste_serials: 'Klistra in serienummer',
      gsx_placeholder: 'Klistra in ett eller flera Apple-serienummer, ett per rad:\nC02XG2JHJGH5\nFVFXQ2ABCD\nDNFWXXXXMDMQ',
      btn_fetch: 'Hämta information',
      btn_export_excel: 'Exportera Excel',
      btn_clear: 'Rensa',
      btn_loading: 'Hämtar...',

      // Common
      btn_load: 'Ladda',
      btn_save: 'Spara',
      btn_cancel: 'Avbryt',
      btn_close: 'Stäng',
      btn_add: 'Lägg till',
      btn_delete: 'Ta bort',
      btn_search: 'Sök',
      btn_export: 'Exportera',
      btn_refresh: 'Uppdatera',
      btn_send: 'Skicka',
      loading: 'Laddar...',
      error_prefix: 'Fel: ',
      no_results: 'Inga resultat',

      // Table headers
      th_serial: 'Serienummer',
      th_model: 'Modell',
      th_name: 'Namn',
      th_status: 'Status',
      th_actions: 'Åtgärder',
      th_type: 'Typ',
      th_created: 'Skapad',
      th_manufacturer: 'Tillverkare',
      th_last_contact: 'Senast kontaktad',
      th_group_tag: 'Grupp-tagg',
      th_enrollment: 'Registreringsstatus',
      th_display_name: 'Visningsnamn',
      th_description: 'Beskrivning',
      th_os: 'OS',
      th_user: 'Användare',
      th_department: 'Avdelning',
      th_email: 'E-post',

      // Admin page
      admin_title: 'Inställningar',
      admin_subtitle: 'Konfigurera integrationer och API-nycklar',
      admin_abm_section: 'ABM / ASM — Apple Business/School Manager',
      admin_intune_section: 'Microsoft Intune',

      // Status
      status_configured: 'Konfigurerat',
      status_not_configured: 'Ej konfigurerat',
      status_enabled: 'Aktiverat',
      status_disabled: 'Inaktiverat',

      // Intune page
      intune_title: 'Intune',
      intune_subtitle: 'Microsoft Intune — Apple-enheter, Windows, Autopilot och DEP',
      tab_apple: '🍎 Apple',
      tab_windows: '🪟 Windows',
      tab_autopilot: '🚀 Autopilot',
      tab_dep: '📦 Apple DEP',

      // Qlikview import
      qlik_title: 'Qlikview Serienr Import Excel',
      qlik_drop_hint: 'Dra och släpp Excel-fil här eller klicka för att välja',
      qlik_drop_sub: 'Stöder .xlsx och .xls — Qlikview exportformat',
      qlik_serial_col: 'Serienummerkolumn:',
      qlik_fetch_gsx: 'Hämta från Apple GSX',
      qlik_combined_title: 'Kombinerat resultat — Qlikview + Apple GSX',
      qlik_export_btn: 'Exportera kombinerad Excel',

      // ABM page
      abm_title: 'ABM / ASM',
      abm_subtitle: 'Apple Business Manager / Apple School Manager',
    },
    en: {
      nav_gsx: 'Apple GSX',
      nav_abm: 'ABM/ASM',
      nav_intune: 'Intune',
      nav_api_docs: 'API Docs',
      nav_instructions: 'Instructions',
      nav_admin: 'Admin',

      // index.html
      page_gsx_title: 'Apple GSX Lookup – Atea',
      gsx_paste_serials: 'Paste serial numbers',
      gsx_placeholder: 'Paste one or more Apple serial numbers, one per line:\nC02XG2JHJGH5\nFVFXQ2ABCD\nDNFWXXXXMDMQ',
      btn_fetch: 'Fetch information',
      btn_export_excel: 'Export Excel',
      btn_clear: 'Clear',
      btn_loading: 'Loading...',

      // Common
      btn_load: 'Load',
      btn_save: 'Save',
      btn_cancel: 'Cancel',
      btn_close: 'Close',
      btn_add: 'Add',
      btn_delete: 'Delete',
      btn_search: 'Search',
      btn_export: 'Export',
      btn_refresh: 'Refresh',
      btn_send: 'Send',
      loading: 'Loading...',
      error_prefix: 'Error: ',
      no_results: 'No results',

      // Table headers
      th_serial: 'Serial number',
      th_model: 'Model',
      th_name: 'Name',
      th_status: 'Status',
      th_actions: 'Actions',
      th_type: 'Type',
      th_created: 'Created',
      th_manufacturer: 'Manufacturer',
      th_last_contact: 'Last contacted',
      th_group_tag: 'Group tag',
      th_enrollment: 'Enrollment status',
      th_display_name: 'Display name',
      th_description: 'Description',
      th_os: 'OS',
      th_user: 'User',
      th_department: 'Department',
      th_email: 'Email',

      // Admin page
      admin_title: 'Settings',
      admin_subtitle: 'Configure integrations and API keys',
      admin_abm_section: 'ABM / ASM — Apple Business/School Manager',
      admin_intune_section: 'Microsoft Intune',

      // Status
      status_configured: 'Configured',
      status_not_configured: 'Not configured',
      status_enabled: 'Enabled',
      status_disabled: 'Disabled',

      // Intune page
      intune_title: 'Intune',
      intune_subtitle: 'Microsoft Intune — Apple devices, Windows, Autopilot and DEP',
      tab_apple: '🍎 Apple',
      tab_windows: '🪟 Windows',
      tab_autopilot: '🚀 Autopilot',
      tab_dep: '📦 Apple DEP',

      // Qlikview import
      qlik_title: 'Qlikview Serial No. Import Excel',
      qlik_drop_hint: 'Drag & drop Excel file here or click to select',
      qlik_drop_sub: 'Supports .xlsx and .xls — Qlikview export format',
      qlik_serial_col: 'Serial number column:',
      qlik_fetch_gsx: 'Fetch from Apple GSX',
      qlik_combined_title: 'Combined result — Qlikview + Apple GSX',
      qlik_export_btn: 'Export combined Excel',

      // ABM page
      abm_title: 'ABM / ASM',
      abm_subtitle: 'Apple Business Manager / Apple School Manager',
    },
  };

  window.t = function (key) {
    const lang = window.getCurrentLang();
    return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) ||
           (TRANSLATIONS['sv'] && TRANSLATIONS['sv'][key]) ||
           key;
  };

  window.getCurrentLang = function () {
    return localStorage.getItem('lang') || 'sv';
  };

  window.applyTheme = function (theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  };

  window.toggleTheme = function () {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    window.applyTheme(current === 'dark' ? 'light' : 'dark');
  };

  window.applyLang = function (lang) {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      const val = (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) ||
                  (TRANSLATIONS['sv'] && TRANSLATIONS['sv'][key]) ||
                  key;
      el.textContent = val;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) ||
                  (TRANSLATIONS['sv'] && TRANSLATIONS['sv'][key]) ||
                  key;
      el.placeholder = val;
    });

    const btnSv = document.getElementById('langBtnSv');
    const btnEn = document.getElementById('langBtnEn');
    if (btnSv) {
      btnSv.style.color = lang === 'sv' ? 'white' : 'rgba(255,255,255,0.6)';
      btnSv.style.background = lang === 'sv' ? 'rgba(123,200,122,0.3)' : 'transparent';
    }
    if (btnEn) {
      btnEn.style.color = lang === 'en' ? 'white' : 'rgba(255,255,255,0.6)';
      btnEn.style.background = lang === 'en' ? 'rgba(123,200,122,0.3)' : 'transparent';
    }
  };

  // ── Dynamic nav ─────────────────────────────────────────────────────────────
  window.initDynamicNav = async function () {
    const nav = document.getElementById('appNav') || document.querySelector('.header-nav');
    if (!nav) return;

    let manifest;
    try {
      const r = await fetch('/apps-manifest.json');
      if (!r.ok) return;
      manifest = await r.json();
    } catch (e) { return; }

    const apps = manifest.apps || [];
    if (!apps.length) return;

    // Detect current app from URL path (/app/{id}/...)
    const pathMatch = window.location.pathname.match(/^\/app\/([^/]+)/);
    const currentId = pathMatch ? pathMatch[1] : null;

    // Admin always last, same as launcher
    const ordered = [...apps.filter(a => a.id !== 'admin'), ...apps.filter(a => a.id === 'admin')];

    nav.innerHTML = ordered.map(function (app) {
      const isActive = app.id === currentId;
      const label = app.navLabel || app.name;
      return '<a class="nav-link' + (isActive ? ' active' : '') + '" href="/app/' + app.id + '/">' +
        '<span style="font-size:0.9rem;line-height:1">' + (app.icon || '📦') + '</span>' +
        '<span>' + label + '</span>' +
        '</a>';
    }).join('');
  };

  // ── Graph user chip (visible on every page with a header) ───────────────────
  window.initGraphUserChip = async function () {
    // Admin page manages its own chip — skip to avoid conflicts
    if (window.location.pathname.startsWith('/app/admin')) return;
    const header = document.querySelector('header');
    if (!header) return;

    // Re-use existing chip element (admin page has one in HTML), else create
    let chip = document.getElementById('graphUserChip');
    if (!chip) {
      chip = document.createElement('div');
      chip.id = 'graphUserChip';
      chip.style.cssText = 'display:none;align-items:center;gap:8px;background:rgba(255,255,255,0.08);border-radius:20px;padding:4px 12px 4px 4px;cursor:pointer;transition:background 0.15s;position:relative;margin-left:8px;flex-shrink:0';
      chip.onmouseover = function() { this.style.background = 'rgba(255,255,255,0.13)'; };
      chip.onmouseout  = function() { this.style.background = 'rgba(255,255,255,0.08)'; };
      chip.onclick = function() {
        const m = document.getElementById('__graphChipMenu');
        if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
      };
      // Insert before the last child of header (theme/lang buttons)
      const nav = document.getElementById('appNav');
      if (nav && nav.nextSibling) {
        header.insertBefore(chip, nav.nextSibling);
      } else {
        header.appendChild(chip);
      }
    }

    try {
      const statusRes = await fetch('/api/graph/token/status');
      if (!statusRes.ok) { chip.style.display = 'none'; return; }
      const status = await statusRes.json();
      if (!status.hasToken) { chip.style.display = 'none'; return; }

      const profileRes = await fetch('/api/graph/profile');
      if (!profileRes.ok) { chip.style.display = 'none'; return; }
      const p = await profileRes.json();

      const initials = (p.displayName || '?').charAt(0).toUpperCase();
      chip.innerHTML =
        (p.photo
          ? '<img src="' + p.photo + '" width="26" height="26" style="border-radius:50%;object-fit:cover;border:1.5px solid rgba(255,255,255,0.3);flex-shrink:0">'
          : '<div style="width:26px;height:26px;border-radius:50%;background:rgba(123,200,122,0.3);display:flex;align-items:center;justify-content:center;font-size:0.7rem;font-weight:700;color:white;flex-shrink:0">' + initials + '</div>') +
        '<span style="font-size:0.78rem;font-weight:600;color:rgba(255,255,255,0.85);max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (p.displayName || p.email || 'Inloggad') + '</span>' +
        '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>' +
        '<div id="__graphChipMenu" style="display:none;position:absolute;top:calc(100% + 8px);right:0;background:var(--card-bg,#fff);border:1px solid #dde1e0;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,0.15);padding:8px;min-width:220px;z-index:200;text-align:left">' +
          '<div style="padding:8px 10px 10px;border-bottom:1px solid #eee;margin-bottom:6px;display:flex;align-items:center;gap:10px">' +
            (p.photo
              ? '<img src="' + p.photo + '" width="36" height="36" style="border-radius:50%;object-fit:cover;border:2px solid #008A00;flex-shrink:0">'
              : '<div style="width:36px;height:36px;border-radius:50%;background:#008A00;display:flex;align-items:center;justify-content:center;font-size:1rem;font-weight:700;color:white;flex-shrink:0">' + initials + '</div>') +
            '<div>' +
              '<div style="font-size:0.85rem;font-weight:700;color:#1E2832">' + (p.displayName || '') + '</div>' +
              '<div style="font-size:0.75rem;color:#6B7280">' + (p.email || '') + '</div>' +
              (p.jobTitle ? '<div style="font-size:0.73rem;color:#6B7280">' + p.jobTitle + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<a href="/app/admin/" style="display:flex;align-items:center;gap:6px;padding:7px 10px;text-decoration:none;font-size:0.82rem;color:#374151;border-radius:6px" onmouseover="this.style.background=\'rgba(0,0,0,0.04)\'" onmouseout="this.style.background=\'none\'">⚙️ Inställningar</a>' +
          '<button onclick="(async function(){await fetch(\'/api/graph/token\',{method:\'DELETE\'});window.__graphChipHide&&window.__graphChipHide();})()" style="width:100%;text-align:left;padding:7px 10px;border:none;background:none;cursor:pointer;font-size:0.82rem;color:#DC2626;border-radius:6px;display:flex;align-items:center;gap:6px" onmouseover="this.style.background=\'rgba(220,38,38,0.08)\'" onmouseout="this.style.background=\'none\'">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
            'Logga ut' +
          '</button>' +
        '</div>';

      window.__graphChipHide = function() {
        chip.style.display = 'none';
        // If admin page has its own cards, refresh them
        if (typeof loadGraphTokenStatus === 'function') loadGraphTokenStatus();
        if (typeof loadActiveApps === 'function') loadActiveApps();
      };

      chip.style.display = 'flex';

      // Close dropdown on outside click
      document.addEventListener('click', function(e) {
        const menu = document.getElementById('__graphChipMenu');
        if (menu && !chip.contains(e.target)) menu.style.display = 'none';
      });
    } catch { chip.style.display = 'none'; }
  };

  document.addEventListener('DOMContentLoaded', function () {
    const savedTheme = localStorage.getItem('theme') || 'light';
    window.applyTheme(savedTheme);

    const savedLang = localStorage.getItem('lang') || 'sv';
    window.applyLang(savedLang);

    // Build nav dynamically if the page has #appNav
    if (document.getElementById('appNav')) {
      window.initDynamicNav();
      window.initGraphUserChip();
    }
  });
})();

