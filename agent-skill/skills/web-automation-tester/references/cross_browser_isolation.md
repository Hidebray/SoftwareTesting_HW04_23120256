# Cross-Browser State, Auth & Locale Isolation Strategy

This reference governs **Stage 1 (Reconnaissance & Isolation Planning)** and **Stage 5 (Multi-Browser Execution)** across **Chromium**, **Firefox**, and **WebKit**.

Cross-browser failures are frequently caused by shared mutable database state, leaked auth tokens, or engine-specific locale/event differences rather than real application bugs. Follow these four isolation pillars to guarantee deterministic parity across all engines.

---

## 1. Database & Backend State Isolation

### Between Browser Runs (Inter-Run Baseline Reset)
- Before launching each `(feature, browser)` run in the matrix, execute `isolation.db_reset_command` from `run_config.yaml` to restore the backend database (e.g., SQLite snapshot/seed script, Postgres transaction truncation, or Docker volume reset) to an identical clean baseline.
- Verify the backend health endpoint responds `200 OK` after reset before Playwright starts the browser run.

### Within a Test File (Intra-Run Per-Test Isolation)
- **Never mutate shared seeded accounts** in destructive or stateful tests (e.g., failed login lockout counters, password resets, account deletion, balance/inventory depletion).
- Use an API fixture helper (`tests/fixtures/*`) to register a fresh unique user or seed a fresh record per test using a unique suffix (e.g., `user_${browserName}_${Date.now()}_${random}@example.test`).
- For dashboard/KPI aggregation tests that depend on exact DB totals (e.g., "0 records", "1 completed order", "exact sum delta"):
  - Either reset the DB before that test group or measure **before-vs-after deltas** (`afterValue - beforeValue === expectedDelta`) rather than asserting fragile absolute cumulative totals across tests.
- When running against a single local file-backed DB (e.g., SQLite) where concurrent writes cause lock contention or cross-test contamination, configure `workers: 1` and `fullyParallel: false` in `playwright.config.ts`, and execute the `(feature × browser)` matrix sequentially.

---

## 2. Authentication & Browser Context Isolation

1. **Fresh `BrowserContext` per Test:** Rely on Playwright's default `page`/`context` fixture isolation so cookies, `localStorage`, `sessionStorage`, and IndexedDB start completely empty for every test case.
2. **Explicit Storage Setup & Teardown:**
   - When a test injects a token or cart state into `localStorage`, navigate to the target origin first (`await page.goto(baseUrl)`) or use `context.addInitScript(...)` so WebKit/Firefox do not throw `SecurityError` on `about:blank` storage access.
   - Verify logout / invalid-token flows explicitly clear `localStorage` and cookies (`expect(await page.evaluate(() => localStorage.getItem(key))).toBeNull()`).
3. **Multi-Origin / Multi-Role Separation:**
   - When a feature involves distinct web portals (e.g., Customer Web App vs. Admin Portal on different origins or ports), never reuse the same `BrowserContext` across roles unless explicitly testing privilege escalation.
   - Use Playwright's `request` API context with explicit per-call `Authorization: Bearer <token>` headers to test BFLA/IDOR boundaries cleanly without leaking browser cookies.

---

## 3. Locale, Timezone, Viewport & Formatting Parity

Browsers differ in default system locale inheritance (`Intl.NumberFormat`, `toLocaleString()`, date inputs, decimal/thousands separators, and non-breaking spaces `\u00A0`).

1. **Pin Deterministic Context Options in `playwright.config.ts`:**
   ```ts
   use: {
     locale: process.env.TEST_LOCALE || 'en-US',
     timezoneId: process.env.TEST_TIMEZONE || 'UTC',
     viewport: { width: 1280, height: 720 },
   }
   ```
2. **Normalize Formatted Currency & Numbers in Assertions:**
   - Chromium, Firefox, and WebKit can differ on whether `toLocaleString()` emits regular spaces (` `), narrow no-break spaces (`\u202F`), or non-breaking spaces (`\u00A0`), and `,` vs. `.` grouping depending on ICU builds.
   - Always normalize whitespace (`text.replace(/[\u00A0\u202F]/g, ' ').trim()`) and parse integer/decimal currency amounts via a shared helper before arithmetic assertions, while validating currency symbol & grouping format with a locale-aware regex (e.g., `/^[\d,.]+\s*[^\d\s]+$/`).

---

## 4. Browser Engine Quirks & Cross-Browser Hardening

| Engine | Common Divergence / Pitfall | Deterministic Mitigation |
| :--- | :--- | :--- |
| **WebKit** | Throws `SecurityError` when accessing `localStorage` before navigating to an HTTP origin; slower paint/focus settlement after SPA route transitions; strict handling of `window.alert()` blocking execution. | Always `goto(origin)` before `localStorage` evaluation; wait for a landmark heading/network response after navigation; attach `page.waitForEvent('dialog')` **before** clicking and always `accept()`/`dismiss()` promptly. |
| **Firefox** | HTML5 form validation tooltip bubbles behave slightly differently from Chromium; `networkidle` can hang on long-lived dev-server HMR WebSockets (e.g., Vite). | Check DOM constraint API (`el.validity.valueMissing` / `el.validity.typeMismatch`) directly instead of trying to screenshot/read native validation tooltips; never depend on `waitUntil: 'networkidle'` when an HMR socket is open—use `domcontentloaded` + web-first locator assertions. |
| **Chromium** | Executes clicks and script mutations faster than Firefox/WebKit, which can mask race conditions that later fail on WebKit. | Never validate timing only on Chromium; wrap every mutation click + backend call in `Promise.all([page.waitForResponse(...), button.click()])` and verify stability across all 3 engines. |

---

## 5. Cross-Browser Parity Sign-Off Checklist

Before concluding Stage 5:
- [ ] All required browsers (`chromium`, `firefox`, `webkit`) executed against identical reset baseline DB states.
- [ ] Pass/Fail matrix is **100% consistent across all 3 engines** (or any genuine browser-specific rendering/compatibility bug is explicitly documented with raw screenshots from that engine).
- [ ] Zero retries were needed to mask flaky selectors or race conditions.
- [ ] Every browser run produced its own independent HTML report folder with authentic `Run by: {runner_id}` and ISO 8601 timestamp attribution.
