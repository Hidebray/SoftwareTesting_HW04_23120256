import { expect, type Locator, type Page, type Response } from '@playwright/test';

export const ADMIN_BASE_URL = process.env.ADMIN_BASE_URL || 'http://localhost:5174';

/**
 * Normalizes regular spaces, NBSP (\u00A0), and narrow NBSP (\u202F)
 * emitted by Chromium, Firefox, and WebKit ICU builds.
 */
export function normalizeWhitespace(rawText: string): string {
  return rawText.replace(/[\u00A0\u202F]/g, ' ').trim();
}

/**
 * Extracts the integer VND value from locale-formatted currency text
 * (e.g., "300.000 ₫", "300,000 ₫", "300 000 ₫", "0 ₫").
 */
export function parseAdminCurrencyVnd(rawText: string): number {
  const normalized = normalizeWhitespace(rawText);
  const match = normalized.match(/-?\d(?:[\d., ]*\d)?/);
  if (!match) {
    return Number.NaN;
  }
  const digitsOnly = match[0].replace(/[., ]/g, '');
  return Number.parseInt(digitsOnly, 10);
}

/**
 * Page Object Model for FR-13: Dashboard (Web Admin) at http://localhost:5174/.
 * Encapsulates navigation, semantic/structural locators, React state hydration sync,
 * and safe native dialog handling while keeping business & SRS assertions strictly
 * inside `.spec.ts`.
 */
export class AdminDashboardPage {
  readonly page: Page;

  // Login screen locators
  readonly loginHeading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  // Authenticated sidebar locators
  readonly sidebarHeading: Locator;
  readonly sidebar: Locator;
  readonly dashboardNavItem: Locator;
  readonly ordersNavItem: Locator;
  readonly logoutNavItem: Locator;

  // Dashboard tab locators
  readonly dashboardHeading: Locator;
  readonly revenueCardHeading: Locator;
  readonly revenueCard: Locator;
  readonly revenueValue: Locator;
  readonly totalOrdersCardHeading: Locator;
  readonly totalOrdersCard: Locator;
  readonly totalOrdersValue: Locator;
  readonly kpiCards: Locator;

  // Orders tab locators
  readonly ordersHeading: Locator;
  readonly ordersTableRows: Locator;

