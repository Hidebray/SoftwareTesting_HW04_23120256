import { expect, test } from '@playwright/test';
import rawFr13Data from '../../test-data/fr13_dashboard.json';
import {
  API_BASE_URL,
  createOrderViaApi,
  getAdminToken,
  loginViaApi,
  registerFreshUser,
  updateOrderStatusViaApi,
  type OrderStatus,
} from '../fixtures/sut-helpers';
import { ADMIN_BASE_URL, AdminDashboardPage } from '../pages/AdminDashboardPage';

interface BoundaryAmountItem {
  label: string;
  amount: number;
}

interface Fr13TestCase {
  id: string;
  hw02Ref: string;
  category: string;
  executionGroup: string;
  title: string;
  input: {
    email?: string;
    password?: string;
    userStrategy?: string;
    wrongPassword?: boolean;
    adminEndpoints?: string[];
    endpoint?: string;
    fakeToken?: string;
    deliveredCount?: number;
    orderAmount?: number;
    transitions?: OrderStatus[];
    orderAmounts?: number[];
    deliverViaUi?: boolean;
    boundaryAmounts?: BoundaryAmountItem[];
    cancelOrder?: boolean;
    forbiddenActionButtonText?: string;
    forbiddenTargetStatus?: OrderStatus;
  };
  expected: {
    loginHttpStatus?: number;
    ordersApiHttpStatus?: number;
    sidebarHeading?: string;
    dashboardHeading?: string;
    revenueCardHeading?: string;
    totalOrdersCardHeading?: string;
    kpiCardCount?: number;
    shouldHaveAdminToken?: boolean;
    passwordInputType?: string;
    dialogContains?: string;
    loginHeading?: string;
    expectedApiStatus?: number;
    unauthenticatedStatus?: number;
    forgedTokenAllowedStatuses?: number[];
    expectedRevenue?: number;
    currencyFormatRegex?: string;
    expectedRevenueDelta?: number;
    finalStatus?: OrderStatus;
    statusUpdateHttpStatus?: number;
    deliveredBadgeText?: string;
    expectedActiveOrderCountDelta?: number;
    canceledBadgeText?: string;
    expectedForbiddenButtonCount?: number;
    expectedTransitionHttpStatus?: number;
    shouldHaveAdminTokenAfterLogout?: boolean;
  };
}

interface Fr13Dataset {
  featureId: string;
  featureName: string;
  app: string;
  route: string;
  defaults: {
    adminEmail: string;
    adminPassword: string;
    sampleShippingAddress: string;
    currencyFormatRegex: string;
    statusLabels: Record<OrderStatus, string>;
  };
  testCases: Fr13TestCase[];
}

const fr13Data = rawFr13Data as unknown as Fr13Dataset;

function getCaseById(id: string): Fr13TestCase {
  const found = fr13Data.testCases.find((tc) => tc.id === id);
  if (!found) {
    throw new Error(`Test case ${id} not found in test-data/fr13_dashboard.json`);
  }
  return found;
}

