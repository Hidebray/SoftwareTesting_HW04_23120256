# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr08_checkout.spec.ts >> FR-08: Checkout (Web) >> TC_FR08_07 [TC_DT_FR08_06, TC_BVA_FR08_01]: BVA T=-1: Client tampering total_amount to -1 VND must be rejected with HTTP 400
- Location: tests\specs\fr08_checkout.spec.ts:215:5

# Error details

```
Error: SRS FR-08: Backend must reject tampered total_amount=-1 with HTTP 400

expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 200
```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - banner [ref=f1e4]:
    - link "EShop" [ref=f1e5] [cursor=pointer]:
      - /url: /
    - navigation [ref=f1e6]:
      - link "Giỏ hàng" [ref=f1e7] [cursor=pointer]:
        - /url: /cart
      - generic [ref=f1e8]:
        - link "Chào, Auto User a3c20693" [ref=f1e9] [cursor=pointer]:
          - /url: /profile
        - button "Thoát" [ref=f1e10] [cursor=pointer]
  - main [ref=f1e11]:
    - generic [ref=f1e12]:
      - heading "Thanh toán thành công!" [level=2] [ref=f1e13]
      - paragraph [ref=f1e14]: Cảm ơn bạn đã mua sắm tại EShop.
      - button "Quay lại trang chủ" [ref=f1e15] [cursor=pointer]
  - contentinfo [ref=f1e16]: © 2026 EShop SUT. Dành cho mục đích kiểm thử.