  constructor(page: Page) {
    this.page = page;

    this.loginHeading = page.getByRole('heading', { name: 'Admin Login' });
    this.emailInput = page.getByPlaceholder('Email');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });

    this.sidebarHeading = page.getByRole('heading', { level: 1, name: 'EShop Admin' });
    this.sidebar = this.sidebarHeading.locator('..');
    this.dashboardNavItem = this.sidebar.locator('ul > li').filter({ hasText: /^Dashboard$/ });
    this.ordersNavItem = this.sidebar.locator('ul > li').filter({ hasText: /^Đơn hàng$/ });
    this.logoutNavItem = this.sidebar.locator('ul > li').filter({ hasText: /^Đăng xuất$/ });

    this.dashboardHeading = page.getByRole('heading', { level: 2, name: 'Dashboard' });
    this.revenueCardHeading = page.getByRole('heading', {
      level: 3,
      name: 'Tổng doanh thu (Delivered)',
    });
    this.revenueCard = this.revenueCardHeading.locator('..');
    this.revenueValue = this.revenueCard.locator('p');

    this.totalOrdersCardHeading = page.getByRole('heading', {
      level: 3,
      name: 'Tổng số đơn hàng',
    });
    this.totalOrdersCard = this.totalOrdersCardHeading.locator('..');
    this.totalOrdersValue = this.totalOrdersCard.locator('p');
    this.kpiCards = this.revenueCard.locator('..').locator('> div');

    this.ordersHeading = page.getByRole('heading', { level: 2, name: 'Quản lý Đơn hàng' });
    this.ordersTableRows = page.locator('table tbody tr');
  }

  async goto(): Promise<void> {
    await this.page.goto(ADMIN_BASE_URL, { waitUntil: 'domcontentloaded' });
  }

  async fillLoginForm(email: string, password: string): Promise<void> {
    await this.emailInput.waitFor({ state: 'visible' });
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  /**
   * Synchronizes with React's `setOrders(orderRes.data)` commit after GET /api/admin/orders
   * resolves, preventing WebKit/Firefox from reading stale initial "0" / "0 ₫" KPI DOM values.
   */
  private async waitForOrdersHydrated(ordersResponse: Response): Promise<void> {
    if (!ordersResponse.ok()) {
      return;
    }
    const payload = (await ordersResponse.json()) as unknown;
    if (Array.isArray(payload)) {
      await expect(this.totalOrdersValue).toHaveText(String(payload.length));
    }
  }

  /**
   * Submits an already-open Admin login form (without redundant goto()) and waits for
   * POST /api/login, GET /api/admin/orders, Dashboard visibility, and React orders hydration.
   */
  async submitAdminLogin(
    email: string,
    password: string,
  ): Promise<{ loginResponse: Response; ordersResponse: Response }> {
    await this.fillLoginForm(email, password);

    const [loginResponse, ordersResponse] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/login') && res.request().method() === 'POST',
      ),
      this.page.waitForResponse(
        (res) => res.url().includes('/api/admin/orders') && res.request().method() === 'GET',
      ),
      this.loginButton.click(),
    ]);

    await this.dashboardHeading.waitFor({ state: 'visible' });
    await this.waitForOrdersHydrated(ordersResponse);
    return { loginResponse, ordersResponse };
  }

  /**
   * Navigates to Admin Portal and submits valid admin credentials.
   */
  async loginAsAdminViaUi(
    email: string,
    password: string,
  ): Promise<{ loginResponse: Response; ordersResponse: Response }> {
    await this.goto();
    return this.submitAdminLogin(email, password);
  }

  /**
   * Submits the Admin login form when a native window.alert() dialog is expected.
   * Captures the message and accepts the dialog BEFORE returning so failing spec
   * assertions can never leave a blocking modal alert open on Firefox/WebKit.
   */
  async submitLoginExpectingDialog(
    email: string,
    password: string,
  ): Promise<{ loginResponse: Response; dialogMessage: string }> {
    await this.fillLoginForm(email, password);

    const [loginResponse, dialog] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/login') && res.request().method() === 'POST',
      ),
      this.page.waitForEvent('dialog'),
      this.loginButton.click(),
    ]);

    const dialogMessage = dialog.message();
    await dialog.accept();
    return { loginResponse, dialogMessage };
  }

  /**
   * Navigates to the admin origin first (WebKit-safe localStorage access),
   * injects adminToken, reloads, and waits for the first Admin API response.
   */
  async openWithInjectedToken(token: string): Promise<Response> {
    await this.goto();
    await this.page.evaluate((jwt) => {
      window.localStorage.setItem('adminToken', jwt);
    }, token);

    const [apiResponse] = await Promise.all([
      this.page.waitForResponse(
        (res) =>
          (res.url().includes('/api/admin/orders') || res.url().includes('/api/admin/users')) &&
          res.request().method() === 'GET',
      ),
      this.page.reload({ waitUntil: 'domcontentloaded' }),
    ]);

    return apiResponse;
  }

  /**
   * Authenticates directly with a valid admin JWT and waits for Dashboard + React orders hydration.
   */
  async openDashboardAuthenticated(adminToken: string): Promise<Response> {
    await this.goto();
    await this.page.evaluate((jwt) => {
      window.localStorage.setItem('adminToken', jwt);
    }, adminToken);

    const [ordersResponse] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/admin/orders') && res.request().method() === 'GET',
      ),
      this.page.reload({ waitUntil: 'domcontentloaded' }),
    ]);

    await this.dashboardHeading.waitFor({ state: 'visible' });
    await this.waitForOrdersHydrated(ordersResponse);
    return ordersResponse;
  }

  /**
   * Reloads the Admin Portal and waits for GET /api/admin/orders + React orders hydration
   * so Dashboard KPIs reflect the latest SQLite database state.
   */
  async reloadDashboard(): Promise<Response> {
    const [ordersResponse] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/admin/orders') && res.request().method() === 'GET',
      ),
      this.page.reload({ waitUntil: 'domcontentloaded' }),
    ]);

    await this.dashboardHeading.waitFor({ state: 'visible' });
    await this.waitForOrdersHydrated(ordersResponse);
    return ordersResponse;
  }

  async openDashboardTab(): Promise<void> {
    await this.dashboardNavItem.click();
    await this.dashboardHeading.waitFor({ state: 'visible' });
  }

  async openOrdersTab(): Promise<void> {
    await this.ordersNavItem.click();
    await this.ordersHeading.waitFor({ state: 'visible' });
  }

  getOrderRow(orderId: number): Locator {
    return this.ordersTableRows.filter({
      has: this.page.locator('td').first().filter({ hasText: new RegExp(`^#${orderId}$`) }),
    });
  }

  async getRevenueText(): Promise<string> {
    await this.revenueValue.waitFor({ state: 'visible' });
    return normalizeWhitespace((await this.revenueValue.textContent()) ?? '');
  }

  async getRevenueAmount(): Promise<number> {
    return parseAdminCurrencyVnd(await this.getRevenueText());
  }

  async getTotalOrdersCount(): Promise<number> {
    await this.totalOrdersValue.waitFor({ state: 'visible' });
    const raw = normalizeWhitespace((await this.totalOrdersValue.textContent()) ?? '');
    return Number.parseInt(raw, 10);
  }

  async logout(): Promise<void> {
    await this.logoutNavItem.click();
    await this.loginHeading.waitFor({ state: 'visible' });
  }
}
