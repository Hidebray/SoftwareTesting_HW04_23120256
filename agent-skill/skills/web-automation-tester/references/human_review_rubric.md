# Human Review, AI Defect Classification & Gap Analysis Rubric

This reference governs **Stage 4 (Human Gate 2 — Review, Fix & Gap Analysis)** and **Stage 5C (Defect Triage)**. Every raw AI-generated test script in `paths.raw_ai_dir` MUST be audited against this rubric before promoting it to `paths.specs_dir`.

---

## 1. The Five AI Code Defect Categories

Classify every mistake found in AI-generated Playwright scripts into one of these five canonical categories:

| Defect Category | Code Tag | Concrete Symptoms in AI-Generated Playwright Code | Required Human Remediation |
| :--- | :--- | :--- | :--- |
| **Fragile Selector** | `FRAGILE_SELECTOR` | Absolute XPath (`/html/body/...`), auto-generated CSS classes, hallucinated `data-testid` not present in the DOM, or text/type selectors that break on subtle wording or known UI quirks. | Replace with resilient semantic or scoped structural locators per `selector_and_assertion_guide.md` and verify against the live DOM. |
| **Weak / Missing Assertion** | `WEAK_ASSERTION` | Only asserts `toBeVisible()` or HTTP `200` without checking persisted state, URL change, storage token, numeric accuracy, error content, or post-action side effects (e.g., cart/form reset). | Strengthen with multi-signal assertions covering ≥ 3 (target 5) assertion pattern groups (UI + URL/Attribute + Storage/Dialog + API contract). |
| **Flaky Wait / State Pollution** | `FLAKY_WAIT_OR_STATE` | Uses arbitrary `waitForTimeout(1000)`, calls `waitForEvent('dialog')` *after* clicking, omits `Promise.all` around `waitForResponse`, or reuses a single mutable user account across lockout/mutation tests so Test N poisons Test N+1. | Replace sleeps with web-first assertions and `Promise.all`; provision isolated per-test synthetic users/records via API helpers and reset state cleanly. |
| **Missing Edge Case** | `MISSING_EDGE_CASE` | Covers only happy paths and basic empty-field negatives while omitting critical BVA (`N-1`, `N`, `N+1`, `0`, `-1`, `T±1`), security/authorization probes (BFLA/tampering), layout geometry (`boundingBox()`), or forbidden state transitions. | Extend external DDT dataset (`.json`/`.csv`) and spec to cover the missing boundary, security, GUI, and state-machine scenarios. |
| **Bug-as-Expected** | `BUG_AS_EXPECTED` | The AI observes buggy SUT source/DOM (or a failing run) and writes assertions that *validate the bug as expected behavior* (e.g., asserting `type="text"` on a password input, asserting `2x` revenue inflation, or accepting `HTTP 200` on tampered negative totals). | **Revert immediately.** Rewrite the assertion strictly to match the SRS/specification so the test legitimately FAILS and exposes the real SUT defect. |

---

## 2. Root Cause Taxonomy (Why Did the AI Fail?)

For every defect or gap recorded during Stage 4, assign **one primary root cause** to support rigorous engineering critique:

| Root Cause | Code Tag | Definition & Diagnostic Indicators |
| :--- | :--- | :--- |
| **Prompt Quality** | `prompt_quality` | The prompt omitted critical constraints (e.g., did not specify exact DOM attributes, isolation requirements, dialog handling, or required boundary values), forcing the LLM to guess. |
| **Model Limitation** | `model_limitation` | The specification and context were supplied clearly, yet the model failed at multi-step reasoning: missed race conditions (`Promise.all`), overlooked off-by-one BVA math, hallucinated selectors, or fell into sycophantic *Bug-as-Expected* compliance. |
| **Feature Characteristic** | `feature_characteristic` | Inherent complexity of the SUT feature itself (e.g., cross-origin portals, real-time cooldown windows, native blocking browser `alert()` dialogs, locale-sensitive currency formatting, or undocumented backend side-effects) that cannot be inferred cleanly from static prose alone. |

---

## 3. Audit Verdict Workflow & Git Traceability

1. **Preserve the Raw AI Baseline:** Never overwrite `paths.raw_ai_dir/<feature>.raw.spec.ts` once generated in Stage 2. Commit it as the immutable "before" baseline.
2. **Assign Per-Test Verdicts:** Inspect each test case in the raw spec and mark it:
   - **`VALID`**: Runs reliably across all 3 browsers, checks SRS contract with strong multi-signal assertions, and has zero state leakage.
   - **`NEEDS_FIX`**: Conceptually right but fails due to `FRAGILE_SELECTOR`, `WEAK_ASSERTION`, `FLAKY_WAIT_OR_STATE`, or `BUG_AS_EXPECTED`.
   - **`MISSING`**: Required scenario from SRS / BVA / Security / GUI is absent (`MISSING_EDGE_CASE`).
3. **Incremental Git-Traceable Fixes:**
   - Promote the audited script to `paths.specs_dir/<feature>.spec.ts`.
   - Apply fixes and edge-case extensions in **logical, focused Git commits** directly modifying `.spec.ts` files (e.g., Commit A: raw AI baseline -> Commit B: fix fragile selectors, waits & isolation -> Commit C: add BVA/security/GUI edge cases).
   - Never bundle all features and fixes into a single monolithic commit.

---

## 4. Gap Analysis Documentation Template

Record all Stage 4 findings in the project's Main Report using this standardized schema:

| Feature | TC ID / Area | AI Defect Category | Root Cause | What AI Generated (Raw) | Human Fix / Extension (Final) | Commit Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `<FEAT-ID>` | `<TC-ID>` | `FRAGILE_SELECTOR` / `WEAK_ASSERTION` / `FLAKY_WAIT_OR_STATE` / `MISSING_EDGE_CASE` / `BUG_AS_EXPECTED` | `prompt_quality` / `model_limitation` / `feature_characteristic` | Concise summary of raw AI flaw or omission | Exact remediation applied in `paths.specs_dir` | `<short-sha>` |

---

## 5. Stage 5C Defect Triage: Script Defect vs. Real SUT Defect

When a test fails during multi-browser execution, triage it rigorously before logging an issue:

| Diagnostic Question | If YES -> Classification | Action |
| :--- | :--- | :--- |
| Does the test fail on only 1 browser due to timing, dialog race, or locale formatting while manual verification matches SRS? | **Script / Environment Defect** | Loop back to **Stage 4**, harden locator/wait/parser in `.spec.ts`, commit fix, and re-run Stage 5. |
| Does the test fail because an earlier test locked the account or mutated shared DB records? | **Script / State Pollution Defect** | Loop back to **Stage 4**, isolate test data via API fixtures or DB reset, commit fix, and re-run Stage 5. |
| Does the test reproduce a clear contradiction between the SRS requirement and the SUT's actual UI/API behavior (verified via Playwright trace & raw screenshot)? | **Real SUT Defect** | **Keep the test failing.** Archive the raw unedited screenshot, log the defect in the Bug Report & Issue Tracker, and reference the failing TC ID. |

### Golden Rule Reminder
> **A 100% green test run against a buggy SUT is a failed test suite.** Passing tests confirm working requirements; reproducible failing tests confirm genuine defects.