test.describe('FR-13: Dashboard (Web Admin)', () => {
  // Enforce sequential declaration-order execution within one worker (so TC_FR13_06 K=0 always
  // runs on clean baseline before TC_FR13_09..11) while keeping mode='default' rather than 'serial'
  // so intentional SUT-defect failures (TC_FR13_04, 09..13) do NOT skip subsequent tests.
  test.describe.configure({ mode: 'default' });

  // TC_FR13_01: Positive Admin Login + Dashboard Shell & KPI Layout
  const tc01 = getCaseById('TC_FR13_01');
  test(`${tc01.id} [${tc01.hw02Ref}]: ${tc01.title}`, async ({ page }) => {
    const adminPage = new AdminDashboardPage(page);
    await adminPage.goto();

    await expect(page).toHaveURL(new RegExp(`^${ADMIN_BASE_URL}/?$`));
    await expect(adminPage.passwordInput).toHaveAttribute(
      'type',
      tc01.expected.passwordInputType ?? 'password',
    );

    const { loginResponse, ordersResponse } = await adminPage.submitAdminLogin(
      tc01.input.email ?? fr13Data.defaults.adminEmail,
      tc01.input.password ?? fr13Data.defaults.adminPassword,
    );

    expect(loginResponse.status()).toBe(tc01.expected.loginHttpStatus);
    expect(ordersResponse.status()).toBe(tc01.expected.ordersApiHttpStatus);

    await expect(adminPage.sidebarHeading).toBeVisible();
    await expect(adminPage.sidebarHeading).toHaveText(tc01.expected.sidebarHeading ?? 'EShop Admin');
    await expect(adminPage.dashboardHeading).toBeVisible();
    await expect(adminPage.dashboardHeading).toHaveText(tc01.expected.dashboardHeading ?? 'Dashboard');
    await expect(adminPage.dashboardNavItem).toHaveClass(/text-blue-400/);

    await expect(adminPage.kpiCards).toHaveCount(tc01.expected.kpiCardCount ?? 2);
    await expect(adminPage.revenueCardHeading).toHaveText(
      tc01.expected.revenueCardHeading ?? 'Tổng doanh thu (Delivered)',
    );
    await expect(adminPage.totalOrdersCardHeading).toHaveText(
      tc01.expected.totalOrdersCardHeading ?? 'Tổng số đơn hàng',
    );

    const sidebarBox = await adminPage.sidebar.boundingBox();
    const revenueBox = await adminPage.revenueCard.boundingBox();
    const ordersBox = await adminPage.totalOrdersCard.boundingBox();
    expect(sidebarBox).not.toBeNull();
    expect(revenueBox).not.toBeNull();
    expect(ordersBox).not.toBeNull();
    expect(sidebarBox!.x).toBeLessThan(revenueBox!.x);
    expect(revenueBox!.x + revenueBox!.width).toBeLessThanOrEqual(ordersBox!.x + 1);

    const storedToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
    expect(Boolean(storedToken)).toBe(tc01.expected.shouldHaveAdminToken ?? true);
  });

  // Group 2 (DDT): Negative Admin Login (TC_FR13_02 non-admin role, TC_FR13_03 wrong password)
  for (const tc of fr13Data.testCases.filter((c) => c.executionGroup === 'admin_login_negative')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      let email = tc.input.email ?? fr13Data.defaults.adminEmail;
      let password = tc.input.password ?? fr13Data.defaults.adminPassword;

      if (tc.input.userStrategy === 'fresh_customer') {
        const freshCustomer = await registerFreshUser(request, {
          prefix: tc.id.toLowerCase(),
          browserName,
        });
        email = freshCustomer.email;
        password = freshCustomer.password;
      }

      const adminPage = new AdminDashboardPage(page);
      try {
        await adminPage.goto();
        await expect(adminPage.passwordInput).toHaveAttribute(
          'type',
          tc.expected.passwordInputType ?? 'password',
        );

        const { loginResponse, dialogMessage } = await adminPage.submitLoginExpectingDialog(
          email,
          password,
        );

        expect(loginResponse.status()).toBe(tc.expected.loginHttpStatus);
        expect(dialogMessage).toContain(tc.expected.dialogContains ?? '');

        await expect(adminPage.loginHeading).toBeVisible();
        await expect(adminPage.loginHeading).toHaveText(tc.expected.loginHeading ?? 'Admin Login');
        await expect(adminPage.dashboardHeading).toBeHidden();

        const storedToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
        expect(Boolean(storedToken)).toBe(tc.expected.shouldHaveAdminToken ?? false);
      } finally {
        if (tc.input.userStrategy === 'seeded_admin' && tc.input.wrongPassword) {
          // Reset seeded admin login_attempts back to 0 so subsequent tests never hit lockout
          const resetRes = await loginViaApi(
            request,
            fr13Data.defaults.adminEmail,
            fr13Data.defaults.adminPassword,
          );
          expect(
            resetRes.status,
            'Resetting seeded admin login_attempts via valid login must return HTTP 200',
          ).toBe(200);
        }
      }
    });
  }

  // TC_FR13_04: Security BFLA — customer JWT must be denied HTTP 403 on Admin APIs & UI
  const tc04 = getCaseById('TC_FR13_04');
  test(`${tc04.id} [${tc04.hw02Ref}]: ${tc04.title}`, async ({ page, request, browserName }) => {
    const freshCustomer = await registerFreshUser(request, {
      prefix: tc04.id.toLowerCase(),
      browserName,
    });
    const loginRes = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
    expect(loginRes.status).toBe(200);
    const customerToken = loginRes.body.token!;

    for (const endpoint of tc04.input.adminEndpoints ?? ['/api/admin/orders', '/api/admin/users']) {
      const apiRes = await request.get(`${API_BASE_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      expect
        .soft(apiRes.status(), `Customer JWT calling GET ${endpoint} must return HTTP 403 Forbidden`)
        .toBe(tc04.expected.expectedApiStatus ?? 403);
    }

    const adminPage = new AdminDashboardPage(page);
    await adminPage.openWithInjectedToken(customerToken);

    await expect
      .soft(adminPage.loginHeading, 'Admin UI must reject customer JWT and stay on Admin Login')
      .toBeVisible({ timeout: 2_000 });
    await expect
      .soft(
        adminPage.dashboardHeading,
        'Admin Dashboard must remain hidden when a customer JWT is injected',
      )
      .toBeHidden({ timeout: 2_000 });
    const storedToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
    expect
      .soft(Boolean(storedToken), 'Customer JWT must be cleared from localStorage.adminToken')
      .toBe(tc04.expected.shouldHaveAdminToken ?? false);
  });

  // TC_FR13_05: Unauthenticated & Forged JWT Token Rejection on API & UI
  const tc05 = getCaseById('TC_FR13_05');
  test(`${tc05.id} [${tc05.hw02Ref}]: ${tc05.title}`, async ({ page, request }) => {
    const endpoint = tc05.input.endpoint ?? '/api/admin/orders';

    const unauthRes = await request.get(`${API_BASE_URL}${endpoint}`);
    expect(unauthRes.status()).toBe(tc05.expected.unauthenticatedStatus ?? 401);

    const forgedRes = await request.get(`${API_BASE_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${tc05.input.fakeToken}` },
    });
    expect(tc05.expected.forgedTokenAllowedStatuses ?? [401, 403]).toContain(forgedRes.status());

    const adminPage = new AdminDashboardPage(page);
    const uiApiRes = await adminPage.openWithInjectedToken(tc05.input.fakeToken ?? 'fake.jwt');
    expect(tc05.expected.forgedTokenAllowedStatuses ?? [401, 403]).toContain(uiApiRes.status());

    await expect(adminPage.loginHeading).toBeVisible();
    await expect(adminPage.loginHeading).toHaveText(tc05.expected.loginHeading ?? 'Admin Login');
    await expect(adminPage.dashboardHeading).toBeHidden();

    const storedToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
    expect(Boolean(storedToken)).toBe(tc05.expected.shouldHaveAdminToken ?? false);
  });

  // TC_FR13_06: BVA (K=0) — Zero delivered orders displays 0 ₫ revenue
  const tc06 = getCaseById('TC_FR13_06');
  test(`${tc06.id} [${tc06.hw02Ref}]: ${tc06.title}`, async ({ page, request }) => {
    const adminToken = await getAdminToken(request);
    const ordersRes = await request.get(`${API_BASE_URL}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(ordersRes.status()).toBe(200);
    const existingOrders = (await ordersRes.json()) as Array<{ status?: string }>;
    const deliveredOrders = existingOrders.filter((o) => o.status === 'delivered');
    expect(deliveredOrders).toHaveLength(tc06.input.deliveredCount ?? 0);

    const adminPage = new AdminDashboardPage(page);
    await adminPage.openDashboardAuthenticated(adminToken);

    const revenueText = await adminPage.getRevenueText();
    expect(revenueText).toMatch(new RegExp(tc06.expected.currencyFormatRegex ?? '^[\\d.,]+\\s*₫$'));
    expect(await adminPage.getRevenueAmount()).toBe(tc06.expected.expectedRevenue ?? 0);
  });

  // Group 6 (DDT): Non-delivered statuses excluded from Revenue KPI (TC_FR13_07 pending, TC_FR13_08 confirmed & shipping)
  for (const tc of fr13Data.testCases.filter((c) => c.executionGroup === 'revenue_non_delivered')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const adminToken = await getAdminToken(request);
      const freshCustomer = await registerFreshUser(request, {
        prefix: tc.id.toLowerCase(),
        browserName,
      });
      const customerLogin = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
      expect(customerLogin.status).toBe(200);

      const adminPage = new AdminDashboardPage(page);
      await adminPage.openDashboardAuthenticated(adminToken);
      const revenueBefore = await adminPage.getRevenueAmount();

      const orderRes = await createOrderViaApi(request, customerLogin.body.token!, {
        total_amount: tc.input.orderAmount ?? 300000,
        shipping_address: fr13Data.defaults.sampleShippingAddress,
      });
      expect(orderRes.status).toBe(200);
      const orderId = orderRes.body.orderId!;

      if (!tc.input.transitions || tc.input.transitions.length === 0) {
        await adminPage.reloadDashboard();
        const revenueAfter = await adminPage.getRevenueAmount();
        expect(revenueAfter - revenueBefore).toBe(tc.expected.expectedRevenueDelta ?? 0);
      } else {
        for (const nextStatus of tc.input.transitions) {
          const updateRes = await updateOrderStatusViaApi(request, adminToken, orderId, nextStatus);
          expect(updateRes.status).toBe(200);

          await adminPage.reloadDashboard();
          const revenueAfterStep = await adminPage.getRevenueAmount();
          expect(revenueAfterStep - revenueBefore).toBe(tc.expected.expectedRevenueDelta ?? 0);
        }
      }
    });
  }

  // Group 7 (DDT): Delivered order count BVA (TC_FR13_09 K=1 via UI, TC_FR13_10 K=2 cumulative)
  for (const tc of fr13Data.testCases.filter((c) => c.executionGroup === 'revenue_delivered_count_bva')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const adminToken = await getAdminToken(request);
      const freshCustomer = await registerFreshUser(request, {
        prefix: tc.id.toLowerCase(),
        browserName,
      });
      const customerLogin = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
      expect(customerLogin.status).toBe(200);

      const adminPage = new AdminDashboardPage(page);
      await adminPage.openDashboardAuthenticated(adminToken);
      const revenueBefore = await adminPage.getRevenueAmount();

      const amounts = tc.input.orderAmounts ?? [300000];
      for (const amount of amounts) {
        const orderRes = await createOrderViaApi(request, customerLogin.body.token!, {
          total_amount: amount,
          shipping_address: fr13Data.defaults.sampleShippingAddress,
        });
        expect(orderRes.status).toBe(200);
        const orderId = orderRes.body.orderId!;

        expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'confirmed')).status).toBe(
          200,
        );
        expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'shipping')).status).toBe(
          200,
        );

        if (tc.input.deliverViaUi) {
          await adminPage.reloadDashboard();
          await adminPage.openOrdersTab();

          const orderRow = adminPage.getOrderRow(orderId);
          await expect(orderRow).toBeVisible();
          const completeBtn = orderRow.getByRole('button', { name: 'Hoàn thành' });
          await expect(completeBtn).toBeVisible();

          const [statusUpdateRes, refreshedOrdersRes] = await Promise.all([
            page.waitForResponse(
              (res) =>
                res.url().includes(`/api/admin/orders/${orderId}/status`) &&
                res.request().method() === 'PUT',
            ),
            page.waitForResponse(
              (res) => res.url().includes('/api/admin/orders') && res.request().method() === 'GET',
            ),
            completeBtn.click(),
          ]);

          expect(statusUpdateRes.status()).toBe(tc.expected.statusUpdateHttpStatus ?? 200);
          expect(refreshedOrdersRes.status()).toBe(200);
          const refreshedOrders = (await refreshedOrdersRes.json()) as Array<{
            id: number;
            status: string;
          }>;
          const deliveredRecord = refreshedOrders.find((o) => o.id === orderId);
          expect(deliveredRecord?.status).toBe('delivered');

          const statusBadge = orderRow.locator('span');
          await expect(statusBadge).toHaveText(tc.expected.deliveredBadgeText ?? 'Đã giao');
          await expect(statusBadge).toHaveClass(/bg-green-100/);
          await expect(completeBtn).toHaveCount(0);
          await adminPage.openDashboardTab();
        } else {
          const deliverRes = await updateOrderStatusViaApi(request, adminToken, orderId, 'delivered');
          expect(deliverRes.status).toBe(tc.expected.statusUpdateHttpStatus ?? 200);
        }
      }

      if (!tc.input.deliverViaUi) {
        await adminPage.reloadDashboard();
      }

      const revenueAfter = await adminPage.getRevenueAmount();
      expect(revenueAfter - revenueBefore).toBe(tc.expected.expectedRevenueDelta);
    });
  }

  // TC_FR13_11: BVA on delivered_order_amount (A = 0, 1, 299999, 300001)
  const tc11 = getCaseById('TC_FR13_11');
  test(`${tc11.id} [${tc11.hw02Ref}]: ${tc11.title}`, async ({ page, request, browserName }) => {
    const adminToken = await getAdminToken(request);
    const freshCustomer = await registerFreshUser(request, {
      prefix: tc11.id.toLowerCase(),
      browserName,
    });
    const customerLogin = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
    expect(customerLogin.status).toBe(200);

    const adminPage = new AdminDashboardPage(page);
    await adminPage.openDashboardAuthenticated(adminToken);

    for (const boundary of tc11.input.boundaryAmounts ?? []) {
      const revenueBefore = await adminPage.getRevenueAmount();
      const totalOrdersBefore = await adminPage.getTotalOrdersCount();

      const orderRes = await createOrderViaApi(request, customerLogin.body.token!, {
        total_amount: boundary.amount,
        shipping_address: fr13Data.defaults.sampleShippingAddress,
      });
      expect(orderRes.status).toBe(200);
      const orderId = orderRes.body.orderId!;

      expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'confirmed')).status).toBe(
        200,
      );
      expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'shipping')).status).toBe(
        200,
      );
      expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'delivered')).status).toBe(
        tc11.expected.statusUpdateHttpStatus ?? 200,
      );

      await adminPage.reloadDashboard();
      const totalOrdersAfter = await adminPage.getTotalOrdersCount();
      expect(totalOrdersAfter).toBe(totalOrdersBefore + 1);

      const revenueText = await adminPage.getRevenueText();
      expect(revenueText).toMatch(new RegExp(fr13Data.defaults.currencyFormatRegex));

      const revenueAfter = await adminPage.getRevenueAmount();
      expect
        .soft(
          revenueAfter - revenueBefore,
          `Boundary ${boundary.label}: Delivered Revenue KPI delta must equal exact order amount (${boundary.amount})`,
        )
        .toBe(boundary.amount);
    }
  });

  // TC_FR13_12: KPI Total Orders excludes canceled orders
  const tc12 = getCaseById('TC_FR13_12');
  test(`${tc12.id} [${tc12.hw02Ref}]: ${tc12.title}`, async ({ page, request, browserName }) => {
    const adminToken = await getAdminToken(request);
    const freshCustomer = await registerFreshUser(request, {
      prefix: tc12.id.toLowerCase(),
      browserName,
    });
    const customerLogin = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
    expect(customerLogin.status).toBe(200);

    const adminPage = new AdminDashboardPage(page);
    await adminPage.openDashboardAuthenticated(adminToken);

    const totalOrdersBefore = await adminPage.getTotalOrdersCount();
    const revenueBefore = await adminPage.getRevenueAmount();

    const orderRes = await createOrderViaApi(request, customerLogin.body.token!, {
      total_amount: tc12.input.orderAmount ?? 300000,
      shipping_address: fr13Data.defaults.sampleShippingAddress,
    });
    expect(orderRes.status).toBe(200);
    const orderId = orderRes.body.orderId!;

    const cancelRes = await updateOrderStatusViaApi(request, adminToken, orderId, 'canceled');
    expect(cancelRes.status).toBe(200);

    const reloadRes = await adminPage.reloadDashboard();
    const allOrders = (await reloadRes.json()) as Array<{ id: number; status: string }>;
    const canceledRecord = allOrders.find((o) => o.id === orderId);
    expect(canceledRecord?.status).toBe('canceled');

    const totalOrdersAfter = await adminPage.getTotalOrdersCount();
    const revenueAfter = await adminPage.getRevenueAmount();

    expect(revenueAfter - revenueBefore).toBe(tc12.expected.expectedRevenueDelta ?? 0);
    expect(
      totalOrdersAfter - totalOrdersBefore,
      'Total Orders KPI must not increment for a canceled order',
    ).toBe(tc12.expected.expectedActiveOrderCountDelta ?? 0);
  });

  // TC_FR13_13: Canceled order terminal state — UI must hide Mark Delivered button & API must reject canceled->delivered
  const tc13 = getCaseById('TC_FR13_13');
  test(`${tc13.id} [${tc13.hw02Ref}]: ${tc13.title}`, async ({ page, request, browserName }) => {
    const adminToken = await getAdminToken(request);
    const freshCustomer = await registerFreshUser(request, {
      prefix: tc13.id.toLowerCase(),
      browserName,
    });
    const customerLogin = await loginViaApi(request, freshCustomer.email, freshCustomer.password);
    expect(customerLogin.status).toBe(200);

    const orderRes = await createOrderViaApi(request, customerLogin.body.token!, {
      total_amount: tc13.input.orderAmount ?? 300000,
      shipping_address: fr13Data.defaults.sampleShippingAddress,
    });
    expect(orderRes.status).toBe(200);
    const orderId = orderRes.body.orderId!;
    expect((await updateOrderStatusViaApi(request, adminToken, orderId, 'canceled')).status).toBe(
      200,
    );

    const adminPage = new AdminDashboardPage(page);
    await adminPage.openDashboardAuthenticated(adminToken);
    await adminPage.openOrdersTab();

    const canceledRow = adminPage.getOrderRow(orderId);
    await expect(canceledRow).toBeVisible();
    const canceledBadge = canceledRow.locator('span');
    await expect(canceledBadge).toHaveText(tc13.expected.canceledBadgeText ?? 'Đã hủy');
    await expect(canceledBadge).toHaveClass(/bg-red-100/);

    const forbiddenButton = canceledRow.getByRole('button', {
      name: tc13.input.forbiddenActionButtonText ?? 'Đánh dấu Đã giao',
    });
    await expect
      .soft(
        forbiddenButton,
        'Canceled order row must NOT display the "Đánh dấu Đã giao" button',
      )
      .toHaveCount(tc13.expected.expectedForbiddenButtonCount ?? 0, { timeout: 2_000 });

    const transitionRes = await updateOrderStatusViaApi(
      request,
      adminToken,
      orderId,
      tc13.input.forbiddenTargetStatus ?? 'delivered',
    );
    expect
      .soft(
        transitionRes.status,
        'Backend PUT /api/admin/orders/:id/status must reject canceled -> delivered with HTTP 400',
      )
      .toBe(tc13.expected.expectedTransitionHttpStatus ?? 400);
    expect
      .soft(
        transitionRes.body.error,
        'Backend rejection for canceled -> delivered must include an error explanation payload',
      )
      .toBeTruthy();
  });

  // TC_FR13_14: Currency Formatting Standard & Admin Logout Persistence Across Reload
  const tc14 = getCaseById('TC_FR13_14');
  test(`${tc14.id} [${tc14.hw02Ref}]: ${tc14.title}`, async ({ page }) => {
    const adminPage = new AdminDashboardPage(page);
    await adminPage.loginAsAdminViaUi(
      tc14.input.email ?? fr13Data.defaults.adminEmail,
      tc14.input.password ?? fr13Data.defaults.adminPassword,
    );

    const revenueText = await adminPage.getRevenueText();
    expect(revenueText).toMatch(
      new RegExp(tc14.expected.currencyFormatRegex ?? fr13Data.defaults.currencyFormatRegex),
    );

    await adminPage.logout();

    await expect(adminPage.loginHeading).toBeVisible();
    await expect(adminPage.loginHeading).toHaveText(tc14.expected.loginHeading ?? 'Admin Login');
    await expect(adminPage.sidebarHeading).toBeHidden();

    const tokenAfterLogout = await page.evaluate(() => window.localStorage.getItem('adminToken'));
    expect(tokenAfterLogout).toBeNull();
    expect(Boolean(tokenAfterLogout)).toBe(tc14.expected.shouldHaveAdminTokenAfterLogout ?? false);

    // Verify logout state persists after a full page reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(adminPage.loginHeading).toBeVisible();
    await expect(adminPage.loginHeading).toHaveText(tc14.expected.loginHeading ?? 'Admin Login');
    await expect(adminPage.sidebarHeading).toBeHidden();
    const tokenAfterReload = await page.evaluate(() => window.localStorage.getItem('adminToken'));
    expect(tokenAfterReload).toBeNull();
  });
});
