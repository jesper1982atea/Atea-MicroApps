#!/usr/bin/env node
'use strict';

const path = require('path');
const fs   = require('fs');
const { execSync, spawnSync } = require('child_process');
const readline = require('readline');

const ROOT = path.join(__dirname, '..');

// ── ANSI helpers ──────────────────────────────────────────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  green:  '\x1b[32m',
  cyan:   '\x1b[36m',
  yellow: '\x1b[33m',
  gray:   '\x1b[90m',
  red:    '\x1b[31m',
};
const ok  = `${c.green}✓${c.reset}`;
const err = `${c.red}✗${c.reset}`;
const info = `${c.cyan}→${c.reset}`;

function log(msg)  { console.log(msg); }
function bold(msg) { return `${c.bold}${msg}${c.reset}`; }

// ── Discover available apps ───────────────────────────────────────────────────
function getAvailableApps() {
  const appsDir = path.join(ROOT, 'apps');
  if (!fs.existsSync(appsDir)) return [];

  return fs.readdirSync(appsDir)
    .filter(name => {
      const stat = fs.statSync(path.join(appsDir, name));
      if (!stat.isDirectory()) return false;
      const manifest = path.join(appsDir, name, 'manifest.json');
      return fs.existsSync(manifest);
    })
    .map(name => {
      const manifest = JSON.parse(fs.readFileSync(path.join(appsDir, name, 'manifest.json'), 'utf8'));
      return manifest;
    })
    .sort((a, b) => {
      if (a.alwaysIncluded) return 1;
      if (b.alwaysIncluded) return -1;
      return a.name.localeCompare(b.name);
    });
}

// ── Interactive checkbox selection ────────────────────────────────────────────
async function selectApps(apps) {
  const selectable = apps.filter(a => !a.alwaysIncluded);
  const always     = apps.filter(a => a.alwaysIncluded);

  // Default: all selected
  const selected = new Set(selectable.map(a => a.id));
  let cursor = 0;

  const rl = readline.createInterface({ input: process.stdin });

  // Put terminal in raw mode
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }
  readline.emitKeypressEvents(process.stdin);

  function render() {
    // Clear previously rendered lines
    if (cursor > 0 || true) {
      process.stdout.write('\x1b[?25l'); // hide cursor
    }
    // Clear screen area
    const lines = selectable.length + always.length + 5;
    process.stdout.write(`\x1b[${lines}A\x1b[J`);

    log('');
    log(`  ${bold('Välj appar att inkludera:')}  ${c.gray}(↑↓ navigera, Space välj/avvälj, Enter bekräfta)${c.reset}`);
    log('');

    selectable.forEach((app, i) => {
      const isCursor  = i === cursor;
      const isChecked = selected.has(app.id);
      const checkbox  = isChecked ? `${c.green}[✓]${c.reset}` : `${c.gray}[ ]${c.reset}`;
      const pointer   = isCursor  ? `${c.cyan}›${c.reset}` : ' ';
      const nameStr   = isCursor  ? bold(app.name) : app.name;
      log(`  ${pointer} ${checkbox}  ${app.icon || '📦'}  ${nameStr}  ${c.gray}${app.description || ''}${c.reset}`);
    });

    if (always.length) {
      log('');
      log(`  ${c.gray}Alltid inkluderad:${c.reset}`);
      always.forEach(app => {
        log(`    ${c.green}[✓]${c.reset}  ${app.icon || '📦'}  ${c.gray}${app.name}${c.reset}`);
      });
    }
    log('');
  }

  // Initial render (print blank lines first so we have space to clear)
  const totalLines = selectable.length + always.length + 5;
  for (let i = 0; i < totalLines; i++) log('');

  render();

  return new Promise((resolve) => {
    process.stdin.on('keypress', (_ch, key) => {
      if (!key) return;

      if (key.name === 'up')   { cursor = Math.max(0, cursor - 1); render(); }
      if (key.name === 'down') { cursor = Math.min(selectable.length - 1, cursor + 1); render(); }

      if (key.name === 'space') {
        const id = selectable[cursor].id;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        render();
      }

      if (key.name === 'return' || key.name === 'enter') {
        process.stdout.write('\x1b[?25h'); // show cursor
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        rl.close();
        process.stdin.resume(); // prevent rl.close() from pausing stdin for next prompt
        const chosen = [
          ...selectable.filter(a => selected.has(a.id)),
          ...always,
        ];
        resolve(chosen);
      }

      if (key.ctrl && key.name === 'c') {
        process.stdout.write('\x1b[?25h');
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        rl.close();
        process.exit(0);
      }
    });
  });
}

