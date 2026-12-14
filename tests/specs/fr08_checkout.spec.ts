import { expect, test } from '@playwright/test';
import rawFr08Data from '../../test-data/fr08_checkout.json';
import { loginViaApi, registerFreshUser } from '../fixtures/sut-helpers';
import { CheckoutPage, parseCurrencyVnd } from '../pages/CheckoutPage';

interface CheckoutProductInput {
  name: string;
  price: number;
  quantity: number;
}

interface CheckoutRequestPayload {
  items?: Array<{ name?: string; price?: number; quantity?: number }>;
  total_amount?: number;
  coupon_id?: number | null;
}

interface Fr08TestCase {
  id: string;
  hw02Ref: string;
  category: string;
  executionGroup: string;
  title: string;
  userStrategy: string;
  input: {
    products: CheckoutProductInput[];
    couponCode?: string;
    submitCheckout?: boolean;
    tamperedTotal?: number;
    sampleShippingAddress?: string;
  };
  expected: {
    itemCount?: number;
    subtotal?: number;
    originalTotal?: number;
    discountAmount?: number;
    finalAmount?: number;
    applyCouponHttpStatus?: number;
    couponSuccessContains?: string;
    couponErrorContains?: string;
    checkoutHttpStatus?: number;
    couponUsageHttpStatus?: number;
    apiMessageContains?: string;
    apiErrorContains?: string;
    dialogContains?: string;
    urlRegex?: string;
    shouldHaveToken?: boolean;
    successHeading?: string;
    successHeadingVisible?: boolean;
    returnHomeButtonText?: string;
    expectedEditableTotalInputCount?: number;
    expectedShippingAddressInputCount?: number;
    expectedCartRowsAfterCheckout?: number;
    expectedEmptyCartHeading?: string;
  };
}

interface Fr08Dataset {
  featureId: string;
  featureName: string;
  route: string;
  testCases: Fr08TestCase[];
}

const fr08Data = rawFr08Data as unknown as Fr08Dataset;

function getCaseById(id: string): Fr08TestCase {
  const found = fr08Data.testCases.find((tc) => tc.id === id);
  if (!found) {
    throw new Error(`Test case ${id} not found in test-data/fr08_checkout.json`);
  }
  return found;
}

