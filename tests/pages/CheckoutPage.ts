import type { Locator, Page, Response } from '@playwright/test';

/**
 * Normalizes whitespace (including NBSP \u00A0 and narrow NBSP \u202F) and
 * extracts the integer VND amount from locale-formatted currency text so
 * assertions remain identical across Chromium, Firefox, and WebKit ICU builds.
 */
export function parseCurrencyVnd(rawText: string): number {
  const normalized = rawText.replace(/[\u00A0\u202F]/g, ' ').trim();
  const match = normalized.match(/-?[\d.,]+/);
  if (!match) {
    return Number.NaN;
  }
  const digitsOnly = match[0].replace(/[.,]/g, '');
  return Number.parseInt(digitsOnly, 10);
}

/**
 * Page Object Model for FR-08: Checkout (Web) (/checkout), including the SPA
 * entry path from Home (/) -> Cart (/cart) -> Checkout (/checkout) required
 * because EShop stores cart items exclusively in React in-memory CartContext.
 *
 * Business & SRS-contract assertions remain strictly inside `.spec.ts`.
 */
export class CheckoutPage {
  readonly page: Page;
  readonly header: Locator;
  readonly headerCartLink: Locator;
  readonly productGridCards: Locator;

  // Cart page locators
  readonly cartHeading: Locator;
  readonly emptyCartHeading: Locator;
  readonly cartTableRows: Locator;
  readonly proceedToCheckoutButton: Locator;

  // Checkout page locators
  readonly checkoutCard: Locator;
  readonly checkoutHeading: Locator;
  readonly summaryItems: Locator;
  readonly editableTotalInput: Locator;
  readonly shippingAddressInputs: Locator;
  readonly couponSection: Locator;
  readonly couponInput: Locator;
  readonly applyCouponButton: Locator;
  readonly couponErrorText: Locator;
  readonly couponSuccessBlock: Locator;
  readonly finalTotalDisplay: Locator;
  readonly confirmCheckoutButton: Locator;

  // Success screen locators
  readonly successHeading: Locator;
  readonly returnHomeButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.locator('header');
    this.headerCartLink = this.header.getByRole('link', { name: /Giỏ hàng/i });
    this.productGridCards = page.locator('main .grid > div');

    this.cartHeading = page.getByRole('heading', { name: /^Giỏ Hàng$/i });
    this.emptyCartHeading = page.getByRole('heading', { name: /Giỏ hàng của bạn đang trống/i });
    this.cartTableRows = page.locator('main table tbody tr');
    this.proceedToCheckoutButton = page.getByRole('button', { name: /Tiến hành thanh toán/i });

    this.checkoutCard = page.locator('main > div');
    this.checkoutHeading = page.getByRole('heading', { name: /Xác Nhận Đơn Hàng/i });
    this.summaryItems = this.checkoutCard.locator('ul > li');
    this.editableTotalInput = this.checkoutCard.locator('input[type="number"]');
    this.shippingAddressInputs = this.checkoutCard.locator(
      'input[name*="address" i], textarea[name*="address" i], input[placeholder*="địa chỉ" i], textarea[placeholder*="địa chỉ" i]',
    );
    this.couponSection = this.checkoutCard.locator('div.bg-gray-50');
    this.couponInput = page.getByPlaceholder('Nhập mã giảm giá...');
    this.applyCouponButton = page.getByRole('button', { name: /Áp dụng/i });
    this.couponErrorText = this.couponSection.locator('p.text-red-600');
    this.couponSuccessBlock = this.couponSection.locator('div.text-green-700');
    this.finalTotalDisplay = this.checkoutCard.locator('span', { hasText: 'Tổng thanh toán:' });
    this.confirmCheckoutButton = page.getByRole('button', { name: /Xác Nhận Thanh Toán/i });

