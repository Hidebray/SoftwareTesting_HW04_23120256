import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
} from '@playwright/test/reporter';

export interface AttributionReporterOptions {
  studentId?: string;
  reportDir?: string;
  feature?: string;
  browser?: string;
  timestamp?: string;
}

/**
 * Custom Playwright Attribution Reporter (Layer 2).
 *
 * Captures the authentic ISO 8601 execution timestamp in `onBegin` and invokes
 * the project-agnostic `stamp_html_report.mjs` script in `onEnd` (with an
 * `onExit` fallback if the HTML reporter flushes asynchronously) to stamp
 * `Run by: {studentId}` and the ISO timestamp visibly onto `index.html`
 * without altering Playwright's embedded test results or traces.
 */
class AttributionReporter implements Reporter {
  private readonly studentId: string;
  private readonly reportDir: string;
  private feature: string;
  private browser: string;
  private timestamp: string;
  private stamped = false;

  constructor(options: AttributionReporterOptions = {}) {
    this.studentId = options.studentId || process.env.STUDENT_ID || '23120256';
    this.reportDir =
      options.reportDir || process.env.PW_HTML_REPORT_DIR || 'html-reports/latest';
    this.feature = options.feature || process.env.PW_FEATURE || 'ALL';
    this.browser = options.browser || process.env.PW_BROWSER || '';
    this.timestamp = options.timestamp || process.env.RUN_TIMESTAMP || '';
  }

  onBegin(_config: FullConfig, suite: Suite): void {
    // Record authentic system ISO 8601 timestamp at execution start
    if (!this.timestamp) {
      this.timestamp = new Date().toISOString();
    }

    // Auto-detect browser project name(s) if not explicitly provided
    if (!this.browser) {
      const projectNames = suite.suites
        .map((s) => s.project()?.name)
        .filter((name): name is string => Boolean(name));
      const uniqueProjects = Array.from(new Set(projectNames));
      this.browser = uniqueProjects.length > 0 ? uniqueProjects.join(',') : 'all';
    }

    console.log(
      `[AttributionReporter] Run by: ${this.studentId} | Executed at (ISO): ${this.timestamp} | Feature: ${this.feature} | Browser: ${this.browser}`
    );
  }

  onEnd(_result: FullResult): void {
    this.tryStampReport();
  }

  async onExit(): Promise<void> {
    if (!this.stamped) {
      this.tryStampReport();
    }
  }

  private tryStampReport(): void {
    const resolvedDir = path.resolve(process.cwd(), this.reportDir);
    const indexPath = path.join(resolvedDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      return;
    }

    const stamperPath = path.resolve(
      __dirname,
      '../agent-skill/skills/web-automation-tester/scripts/stamp_html_report.mjs'
    );
    if (!fs.existsSync(stamperPath)) {
      console.error(`[AttributionReporter] Missing stamper script at: ${stamperPath}`);
      return;
    }

    execFileSync(
      process.execPath,
      [
        stamperPath,
        '--report',
        indexPath,
        '--student-id',
        this.studentId,
        '--timestamp',
        this.timestamp,
        '--feature',
        this.feature,
        '--browser',
        this.browser,
      ],
      { stdio: 'inherit' }
    );
    this.stamped = true;
  }
}

export default AttributionReporter;