// ── Platform selection ────────────────────────────────────────────────────────
async function selectPlatforms() {
  const platforms = [
    { id: 'node18-macos-arm64', label: 'macOS Apple Silicon (arm64)' },
    { id: 'node18-macos-x64',   label: 'macOS Intel (x64)' },
    { id: 'node18-win-x64',     label: 'Windows (x64)' },
  ];

  const selected = new Set(platforms.map(p => p.id));
  let cursor = 0;

  if (process.stdin.isTTY) process.stdin.setRawMode(true);

  function render() {
    const lines = platforms.length + 4;
    process.stdout.write(`\x1b[${lines}A\x1b[J`);
    log('');
    log(`  ${bold('Välj plattformar att bygga för:')}  ${c.gray}(↑↓ Space Enter)${c.reset}`);
    log('');
    platforms.forEach((p, i) => {
      const isCursor  = i === cursor;
      const isChecked = selected.has(p.id);
      const checkbox  = isChecked ? `${c.green}[✓]${c.reset}` : `${c.gray}[ ]${c.reset}`;
      const pointer   = isCursor  ? `${c.cyan}›${c.reset}` : ' ';
      const nameStr   = isCursor  ? bold(p.label) : p.label;
      log(`  ${pointer} ${checkbox}  ${nameStr}`);
    });
    log('');
  }

  for (let i = 0; i < platforms.length + 4; i++) log('');
  render();

  return new Promise((resolve, reject) => {
    const handler = (_ch, key) => {
      if (!key) return;
      if (key.name === 'up')   { cursor = Math.max(0, cursor - 1); render(); }
      if (key.name === 'down') { cursor = Math.min(platforms.length - 1, cursor + 1); render(); }
      if (key.name === 'space') {
        const id = platforms[cursor].id;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        render();
      }
      if (key.name === 'return' || key.name === 'enter') {
        process.stdout.write('\x1b[?25h');
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.stdin.removeListener('keypress', handler);
        resolve([...selected]);
      }
      if (key.ctrl && key.name === 'c') {
        process.stdout.write('\x1b[?25h');
        if (process.stdin.isTTY) process.stdin.setRawMode(false);
        process.exit(0);
      }
    };
    process.stdin.on('keypress', handler);
  });
}

// ── Build React/Vite app generically ─────────────────────────────────────────
function buildReactApp(appId, buildDir) {
  const srcDir  = path.join(ROOT, buildDir);
  const destDir = path.join(ROOT, 'apps', appId, 'public');

  if (!fs.existsSync(srcDir)) {
    log(`${err} ${buildDir}/ saknas — hoppar över bygget`);
    return false;
  }

  log(`\n${info} Bygger ${appId} (${buildDir})...`);
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: srcDir, stdio: 'inherit', shell: true,
  });

  if (result.status !== 0) {
    log(`${err} ${appId} build misslyckades`);
    return false;
  }

  const distDir = path.join(srcDir, 'dist');
  if (!fs.existsSync(distDir)) {
    log(`${err} ${buildDir}/dist/ saknas efter bygget`);
    return false;
  }

  fs.mkdirSync(destDir, { recursive: true });
  execSync(`cp -r "${distDir}/." "${destDir}/"`, { stdio: 'inherit' });
  log(`${ok} ${appId} kopierad till apps/${appId}/public/`);
  return true;
}

// Keep for backwards compatibility
function buildGraphUserExport() {
  return buildReactApp('graph-user-export', 'graph-user-export');
}

// ── Write apps-manifest.json ──────────────────────────────────────────────────
function writeManifest(selectedApps) {
  const manifest = {
    apps: selectedApps.map(app => ({
      id:          app.id,
      name:        app.name,
      icon:        app.icon,
      color:       app.color,
      description: app.description,
    })),
    builtAt: new Date().toISOString(),
  };

  const destPath = path.join(ROOT, 'public', 'apps-manifest.json');
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, JSON.stringify(manifest, null, 2), 'utf8');
  log(`${ok} Wrote public/apps-manifest.json`);
}

// ── Run pkg ───────────────────────────────────────────────────────────────────
function runPkg(platforms) {
  const targets = platforms.join(',');
  log(`\n${info} Kör pkg med targets: ${c.cyan}${targets}${c.reset}`);
  const result = spawnSync(
    'npx', ['pkg', '.', '--targets', targets, '--out-path', 'dist'],
    { cwd: ROOT, stdio: 'inherit', shell: true }
  );
  if (result.status !== 0) {
    log(`\n${err} pkg misslyckades`);
    process.exit(1);
  }
  log(`\n${ok} ${bold('Bygget klart!')} Binärer sparade i dist/`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  console.clear();
  log(`\n${c.bold}${c.green}╔══════════════════════════════════════╗${c.reset}`);
  log(`${c.bold}${c.green}║   Atea Device Management – Build     ║${c.reset}`);
  log(`${c.bold}${c.green}╚══════════════════════════════════════╝${c.reset}\n`);

  const allApps = getAvailableApps();
  if (!allApps.length) {
    log(`${err} Inga apps/ mappar hittades`);
    process.exit(1);
  }

  // Select apps
  const selectedApps = await selectApps(allApps);
  log(`\n${ok} Valda appar: ${selectedApps.map(a => a.name).join(', ')}`);

  // Build apps that require a separate build step
  const appsNeedingBuild = selectedApps.filter(a => a.requiresBuild && a.buildDir);
  for (const app of appsNeedingBuild) {
    buildReactApp(app.id, app.buildDir);
  }

  // Write manifest
  writeManifest(selectedApps);

  // Select platforms
  log('');
  const selectedPlatforms = await selectPlatforms();
  if (!selectedPlatforms.length) {
    log(`${err} Inga plattformar valda — avslutar`);
    process.exit(0);
  }
  log(`\n${ok} Plattformar: ${selectedPlatforms.join(', ')}`);

  // Run pkg
  runPkg(selectedPlatforms);
})();