    this.successHeading = page.getByRole('heading', { name: /Thanh toán thành công!/i });
    this.returnHomeButton = page.getByRole('button', { name: /Quay lại trang chủ/i });
  }

  /**
   * Navigates to the web origin first (WebKit-safe localStorage access),
   * injects the JWT token, reloads Home, and waits until AuthContext hydrates
   * the user greeting and products finish loading.
   */
  async authenticateAndOpenHome(token: string, expectedUserName: string): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.page.evaluate((jwt) => {
      window.localStorage.setItem('token', jwt);
    }, token);
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.header.getByText(`Chào, ${expectedUserName}`, { exact: false }).waitFor({
      state: 'visible',
    });
    await this.productGridCards.first().waitFor({ state: 'visible' });
  }

  /**
   * Adds a seeded product from Home (1-click) to avoid the double-click bug on ProductDetail.
   */
  async addProductFromHome(productName: string): Promise<void> {
    const card = this.productGridCards.filter({ hasText: productName }).first();
    await card.waitFor({ state: 'visible' });
    await card.getByRole('button', { name: /Thêm vào giỏ/i }).click();
  }

  /**
   * Navigates to /cart via React Router header link so in-memory CartContext is preserved.
   */
  async navigateToCartViaHeader(): Promise<void> {
    await this.headerCartLink.click();
    await this.page.waitForURL(/\/cart$/);
  }

  /**
   * Navigates from /cart to /checkout via SPA button so in-memory cart items stay intact.
   */
  async proceedFromCartToCheckout(): Promise<void> {
    await this.proceedToCheckoutButton.waitFor({ state: 'visible' });
    await this.proceedToCheckoutButton.click();
    await this.page.waitForURL(/\/checkout$/);
    await this.checkoutHeading.waitFor({ state: 'visible' });
  }

  /**
   * End-to-end authenticated checkout preparation:
   * - If productNames is non-empty: adds each item on Home -> Cart -> Checkout (SPA).
   * - If productNames is empty: hydrates auth on Home then navigates directly to /checkout.
   */
  async prepareAuthenticatedCheckout(
    token: string,
    userName: string,
    productNames: string[],
  ): Promise<void> {
    await this.authenticateAndOpenHome(token, userName);
    if (productNames.length === 0) {
      await this.gotoDirectCheckout();
      return;
    }
    for (const name of productNames) {
      await this.addProductFromHome(name);
    }
    await this.navigateToCartViaHeader();
    await this.proceedFromCartToCheckout();
  }

  /**
   * Direct navigation to /checkout (leaves CartContext empty; useful for guest & N=0 tests).
   */
  async gotoDirectCheckout(): Promise<void> {
    await this.page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    await this.checkoutHeading.waitFor({ state: 'visible' });
  }

  async setEditableTotal(amount: number): Promise<void> {
    await this.editableTotalInput.fill(String(amount));
  }

  async applyCouponAndWaitForResponse(code: string): Promise<Response> {
    await this.couponInput.fill(code);
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/apply-coupon') && res.request().method() === 'POST',
      ),
      this.applyCouponButton.click(),
    ]);
    return response;
  }

  async submitCheckoutAndWaitForResponse(): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST',
      ),
      this.confirmCheckoutButton.click(),
    ]);
    return response;
  }

  /**
   * Submits checkout when a native browser alert dialog is expected (e.g., HTTP 401/400).
   * Registers both dialog and response listeners before clicking to prevent WebKit/Firefox hangs.
   */
  async submitCheckoutExpectingDialogAndResponse(): Promise<{
    response: Response;
    dialogMessage: string;
  }> {
    const dialogPromise = this.page.waitForEvent('dialog');
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST',
    );

    await this.confirmCheckoutButton.click();

    const [response, dialog] = await Promise.all([responsePromise, dialogPromise]);
    const dialogMessage = dialog.message();
    await dialog.accept();
    return { response, dialogMessage };
  }

  async getDisplayedFinalTotalAmount(): Promise<number> {
    const text = (await this.finalTotalDisplay.textContent()) ?? '';
    return parseCurrencyVnd(text);
  }

  async getStoredToken(): Promise<string | null> {
    return this.page.evaluate(() => window.localStorage.getItem('token'));
  }
}
