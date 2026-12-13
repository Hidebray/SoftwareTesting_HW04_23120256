# Resilient Playwright Locator & 5-Group Assertion Guide

This reference governs **Stage 2 (Step-by-Step AI Synthesis)** and **Stage 4 (Human Review & Fix)**. Every Page Object Model (POM) and `.spec.ts` file must adhere to these locator durability and assertion diversity standards.

---

## 1. Resilient Playwright Locator Hierarchy

Choose locators in strict priority order from **most user-facing & stable** to **structured fallback**:

| Priority | Locator Strategy | Example (Generic) | When to Use |
| :---: | :--- | :--- | :--- |
| **1** | **ARIA Role & Accessible Name** | `page.getByRole('button', { name: /submit/i })` | Buttons, links, headings, checkboxes, tabs, dialog landmarks. |
| **2** | **Form Control Label** | `page.getByLabel('Email Address')` | Inputs associated with `<label for="...">` or `aria-label`. |
| **3** | **Placeholder / Semantic Text** | `page.getByPlaceholder('Enter coupon code')` | Inputs without explicit labels, status banners, alerts. |
| **4** | **Explicit Test ID** | `page.getByTestId('order-total')` | Complex dynamic cards or repeated widgets exposing `data-testid`. |
| **5** | **Scoped Structural CSS** | `page.locator('form input[name="quantity"]')` | Fallback when the SUT lacks semantic attributes or has buggy labels. |

### Strictly Forbidden Locator Anti-Patterns
1. **Absolute XPath chains:** `xpath=/html/body/div[1]/div[2]/main/form/button[1]` (breaks on any wrapper change).
2. **Generated CSS-in-JS / utility-only selectors:** `.css-1a2b3c`, `.flex.items-center.mt-4 > div:nth-child(3)`.
3. **Unscoped index chains:** `page.locator('input').nth(4)` without scoping to a parent landmark or form.
4. **Conflating Action Locators with UI Contract Assertions:**
   - **Critical Rule for Buggy SUTs:** If a SUT has a UI defect (e.g., a password field erroneously rendered as `type="text"`, or a login button with a mislabeled caption), **do not** let a broken action locator crash unrelated functional tests, and **do not** hide the defect.
   - Instead: locate the element structurally in the POM (e.g., `form.locator('input').nth(1)` or `form.locator('button[type="submit"]')`) so functional flows remain executable, **and** write dedicated GUI/Security test cases that explicitly assert the specification contract (e.g., `expect(passwordInput).toHaveAttribute('type', 'password')`, `expect(submitButton).toHaveText('Sign In')`).

---

## 2. The Five Assertion Pattern Groups

Every feature `.spec.ts` file **MUST** use at least **3 distinct assertion pattern groups** (configured via `thresholds.min_assertion_patterns` in `run_config.yaml`); targeting **all 5 groups** is strongly recommended for high defect detection power.

### Pattern 1 — Visibility & Text Content
Verifies user-visible elements, feedback messages, headings, and empty/error states using Playwright auto-retrying web-first assertions.
```ts
await expect(page.getByRole('heading', { level: 1 })).toHaveText('Account Overview');
await expect(page.getByRole('alert')).toBeVisible();
await expect(page.getByRole('alert')).toContainText(/invalid credentials/i);
await expect(page.locator('.loading-spinner')).toBeHidden();
```

### Pattern 2 — URL, DOM Attributes & HTML5 Constraint Validation
Verifies navigation transitions, semantic input attributes (security/accessibility), form values, and native HTML5 validation states (`validity.valueMissing`, `validity.typeMismatch`).
```ts
await expect(page).toHaveURL(/\/dashboard$/);
await expect(passwordInput).toHaveAttribute('type', 'password');
await expect(totalField).toHaveValue('150000');

const isValueMissing = await emailInput.evaluate(
  (el: HTMLInputElement) => el.validity.valueMissing
);
expect(isValueMissing).toBe(true);
```

### Pattern 3 — Collection Count, Interactive State & Visual Geometry
Verifies list/table cardinality, disabled/enabled control guards, and relative visual layout geometry (`boundingBox()`) to catch overlapping or misplaced elements.
```ts
await expect(cartRows).toHaveCount(2);
await expect(checkoutButton).toBeDisabled();

const errorBox = await errorBanner.boundingBox();
const submitBox = await submitButton.boundingBox();
expect(errorBox).not.toBeNull();
expect(submitBox).not.toBeNull();
// Specification requires inline error banner above the primary action button
expect(errorBox!.y).toBeLessThan(submitBox!.y);
```

### Pattern 4 — Browser Storage & Native Dialogs
Verifies client-side session/token persistence (`localStorage`, `sessionStorage`, cookies) and native browser dialogs (`alert`, `confirm`, `prompt`).
```ts
// Always register the dialog listener BEFORE triggering the action
const dialogPromise = page.waitForEvent('dialog');
await page.getByRole('button', { name: /delete/i }).click();
const dialog = await dialogPromise;
expect(dialog.message()).toContain('Are you sure');
await dialog.accept();

const authToken = await page.evaluate(() => window.localStorage.getItem('authToken'));
expect(authToken).toBeTruthy();
```

### Pattern 5 — Network & API Contract
Intercepts live XHR/Fetch responses during UI actions or invokes Playwright's `request` fixture to assert HTTP status codes, headers, and backend invariants that the UI may obscure.
```ts
const [response] = await Promise.all([
  page.waitForResponse(
    (res) => res.url().includes('/api/orders') && res.request().method() === 'POST'
  ),
  submitButton.click(),
]);
expect(response.status()).toBe(400);
const body = await response.json();
expect(body).toHaveProperty('error');
```

---

## 3. Synchronization & Wait Rules

1. **Prefer Web-First Auto-Retrying Assertions:** Use `await expect(locator).toBeVisible()` instead of `expect(await locator.isVisible()).toBe(true)` (the latter is non-retrying and causes flakes).
2. **Coordinate Action + Network Response with `Promise.all`:** Always register `page.waitForResponse(...)` or `page.waitForEvent('dialog')` **before** clicking the trigger element so fast responses are never missed.
3. **No Arbitrary Sleeps (`waitForTimeout`):**
   - Arbitrary sleeps (`await page.waitForTimeout(2000)`) are **rejected** by Stage 3 static validation.
   - **Single Allowed Exception (`@justified-wait`):** When a functional specification explicitly mandates a real wall-clock window (e.g., an account lockout cooldown of `N` seconds or OTP expiry TTL) and the SUT does not expose a mockable clock hook, place a clear comment directly above or on the line:
     ```ts
     // @justified-wait: SRS mandates 30s lockout expiry window; waiting 31s to verify unlock boundary
     await page.waitForTimeout(31_000);
     ```

---

## 4. Golden Rule of Assertion Integrity

- Every assertion MUST encode the **specification's expected behavior**, never the observed buggy behavior of the SUT.
- Never replace a failing strict assertion (e.g., `expect(status).toBe(400)`) with a permissive fallback (e.g., `expect([200, 400]).toContain(status)`) to make CI pass.
- Every negative test case must verify **at least two signals** (e.g., HTTP `4xx` status + UI error message, or URL unchanged + no session token created).