function computeExpectedSubtotal(products: CheckoutProductInput[]): number {
  return products.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

test.describe('FR-08: Checkout (Web)', () => {
  // Group 1 (DDT): Positive checkout flows (TC_FR08_01 N=1, TC_FR08_02 N=2)
  for (const tc of fr08Data.testCases.filter((c) => c.executionGroup === 'positive_checkout')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const freshUser = await registerFreshUser(request, {
        prefix: tc.id.toLowerCase(),
        browserName,
      });
      const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
      expect(loginRes.status).toBe(200);
      const token = loginRes.body.token!;

      const checkoutPage = new CheckoutPage(page);
      await checkoutPage.prepareAuthenticatedCheckout(
        token,
        freshUser.name,
        tc.input.products.map((p) => p.name),
      );

      await expect(page).toHaveURL(/\/checkout$/);
      await expect(checkoutPage.summaryItems).toHaveCount(tc.expected.itemCount ?? 1);
      for (const product of tc.input.products) {
        await expect(checkoutPage.checkoutCard).toContainText(product.name);
      }

      const displayedTotal = await checkoutPage.getDisplayedFinalTotalAmount();
      expect(displayedTotal).toBe(tc.expected.finalAmount);

      const storedToken = await page.evaluate(() => window.localStorage.getItem('token'));
      expect(storedToken).toBeTruthy();

      const checkoutResponse = await checkoutPage.submitCheckoutAndWaitForResponse();
      const requestPayload = checkoutResponse.request().postDataJSON() as CheckoutRequestPayload;
      expect(requestPayload.total_amount).toBe(tc.expected.finalAmount);
      expect(requestPayload.items).toHaveLength(tc.expected.itemCount ?? 1);
      expect(checkoutResponse.status()).toBe(tc.expected.checkoutHttpStatus);

      const body = (await checkoutResponse.json()) as { message?: string; orderId?: number };
      expect(body.message ?? '').toContain(tc.expected.apiMessageContains ?? 'Checkout successful');
      expect(typeof body.orderId).toBe('number');

      await expect(checkoutPage.successHeading).toBeVisible();
      if (tc.expected.successHeading) {
        await expect(checkoutPage.successHeading).toHaveText(tc.expected.successHeading);
      }
      await expect(checkoutPage.returnHomeButton).toBeVisible();
      if (tc.expected.returnHomeButtonText) {
        await expect(checkoutPage.returnHomeButton).toHaveText(tc.expected.returnHomeButtonText);
      }
    });
  }

  // Group 2 (DDT): Coupon flows on /checkout (TC_FR08_03 BIGBUY valid, TC_FR08_11 EXPIRED invalid)
  for (const tc of fr08Data.testCases.filter((c) => c.executionGroup === 'coupon_checkout')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const freshUser = await registerFreshUser(request, {
        prefix: tc.id.toLowerCase(),
        browserName,
      });
      const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
      expect(loginRes.status).toBe(200);

      const checkoutPage = new CheckoutPage(page);
      await checkoutPage.prepareAuthenticatedCheckout(
        loginRes.body.token!,
        freshUser.name,
        tc.input.products.map((p) => p.name),
      );

      const applyResp = await checkoutPage.applyCouponAndWaitForResponse(tc.input.couponCode ?? '');
      expect(applyResp.status()).toBe(tc.expected.applyCouponHttpStatus);

      if (tc.expected.applyCouponHttpStatus === 200) {
        const applyBody = (await applyResp.json()) as {
          coupon_id?: number;
          discount_amount?: number;
          final_amount?: number;
        };
        expect(typeof applyBody.coupon_id).toBe('number');
        expect(applyBody.discount_amount).toBe(tc.expected.discountAmount);
        expect(applyBody.final_amount).toBe(tc.expected.finalAmount);

        await expect(checkoutPage.couponSuccessBlock).toBeVisible();
        if (tc.expected.couponSuccessContains) {
          await expect(checkoutPage.couponSuccessBlock).toContainText(
            tc.expected.couponSuccessContains,
          );
        }

        const savingsText =
          (await checkoutPage.couponSuccessBlock.locator('strong').first().textContent()) ?? '';
        expect(parseCurrencyVnd(savingsText)).toBe(tc.expected.discountAmount);
        expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(tc.expected.finalAmount);

        if (tc.input.submitCheckout) {
          const [checkoutResp, usageResp] = await Promise.all([
            page.waitForResponse(
              (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST',
            ),
            page.waitForResponse(
              (res) => res.url().includes('/api/coupon-usage') && res.request().method() === 'POST',
            ),
            checkoutPage.confirmCheckoutButton.click(),
          ]);

          const checkoutPayload = checkoutResp.request().postDataJSON() as CheckoutRequestPayload;
          expect(checkoutPayload.total_amount).toBe(tc.expected.finalAmount);
          expect(checkoutPayload.coupon_id).toBe(applyBody.coupon_id);
          expect(checkoutPayload.items).toHaveLength(tc.input.products.length);

          const usagePayload = usageResp.request().postDataJSON() as { coupon_id?: number };
          expect(usagePayload.coupon_id).toBe(applyBody.coupon_id);

          expect(checkoutResp.status()).toBe(tc.expected.checkoutHttpStatus);
          const checkoutBody = (await checkoutResp.json()) as { orderId?: number };
          expect(typeof checkoutBody.orderId).toBe('number');
          expect(usageResp.status()).toBe(tc.expected.couponUsageHttpStatus);
          await expect(checkoutPage.successHeading).toBeVisible();
        }
      } else {
        const applyErrorBody = (await applyResp.json()) as { error?: string };
        if (tc.expected.couponErrorContains) {
          expect(applyErrorBody.error ?? '').toContain(tc.expected.couponErrorContains);
        }
        await expect(checkoutPage.couponErrorText).toBeVisible();
        if (tc.expected.couponErrorContains) {
          await expect(checkoutPage.couponErrorText).toContainText(tc.expected.couponErrorContains);
        }
        await expect(checkoutPage.couponSuccessBlock).toHaveCount(0);
        expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(tc.expected.finalAmount);
      }
    });
  }

  // Group 3 (DDT): Client-side total_amount tampering BVA (TC_FR08_06..TC_FR08_10: 0, -1, 1, T-1, T+1)
  for (const tc of fr08Data.testCases.filter((c) => c.executionGroup === 'price_tampering_bva')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const freshUser = await registerFreshUser(request, {
        prefix: tc.id.toLowerCase(),
        browserName,
      });
      const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
      expect(loginRes.status).toBe(200);

      const checkoutPage = new CheckoutPage(page);
      await checkoutPage.prepareAuthenticatedCheckout(
        loginRes.body.token!,
        freshUser.name,
        tc.input.products.map((p) => p.name),
      );

      await expect(checkoutPage.editableTotalInput).toHaveValue(
        String(tc.expected.originalTotal ?? computeExpectedSubtotal(tc.input.products)),
      );

      await checkoutPage.setEditableTotal(tc.input.tamperedTotal ?? 0);
      await expect(checkoutPage.editableTotalInput).toHaveValue(String(tc.input.tamperedTotal));

      const response = await checkoutPage.submitCheckoutAndWaitForResponse();
      const sentPayload = response.request().postDataJSON() as CheckoutRequestPayload;
      expect(sentPayload.total_amount).toBe(tc.input.tamperedTotal);
      expect(sentPayload.items).toHaveLength(tc.input.products.length);

      // SRS FR-08: Backend MUST reject client-tampered total_amount with HTTP 400 (BUG_FR08_01, BUG_FR08_02)
      expect(
        response.status(),
        `SRS FR-08: Backend must reject tampered total_amount=${tc.input.tamperedTotal} with HTTP 400`,
      ).toBe(tc.expected.checkoutHttpStatus);
      await expect(checkoutPage.successHeading).toHaveCount(0);
    });
  }

  // TC_FR08_04: Negative Auth — Guest checkout rejected with HTTP 401 and alert dialog (deadlock-free POM)
  test(`TC_FR08_04 [${getCaseById('TC_FR08_04').hw02Ref}]: ${getCaseById('TC_FR08_04').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR08_04');
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.gotoDirectCheckout();

    const storedToken = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(storedToken).toBeNull();

    const { response, dialogMessage } =
      await checkoutPage.submitCheckoutExpectingDialogAndResponse();

    expect(response.status()).toBe(tc.expected.checkoutHttpStatus);
    const body = (await response.json()) as { error?: string };
    expect(body.error ?? '').toContain(tc.expected.apiErrorContains ?? 'Unauthorized');
    expect(dialogMessage).toContain(tc.expected.dialogContains ?? 'Lỗi khi thanh toán');
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/checkout$'));
    await expect(checkoutPage.successHeading).toHaveCount(0);
  });

  // TC_FR08_05: BVA N=0 — Empty cart checkout must be blocked or rejected with HTTP 400
  test(`TC_FR08_05 [${getCaseById('TC_FR08_05').hw02Ref}]: ${getCaseById('TC_FR08_05').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR08_05');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr08_05',
      browserName,
    });
    const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
    expect(loginRes.status).toBe(200);

    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareAuthenticatedCheckout(loginRes.body.token!, freshUser.name, []);

    await expect(page).toHaveURL(/\/checkout$/);
    await expect(checkoutPage.summaryItems).toHaveCount(tc.expected.itemCount ?? 0);
    await expect(checkoutPage.editableTotalInput).toHaveValue('0');
    expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(0);

    const isConfirmDisabled = await checkoutPage.confirmCheckoutButton.isDisabled();
    if (!isConfirmDisabled) {
      await expect(checkoutPage.confirmCheckoutButton).toBeEnabled();
      const response = await checkoutPage.submitCheckoutAndWaitForResponse();
      const sentPayload = response.request().postDataJSON() as CheckoutRequestPayload;
      expect(sentPayload.items ?? []).toHaveLength(0);
      expect(sentPayload.total_amount).toBe(0);

      // SRS FR-08: Empty cart must not create an order (HTTP 400) (BUG_FR08_05)
      expect(
        response.status(),
        'SRS FR-08: Checkout with 0 cart items must be blocked or rejected with HTTP 400',
      ).toBe(tc.expected.checkoutHttpStatus);
    }
    await expect(checkoutPage.successHeading).toHaveCount(0);
  });

  // TC_FR08_12: GUI / Security — Order total must be read-only (no editable number input)
  test(`TC_FR08_12 [${getCaseById('TC_FR08_12').hw02Ref}]: ${getCaseById('TC_FR08_12').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR08_12');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr08_12',
      browserName,
    });
    const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
    expect(loginRes.status).toBe(200);

    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareAuthenticatedCheckout(
      loginRes.body.token!,
      freshUser.name,
      tc.input.products.map((p) => p.name),
    );

    const expectedSubtotal = computeExpectedSubtotal(tc.input.products);
    await expect(checkoutPage.finalTotalDisplay).toBeVisible();
    expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(expectedSubtotal);

    // SRS FR-08: Total amount is read-only and must not expose an editable <input type="number"> (BUG_FR08_01)
    await expect(
      checkoutPage.editableTotalInput,
      'SRS FR-08: Order total must be rendered read-only, not as an editable <input type="number">',
    ).toHaveCount(tc.expected.expectedEditableTotalInputCount ?? 0);
  });

  // TC_FR08_13: GUI / Data Integrity — Shipping address input must exist on checkout form
  test(`TC_FR08_13 [${getCaseById('TC_FR08_13').hw02Ref}]: ${getCaseById('TC_FR08_13').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR08_13');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr08_13',
      browserName,
    });
    const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
    expect(loginRes.status).toBe(200);

    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareAuthenticatedCheckout(
      loginRes.body.token!,
      freshUser.name,
      tc.input.products.map((p) => p.name),
    );

    // SRS FR-08: Shipping address field is mandatory on the checkout form (BUG_FR08_04)
    await expect(
      checkoutPage.shippingAddressInputs,
      'SRS FR-08: Checkout form must include a shipping address input/textarea',
    ).toHaveCount(tc.expected.expectedShippingAddressInputCount ?? 1);
    await expect(checkoutPage.shippingAddressInputs.first()).toBeVisible();
  });

  // TC_FR08_14: State Side-Effect — Cart must be cleared automatically after successful checkout
  test(`TC_FR08_14 [${getCaseById('TC_FR08_14').hw02Ref}]: ${getCaseById('TC_FR08_14').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR08_14');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr08_14',
      browserName,
    });
    const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
    expect(loginRes.status).toBe(200);

    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.prepareAuthenticatedCheckout(
      loginRes.body.token!,
      freshUser.name,
      tc.input.products.map((p) => p.name),
    );

    const response = await checkoutPage.submitCheckoutAndWaitForResponse();
    expect(response.status()).toBe(tc.expected.checkoutHttpStatus);
    const checkoutBody = (await response.json()) as { orderId?: number };
    expect(typeof checkoutBody.orderId).toBe('number');
    await expect(checkoutPage.successHeading).toBeVisible();

    // Navigate back to Cart via SPA header link (without reloading) to inspect CartContext
    await checkoutPage.navigateToCartViaHeader();
    await expect(page).toHaveURL(/\/cart$/);

    // SRS FR-08: Cart must be cleared automatically after successful checkout (BUG_FR08_03)
    await expect
      .soft(
        checkoutPage.cartTableRows,
        'SRS FR-08: Cart table must have 0 rows after successful checkout (clearCart() missing)',
      )
      .toHaveCount(tc.expected.expectedCartRowsAfterCheckout ?? 0);
    await expect
      .soft(
        checkoutPage.emptyCartHeading,
        'SRS FR-08: Empty cart heading must be displayed after successful checkout',
      )
      .toBeVisible();
  });
});
