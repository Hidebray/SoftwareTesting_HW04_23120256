import type { Locator, Page, Response } from '@playwright/test';

/**
 * Page Object Model for FR-05: Product Listing & Search (/).
 *
 * Uses resilient semantic and scoped structural locators so functional flows
 * remain executable even when the SUT exhibits known defects (e.g., duplicate
 * `<h1>` elements, empty `alt=""` attributes on product images, `VND` price
 * formatting, and `dangerouslySetInnerHTML` search banners).
 *
 * Business and specification assertions remain explicitly inside `.spec.ts`.
 */
export class ProductSearchPage {
  readonly page: Page;
  readonly main: Locator;
  readonly allH1Headings: Locator;
  readonly primaryHeading: Locator;
  readonly searchForm: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly searchFeedbackBanner: Locator;
  readonly errorHtmlBanner: Locator;
  readonly productGrid: Locator;
  readonly productCards: Locator;
  readonly productTitles: Locator;
  readonly productPrices: Locator;
  readonly productImages: Locator;
  readonly headerCartLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.main = page.locator('main');
    this.allH1Headings = this.main.locator('h1');
    this.primaryHeading = this.main.locator('h1').first();
    this.searchForm = this.main.locator('form');
    this.searchInput = this.searchForm.getByPlaceholder('Tìm kiếm...');
    this.searchButton = this.searchForm.getByRole('button', { name: 'Tìm', exact: true });
    this.searchFeedbackBanner = this.main.locator(':scope > div > div', {
      hasText: 'Kết quả tìm kiếm cho:',
    });
    this.errorHtmlBanner = this.main.locator('.bg-red-100');
    this.productGrid = this.main.locator('.grid');
    this.productCards = this.productGrid.locator(':scope > div');
    this.productTitles = this.productCards.locator('h2');
    this.productPrices = this.productCards.locator('p.text-red-500');
    this.productImages = this.productCards.locator('img');
    this.headerCartLink = page.locator('header nav a[href="/cart"]');
  }

  /**
   * Navigates to `/` and captures the initial `GET /api/products` response.
   */
  async gotoAndWaitForProducts(): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/products') && res.request().method() === 'GET',
      ),
      this.page.goto('/', { waitUntil: 'domcontentloaded' }),
    ]);
    await this.searchForm.waitFor({ state: 'visible' });
    return response;
  }

  /**
   * Fills the search keyword and submits the form while capturing the live
   * `GET /api/products?search=...` response via `Promise.all`.
   */
  async searchAndWaitForResponse(keyword: string): Promise<Response> {
    await this.searchInput.fill(keyword);
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/products') && res.request().method() === 'GET',
      ),
      this.searchButton.click(),
    ]);
    return response;
  }

  /**
   * Returns the scoped product card locator matching an exact product title.
   */
  getProductCardByName(productName: string): Locator {
    return this.productCards.filter({
      has: this.page.locator('h2', { hasText: productName }),
    });
  }

  async clickProductDetail(productName: string): Promise<void> {
    const card = this.getProductCardByName(productName);
    await card.getByRole('link', { name: 'Xem chi tiết' }).click();
  }

  async clickAddToCart(productName: string): Promise<void> {
    const card = this.getProductCardByName(productName);
    await card.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  }

  async getStoredToken(): Promise<string | null> {
    return this.page.evaluate(() => window.localStorage.getItem('token'));
  }
}
