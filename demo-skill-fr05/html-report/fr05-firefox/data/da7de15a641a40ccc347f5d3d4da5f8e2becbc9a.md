# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr05_search.spec.ts >> FR-05: Product Listing & Search (Human-Reviewed Final Suite) >> TC_FR05_12 [FR-05 / FR-24]: All product card images render with positive geometry and non-empty descriptive alt text
- Location: demo-skill-fr05\fr05_search.spec.ts:293:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: locator('main').locator('.grid').locator(':scope > div').locator('img').first()
Expected pattern: /\S+/
Received string:  ""
Timeout: 2000ms

Call log:
  - Expect "toHaveAttribute" locator('main').locator('.grid').locator(':scope > div').locator('img').first() with timeout 2000ms
  - waiting for locator('main').locator('.grid').locator(':scope > div').locator('img').first()
    19 × locator resolved to <img alt="" class="w-full h-48 object-cover mb-4 rounded" src="https://placehold.co/300x300/png?text=iPhone+15"/>
       - unexpected value ""

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - link "EShop" [ref=e5] [cursor=pointer]:
      - /url: ""
    - navigation [ref=e6]:
      - link "Giỏ hàng" [ref=e7] [cursor=pointer]:
        - /url: cart
      - link "Đăng nhập" [ref=e8] [cursor=pointer]:
        - /url: login
      - link "Đăng ký" [ref=e9] [cursor=pointer]:
        - /url: register
  - main [ref=e10]:
    - generic [ref=e11]:
      - generic [ref=e12]:
        - heading "Danh sách sản phẩm" [level=1] [ref=e13]
        - generic [ref=e14]:
          - textbox "Tìm kiếm..." [ref=e15]
          - button "Tìm" [ref=e16] [cursor=pointer]
      - generic [ref=e17]:
        - generic [ref=e18]:
          - heading "iPhone 15 Pro Max" [level=2] [ref=e19]
          - paragraph [ref=e20]: 30.000.000 VND
          - generic [ref=e21]:
            - link "Xem chi tiết" [ref=e22] [cursor=pointer]:
              - /url: product/1
            - button "Thêm vào giỏ" [ref=e23] [cursor=pointer]
        - generic [ref=e24]:
          - heading "Samsung Galaxy S24 Ultra" [level=2] [ref=e25]
          - paragraph [ref=e26]: 28.000.000 VND
          - generic [ref=e27]:
            - link "Xem chi tiết" [ref=e28] [cursor=pointer]:
              - /url: product/2
            - button "Thêm vào giỏ" [ref=e29] [cursor=pointer]
        - generic [ref=e30]:
          - heading "MacBook Pro M3" [level=2] [ref=e31]
          - paragraph [ref=e32]: 45.000.000 VND
          - generic [ref=e33]:
            - link "Xem chi tiết" [ref=e34] [cursor=pointer]:
              - /url: product/3
            - button "Thêm vào giỏ" [ref=e35] [cursor=pointer]
        - generic [ref=e36]:
          - heading "Tai nghe AirPods Pro 2" [level=2] [ref=e37]
          - paragraph [ref=e38]: 6.000.000 VND
          - generic [ref=e39]:
            - link "Xem chi tiết" [ref=e40] [cursor=pointer]:
              - /url: product/4
            - button "Thêm vào giỏ" [ref=e41] [cursor=pointer]
        - generic [ref=e42]:
          - heading "Bàn phím cơ Keychron Q1" [level=2] [ref=e43]
          - paragraph [ref=e44]: 4.000.000 VND
          - generic [ref=e45]:
            - link "Xem chi tiết" [ref=e46] [cursor=pointer]:
              - /url: product/5
            - button "Thêm vào giỏ" [ref=e47] [cursor=pointer]
      - heading "Hiển thị 5 sản phẩm" [level=1] [ref=e48]
  - contentinfo [ref=e49]: © 2026 EShop SUT. Dành cho mục đích kiểm thử.
