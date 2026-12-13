#!/usr/bin/env node
/**
 * Attributable HTML Report Stamper & Verifier (Stage 5B).
 *
 * 100% project-agnostic, Node.js stdlib-only (ESM).
 * Updates `<title>` and injects a visible static top attribution banner into a
 * Playwright HTML report (`index.html`) without modifying any embedded test
 * results, traces, screenshots, or `<script>` payloads.
 *
 * Usage:
 *   node scripts/stamp_html_report.mjs \
 *     --report <path/to/index.html> \
 *     --student-id <ID> \
 *     --timestamp <ISO_8601> \
 *     --feature <FEATURE_ID> \
 *     --browser <BROWSER>
 *
 * Verify mode:
 *   node scripts/stamp_html_report.mjs \
 *     --report <path/to/index.html> \
 *     --student-id <ID> \
 *     --verify
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ISO_8601_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const ISO_8601_INLINE_RE = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})/;
const BANNER_START = '<!-- attribution-banner:start -->';
const BANNER_END = '<!-- attribution-banner:end -->';

function printUsage() {
  console.log(`Usage:
  node stamp_html_report.mjs --report <path/to/index.html> --student-id <ID> [options]

Options:
  --report <path>        Path to Playwright HTML report index.html (required)
  --student-id <id>      Runner or student identifier displayed as "Run by: <id>" (required)
  --runner-id <id>       Alias for --student-id
  --timestamp <ISO>      ISO 8601 execution timestamp (defaults to current UTC ISO when stamping)
  --feature <name>       Feature identifier displayed in header & title (default: "ALL")
  --browser <engine>     Browser engine displayed in header & title (default: "all")
  --verify               Verify attribution presence without modifying the HTML file
  -h, --help             Show this help message`);
}

function parseArgs(argv) {
  const args = {
    report: '',
    studentId: '',
    timestamp: '',
    feature: '',
    browser: '',
    verify: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      args.help = true;
    } else if (token === '--verify') {
      args.verify = true;
    } else if (token === '--report') {
      args.report = argv[++i] ?? '';
    } else if (token === '--student-id' || token === '--runner-id') {
      args.studentId = argv[++i] ?? '';
    } else if (token === '--timestamp') {
      args.timestamp = argv[++i] ?? '';
    } else if (token === '--feature') {
      args.feature = argv[++i] ?? '';
    } else if (token === '--browser') {
      args.browser = argv[++i] ?? '';
    } else if (token.startsWith('--')) {
      throw new Error(`Unknown option: ${token}`);
    }
  }
  return args;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashScriptBlocks(html) {
  const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  const h = crypto.createHash('sha256');
  for (const block of scripts) {
    h.update(block);
    h.update('\n---\n');
  }
  return h.digest('hex');
}

function buildBannerHtml({ studentId, timestamp, feature, browser }) {
  const safeId = escapeHtml(studentId);
  const safeTs = escapeHtml(timestamp);
  const safeFeature = escapeHtml(feature);
  const safeBrowser = escapeHtml(browser);

  return [
    BANNER_START,
    `<div id="attribution-banner" data-run-by="${safeId}" data-timestamp="${safeTs}" data-feature="${safeFeature}" data-browser="${safeBrowser}" style="background:#0f172a;color:#f8fafc;padding:10px 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:13px;line-height:1.45;border-bottom:2px solid #38bdf8;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:2147483647;">`,
    `  <div><strong>Run by: ${safeId}</strong> | Executed at (ISO): <code style="background:#1e293b;color:#38bdf8;padding:2px 6px;border-radius:4px;">${safeTs}</code> | Feature: <strong>${safeFeature}</strong> | Browser: <strong>${safeBrowser}</strong></div>`,
    `  <div style="opacity:0.85;font-size:12px;">Playwright Authentic Execution Report</div>`,
    `</div>`,
    BANNER_END,
  ].join('\n');
}

function stampHtml(html, { studentId, timestamp, feature, browser }) {
  const beforeScriptsHash = hashScriptBlocks(html);

  const safeId = escapeHtml(studentId);
  const safeTs = escapeHtml(timestamp);
  const safeFeature = escapeHtml(feature);
  const safeBrowser = escapeHtml(browser);
  const newTitle = `Playwright Report — Run by: ${safeId} | ${safeTs} | ${safeFeature} [${safeBrowser}]`;

  let updated = html;

  // 1. Update or insert <title>
  if (/<title>[\s\S]*?<\/title>/i.test(updated)) {
    updated = updated.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${newTitle}</title>`);
  } else if (/<head\b[^>]*>/i.test(updated)) {
    updated = updated.replace(/<head\b[^>]*>/i, (m) => `${m}\n<title>${newTitle}</title>`);
  } else {
    throw new Error('Invalid HTML report: missing <title> and <head> elements.');
  }

  // 2. Idempotently inject or replace the static attribution banner right after <body...>
  const bannerHtml = buildBannerHtml({ studentId, timestamp, feature, browser });
  const existingBannerRe = new RegExp(
    `${BANNER_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${BANNER_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
    'm'
  );

  if (existingBannerRe.test(updated)) {
    updated = updated.replace(existingBannerRe, () => bannerHtml);
  } else if (/<body\b[^>]*>/i.test(updated)) {
    updated = updated.replace(/<body\b[^>]*>/i, (m) => `${m}\n${bannerHtml}`);
  } else {
    throw new Error('Invalid HTML report: missing <body> element.');
  }

  // 3. Integrity guard: guarantee zero mutation of Playwright embedded <script> data
  const afterScriptsHash = hashScriptBlocks(updated);
  if (beforeScriptsHash !== afterScriptsHash) {
    throw new Error(
      'Integrity check failed: embedded <script> blocks changed unexpectedly during stamping.'
    );
  }

  return updated;
}

function verifyHtml(html, { studentId, timestamp, feature, browser }) {
  const failures = [];
  const expectedRunBy = `Run by: ${escapeHtml(studentId)}`;

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const titleText = titleMatch ? titleMatch[1] : '';
  if (!titleText.includes(expectedRunBy)) {
    failures.push(`<title> is missing "${expectedRunBy}".`);
  }
  if (!ISO_8601_INLINE_RE.test(titleText)) {
    failures.push('<title> is missing a valid ISO 8601 timestamp.');
  }

  const bannerRe = new RegExp(
    `${BANNER_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([\\s\\S]*?)${BANNER_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
    'm'
  );
  const bannerMatch = html.match(bannerRe);
  if (!bannerMatch) {
    failures.push('Visible attribution banner block is missing from <body>.');
  } else {
    const bannerBody = bannerMatch[1];
    if (!bannerBody.includes(expectedRunBy)) {
      failures.push(`Attribution banner is missing "${expectedRunBy}".`);
    }
    if (!ISO_8601_INLINE_RE.test(bannerBody)) {
      failures.push('Attribution banner is missing a valid ISO 8601 timestamp.');
    }
    if (timestamp && !bannerBody.includes(escapeHtml(timestamp))) {
      failures.push(`Attribution banner does not contain expected timestamp "${timestamp}".`);
    }
    if (feature && !bannerBody.includes(`Feature: <strong>${escapeHtml(feature)}</strong>`)) {
      failures.push(`Attribution banner does not match expected feature "${feature}".`);
    }
    if (browser && !bannerBody.includes(`Browser: <strong>${escapeHtml(browser)}</strong>`)) {
      failures.push(`Attribution banner does not match expected browser "${browser}".`);
    }
  }

  return failures;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[FAIL] ${err.message}`);
    printUsage();
    process.exit(1);
  }

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.report) {
    console.error('[FAIL] Missing required argument: --report <path/to/index.html>');
    process.exit(1);
  }
  if (!args.studentId) {
    console.error('[FAIL] Missing required argument: --student-id <ID> (or --runner-id <ID>)');
    process.exit(1);
  }

  const reportPath = path.resolve(args.report);
  if (!fs.existsSync(reportPath)) {
    console.error(`[FAIL] Report file not found: ${reportPath}`);
    process.exit(1);
  }

  const html = fs.readFileSync(reportPath, 'utf-8');

  if (args.verify) {
    if (args.timestamp && !ISO_8601_RE.test(args.timestamp)) {
      console.error(`[FAIL] Provided --timestamp is not valid ISO 8601: ${args.timestamp}`);
      process.exit(1);
    }
    const failures = verifyHtml(html, {
      studentId: args.studentId,
      timestamp: args.timestamp,
      feature: args.feature,
      browser: args.browser,
    });
    if (failures.length > 0) {
      console.error(`[FAIL] Attribution verification failed for ${reportPath}:`);
      for (const msg of failures) {
        console.error(`  - ${msg}`);
      }
      process.exit(1);
    }
    console.log(
      `[PASS] Verified attribution ("Run by: ${args.studentId}" + ISO 8601 timestamp) in ${reportPath}`
    );
    process.exit(0);
  }

  const timestamp = args.timestamp || new Date().toISOString();
  if (!ISO_8601_RE.test(timestamp)) {
    console.error(`[FAIL] Invalid ISO 8601 timestamp: "${timestamp}"`);
    process.exit(1);
  }

  const feature = args.feature || 'ALL';
  const browser = args.browser || 'all';

  let stamped;
  try {
    stamped = stampHtml(html, {
      studentId: args.studentId,
      timestamp,
      feature,
      browser,
    });
  } catch (err) {
    console.error(`[FAIL] Could not stamp report: ${err.message}`);
    process.exit(1);
  }

  const postChecks = verifyHtml(stamped, {
    studentId: args.studentId,
    timestamp,
    feature,
    browser,
  });
  if (postChecks.length > 0) {
    console.error('[FAIL] Post-stamp self-verification failed:');
    for (const msg of postChecks) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }

  fs.writeFileSync(reportPath, stamped, 'utf-8');
  console.log(
    `[PASS] Stamped HTML report: ${reportPath}\n` +
      `       Run by: ${args.studentId} | Executed at (ISO): ${timestamp} | Feature: ${feature} | Browser: ${browser}`
  );
}

main();
