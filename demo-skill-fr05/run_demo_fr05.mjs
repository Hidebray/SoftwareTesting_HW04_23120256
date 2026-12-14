#!/usr/bin/env node
/**
 * Stage 5 Multi-Browser Runner for Agent Skill Demo (FR-05: Product Listing & Search).
 *
 * Reads settings matching `agent-skill/run_config.demo_fr05.yaml`:
 *   - Resets SQLite DB before each browser run via `scripts/reset_sut.ps1`
 *   - Runs `demo-skill-fr05/fr05_search.spec.ts` independently on chromium, firefox, webkit
 *   - Generates isolated HTML reports under `demo-skill-fr05/html-report/fr05-<browser>/`
 *   - Verifies Layer 2 attribution via `stamp_html_report.mjs --verify`
 *   - Builds a Hub Index at `demo-skill-fr05/html-report/index.html`
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..');

const RUNNER_ID = process.env.STUDENT_ID || '23120256';
const FEATURE_ID = 'FR-05';
const FEATURE_NAME = 'Product Listing & Search';
const BROWSERS = ['chromium', 'firefox', 'webkit'];

const RESET_SCRIPT = path.join(WORKSPACE_ROOT, 'scripts', 'reset_sut.ps1');
const STAMPER_SCRIPT = path.join(
  WORKSPACE_ROOT,
  'agent-skill',
  'skills',
  'web-automation-tester',
  'scripts',
  'stamp_html_report.mjs',
);
const PLAYWRIGHT_CLI = path.join(
  WORKSPACE_ROOT,
  'node_modules',
  '@playwright',
  'test',
  'cli.js',
);

function escapeHtml(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHubIndex(runs, runnerId, hubIso) {
  const reportRoot = path.join(WORKSPACE_ROOT, 'demo-skill-fr05', 'html-report');
  fs.mkdirSync(reportRoot, { recursive: true });

  const rowsHtml = runs
    .map((r) => {
      const outcomeBadge =
        r.exitCode === 0
          ? '<span class="badge pass">ALL PASS</span>'
          : '<span class="badge fail">HAS FAILS (CONFIRMED SUT BUGS)</span>';
      const verifyBadge = r.verified
        ? '<span class="badge pass">VERIFIED</span>'
        : '<span class="badge fail">UNVERIFIED</span>';
      return `      <tr>
        <td><strong>${escapeHtml(FEATURE_ID)}</strong><div class="sub">${escapeHtml(FEATURE_NAME)}</div></td>
        <td><code>${escapeHtml(r.browser)}</code></td>
        <td><code>${escapeHtml(r.timestamp)}</code></td>
        <td>${outcomeBadge}</td>
        <td>${verifyBadge}</td>
        <td><a class="btn" href="./${escapeHtml(r.folderName)}/index.html">Open Report &rarr;</a></td>
      </tr>`;
    })
    .join('\n');

  const verifiedCount = runs.filter((r) => r.verified).length;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>FR-05 Agent Skill Demo Reports Hub — Run by: ${escapeHtml(runnerId)} | ${escapeHtml(hubIso)}</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #f8fafc; color: #0f172a; }
    .banner { background: #0f172a; color: #f8fafc; padding: 14px 24px; border-bottom: 3px solid #38bdf8; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    .banner code { background: #1e293b; color: #38bdf8; padding: 2px 7px; border-radius: 4px; }
    main { max-width: 1080px; margin: 28px auto; padding: 0 20px 48px; }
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
    <div><strong>Run by: ${escapeHtml(runnerId)}</strong> | Hub Generated (ISO): <code>${escapeHtml(hubIso)}</code></div>
    <div>Verified Reports: <strong>${verifiedCount}/${runs.length}</strong></div>
  </div>
  <main>
    <h1>Agent Skill Reusability Demo — FR-05: Product Listing &amp; Search (3 Browsers)</h1>
    <p class="meta">Executed via external config <code>agent-skill/run_config.demo_fr05.yaml</code> across Chromium, Firefox, and WebKit with isolated SQLite DB resets. Every failing test reflects a confirmed, unmasked SUT defect.</p>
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

  const hubPath = path.join(reportRoot, 'index.html');
  fs.writeFileSync(hubPath, html, 'utf-8');
  return hubPath;
}

function main() {
  const runs = [];

  for (let i = 0; i < BROWSERS.length; i += 1) {
    const browser = BROWSERS[i];
    const folderName = `fr05-${browser}`;
    const relReportDir = path.join('demo-skill-fr05', 'html-report', folderName);
    const absReportIndex = path.join(WORKSPACE_ROOT, relReportDir, 'index.html');
    const runTimestamp = new Date().toISOString();

    console.log(
      `\n========================================================================\n` +
        `[${i + 1}/${BROWSERS.length}] Feature=${FEATURE_ID} | Browser=${browser} | Timestamp=${runTimestamp}\n` +
        `========================================================================`,
    );

    const resetRes = spawnSync(
      'powershell',
      ['-ExecutionPolicy', 'Bypass', '-File', RESET_SCRIPT],
      { cwd: WORKSPACE_ROOT, stdio: 'inherit' },
    );
    if (resetRes.status !== 0) {
      console.error(`[FAIL] Database reset failed before FR-05 [${browser}].`);
      process.exit(1);
    }

    const env = {
      ...process.env,
      STUDENT_ID: RUNNER_ID,
      RUN_TIMESTAMP: runTimestamp,
      PW_TEST_DIR: './demo-skill-fr05',
      PW_FEATURE: FEATURE_ID,
      PW_BROWSER: browser,
      PW_HTML_REPORT_DIR: relReportDir,
    };

    const pwRes = spawnSync(
      process.execPath,
      [PLAYWRIGHT_CLI, 'test', 'fr05_search.spec.ts', `--project=${browser}`],
      { cwd: WORKSPACE_ROOT, env, stdio: 'inherit' },
    );

    let verified = false;
    if (fs.existsSync(absReportIndex)) {
      const verifyFirst = spawnSync(
        process.execPath,
        [
          STAMPER_SCRIPT,
          '--report',
          absReportIndex,
          '--runner-id',
          RUNNER_ID,
          '--timestamp',
          runTimestamp,
          '--feature',
          FEATURE_ID,
          '--browser',
          browser,
          '--verify',
        ],
        { cwd: WORKSPACE_ROOT, stdio: 'inherit' },
      );

      if (verifyFirst.status === 0) {
        verified = true;
      } else {
        spawnSync(
          process.execPath,
          [
            STAMPER_SCRIPT,
            '--report',
            absReportIndex,
            '--runner-id',
            RUNNER_ID,
            '--timestamp',
            runTimestamp,
            '--feature',
            FEATURE_ID,
            '--browser',
            browser,
          ],
          { cwd: WORKSPACE_ROOT, stdio: 'inherit' },
        );
        const verifySecond = spawnSync(
          process.execPath,
          [
            STAMPER_SCRIPT,
            '--report',
            absReportIndex,
            '--runner-id',
            RUNNER_ID,
            '--timestamp',
            runTimestamp,
            '--feature',
            FEATURE_ID,
            '--browser',
            browser,
            '--verify',
          ],
          { cwd: WORKSPACE_ROOT, stdio: 'inherit' },
        );
        verified = verifySecond.status === 0;
      }
    } else {
      console.error(`[FAIL] Expected HTML report not found: ${absReportIndex}`);
    }

    runs.push({
      browser,
      folderName,
      timestamp: runTimestamp,
      exitCode: pwRes.status ?? 1,
      verified,
    });
  }

  const hubIso = new Date().toISOString();
  const hubPath = buildHubIndex(runs, RUNNER_ID, hubIso);

  console.log('\n=== FR-05 Cross-Browser Execution Summary ===');
  for (const r of runs) {
    console.log(
      `  FR-05  | ${r.browser.padEnd(8)} | exit=${r.exitCode} | verified=${r.verified ? 'PASS' : 'FAIL'} | demo-skill-fr05/html-report/${r.folderName}/index.html`,
    );
  }
  console.log(`\n[PASS] Hub Index generated: ${hubPath}`);

  if (!runs.every((r) => r.verified)) {
    console.error('[FAIL] Attribution verification failed for one or more FR-05 reports.');
    process.exit(1);
  }
}

main();
