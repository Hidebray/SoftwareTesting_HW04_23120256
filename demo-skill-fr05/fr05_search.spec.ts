import { expect, test } from '@playwright/test';
import rawFr05Data from './fr05_search.json';
import { ProductSearchPage } from './ProductSearchPage';

interface Fr05TestCase {
  id: string;
  srsRef: string;
  category: string;
  executionGroup: string;
  title: string;
  input: {
    route?: string;
    keyword?: string;
    initialKeyword?: string;
    resetKeyword?: string;
    productId?: number;
    productName?: string;
    expectedCount?: number;
    artificialDelayMs?: number;
  };
  expected: {
    httpStatus?: number;
    urlRegex?: string;
    expectedHeading?: string;
    expectedCount?: number;
    expectedProductNames?: string[];
    guestTokenMustBeNull?: boolean;
    searchFeedbackContains?: string;
    resetAllowedStatuses?: number[];
    filteredCount?: number;
    restoredCount?: number;
    detailHeading?: string;
    cartUrlRegex?: string;
    cartContainsProduct?: string;
    emptyStateRegex?: string;
    injectedSelector?: string;
    mustNotExecuteScript?: boolean;
    mustNotTriggerDialog?: boolean;
    forbiddenErrorText?: string;
    minWidth?: number;
    minHeight?: number;
    requireNonEmptyAlt?: boolean;
    currencyRegex?: string;
    forbiddenUnit?: string;
    expectedH1Count?: number;
    expectedH1Text?: string;
    loadingRegex?: string;
    expectedCartBadgeRegex?: string;
    toastFeedbackRegex?: string;
  };
}

interface Fr05Dataset {
  featureId: string;
  featureName: string;
  route: string;
  testCases: Fr05TestCase[];
}

const fr05Data = rawFr05Data as unknown as Fr05Dataset;

function getCaseById(id: string): Fr05TestCase {
  const found = fr05Data.testCases.find((tc) => tc.id === id);
  if (!found) {
    throw new Error(`Test case ${id} not found in demo-skill-fr05/fr05_search.json`);
  }
  return found;
}

/**
 * Normalizes non-breaking spaces (`\u00A0`, `\u202F`) produced by ICU locale
 * formatters across Chromium, Firefox, and WebKit for deterministic comparisons.
 */
function normalizeWhitespace(value: string): string {
  return value.replace(/[\u00A0\u202F]/g, ' ').trim();
}