```

# Test source

```ts
  146 |       );
  147 | 
  148 |       const applyResp = await checkoutPage.applyCouponAndWaitForResponse(tc.input.couponCode ?? '');
  149 |       expect(applyResp.status()).toBe(tc.expected.applyCouponHttpStatus);
  150 | 
  151 |       if (tc.expected.applyCouponHttpStatus === 200) {
  152 |         const applyBody = (await applyResp.json()) as {
  153 |           coupon_id?: number;
  154 |           discount_amount?: number;
  155 |           final_amount?: number;
  156 |         };
  157 |         expect(typeof applyBody.coupon_id).toBe('number');
  158 |         expect(applyBody.discount_amount).toBe(tc.expected.discountAmount);
  159 |         expect(applyBody.final_amount).toBe(tc.expected.finalAmount);
  160 | 
  161 |         await expect(checkoutPage.couponSuccessBlock).toBeVisible();
  162 |         if (tc.expected.couponSuccessContains) {
  163 |           await expect(checkoutPage.couponSuccessBlock).toContainText(
  164 |             tc.expected.couponSuccessContains,
  165 |           );
  166 |         }
  167 | 
  168 |         const savingsText =
  169 |           (await checkoutPage.couponSuccessBlock.locator('strong').first().textContent()) ?? '';
  170 |         expect(parseCurrencyVnd(savingsText)).toBe(tc.expected.discountAmount);
  171 |         expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(tc.expected.finalAmount);
  172 | 
  173 |         if (tc.input.submitCheckout) {
  174 |           const [checkoutResp, usageResp] = await Promise.all([
  175 |             page.waitForResponse(
  176 |               (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST',
  177 |             ),
  178 |             page.waitForResponse(
  179 |               (res) => res.url().includes('/api/coupon-usage') && res.request().method() === 'POST',
  180 |             ),
  181 |             checkoutPage.confirmCheckoutButton.click(),
  182 |           ]);
  183 | 
  184 |           const checkoutPayload = checkoutResp.request().postDataJSON() as CheckoutRequestPayload;
  185 |           expect(checkoutPayload.total_amount).toBe(tc.expected.finalAmount);
  186 |           expect(checkoutPayload.coupon_id).toBe(applyBody.coupon_id);
  187 |           expect(checkoutPayload.items).toHaveLength(tc.input.products.length);
  188 | 
  189 |           const usagePayload = usageResp.request().postDataJSON() as { coupon_id?: number };
  190 |           expect(usagePayload.coupon_id).toBe(applyBody.coupon_id);
  191 | 
  192 |           expect(checkoutResp.status()).toBe(tc.expected.checkoutHttpStatus);
  193 |           const checkoutBody = (await checkoutResp.json()) as { orderId?: number };
  194 |           expect(typeof checkoutBody.orderId).toBe('number');
  195 |           expect(usageResp.status()).toBe(tc.expected.couponUsageHttpStatus);
  196 |           await expect(checkoutPage.successHeading).toBeVisible();
  197 |         }
  198 |       } else {
  199 |         const applyErrorBody = (await applyResp.json()) as { error?: string };
  200 |         if (tc.expected.couponErrorContains) {
  201 |           expect(applyErrorBody.error ?? '').toContain(tc.expected.couponErrorContains);
  202 |         }
  203 |         await expect(checkoutPage.couponErrorText).toBeVisible();
  204 |         if (tc.expected.couponErrorContains) {
  205 |           await expect(checkoutPage.couponErrorText).toContainText(tc.expected.couponErrorContains);
  206 |         }
  207 |         await expect(checkoutPage.couponSuccessBlock).toHaveCount(0);
  208 |         expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(tc.expected.finalAmount);
  209 |       }
  210 |     });
  211 |   }
  212 | 
  213 |   // Group 3 (DDT): Client-side total_amount tampering BVA (TC_FR08_06..TC_FR08_10: 0, -1, 1, T-1, T+1)
  214 |   for (const tc of fr08Data.testCases.filter((c) => c.executionGroup === 'price_tampering_bva')) {
  215 |     test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
  216 |       const freshUser = await registerFreshUser(request, {
  217 |         prefix: tc.id.toLowerCase(),
  218 |         browserName,
  219 |       });
  220 |       const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
  221 |       expect(loginRes.status).toBe(200);
  222 | 
  223 |       const checkoutPage = new CheckoutPage(page);
  224 |       await checkoutPage.prepareAuthenticatedCheckout(
  225 |         loginRes.body.token!,
  226 |         freshUser.name,
  227 |         tc.input.products.map((p) => p.name),
  228 |       );
  229 | 
  230 |       await expect(checkoutPage.editableTotalInput).toHaveValue(
  231 |         String(tc.expected.originalTotal ?? computeExpectedSubtotal(tc.input.products)),
  232 |       );
  233 | 
  234 |       await checkoutPage.setEditableTotal(tc.input.tamperedTotal ?? 0);
  235 |       await expect(checkoutPage.editableTotalInput).toHaveValue(String(tc.input.tamperedTotal));
  236 | 
  237 |       const response = await checkoutPage.submitCheckoutAndWaitForResponse();
  238 |       const sentPayload = response.request().postDataJSON() as CheckoutRequestPayload;
  239 |       expect(sentPayload.total_amount).toBe(tc.input.tamperedTotal);
  240 |       expect(sentPayload.items).toHaveLength(tc.input.products.length);
  241 | 
  242 |       // SRS FR-08: Backend MUST reject client-tampered total_amount with HTTP 400 (BUG_FR08_01, BUG_FR08_02)
  243 |       expect(
  244 |         response.status(),
  245 |         `SRS FR-08: Backend must reject tampered total_amount=${tc.input.tamperedTotal} with HTTP 400`,
> 246 |       ).toBe(tc.expected.checkoutHttpStatus);
      |         ^ Error: SRS FR-08: Backend must reject tampered total_amount=-1 with HTTP 400
  247 |       await expect(checkoutPage.successHeading).toHaveCount(0);
  248 |     });
  249 |   }
  250 | 
  251 |   // TC_FR08_04: Negative Auth — Guest checkout rejected with HTTP 401 and alert dialog (deadlock-free POM)
  252 |   test(`TC_FR08_04 [${getCaseById('TC_FR08_04').hw02Ref}]: ${getCaseById('TC_FR08_04').title}`, async ({
  253 |     page,
  254 |   }) => {
  255 |     const tc = getCaseById('TC_FR08_04');
  256 |     const checkoutPage = new CheckoutPage(page);
  257 |     await checkoutPage.gotoDirectCheckout();
  258 | 
  259 |     const storedToken = await page.evaluate(() => window.localStorage.getItem('token'));
  260 |     expect(storedToken).toBeNull();
  261 | 
  262 |     const { response, dialogMessage } =
  263 |       await checkoutPage.submitCheckoutExpectingDialogAndResponse();
  264 | 
  265 |     expect(response.status()).toBe(tc.expected.checkoutHttpStatus);
  266 |     const body = (await response.json()) as { error?: string };
  267 |     expect(body.error ?? '').toContain(tc.expected.apiErrorContains ?? 'Unauthorized');
  268 |     expect(dialogMessage).toContain(tc.expected.dialogContains ?? 'Lỗi khi thanh toán');
  269 |     await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/checkout$'));
  270 |     await expect(checkoutPage.successHeading).toHaveCount(0);
  271 |   });
  272 | 
  273 |   // TC_FR08_05: BVA N=0 — Empty cart checkout must be blocked or rejected with HTTP 400
  274 |   test(`TC_FR08_05 [${getCaseById('TC_FR08_05').hw02Ref}]: ${getCaseById('TC_FR08_05').title}`, async ({
  275 |     page,
  276 |     request,
  277 |     browserName,
  278 |   }) => {
  279 |     const tc = getCaseById('TC_FR08_05');
  280 |     const freshUser = await registerFreshUser(request, {
  281 |       prefix: 'tc_fr08_05',
  282 |       browserName,
  283 |     });
  284 |     const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
  285 |     expect(loginRes.status).toBe(200);
  286 | 
  287 |     const checkoutPage = new CheckoutPage(page);
  288 |     await checkoutPage.prepareAuthenticatedCheckout(loginRes.body.token!, freshUser.name, []);
  289 | 
  290 |     await expect(page).toHaveURL(/\/checkout$/);
  291 |     await expect(checkoutPage.summaryItems).toHaveCount(tc.expected.itemCount ?? 0);
  292 |     await expect(checkoutPage.editableTotalInput).toHaveValue('0');
  293 |     expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(0);
  294 | 
  295 |     const isConfirmDisabled = await checkoutPage.confirmCheckoutButton.isDisabled();
  296 |     if (!isConfirmDisabled) {
  297 |       await expect(checkoutPage.confirmCheckoutButton).toBeEnabled();
  298 |       const response = await checkoutPage.submitCheckoutAndWaitForResponse();
  299 |       const sentPayload = response.request().postDataJSON() as CheckoutRequestPayload;
  300 |       expect(sentPayload.items ?? []).toHaveLength(0);
  301 |       expect(sentPayload.total_amount).toBe(0);
  302 | 
  303 |       // SRS FR-08: Empty cart must not create an order (HTTP 400) (BUG_FR08_05)
  304 |       expect(
  305 |         response.status(),
  306 |         'SRS FR-08: Checkout with 0 cart items must be blocked or rejected with HTTP 400',
  307 |       ).toBe(tc.expected.checkoutHttpStatus);
  308 |     }
  309 |     await expect(checkoutPage.successHeading).toHaveCount(0);
  310 |   });
  311 | 
  312 |   // TC_FR08_12: GUI / Security — Order total must be read-only (no editable number input)
  313 |   test(`TC_FR08_12 [${getCaseById('TC_FR08_12').hw02Ref}]: ${getCaseById('TC_FR08_12').title}`, async ({
  314 |     page,
  315 |     request,
  316 |     browserName,
  317 |   }) => {
  318 |     const tc = getCaseById('TC_FR08_12');
  319 |     const freshUser = await registerFreshUser(request, {
  320 |       prefix: 'tc_fr08_12',
  321 |       browserName,
  322 |     });
  323 |     const loginRes = await loginViaApi(request, freshUser.email, freshUser.password);
  324 |     expect(loginRes.status).toBe(200);
  325 | 
  326 |     const checkoutPage = new CheckoutPage(page);
  327 |     await checkoutPage.prepareAuthenticatedCheckout(
  328 |       loginRes.body.token!,
  329 |       freshUser.name,
  330 |       tc.input.products.map((p) => p.name),
  331 |     );
  332 | 
  333 |     const expectedSubtotal = computeExpectedSubtotal(tc.input.products);
  334 |     await expect(checkoutPage.finalTotalDisplay).toBeVisible();
  335 |     expect(await checkoutPage.getDisplayedFinalTotalAmount()).toBe(expectedSubtotal);
  336 | 
  337 |     // SRS FR-08: Total amount is read-only and must not expose an editable <input type="number"> (BUG_FR08_01)
  338 |     await expect(
  339 |       checkoutPage.editableTotalInput,
  340 |       'SRS FR-08: Order total must be rendered read-only, not as an editable <input type="number">',
  341 |     ).toHaveCount(tc.expected.expectedEditableTotalInputCount ?? 0);
  342 |   });
  343 | 
  344 |   // TC_FR08_13: GUI / Data Integrity — Shipping address input must exist on checkout form
  345 |   test(`TC_FR08_13 [${getCaseById('TC_FR08_13').hw02Ref}]: ${getCaseById('TC_FR08_13').title}`, async ({
  346 |     page,
```