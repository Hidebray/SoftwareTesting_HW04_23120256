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

test.describe('FR-05: Product Listing & Search (Raw AI Draft)', () => {
  // Group 1 (DDT): Initial product catalog listing (TC_FR05_01)
  for (const tc of fr05Data.testCases.filter((c) => c.executionGroup === 'initial_listing')) {
    test(`${tc.id} [${tc.srsRef}]: ${tc.title}`, async ({ page }) => {
      const searchPage = new ProductSearchPage(page);
      const response = await searchPage.gotoAndWaitForProducts();

      expect(response.status()).toBe(tc.expected.httpStatus);
      await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/$'));
      // Raw AI flaw: strict mode violation because Home.jsx renders two <h1> tags
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        tc.expected.expectedHeading ?? 'Danh sách sản phẩm',
      );
      await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 5);

      const titles = await searchPage.productTitles.allTextContents();
      expect(titles).toEqual(tc.expected.expectedProductNames);

      const token = await page.evaluate(() => window.localStorage.getItem('token'));
      expect(token).toBeNull();
    });
  }

  // Group 2 (DDT): Positive keyword searches (TC_FR05_02, TC_FR05_03, TC_FR05_04)
  for (const tc of fr05Data.testCases.filter((c) => c.executionGroup === 'search_positive')) {
    test(`${tc.id} [${tc.srsRef}]: ${tc.title}`, async ({ page }) => {
      const searchPage = new ProductSearchPage(page);
      await searchPage.gotoAndWaitForProducts();

      const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
      expect(response.status()).toBe(tc.expected.httpStatus);

      await expect(searchPage.searchInput).toHaveValue(tc.input.keyword ?? '');
      // Raw AI flaw: non-retrying snapshot immediately after response can race with React commit
      const titles = await searchPage.productTitles.allTextContents();
      expect(titles).toEqual(tc.expected.expectedProductNames);
      await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0);
      await expect(page.locator('div:has-text("Kết quả tìm kiếm cho:")')).toContainText(
        tc.expected.searchFeedbackContains ?? '',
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

    await searchPage.searchAndWaitForResponse(tc.input.initialKeyword ?? 'Samsung');
    await expect(searchPage.productCards).toHaveCount(tc.expected.filteredCount ?? 1);

    const resetRes = await searchPage.searchAndWaitForResponse(tc.input.resetKeyword ?? '');
    expect(resetRes.status()).toBe(tc.expected.httpStatus);
    await expect(searchPage.productCards).toHaveCount(tc.expected.restoredCount ?? 5);
  });

  // Group 4: Navigation to Product Detail (TC_FR05_06)
  test(`${getCaseById('TC_FR05_06').id} [${getCaseById('TC_FR05_06').srsRef}]: ${getCaseById('TC_FR05_06').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_06');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await searchPage.clickProductDetail(tc.input.productName ?? 'iPhone 15 Pro Max');
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/product/1$'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      tc.expected.detailHeading ?? 'iPhone 15 Pro Max',
    );
  });

  // Group 5: Add to cart from Home listing (TC_FR05_07)
  test(`${getCaseById('TC_FR05_07').id} [${getCaseById('TC_FR05_07').srsRef}]: ${getCaseById('TC_FR05_07').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_07');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await searchPage.clickAddToCart(tc.input.productName ?? 'Bàn phím cơ Keychron Q1');
    await searchPage.headerCartLink.click();
    await expect(page).toHaveURL(new RegExp(tc.expected.cartUrlRegex ?? '/cart$'));
    await expect(page.locator('main')).toContainText(
      tc.expected.cartContainsProduct ?? 'Bàn phím cơ Keychron Q1',
    );
  });

  // Group 6: Negative empty state (TC_FR05_08)
  test(`${getCaseById('TC_FR05_08').id} [${getCaseById('TC_FR05_08').srsRef}]: ${getCaseById('TC_FR05_08').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_08');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
    expect(response.status()).toBe(tc.expected.httpStatus);
    await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0);
    await expect(page.locator('main')).toContainText(
      new RegExp(tc.expected.emptyStateRegex ?? 'Không tìm thấy', 'i'),
    );
  });

  // Group 7: Security Reflected XSS (TC_FR05_09)
  test(`${getCaseById('TC_FR05_09').id} [${getCaseById('TC_FR05_09').srsRef}]: ${getCaseById('TC_FR05_09').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_09');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const dialogs: string[] = [];
    page.on('dialog', async (d) => {
      dialogs.push(d.message());
      await d.dismiss();
    });

    await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
    await expect(page.locator(tc.expected.injectedSelector ?? '#xss-probe')).toHaveCount(0);
    expect(dialogs).toHaveLength(0);
  });

  // Group 8: Security SQLi Tautology (TC_FR05_10)
  test(`${getCaseById('TC_FR05_10').id} [${getCaseById('TC_FR05_10').srsRef}]: ${getCaseById('TC_FR05_10').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_10');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
    expect(response.status()).toBe(tc.expected.httpStatus);
    await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0);
  });

  // Group 9: Security SQLi Quote Error (TC_FR05_11)
  test(`${getCaseById('TC_FR05_11').id} [${getCaseById('TC_FR05_11').srsRef}]: ${getCaseById('TC_FR05_11').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_11');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? "'");
    expect(response.status()).toBe(tc.expected.httpStatus);
    await expect(searchPage.errorHtmlBanner).toBeHidden();
  });

  // Group 10: GUI Image Alt & Geometry (TC_FR05_12)
  test(`${getCaseById('TC_FR05_12').id} [${getCaseById('TC_FR05_12').srsRef}]: ${getCaseById('TC_FR05_12').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_12');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const count = await searchPage.productImages.count();
    expect(count).toBe(tc.input.expectedCount ?? 5);

    for (let i = 0; i < count; i++) {
      const img = searchPage.productImages.nth(i);
      const box = await img.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(tc.expected.minWidth ?? 100);
      await expect(img).toHaveAttribute('alt', /\S+/);
    }
  });

  // Group 11: GUI Currency Format (TC_FR05_13)
  test(`${getCaseById('TC_FR05_13').id} [${getCaseById('TC_FR05_13').srsRef}]: ${getCaseById('TC_FR05_13').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_13');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    const prices = await searchPage.productPrices.allTextContents();
    expect(prices).toHaveLength(tc.input.expectedCount ?? 5);
    for (const p of prices) {
      expect(p.trim()).toMatch(new RegExp(tc.expected.currencyRegex ?? '^[\\d,.]+\\s*₫$'));
    }
  });

  // Group 12: GUI Single H1 Landmark (TC_FR05_14)
  test(`${getCaseById('TC_FR05_14').id} [${getCaseById('TC_FR05_14').srsRef}]: ${getCaseById('TC_FR05_14').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_14');
    const searchPage = new ProductSearchPage(page);
    await searchPage.gotoAndWaitForProducts();

    await expect(searchPage.allH1Headings).toHaveCount(tc.expected.expectedH1Count ?? 1);
  });

  // Group 13: GUI Loading State Indicator (TC_FR05_15)
  test(`${getCaseById('TC_FR05_15').id} [${getCaseById('TC_FR05_15').srsRef}]: ${getCaseById('TC_FR05_15').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR05_15');
    await page.route('**/api/products*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, tc.input.artificialDelayMs ?? 1200));
      await route.continue();
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toContainText(
      new RegExp(tc.expected.loadingRegex ?? 'Đang tải|Loading', 'i'),
    );
  });
});
