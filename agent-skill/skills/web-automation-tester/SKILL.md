---
name: web-automation-tester
description: >-
  Project-agnostic 5-stage AI-driven web end-to-end (E2E) automation testing
  protocol using Playwright. Covers Spec & DOM Reconnaissance (Human Gate 1),
  step-by-step DDT/POM/Raw-AI synthesis, deterministic static suite validation
  with an inner retry loop, structured Human Review & Gap Analysis (Human Gate 2),
  and multi-browser execution with attributable HTML reporting and defect triage.
---

# Web Automation Tester Agent Skill

A universal, **project-agnostic** 5-stage engineering protocol for designing, generating, statically validating, human-reviewing, and executing cross-browser Web UI end-to-end (E2E) automation suites with Playwright.

All project-specific parameters (`runner_id`, `apps` / `base_urls`, `features`, `thresholds.min_cases_per_feature`, `thresholds.required_browsers`, `isolation.db_reset_command`, `auth_profiles`, and `paths`) **MUST** be supplied externally via a runtime configuration file (`run_config.yaml`). Never hardcode target application names, URLs, credentials, feature IDs, or runner/student identifiers inside this skill.

---

## Skill Architecture (Progressive Disclosure)

```text
web-automation-tester/
├── SKILL.md                                        # Core 5-stage protocol (this file)
├── references/
│   ├── selector_and_assertion_guide.md             # Stage 2/4: Resilient Playwright locators & 5 Assertion Patterns
│   ├── human_review_rubric.md                      # Stage 4: 5 AI defect classes, 3 root causes, triage & fix rules
│   └── cross_browser_isolation.md                  # Stage 1/5: DB/Auth/locale isolation across Chromium, Firefox, WebKit
└── scripts/
    ├── validate_automation_suite.py                # Stage 3: Deterministic static validator (quota, DDT, assertions, anti-patterns)
    └── stamp_html_report.mjs                       # Stage 5: Two-layer attribution stamping & verification for HTML reports
```

---

## Core Operating Rules

1. **Zero Project Hardcoding:** Never embed project names, student/team/runner IDs, fixed server ports, domain URLs, or project-specific feature codes inside this skill. Read all target metadata strictly from `run_config.yaml`.
2. **Recon Before Generation (Human Gate 1):** Never generate Playwright scripts blindly from a prose specification alone. Always inspect the live DOM and/or frontend/backend source to map selectors, state dependencies, and test data contracts, and obtain approval at **Human Gate 1** before synthesizing code.
3. **Step-by-Step Synthesis (No One-Shot Prompting):** Never ask an LLM to generate test data, Page Objects, and specs in a single prompt. Strictly separate synthesis into **Pass 2A (Externalized DDT Data)** -> **Pass 2B (POM & Helpers)** -> **Pass 2C (Raw-AI Spec)** and preserve the unaltered AI draft in `raw_ai_dir` as an audit baseline.
4. **Deterministic Static Validation (No LLM Self-Grading):** Never rely on an LLM to count test cases, verify DDT compliance, or certify assertion diversity. Run `scripts/validate_automation_suite.py` against `run_config.yaml`. **The LLM MUST NOT weaken validator rulesets or falsify counts to force a pass.**
5. **Mandatory Human Review, Fix & Gap Analysis (Human Gate 2):** Run the raw AI spec against the live SUT, classify every AI mistake using [references/human_review_rubric.md](./references/human_review_rubric.md), repair scripts in `specs_dir` with granular Git commits, and document missed scenarios and root causes.
6. **Golden Rule — Never Mask SUT Defects:** Never weaken an assertion, skip a failing check, or rewrite an expected outcome to match buggy application behavior just to make a test suite turn green. A valid test that fails against a broken SUT is a **confirmed SUT defect**, not a script bug.
7. **Authentic, Attributable Execution Evidence:** Every browser run must execute genuinely against the target SUT, preserve unaltered Pass/Fail/Trace/Screenshot results, visibly stamp `Run by: {runner_id}` and an authentic ISO 8601 execution timestamp onto the HTML report, and capture raw unedited screenshots for defect reports.

---

## External Runtime Configuration Contract (`run_config.yaml`)

