#!/usr/bin/env node
/**
 * Sequential 9-Run Cross-Browser Matrix Runner (3 Features x 3 Browsers).
 *
 * For each (feature, browser) combination:
 *   1. Resets the EShop SQLite database via scripts/reset_sut.ps1.
 *   2. Executes Playwright with authentic RUN_TIMESTAMP (ISO 8601) and STUDENT_ID.
 *   3. Outputs an independent HTML report at `html-reports/<slug>-<browser>/index.html`.
 *   4. Verifies attribution via `stamp_html_report.mjs --verify`.
 *   5. Generates a unified Hub Index at `html-reports/index.html`.
 *
 * Usage:
 *   node scripts/run_matrix_9_reports.mjs
 *   node scripts/run_matrix_9_reports.mjs --feature FR-02 --browser chromium
 *   node scripts/run_matrix_9_reports.mjs --help
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

const STUDENT_ID = process.env.STUDENT_ID || '23120256';
const STAMPER_SCRIPT = path.join(
  WORKSPACE_ROOT,
  'agent-skill',
  'skills',
  'web-automation-tester',
  'scripts',
  'stamp_html_report.mjs'
);
const RESET_SCRIPT = path.join(WORKSPACE_ROOT, 'scripts', 'reset_sut.ps1');
const PLAYWRIGHT_CLI = path.join(
  WORKSPACE_ROOT,
  'node_modules',
  '@playwright',
  'test',
  'cli.js'
);

const FEATURES = [
  {
    id: 'FR-02',
    slug: 'fr02',
    name: 'FR-02: Login & Account Lockout',
    spec: 'tests/specs/fr02_login.spec.ts',
    appUrl: 'http://localhost:5173/login',
  },
  {
    id: 'FR-08',
    slug: 'fr08',
    name: 'FR-08: Checkout (Web)',
    spec: 'tests/specs/fr08_checkout.spec.ts',
    appUrl: 'http://localhost:5173/checkout',
  },
  {
    id: 'FR-13',
    slug: 'fr13',
    name: 'FR-13: Dashboard (Web Admin)',
    spec: 'tests/specs/fr13_dashboard.spec.ts',
    appUrl: 'http://localhost:5174/',
  },
];

const BROWSERS = ['chromium', 'firefox', 'webkit'];

const REQUIRED_ENDPOINTS = [
  { name: 'EShop Backend API', url: 'http://localhost:3000/api/products' },
  { name: 'EShop Frontend Web', url: 'http://localhost:5173/' },
  { name: 'EShop Frontend Admin', url: 'http://localhost:5174/' },
];

function printHelp() {
  console.log(`Usage:
  node scripts/run_matrix_9_reports.mjs [options]

Options:
  --feature <ID>         Run only one feature (FR-02 | FR-08 | FR-13)
  --browser <engine>     Run only one browser (chromium | firefox | webkit)
  --student-id <ID>      Override student ID (default: 23120256)
  --skip-health-check    Skip HTTP reachability check for :3000/:5173/:5174
  -h, --help             Show this help message`);
}

function parseArgs(argv) {
  const opts = {
    feature: '',
    browser: '',
    studentId: STUDENT_ID,
    skipHealthCheck: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (t === '-h' || t === '--help') opts.help = true;
    else if (t === '--skip-health-check') opts.skipHealthCheck = true;
    else if (t === '--feature') opts.feature = argv[++i] ?? '';
    else if (t === '--browser') opts.browser = argv[++i] ?? '';
    else if (t === '--student-id') opts.studentId = argv[++i] ?? STUDENT_ID;
    else throw new Error(`Unknown option: ${t}`);
  }
  return opts;
}

function checkUrlReachable(targetUrl, timeoutMs = 4000) {
  return new Promise((resolve) => {
    const req = http.get(targetUrl, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve({ ok: res.statusCode !== undefined && res.statusCode < 500, status: res.statusCode });
    });
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, error: 'timeout' });
    });
  });
}

function escapeHtml(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateHubIndex(runs, studentId, generatedAtIso) {
  const htmlReportsRoot = path.join(WORKSPACE_ROOT, 'html-reports');
  fs.mkdirSync(htmlReportsRoot, { recursive: true });

  const rowsHtml = runs
    .map((r) => {
      const outcomeBadge =
        r.exitCode === 0
          ? '<span class="badge pass">ALL PASS</span>'
          : '<span class="badge fail">HAS FAILS (SUT BUGS / CHECK REPORT)</span>';
      const verifyBadge = r.verified
        ? '<span class="badge pass">VERIFIED</span>'
        : '<span class="badge fail">UNVERIFIED</span>';
      const relHref = `./${r.folderName}/index.html`;
      return `      <tr>
        <td><strong>${escapeHtml(r.featureId)}</strong><div class="sub">${escapeHtml(r.featureName)}</div></td>
        <td><code>${escapeHtml(r.browser)}</code></td>
        <td><code>${escapeHtml(r.timestamp)}</code></td>
        <td>${outcomeBadge}</td>
        <td>${verifyBadge}</td>
        <td><a class="btn" href="${escapeHtml(relHref)}">Open Report &rarr;</a></td>
      </tr>`;
    })
    .join('\n');

  const verifiedCount = runs.filter((r) => r.verified).length;
  const hubHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>HW04 Multi-Browser Reports Hub — Run by: ${escapeHtml(studentId)} | ${escapeHtml(generatedAtIso)}</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #f8fafc; color: #0f172a; }
    .banner { background: #0f172a; color: #f8fafc; padding: 14px 24px; border-bottom: 3px solid #38bdf8; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    .banner code { background: #1e293b; color: #38bdf8; padding: 2px 7px; border-radius: 4px; }
    main { max-width: 1120px; margin: 28px auto; padding: 0 20px 48px; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    p.meta { margin: 0 0 20px; color: #475569; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08); }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    th { background: #f1f5f9; font-weight: 600; color: #334155; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.02em; }
    .badge.pass { background: #dcfce7; color: #166534; }
    .badge.fail { background: #fee2e2; color: #991b1b; }
    .btn { display: inline-block; padding: 6px 12px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 13px; }
    .btn:hover { background: #0369a1; }
  </style>
</head>
<body>
  <div class="banner">
    <div><strong>Run by: ${escapeHtml(studentId)}</strong> | Hub Generated (ISO): <code>${escapeHtml(generatedAtIso)}</code></div>
    <div>Verified Reports: <strong>${verifiedCount}/${runs.length}</strong></div>
  </div>
  <main>
    <h1>HW04 Multi-Browser Automation Reports Hub (3 Features &times; 3 Browsers)</h1>
    <p class="meta">Each report below is an independent Playwright execution run against a freshly reset SQLite baseline across Chromium, Firefox, and WebKit. Failing tests correspond to genuine, unmasked SUT defects.</p>
    <table>
      <thead>
        <tr>
          <th>Feature</th>
          <th>Browser</th>
          <th>Executed At (ISO 8601)</th>
          <th>Run Outcome</th>
          <th>Attribution Check</th>
          <th>HTML Report</th>
        </tr>
      </thead>
      <tbody>
${rowsHtml}
      </tbody>
    </table>
  </main>
</body>
</html>
`;

  const hubPath = path.join(htmlReportsRoot, 'index.html');
  fs.writeFileSync(hubPath, hubHtml, 'utf-8');
  return hubPath;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[FAIL] ${err.message}`);
    printHelp();
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (!fs.existsSync(PLAYWRIGHT_CLI)) {
    console.error('[FAIL] Playwright is not installed. Run `npm install` first.');
    process.exit(1);
  }

  if (!opts.skipHealthCheck) {
    console.log('=== Checking EShop SUT Servers ===');
    let allUp = true;
    for (const ep of REQUIRED_ENDPOINTS) {
      const res = await checkUrlReachable(ep.url);
      if (res.ok) {
        console.log(`  [UP]   ${ep.name} (${ep.url}) -> HTTP ${res.status}`);
      } else {
        console.error(`  [DOWN] ${ep.name} (${ep.url}) -> ${res.error || `HTTP ${res.status}`}`);
        allUp = false;
      }
    }
    if (!allUp) {
      console.error('\n[FAIL] One or more EShop servers are offline. Start them before running the 9-report matrix.');
      process.exit(1);
    }
  }

  const targetFeatures = opts.feature
    ? FEATURES.filter((f) => f.id.toLowerCase() === opts.feature.toLowerCase())
    : FEATURES;
  const targetBrowsers = opts.browser
    ? BROWSERS.filter((b) => b.toLowerCase() === opts.browser.toLowerCase())
    : BROWSERS;

  if (targetFeatures.length === 0 || targetBrowsers.length === 0) {
    console.error('[FAIL] Invalid --feature or --browser filter.');
    process.exit(1);
  }

  const runRecords = [];
  let totalIndex = 0;
  const totalRuns = targetFeatures.length * targetBrowsers.length;

  for (const feat of targetFeatures) {
    const specAbs = path.join(WORKSPACE_ROOT, feat.spec);
    if (!fs.existsSync(specAbs)) {
      console.error(`[FAIL] Missing spec file for ${feat.id}: ${specAbs}`);
      process.exit(1);
    }

    for (const browser of targetBrowsers) {
      totalIndex += 1;
      const folderName = `${feat.slug}-${browser}`;
      const relReportDir = path.join('html-reports', folderName);
      const absReportIndex = path.join(WORKSPACE_ROOT, relReportDir, 'index.html');
      const runTimestamp = new Date().toISOString();

      console.log(
        `\n========================================================================\n` +
          `[${totalIndex}/${totalRuns}] Feature=${feat.id} | Browser=${browser} | Timestamp=${runTimestamp}\n` +
          `========================================================================`
      );

      // 1. Reset SQLite DB baseline before each browser run
      const resetRes = spawnSync(
        'powershell',
        ['-ExecutionPolicy', 'Bypass', '-File', RESET_SCRIPT],
        { cwd: WORKSPACE_ROOT, stdio: 'inherit' }
      );
      if (resetRes.status !== 0) {
        console.error(`[FAIL] Database reset failed before ${feat.id} [${browser}].`);
        process.exit(1);
      }

      // 2. Run Playwright for this (feature, browser) pair
      const env = {
        ...process.env,
        STUDENT_ID: opts.studentId,
        RUN_TIMESTAMP: runTimestamp,
        PW_FEATURE: feat.id,
        PW_BROWSER: browser,
        PW_HTML_REPORT_DIR: relReportDir,
      };

      const pwRes = spawnSync(
        process.execPath,
        [PLAYWRIGHT_CLI, 'test', feat.spec, `--project=${browser}`],
        { cwd: WORKSPACE_ROOT, env, stdio: 'inherit' }
      );

      // 3. Ensure attribution stamp & verify
      let verified = false;
      if (fs.existsSync(absReportIndex)) {
        const verifyFirst = spawnSync(
          process.execPath,
          [
            STAMPER_SCRIPT,
            '--report',
            absReportIndex,
            '--student-id',
            opts.studentId,
            '--timestamp',
            runTimestamp,
            '--feature',
            feat.id,
            '--browser',
            browser,
            '--verify',
          ],
          { cwd: WORKSPACE_ROOT, stdio: 'inherit' }
        );

        if (verifyFirst.status === 0) {
          verified = true;
        } else {
          // Fallback stamp + re-verify if Playwright flushed HTML after reporter hook
          spawnSync(
            process.execPath,
            [
              STAMPER_SCRIPT,
              '--report',
              absReportIndex,
              '--student-id',
              opts.studentId,
              '--timestamp',
              runTimestamp,
              '--feature',
              feat.id,
              '--browser',
              browser,
            ],
            { cwd: WORKSPACE_ROOT, stdio: 'inherit' }
          );
          const verifySecond = spawnSync(
            process.execPath,
            [
              STAMPER_SCRIPT,
              '--report',
              absReportIndex,
              '--student-id',
              opts.studentId,
              '--timestamp',
              runTimestamp,
              '--feature',
              feat.id,
              '--browser',
              browser,
              '--verify',
            ],
            { cwd: WORKSPACE_ROOT, stdio: 'inherit' }
          );
          verified = verifySecond.status === 0;
        }
      } else {
        console.error(`[FAIL] Expected HTML report not found: ${absReportIndex}`);
      }

      runRecords.push({
        featureId: feat.id,
        featureName: feat.name,
        browser,
        folderName,
        timestamp: runTimestamp,
        exitCode: pwRes.status ?? 1,
        verified,
      });
    }
  }

  const hubIso = new Date().toISOString();
  const hubPath = generateHubIndex(runRecords, opts.studentId, hubIso);

  console.log('\n=== 9-Report Matrix Execution Summary ===');
  for (const r of runRecords) {
    console.log(
      `  ${r.featureId.padEnd(6)} | ${r.browser.padEnd(8)} | exit=${r.exitCode} | verified=${r.verified ? 'PASS' : 'FAIL'} | html-reports/${r.folderName}/index.html`
    );
  }
  console.log(`\n[PASS] Hub Index generated: ${hubPath}`);

  const allVerified = runRecords.every((r) => r.verified);
  if (!allVerified) {
    console.error('[FAIL] One or more HTML reports failed attribution verification.');
    process.exit(1);
  }
}

main();
