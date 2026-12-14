# Agent Skill Reusability Demo — FR-05: Product Listing & Search

> **Skill Applied:** `web-automation-tester` (zero-code-change reuse)  
> **External Runtime Config:** `agent-skill/run_config.demo_fr05.yaml`  
> **Runner ID:** `23120256`  
> **Target SUT:** EShop Web (`http://localhost:5173/`, `GET http://localhost:3000/api/products`)

---

## 1. 5-Stage Lifecycle Summary

| Stage | Artifact / Command | Result |
| :--- | :--- | :--- |
| **Stage 1 — Recon** | Inspected SRS (`FR-05`, `FR-21`, `FR-23`, `FR-24`, `SEC-04`, `SEC-05`), `Home.jsx`, `App.jsx`, `server.js` | Mapped 15 initial TCs (expanded to 16 in Stage 4), locator map, and DB reset isolation (`scripts/reset_sut.ps1`) |
| **Stage 2 — Synthesis (2A/2B/2C)** | `fr05_search.json`, `ProductSearchPage.ts`, `fr05_search.raw.spec.ts` | Committed untouched raw baseline (`1ead6a0`) |
| **Stage 3 — Static Validation (Raw)** | `validate_automation_suite.py --config agent-skill/run_config.demo_fr05.yaml --root . --mode raw` | **PASS** — `15/12 TCs`, `DDT: OK`, `Patterns: 5/3`, `AntiPat: 0` (`static_validation_raw.json`) |
| **Stage 4 — Human Review & Fix** | Live dry-run of `fr05_search.raw.spec.ts` (3 PASS / 12 FAIL -> 4 false-fail script bugs), hardened `fr05_search.spec.ts`, added `TC_FR05_16`, re-validated `--mode final` | **PASS** — `16/12 TCs`, `DDT: OK`, `Patterns: 5/3`, `AntiPat: 0` (`1a47c91`, `54f3efd`) |
| **Stage 5 — Multi-Browser Run** | `node demo-skill-fr05/run_demo_fr05.mjs` across Chromium, Firefox, WebKit + `stamp_html_report.mjs --verify` | **100% Parity** — `7 PASS / 9 FAIL` on all 3 engines; `3/3` HTML reports verified (`Run by: 23120256` + ISO 8601) |

---

## 2. Stage 4 & Stage 5C Gap Analysis (Raw AI -> Final Suite)

| Feature | TC ID / Area | AI Defect Category | Root Cause | What AI Generated (Raw) | Human Fix / Extension (Final) | Commit Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-05` | `TC_FR05_01` | `FRAGILE_SELECTOR` | `feature_characteristic` | Used `page.getByRole('heading', { level: 1 })`, causing strict-mode crash because `Home.jsx` renders 2 `<h1>` tags | Scoped functional check to `searchPage.primaryHeading` (`.first()`) while keeping single-`<h1>` defect check isolated in `TC_FR05_14` | `1a47c91` |
| `FR-05` | `TC_FR05_02..04` | `FLAKY_WAIT_OR_STATE` | `model_limitation` | Called non-retrying `allTextContents()` immediately after API response before React re-rendered cards; used broad `div:has-text(...)` selector | Replaced with auto-retrying `expect(productCards).toHaveCount(...)`, `expect(productTitles).toHaveText(...)`, and scoped `searchFeedbackBanner` | `1a47c91` |
| `FR-05` | `TC_FR05_09..13` | `WEAK_ASSERTION` | `prompt_quality` | Checked single signals only (omitted `window.__fr05XssExecuted`, escaped text, API JSON array length, `height` geometry, and ICU whitespace normalization) | Hardened multi-signal UI + API + storage/dialog assertions and added `normalizeWhitespace()` for cross-browser parity | `1a47c91` |
| `FR-05` | `TC_FR05_15` | `FLAKY_WAIT_OR_STATE` | `feature_characteristic` | Fixed 1200ms `setTimeout` delay inside `page.route` waited full 10s default timeout | Replaced with deterministic promise gate (`requestGate`) released in `finally` with targeted `2000ms` timeout | `1a47c91` |
| `FR-05` | `TC_FR05_16` | `MISSING_EDGE_CASE` | `prompt_quality` | Omitted SRS `FR-23`/`FR-24` check for cart count badge or toast feedback after clicking `"Thêm vào giỏ"` | Extended `fr05_search.json` and `fr05_search.spec.ts` with `TC_FR05_16` | `1a47c91` |
| `FR-05` | `TC_FR05_05` | `FLAKY_WAIT_OR_STATE` | `feature_characteristic` | Strictly asserted HTTP `200` on repeated `GET /api/products?search=`, failing on Firefox & WebKit due to valid HTTP `304 Not Modified` ETag revalidation | Updated `TC_FR05_05` to accept RFC 9110 `[200, 304]` on repeated identical GET reset while asserting full 5-card restore | `54f3efd` |

---

## 3. Stage 5 Cross-Browser Execution Matrix & Defect Triage

| Browser | Executed At (ISO 8601) | Passed | Failed (Real SUT Bugs) | Attribution Verified | Report |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Chromium** | `2026-12-14T04:23:53.691Z` | 7 | 9 | PASS | `html-report/fr05-chromium/index.html` |
| **Firefox** | `2026-12-14T04:24:26.265Z` | 7 | 9 | PASS | `html-report/fr05-firefox/index.html` |
| **WebKit** | `2026-12-14T04:25:19.615Z` | 7 | 9 | PASS | `html-report/fr05-webkit/index.html` |

### Confirmed Real SUT Defects Exposed by `FR-05` (All 9 Failures Across 3 Browsers)

| Bug ID | Failing TC(s) | SRS Ref | Observed SUT Defect |
| :--- | :--- | :--- | :--- |
| `BUG_FR05_01` | `TC_FR05_12` | `FR-05`, `FR-24` | All 5 product card `<img>` tags have empty `alt=""` |
| `BUG_FR05_02` | `TC_FR05_13` | `FR-05`, `FR-21` | Product prices display `VND` instead of `₫` |
| `BUG_FR05_03` | `TC_FR05_09` | `FR-05`, `SEC-04` | Reflected XSS via `dangerouslySetInnerHTML={{ __html: search }}` in `Home.jsx` |
| `BUG_FR05_04` | `TC_FR05_10`, `TC_FR05_11` | `FR-05`, `SEC-05` | SQL Injection in `GET /api/products?search=` (`' OR '1'='1` dumps all 5 products; `'` returns HTTP 500 raw SQLite error) |
| `BUG_FR05_05` | `TC_FR05_08` | `FR-05`, `FR-24` | Empty search results render a silent blank grid with no empty-state message |
| `BUG_FR05_06` | `TC_FR05_14` | `FR-05`, `FR-21` | Home page renders 2 `<h1>` elements (`Danh sách sản phẩm` + `Hiển thị 5 sản phẩm`) |
| `BUG_FR05_07` | `TC_FR05_15` | `FR-05` | No loading indicator rendered while `GET /api/products` is in flight |
| `BUG_FR05_08` | `TC_FR05_16` | `FR-23`, `FR-24` | Clicking `"Thêm vào giỏ"` updates state silently with no cart badge count or toast feedback |