All project bindings live outside the skill in a `run_config.yaml` file passed at runtime:

```yaml
runner_id: "<RUNNER_OR_STUDENT_ID>"
project_name: "<TARGET_PROJECT_NAME>"

paths:
  test_data_dir: "test-data"
  pages_dir: "tests/pages"
  fixtures_dir: "tests/fixtures"
  raw_ai_dir: "tests/raw-ai"
  specs_dir: "tests/specs"
  html_reports_dir: "html-reports"
  playwright_config: "playwright.config.ts"

thresholds:
  min_cases_per_feature: 12
  min_assertion_patterns: 3
  required_browsers: ["chromium", "firefox", "webkit"]
  max_static_retry: 2

isolation:
  db_reset_command: "<COMMAND_TO_RESET_SUT_STATE>"
  locale: "en-US"
  timezone: "UTC"

apps:
  web:
    base_url: "https://app.example.test"
  admin:
    base_url: "https://admin.example.test"
  api:
    base_url: "https://api.example.test"

auth_profiles:
  standard_user:
    email_env: "TEST_USER_EMAIL"
    password_env: "TEST_USER_PASSWORD"
    role: "user"
  admin_user:
    email_env: "TEST_ADMIN_EMAIL"
    password_env: "TEST_ADMIN_PASSWORD"
    role: "admin"

features:
  - id: "FEAT-01"
    name: "<Feature Display Name>"
    app: "web"
    route: "/login"
    data_file: "test-data/feat01_login.json"
    raw_spec_file: "tests/raw-ai/feat01_login.raw.spec.ts"
    final_spec_file: "tests/specs/feat01_login.spec.ts"
    pom_file: "tests/pages/LoginPage.ts"
```

---

## The 5-Stage Web Automation Protocol

### Inputs (External to Core Skill)
- **Functional Specification / SRS & Existing Manual Test Cases** (if available).
- **Accessible SUT** (live URLs and/or frontend & backend source code for DOM/API reconnaissance).
- **Runtime Config (`run_config.yaml`)** defining all paths, URLs, thresholds, browsers, and runner attribution.

---

### Stage 1 — Spec & DOM Reconnaissance + Human Gate 1

Read [references/cross_browser_isolation.md](./references/cross_browser_isolation.md) and [references/selector_and_assertion_guide.md](./references/selector_and_assertion_guide.md).

#### Stage 1A: Reconnaissance & Test Scope Mapping
1. **Parse Requirements:** Extract functional rules, validation constraints, state transitions, role boundaries, and GUI expectations for each target feature in `run_config.yaml`.
2. **Inspect Live DOM & Source:** Map real interactive elements (`role`, accessible name, `label`, `placeholder`, `name`, `type`, `data-testid`), API endpoints (`method`, `path`, status codes, JSON payload shape), browser storage keys (`localStorage`/`cookies`), and native dialogs (`alert`/`confirm`).
3. **Select Automation Candidates:** Plan at least `thresholds.min_cases_per_feature` test cases per feature balanced across:
   - **Positive (Happy Path)**
   - **Negative (Validation, AuthN/AuthZ, Invalid Inputs)**
   - **Boundary / Edge (BVA & Equivalence Partitions)**
   - **GUI / Layout / State Side-Effects**
   Explicitly list any non-automatable scenarios (e.g., white-box DB internals or third-party out-of-band channels) so they are documented transparently rather than silently dropped.
4. **Plan State Isolation:** Define per-test data isolation (unique synthetic users/records via API helpers), auth teardown, and inter-run DB reset strategy.

#### Stage 1B: Human Gate 1 — Reconnaissance Approval (Mandatory Pause)
Present the **Feature Recon Brief** (planned TC inventory >= `min_cases_per_feature`, locator map, known SUT quirks, and state isolation plan) to the human reviewer.
- **Gate Condition:** Do not generate any test data or `.spec.ts` files until the human approves the feature scope and isolation strategy.

---

### Stage 2 — Step-by-Step AI Synthesis (No One-Shot Prompting)

Read [references/selector_and_assertion_guide.md](./references/selector_and_assertion_guide.md) before synthesizing code. Execute **three sequential passes** per feature to avoid context dilution and mixed-responsibility output:

#### Pass 2A — Externalized DDT Data Synthesis
- Create the feature's external dataset file (`.json` or `.csv` at `feature.data_file`).
- Externalize **100% of test case inputs, boundary values, credentials/roles, and expected specification outcomes** (status codes, expected messages, target URLs, invariant deltas).
- Never inline large data arrays directly inside `.spec.ts`.

#### Pass 2B — Page Object Model (POM) & State Helpers
- Create a focused Page Object class at `feature.pom_file` encapsulating page navigation, resilient semantic locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByTestId`, structured CSS), and reusable user actions.
- Keep business assertions in `.spec.ts` (not hidden inside generic POM helpers) so failures remain transparent.
- Add API setup/teardown helpers under `paths.fixtures_dir` to create isolated test users/records without polluting shared accounts.

#### Pass 2C — Raw-AI Spec Generation
- Generate the initial test script at `feature.raw_spec_file` (inside `paths.raw_ai_dir`).
- Load test rows dynamically from `feature.data_file` (e.g., `import` or `fs.readFileSync`) and iterate cleanly (`for (const tc of testData)`) or bind named DDT cases.
- Apply at least `thresholds.min_assertion_patterns` (minimum **3**, recommended **5**) distinct assertion pattern groups from [references/selector_and_assertion_guide.md](./references/selector_and_assertion_guide.md).
- **Preserve the Raw Baseline & Isolate from Production Runs:** Commit or snapshot `feature.raw_spec_file` intact inside `paths.raw_ai_dir` before human editing so Stage 4 can produce an auditable diff (`raw-ai` vs. `specs`). Configure `playwright.config.ts` with `testDir: paths.specs_dir` (and/or `testIgnore` covering `paths.raw_ai_dir`) so Stage 5 multi-browser execution runs only finalized specs and never accidentally executes `*.raw.spec.ts` drafts.

---

### Stage 3 — Deterministic Static Validation & Inner Retry Loop

Never let an LLM self-certify static quality. Run the deterministic validator script against the generated suite and `run_config.yaml`:

```bash
python <skill_dir>/scripts/validate_automation_suite.py --config <path/to/run_config.yaml> --root <project_root> --mode raw --report <path/to/static_validation_report.json>
```

(Re-run with `--mode final` after Stage 4 fixes to verify the finalized specs in `paths.specs_dir`.)

The validator enforces fixed, machine-checked gates:
1. **Test Case Quota:** Executed test count per feature (counting static `test(...)` calls plus DDT loop iterations over external JSON/CSV datasets) `>= thresholds.min_cases_per_feature`.
2. **Externalized DDT Compliance:** Each spec imports/reads external `.json`/`.csv` test data; rejects large inline hardcoded data arrays inside `.spec.ts`.
3. **Assertion Pattern Diversity:** Each spec uses `>= thresholds.min_assertion_patterns` (at least 3) distinct assertion pattern groups.
4. **Anti-Pattern Blocking:** Flags `test.only`, `test.skip` lacking an explicit `@justified-skip` annotation, brittle absolute XPath (`/html/body/...`), and `waitForTimeout(...)` lacking an explicit `@justified-wait` annotation explaining a specification-mandated time window.
5. **Multi-Browser Configuration:** Verifies `paths.playwright_config` defines all engines listed in `thresholds.required_browsers` (minimum 3 browsers).

- **Decision (`PASS?`):**
  - **FAIL (Inner Loop — max `thresholds.max_static_retry` retries):** Feed the exact machine-generated violation list from `static_validation_report.json` back to Stage 2, fix only the failing items, and re-run the validator.
  - **PASS:** Proceed to Stage 4.

---

### Stage 4 — Human Review, Fix & Gap Analysis + Human Gate 2

Read [references/human_review_rubric.md](./references/human_review_rubric.md).

1. **Dry-Run Raw AI Spec on Live SUT:** Execute `feature.raw_spec_file` explicitly against the live SUT (keeping `playwright.config.ts` pointed at `testDir: paths.specs_dir` with `paths.raw_ai_dir` isolated from default runs) to surface real runtime issues (broken locators, race conditions, state leakage, false passes, false fails).
2. **Audit & Classify Every AI Defect:** Categorize each flaw found in the AI-generated draft across the **5 Defect Categories**:
   - *Fragile Selector*
   - *Weak / Missing Assertion*
   - *Flaky Wait / State Pollution*
   - *Missing Edge Case*
   - *Bug-as-Expected*
   Record the **Root Cause** for every finding (*Prompt Quality* | *Model Limitation* | *Feature Characteristic*).
3. **Migrate & Repair in `paths.specs_dir`:**
   - Copy and harden the script into `feature.final_spec_file` (leaving `feature.raw_spec_file` untouched as the raw AI evidence).
   - Fix all script defects and extend missed edge/BVA/security/GUI scenarios.
   - Make **focused, incremental Git commits** modifying `.spec.ts` files so the evolution from AI draft -> human-reviewed suite is fully traceable in commit history.
   - Re-run `validate_automation_suite.py --mode final` to confirm zero static regressions.
4. **Human Gate 2 — Final Suite Sign-Off (Mandatory Pause):**
   - Confirm that **every remaining FAIL** on the live SUT is a genuine **Real SUT Defect** backed by SRS rules (never a script flaw or flaky wait), and that zero assertions were weakened to hide bugs.

---

### Stage 5 — Multi-Browser Execution, Attributable HTML Reporting & Defect Triage

Read [references/cross_browser_isolation.md](./references/cross_browser_isolation.md).

#### Stage 5A: Isolated Multi-Browser Matrix Run
1. Reset SUT state before each browser/feature run using `isolation.db_reset_command`.
2. Execute the finalized suite across all configured browsers (`thresholds.required_browsers`, e.g., `chromium`, `firefox`, `webkit`), generating an isolated HTML report folder per `(feature, browser)` pair.
3. Verify cross-browser parity: inspect whether any failure occurs on only one browser engine (e.g., WebKit dialog/focus timing or Firefox locale formatting) vs. uniformly across all engines.

#### Stage 5B: Two-Layer Attributable HTML Reporting
Ensure every generated HTML report visibly displays `Run by: {runner_id}` and an authentic ISO 8601 execution timestamp without altering test results:
1. **Layer 1 (Native Playwright Metadata):** Pass `runner_id`, `timestamp` (`new Date().toISOString()`), `feature`, and `browser` through Playwright's `defineConfig({ metadata: ... })` and `testInfo.annotations`.
2. **Layer 2 (Visible Title & Top Attribution Banner):** Stamp and verify each generated `index.html` using:
   ```bash
   # Stamp attribution header & <title> (accepts --runner-id or --student-id)
   node <skill_dir>/scripts/stamp_html_report.mjs --report <path/to/html-report/index.html> --runner-id <runner_id> --feature <feature_id> --browser <browser> --timestamp <ISO_8601>

   # Independently verify attribution presence without mutating HTML
   node <skill_dir>/scripts/stamp_html_report.mjs --report <path/to/html-report/index.html> --runner-id <runner_id> --timestamp <ISO_8601> --feature <feature_id> --browser <browser> --verify
   ```
   - Updates `<title>` and injects a static attribution header bar showing `Run by: {runner_id}` + ISO timestamp + feature + browser.
   - Strictly forbidden from modifying Playwright's embedded test outcome payload, traces, or screenshots.

#### Stage 5C: Defect Triage & Evidence Capture
Classify every test failure cleanly into one of two buckets:
- **Script / Environment Defect** (flaky timing, selector mismatch, state pollution, browser-specific test bug): **Loop back to Stage 4**, fix the spec/helper with a new Git commit, and re-run Stage 5.
- **Real SUT Defect** (reproducible violation of SRS/expected behavior confirmed against live SUT):
  1. Preserve raw, unedited failure screenshots from Playwright (no annotations, arrows, or overlaid text).
  2. Document Steps to Reproduce, Expected vs. Actual Behavior, affected browsers, severity, and trace/screenshot references in the Bug Report and Issue Tracker.
  3. Keep the failing assertion intact in the automated suite so future regression runs verify when the bug is fixed.