test.describe('FR-05: Product Listing & Search (Human-Reviewed Final Suite)', () => {
  // Group 1 (DDT): Initial product catalog listing (TC_FR05_01)
  for (const tc of fr05Data.testCases.filter((c) => c.executionGroup === 'initial_listing')) {
    test(`${tc.id} [${tc.srsRef}]: ${tc.title}`, async ({ page }) => {
      const searchPage = new ProductSearchPage(page);
      const response = await searchPage.gotoAndWaitForProducts();

      // Pattern 5: Network & API Contract
      expect(response.status()).toBe(tc.expected.httpStatus);
      const apiProducts = (await response.json()) as Array<{ id: number; name: string }>;
      expect(Array.isArray(apiProducts)).toBe(true);
      expect(apiProducts).toHaveLength(tc.expected.expectedCount ?? 5);

      // Pattern 2: URL & DOM Attributes
      await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/$'));
      await expect(searchPage.searchInput).toHaveAttribute('placeholder', 'Tìm kiếm...');

      // Pattern 1 & 3: Scoped primary heading (avoids strict-mode crash from duplicate <h1> bug tested in TC_FR05_14)
      await expect(searchPage.primaryHeading).toHaveText(
        tc.expected.expectedHeading ?? 'Danh sách sản phẩm',
      );
      await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 5);
      await expect(searchPage.productTitles).toHaveText(tc.expected.expectedProductNames ?? []);

      // Pattern 4: Browser Storage isolation for unauthenticated browsing
      const token = await page.evaluate(() => window.localStorage.getItem('token'));
      expect(token).toBeNull();
    });
  }

  // Group 2 (DDT): Positive keyword searches (TC_FR05_02, TC_FR05_03, TC_FR05_04)
  for (const tc of fr05Data.testCases.filter((c) => c.executionGroup === 'search_positive')) {
    test(`${tc.id} [${tc.srsRef}]: ${tc.title}`, async ({ page }) => {
      const searchPage = new ProductSearchPage(page);
      await searchPage.gotoAndWaitForProducts();

      const keyword = tc.input.keyword ?? '';
      const response = await searchPage.searchAndWaitForResponse(keyword);

      // Pattern 5: Network & API Contract
      expect(response.status()).toBe(tc.expected.httpStatus);
      const apiProducts = (await response.json()) as Array<{ name: string }>;
      expect(apiProducts).toHaveLength(tc.expected.expectedCount ?? 0);

      // Pattern 2: Input value retained
      await expect(searchPage.searchInput).toHaveValue(keyword);

      // Pattern 1 & 3: Auto-retrying web-first assertions prevent React re-render race conditions
      await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0);
      await expect(searchPage.productTitles).toHaveText(tc.expected.expectedProductNames ?? []);
      await expect(searchPage.searchFeedbackBanner).toBeVisible();
      await expect(searchPage.searchFeedbackBanner).toContainText(
        tc.expected.searchFeedbackContains ?? keyword,
      );
    });
  }

  // Group 3: Empty search reset boundary (TC_FR05_05)
  test(`${getCaseById('TC_FR05_05').id} [${getCaseById('TC_FR05_05').srsRef}]: ${getCaseById('TC_FR05_05').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_05');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const filteredRes = await searchPage.searchAndWaitForResponse(
      tc.input.initialKeyword ?? 'Samsung',
    );
    expect(filteredRes.status()).toBe(tc.expected.httpStatus);
    await expect(searchPage.productCards).toHaveCount(tc.expected.filteredCount ?? 1);

    const resetRes = await searchPage.searchAndWaitForResponse(tc.input.resetKeyword ?? '');
    // Firefox and WebKit send If-None-Match on the repeated identical GET /api/products?search=
    // URL and legitimately receive HTTP 304 Not Modified from Express ETag revalidation.
    expect(tc.expected.resetAllowedStatuses ?? [200, 304]).toContain(resetRes.status());
    await expect(searchPage.searchInput).toHaveValue('');
    await expect(searchPage.productCards).toHaveCount(tc.expected.restoredCount ?? 5);
    await expect(searchPage.searchFeedbackBanner).toHaveCount(0);
  });

  // Group 4: Navigation to Product Detail (TC_FR05_06)
  test(`${getCaseById('TC_FR05_06').id} [${getCaseById('TC_FR05_06').srsRef}]: ${getCaseById('TC_FR05_06').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_06');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const [detailRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/products/${tc.input.productId ?? 1}`) &&
          res.request().method() === 'GET',
      ),
      searchPage.clickProductDetail(tc.input.productName ?? 'iPhone 15 Pro Max'),
    ]);

    expect(detailRes.status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/product/1$'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      tc.expected.detailHeading ?? 'iPhone 15 Pro Max',
    );
  });

  // Group 5: Functional Add-to-Cart from Home listing (TC_FR05_07)
  test(`${getCaseById('TC_FR05_07').id} [${getCaseById('TC_FR05_07').srsRef}]: ${getCaseById('TC_FR05_07').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_07');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const productName = tc.input.productName ?? 'Bàn phím cơ Keychron Q1';
    await searchPage.clickAddToCart(productName);
    await searchPage.headerCartLink.click();

    await expect(page).toHaveURL(new RegExp(tc.expected.cartUrlRegex ?? '/cart$'));
    await expect(page.locator('main')).toContainText(
      tc.expected.cartContainsProduct ?? productName,
    );
  });

  // Group 6: Negative Empty State (TC_FR05_08 — Expected FAIL on SUT: BUG_FR05_05)
  test(`${getCaseById('TC_FR05_08').id} [${getCaseById('TC_FR05_08').srsRef}]: ${getCaseById('TC_FR05_08').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_08');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
    expect(response.status()).toBe(tc.expected.httpStatus);
    const body = (await response.json()) as unknown[];
    expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
    await expect(searchPage.productCards).toHaveCount(0);

    // SRS FR-05 & FR-24: Empty search results must display a friendly empty-state message
    await expect(searchPage.main).toContainText(
      new RegExp(tc.expected.emptyStateRegex ?? 'Không tìm thấy|Không có sản phẩm', 'i'),
      { timeout: 3_000 },
    );
  });

  // Group 7: Security Reflected XSS (TC_FR05_09 — Expected FAIL on SUT: BUG_FR05_03)
  test(`${getCaseById('TC_FR05_09').id} [${getCaseById('TC_FR05_09').srsRef}]: ${getCaseById('TC_FR05_09').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_09');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    // Pattern 4: Guard against any injected native dialog execution
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });

    const payload = tc.input.keyword ?? '';
    const response = await searchPage.searchAndWaitForResponse(payload);
    expect(response.status()).toBe(tc.expected.httpStatus);

    // SRS FR-05 & SEC-04: Search term must be escaped, never parsed as HTML/DOM
    await expect(page.locator(tc.expected.injectedSelector ?? '#xss-probe')).toHaveCount(0, {
      timeout: 3_000,
    });
    const xssExecuted = await page.evaluate(
      () => Boolean((window as unknown as Record<string, unknown>).__fr05XssExecuted),
    );
    expect(xssExecuted).toBe(false);
    expect(dialogs).toHaveLength(0);
    await expect(searchPage.searchFeedbackBanner).toContainText(payload);
  });

  // Group 8: Security SQLi Tautology (TC_FR05_10 — Expected FAIL on SUT: BUG_FR05_04)
  test(`${getCaseById('TC_FR05_10').id} [${getCaseById('TC_FR05_10').srsRef}]: ${getCaseById('TC_FR05_10').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_10');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
    expect(response.status()).toBe(tc.expected.httpStatus);

    // SRS SEC-05: Parameterized query must return 0 products for tautology payload
    const body = (await response.json()) as unknown[];
    expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
    await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0, {
      timeout: 3_000,
    });
  });

  // Group 9: Security SQLi Single Quote Error (TC_FR05_11 — Expected FAIL on SUT: BUG_FR05_04)
  test(`${getCaseById('TC_FR05_11').id} [${getCaseById('TC_FR05_11').srsRef}]: ${getCaseById('TC_FR05_11').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_11');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? "'");

    // SRS SEC-05: Quote character must never cause HTTP 500 or leak raw SQLite errors
    expect(response.status()).toBe(tc.expected.httpStatus);
    const body = (await response.json()) as unknown[];
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
    await expect(searchPage.errorHtmlBanner).toBeHidden();
    await expect(searchPage.main).not.toContainText(
      tc.expected.forbiddenErrorText ?? 'Database Error',
    );
  });

  // Group 10: GUI Image Alt & Geometry (TC_FR05_12 — Expected FAIL on SUT: BUG_FR05_01)
  test(`${getCaseById('TC_FR05_12').id} [${getCaseById('TC_FR05_12').srsRef}]: ${getCaseById('TC_FR05_12').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_12');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await expect(searchPage.productImages).toHaveCount(tc.input.expectedCount ?? 5);

    const count = await searchPage.productImages.count();
    for (let i = 0; i < count; i++) {
      const img = searchPage.productImages.nth(i);
      const box = await img.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(tc.expected.minWidth ?? 100);
      expect(box!.height).toBeGreaterThanOrEqual(tc.expected.minHeight ?? 100);

      // SRS FR-05 & FR-24: Every product image must have a non-empty descriptive alt attribute
      await expect(img).toHaveAttribute('alt', /\S+/, { timeout: 2_000 });
    }
  });

  // Group 11: GUI Currency Format (TC_FR05_13 — Expected FAIL on SUT: BUG_FR05_02)
  test(`${getCaseById('TC_FR05_13').id} [${getCaseById('TC_FR05_13').srsRef}]: ${getCaseById('TC_FR05_13').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_13');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await expect(searchPage.productPrices).toHaveCount(tc.input.expectedCount ?? 5);
    const prices = await searchPage.productPrices.allTextContents();
    const currencyRe = new RegExp(tc.expected.currencyRegex ?? '^[\\d,.]+\\s*₫$');

    // SRS FR-05 & FR-21: Prices must format with thousands separators and '₫' (never 'VND')
    for (const rawPrice of prices) {
      const normalized = normalizeWhitespace(rawPrice);
      expect(normalized).not.toContain(tc.expected.forbiddenUnit ?? 'VND');
      expect(normalized).toMatch(currencyRe);
    }
  });

  // Group 12: GUI Single H1 Landmark (TC_FR05_14 — Expected FAIL on SUT: BUG_FR05_06)
  test(`${getCaseById('TC_FR05_14').id} [${getCaseById('TC_FR05_14').srsRef}]: ${getCaseById('TC_FR05_14').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_14');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();
    await expect(searchPage.productCards).toHaveCount(5);

    // SRS FR-05 & FR-21: Each page must have strictly one <h1> heading element
    await expect(searchPage.allH1Headings).toHaveCount(tc.expected.expectedH1Count ?? 1, {
      timeout: 3_000,
    });
    await expect(searchPage.primaryHeading).toHaveText(
      tc.expected.expectedH1Text ?? 'Danh sách sản phẩm',
    );
  });

  // Group 13: GUI Loading State Indicator (TC_FR05_15 — Expected FAIL on SUT: BUG_FR05_07)
  test(`${getCaseById('TC_FR05_15').id} [${getCaseById('TC_FR05_15').srsRef}]: ${getCaseById('TC_FR05_15').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_15');
    let releaseRequest!: () => void;
    const requestGate = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });

    await page.route('**/api/products*', async (route) => {
      await requestGate;
      await route.continue();
    });

    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      // SRS FR-05: A visible loading state must be displayed while fetching products
      const loadingIndicator = page
        .locator('[role="status"], [role="progressbar"], [aria-busy="true"]')
        .or(page.locator('main').getByText(new RegExp(tc.expected.loadingRegex ?? 'Đang tải|Loading', 'i')));
      await expect(loadingIndicator.first()).toBeVisible({ timeout: 2_000 });
    } finally {
      releaseRequest();
      await page.unroute('**/api/products*');
    }
  });

  // Group 14 (Added in Stage 4 Review): GUI Cart Badge / Toast Feedback (TC_FR05_16 — Expected FAIL on SUT: BUG_FR05_08)
  test(`${getCaseById('TC_FR05_16').id} [${getCaseById('TC_FR05_16').srsRef}]: ${getCaseById('TC_FR05_16').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_16');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await searchPage.clickAddToCart(tc.input.productName ?? 'iPhone 15 Pro Max');

    // SRS FR-23 & FR-24: Header 'Giỏ hàng' link must display count badge OR a visible toast must confirm addition
    const badgeInHeader = searchPage.headerCartLink.getByText(
      new RegExp(tc.expected.expectedCartBadgeRegex ?? '1'),
    );
    const toastFeedback = page
      .locator('[role="status"], [role="alert"]')
      .or(page.getByText(new RegExp(tc.expected.toastFeedbackRegex ?? 'Đã thêm|thành công', 'i')));

    await expect(badgeInHeader.or(toastFeedback).first()).toBeVisible({ timeout: 2_500 });
  });
});