```

# Test source

```ts
  211 |     expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
  212 |     await expect(searchPage.productCards).toHaveCount(0);
  213 | 
  214 |     // SRS FR-05 & FR-24: Empty search results must display a friendly empty-state message
  215 |     await expect(searchPage.main).toContainText(
  216 |       new RegExp(tc.expected.emptyStateRegex ?? 'Không tìm thấy|Không có sản phẩm', 'i'),
  217 |       { timeout: 3_000 },
  218 |     );
  219 |   });
  220 | 
  221 |   // Group 7: Security Reflected XSS (TC_FR05_09 — Expected FAIL on SUT: BUG_FR05_03)
  222 |   test(`${getCaseById('TC_FR05_09').id} [${getCaseById('TC_FR05_09').srsRef}]: ${getCaseById('TC_FR05_09').title}`, async ({
  223 |     page,
  224 |   }) => {
  225 |     const tc = getCaseById('TC_FR05_09');
  226 |     const searchPage = new ProductSearchPage(page);
  227 |     await searchPage.gotoAndWaitForProducts();
  228 | 
  229 |     // Pattern 4: Guard against any injected native dialog execution
  230 |     const dialogs: string[] = [];
  231 |     page.on('dialog', async (dialog) => {
  232 |       dialogs.push(dialog.message());
  233 |       await dialog.dismiss();
  234 |     });
  235 | 
  236 |     const payload = tc.input.keyword ?? '';
  237 |     const response = await searchPage.searchAndWaitForResponse(payload);
  238 |     expect(response.status()).toBe(tc.expected.httpStatus);
  239 | 
  240 |     // SRS FR-05 & SEC-04: Search term must be escaped, never parsed as HTML/DOM
  241 |     await expect(page.locator(tc.expected.injectedSelector ?? '#xss-probe')).toHaveCount(0, {
  242 |       timeout: 3_000,
  243 |     });
  244 |     const xssExecuted = await page.evaluate(
  245 |       () => Boolean((window as unknown as Record<string, unknown>).__fr05XssExecuted),
  246 |     );
  247 |     expect(xssExecuted).toBe(false);
  248 |     expect(dialogs).toHaveLength(0);
  249 |     await expect(searchPage.searchFeedbackBanner).toContainText(payload);
  250 |   });
  251 | 
  252 |   // Group 8: Security SQLi Tautology (TC_FR05_10 — Expected FAIL on SUT: BUG_FR05_04)
  253 |   test(`${getCaseById('TC_FR05_10').id} [${getCaseById('TC_FR05_10').srsRef}]: ${getCaseById('TC_FR05_10').title}`, async ({
  254 |     page,
  255 |   }) => {
  256 |     const tc = getCaseById('TC_FR05_10');
  257 |     const searchPage = new ProductSearchPage(page);
  258 |     await searchPage.gotoAndWaitForProducts();
  259 | 
  260 |     const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? '');
  261 |     expect(response.status()).toBe(tc.expected.httpStatus);
  262 | 
  263 |     // SRS SEC-05: Parameterized query must return 0 products for tautology payload
  264 |     const body = (await response.json()) as unknown[];
  265 |     expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
  266 |     await expect(searchPage.productCards).toHaveCount(tc.expected.expectedCount ?? 0, {
  267 |       timeout: 3_000,
  268 |     });
  269 |   });
  270 | 
  271 |   // Group 9: Security SQLi Single Quote Error (TC_FR05_11 — Expected FAIL on SUT: BUG_FR05_04)
  272 |   test(`${getCaseById('TC_FR05_11').id} [${getCaseById('TC_FR05_11').srsRef}]: ${getCaseById('TC_FR05_11').title}`, async ({
  273 |     page,
  274 |   }) => {
  275 |     const tc = getCaseById('TC_FR05_11');
  276 |     const searchPage = new ProductSearchPage(page);
  277 |     await searchPage.gotoAndWaitForProducts();
  278 | 
  279 |     const response = await searchPage.searchAndWaitForResponse(tc.input.keyword ?? "'");
  280 | 
  281 |     // SRS SEC-05: Quote character must never cause HTTP 500 or leak raw SQLite errors
  282 |     expect(response.status()).toBe(tc.expected.httpStatus);
  283 |     const body = (await response.json()) as unknown[];
  284 |     expect(Array.isArray(body)).toBe(true);
  285 |     expect(body).toHaveLength(tc.expected.expectedCount ?? 0);
  286 |     await expect(searchPage.errorHtmlBanner).toBeHidden();
  287 |     await expect(searchPage.main).not.toContainText(
  288 |       tc.expected.forbiddenErrorText ?? 'Database Error',
  289 |     );
  290 |   });
  291 | 
  292 |   // Group 10: GUI Image Alt & Geometry (TC_FR05_12 — Expected FAIL on SUT: BUG_FR05_01)
  293 |   test(`${getCaseById('TC_FR05_12').id} [${getCaseById('TC_FR05_12').srsRef}]: ${getCaseById('TC_FR05_12').title}`, async ({
  294 |     page,
  295 |   }) => {
  296 |     const tc = getCaseById('TC_FR05_12');
  297 |     const searchPage = new ProductSearchPage(page);
  298 |     await searchPage.gotoAndWaitForProducts();
  299 | 
  300 |     await expect(searchPage.productImages).toHaveCount(tc.input.expectedCount ?? 5);
  301 | 
  302 |     const count = await searchPage.productImages.count();
  303 |     for (let i = 0; i < count; i++) {
  304 |       const img = searchPage.productImages.nth(i);
  305 |       const box = await img.boundingBox();
  306 |       expect(box).not.toBeNull();
  307 |       expect(box!.width).toBeGreaterThanOrEqual(tc.expected.minWidth ?? 100);
  308 |       expect(box!.height).toBeGreaterThanOrEqual(tc.expected.minHeight ?? 100);
  309 | 
  310 |       // SRS FR-05 & FR-24: Every product image must have a non-empty descriptive alt attribute
> 311 |       await expect(img).toHaveAttribute('alt', /\S+/, { timeout: 2_000 });
      |                         ^ Error: expect(locator).toHaveAttribute(expected) failed
  312 |     }
  313 |   });
  314 | 
  315 |   // Group 11: GUI Currency Format (TC_FR05_13 — Expected FAIL on SUT: BUG_FR05_02)
  316 |   test(`${getCaseById('TC_FR05_13').id} [${getCaseById('TC_FR05_13').srsRef}]: ${getCaseById('TC_FR05_13').title}`, async ({
  317 |     page,
  318 |   }) => {
  319 |     const tc = getCaseById('TC_FR05_13');
  320 |     const searchPage = new ProductSearchPage(page);
  321 |     await searchPage.gotoAndWaitForProducts();
  322 | 
  323 |     await expect(searchPage.productPrices).toHaveCount(tc.input.expectedCount ?? 5);
  324 |     const prices = await searchPage.productPrices.allTextContents();
  325 |     const currencyRe = new RegExp(tc.expected.currencyRegex ?? '^[\\d,.]+\\s*₫$');
  326 | 
  327 |     // SRS FR-05 & FR-21: Prices must format with thousands separators and '₫' (never 'VND')
  328 |     for (const rawPrice of prices) {
  329 |       const normalized = normalizeWhitespace(rawPrice);
  330 |       expect(normalized).not.toContain(tc.expected.forbiddenUnit ?? 'VND');
  331 |       expect(normalized).toMatch(currencyRe);
  332 |     }
  333 |   });
  334 | 
  335 |   // Group 12: GUI Single H1 Landmark (TC_FR05_14 — Expected FAIL on SUT: BUG_FR05_06)
  336 |   test(`${getCaseById('TC_FR05_14').id} [${getCaseById('TC_FR05_14').srsRef}]: ${getCaseById('TC_FR05_14').title}`, async ({
  337 |     page,
  338 |   }) => {
  339 |     const tc = getCaseById('TC_FR05_14');
  340 |     const searchPage = new ProductSearchPage(page);
  341 |     await searchPage.gotoAndWaitForProducts();
  342 |     await expect(searchPage.productCards).toHaveCount(5);
  343 | 
  344 |     // SRS FR-05 & FR-21: Each page must have strictly one <h1> heading element
  345 |     await expect(searchPage.allH1Headings).toHaveCount(tc.expected.expectedH1Count ?? 1, {
  346 |       timeout: 3_000,
  347 |     });
  348 |     await expect(searchPage.primaryHeading).toHaveText(
  349 |       tc.expected.expectedH1Text ?? 'Danh sách sản phẩm',
  350 |     );
  351 |   });
  352 | 
  353 |   // Group 13: GUI Loading State Indicator (TC_FR05_15 — Expected FAIL on SUT: BUG_FR05_07)
  354 |   test(`${getCaseById('TC_FR05_15').id} [${getCaseById('TC_FR05_15').srsRef}]: ${getCaseById('TC_FR05_15').title}`, async ({
  355 |     page,
  356 |   }) => {
  357 |     const tc = getCaseById('TC_FR05_15');
  358 |     let releaseRequest!: () => void;
  359 |     const requestGate = new Promise<void>((resolve) => {
  360 |       releaseRequest = resolve;
  361 |     });
  362 | 
  363 |     await page.route('**/api/products*', async (route) => {
  364 |       await requestGate;
  365 |       await route.continue();
  366 |     });
  367 | 
  368 |     try {
  369 |       await page.goto('/', { waitUntil: 'domcontentloaded' });
  370 |       // SRS FR-05: A visible loading state must be displayed while fetching products
  371 |       const loadingIndicator = page
  372 |         .locator('[role="status"], [role="progressbar"], [aria-busy="true"]')
  373 |         .or(page.locator('main').getByText(new RegExp(tc.expected.loadingRegex ?? 'Đang tải|Loading', 'i')));
  374 |       await expect(loadingIndicator.first()).toBeVisible({ timeout: 2_000 });
  375 |     } finally {
  376 |       releaseRequest();
  377 |       await page.unroute('**/api/products*');
  378 |     }
  379 |   });
  380 | 
  381 |   // Group 14 (Added in Stage 4 Review): GUI Cart Badge / Toast Feedback (TC_FR05_16 — Expected FAIL on SUT: BUG_FR05_08)
  382 |   test(`${getCaseById('TC_FR05_16').id} [${getCaseById('TC_FR05_16').srsRef}]: ${getCaseById('TC_FR05_16').title}`, async ({
  383 |     page,
  384 |   }) => {
  385 |     const tc = getCaseById('TC_FR05_16');
  386 |     const searchPage = new ProductSearchPage(page);
  387 |     await searchPage.gotoAndWaitForProducts();
  388 | 
  389 |     await searchPage.clickAddToCart(tc.input.productName ?? 'iPhone 15 Pro Max');
  390 | 
  391 |     // SRS FR-23 & FR-24: Header 'Giỏ hàng' link must display count badge OR a visible toast must confirm addition
  392 |     const badgeInHeader = searchPage.headerCartLink.getByText(
  393 |       new RegExp(tc.expected.expectedCartBadgeRegex ?? '1'),
  394 |     );
  395 |     const toastFeedback = page
  396 |       .locator('[role="status"], [role="alert"]')
  397 |       .or(page.getByText(new RegExp(tc.expected.toastFeedbackRegex ?? 'Đã thêm|thành công', 'i')));
  398 | 
  399 |     await expect(badgeInHeader.or(toastFeedback).first()).toBeVisible({ timeout: 2_500 });
  400 |   });
  401 | });
  402 | 
```