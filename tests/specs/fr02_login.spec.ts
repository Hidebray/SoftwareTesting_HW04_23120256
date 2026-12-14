import { expect, test, type APIRequestContext } from '@playwright/test';
import rawFr02Data from '../../test-data/fr02_login.json';
import { loginViaApi, registerFreshUser } from '../fixtures/sut-helpers';
import { LoginPage } from '../pages/LoginPage';

interface Fr02TestCase {
  id: string;
  hw02Ref: string;
  category: string;
  executionGroup: string;
  title: string;
  userStrategy: string;
  input: {
    email?: string;
    password?: string;
    wrongPassword?: string;
    targetField?: 'email' | 'password';
    wrongAttemptsBeforeValid?: number;
    wrongAttemptsToTriggerLock?: number;
    waitSecondsAfterLock?: number;
    belowBoundaryPassword?: string;
    belowBoundaryLength?: number;
    onBoundaryPassword?: string;
    onBoundaryLength?: number;
    samplePassword?: string;
  };
  expected: {
    httpStatus?: number;
    urlRegex?: string;
    shouldHaveToken?: boolean;
    headerGreeting?: string;
    shouldShowError?: boolean;
    uiErrorContains?: string;
    apiErrorContains?: string;
    shouldBeLockedAfter?: boolean;
    blockedByClientValidation?: boolean;
    validityFlag?: 'valueMissing' | 'typeMismatch' | 'tooShort';
    expectedValidityState?: boolean;
    expectedInputType?: string;
    wrongAttemptHttpStatus?: number;
    finalValidLoginHttpStatus?: number;
    lockedHttpStatus?: number;
    lockedHttpStatusBeforeWait?: number;
    unlockedHttpStatusAfterWait?: number;
    expectedMinLengthAttribute?: string;
    belowBoundaryTooShort?: boolean;
    onBoundaryTooShort?: boolean;
    expectedPasswordInputType?: string;
    expectedHeading?: string;
    expectedEmailLabel?: string;
    expectedPasswordLabel?: string;
    expectedSubmitButtonText?: string;
    errorMustBeAboveSubmitButton?: boolean;
  };
}

interface Fr02Dataset {
  featureId: string;
  featureName: string;
  route: string;
  testCases: Fr02TestCase[];
}

const fr02Data = rawFr02Data as unknown as Fr02Dataset;

function getCaseById(id: string): Fr02TestCase {
  const found = fr02Data.testCases.find((tc) => tc.id === id);
  if (!found) {
    throw new Error(`Test case ${id} not found in test-data/fr02_login.json`);
  }
  return found;
}

/**
 * Deterministically drives an isolated test user into a confirmed HTTP 403
 * locked state via POST /api/login, polling until SQLite commits the non-awaited
 * `db.run` UPDATE in eshop-sut/backend/server.js.
 */
async function ensureAccountLockedViaApi(
  request: APIRequestContext,
  email: string,
  wrongPassword: string,
  attemptsToLock: number,
): Promise<void> {
  let confirmedLocked = false;
  for (let i = 0; i < attemptsToLock; i++) {
    const res = await loginViaApi(request, email, wrongPassword);
    if (res.status === 403) {
      confirmedLocked = true;
      break;
    }
  }

  if (!confirmedLocked) {
    await expect
      .poll(async () => (await loginViaApi(request, email, wrongPassword)).status, {
        message: `Account ${email} must reach confirmed HTTP 403 locked state before UI test`,
        timeout: 5_000,
        intervals: [150, 250, 500],
      })
      .toBe(403);
  }
}

test.describe('FR-02: Login and Account Lockout', () => {
  // Group 1 (DDT): Credential authentication flows (TC_FR02_01, TC_FR02_02, TC_FR02_03)
  for (const tc of fr02Data.testCases.filter((c) => c.executionGroup === 'credential_auth')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page, request, browserName }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      let email = tc.input.email ?? '';
      let password = tc.input.password ?? '';
      let freshUser: { email: string; password: string } | null = null;

      if (tc.userStrategy === 'fresh_api_user') {
        freshUser = await registerFreshUser(request, {
          prefix: tc.id.toLowerCase(),
          browserName,
        });
        email = freshUser.email;
        password = tc.input.wrongPassword ?? '';
      }

      const response = await loginPage.submitAndWaitForLoginResponse(email, password);
      expect(response.status()).toBe(tc.expected.httpStatus);

      if (tc.expected.urlRegex) {
        await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex));
      }

      const token = await page.evaluate(() => window.localStorage.getItem('token'));
      if (tc.expected.shouldHaveToken) {
        expect(token).toBeTruthy();
        if (tc.expected.headerGreeting) {
          await expect(loginPage.header).toContainText(tc.expected.headerGreeting);
        }
        // Scoped login error banner must not appear after successful login redirect
        await expect(loginPage.errorBanner).toHaveCount(0);
      } else {
        expect(token).toBeNull();
        if (tc.expected.shouldShowError) {
          await expect(loginPage.errorBanner).toBeVisible();
          if (tc.expected.uiErrorContains) {
            await expect(loginPage.errorBanner).toContainText(tc.expected.uiErrorContains);
          }
        }
        const body = (await response.json()) as { error?: string };
        if (tc.expected.apiErrorContains) {
          expect(body.error ?? '').toContain(tc.expected.apiErrorContains);
        }
      }

      if (tc.expected.shouldBeLockedAfter === false && freshUser) {
        const followUp = await loginViaApi(request, freshUser.email, freshUser.password);
        expect(followUp.status).toBe(200);
      }
    });
  }

  // Group 2 (DDT): HTML5 required constraint validation (TC_FR02_04, TC_FR02_05)
  for (const tc of fr02Data.testCases.filter((c) => c.executionGroup === 'html5_required')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      const loginRequests: string[] = [];
      const onRequest = (req: { url: () => string; method: () => string }) => {
        if (req.url().includes('/api/login') && req.method() === 'POST') {
          loginRequests.push(req.url());
        }
      };
      page.on('request', onRequest);

      try {
        await loginPage.fillCredentials(tc.input.email ?? '', tc.input.password ?? '');
        await loginPage.clickSubmit();

        const targetField = tc.input.targetField ?? 'email';
        const validity = await loginPage.getInputValidity(targetField);
        expect(validity.valid).toBe(false);
        expect(validity.valueMissing).toBe(tc.expected.expectedValidityState);

        const isFormValid = await loginPage.form.evaluate((el) =>
          (el as HTMLFormElement).checkValidity(),
        );
        expect(isFormValid).toBe(false);
        expect(loginRequests).toHaveLength(0);

        await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/login$'));
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeNull();
      } finally {
        page.off('request', onRequest);
      }
    });
  }

  // Group 3 (DDT): HTML5 email format validation (TC_FR02_06, TC_FR02_07)
  for (const tc of fr02Data.testCases.filter((c) => c.executionGroup === 'html5_email_format')) {
    test(`${tc.id} [${tc.hw02Ref}]: ${tc.title}`, async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      const loginRequests: string[] = [];
      const onRequest = (req: { url: () => string; method: () => string }) => {
        if (req.url().includes('/api/login') && req.method() === 'POST') {
          loginRequests.push(req.url());
        }
      };
      page.on('request', onRequest);

      try {
        await loginPage.fillCredentials(tc.input.email ?? '', tc.input.password ?? '');

        // Use soft assertions so all SRS email-format contract violations are reported together
        await expect
          .soft(loginPage.emailInput, 'SRS FR-02/FR-22 requires email input to have type="email"')
          .toHaveAttribute('type', tc.expected.expectedInputType ?? 'email');

        const validity = await loginPage.getInputValidity('email');
        expect
          .soft(validity.typeMismatch, 'HTML5 typeMismatch must be true for malformed email')
          .toBe(tc.expected.expectedValidityState);
        expect
          .soft(validity.valid, 'Malformed email must fail HTML5 constraint validation')
          .toBe(false);

        const maybeResponse = page
          .waitForResponse(
            (res) => res.url().includes('/api/login') && res.request().method() === 'POST',
            { timeout: 1_500 },
          )
          .catch(() => null);
        await loginPage.clickSubmit();
        await maybeResponse;

        expect
          .soft(
            loginRequests,
            'Client-side HTML5 email validation must block POST /api/login submission',
          )
          .toHaveLength(0);
      } finally {
        page.off('request', onRequest);
      }
    });
  }

  // TC_FR02_08: BVA N=2 (2 wrong attempts must NOT lock the account)
  test(`TC_FR02_08 [${getCaseById('TC_FR02_08').hw02Ref}]: ${getCaseById('TC_FR02_08').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR02_08');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr02_08',
      browserName,
    });

    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const wrongAttempts = tc.input.wrongAttemptsBeforeValid ?? 2;
    for (let i = 0; i < wrongAttempts; i++) {
      const wrongResp = await loginPage.submitAndWaitForLoginResponse(
        freshUser.email,
        tc.input.wrongPassword ?? 'WrongPass999!',
      );
      expect(wrongResp.status()).toBe(tc.expected.wrongAttemptHttpStatus);
      await expect(loginPage.errorBanner).toBeVisible();
    }

    const validResp = await loginPage.submitAndWaitForLoginResponse(
      freshUser.email,
      freshUser.password,
    );
    expect(
      validResp.status(),
      'SRS FR-02: Account must NOT lock after only 2 failed attempts (N=2 < 3)',
    ).toBe(tc.expected.finalValidLoginHttpStatus);
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/$'));
    const token = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(token).toBeTruthy();
  });

  // TC_FR02_09: BVA N>=3 (Locked account rejects valid password with HTTP 403)
  test(`TC_FR02_09 [${getCaseById('TC_FR02_09').hw02Ref}]: ${getCaseById('TC_FR02_09').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    const tc = getCaseById('TC_FR02_09');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr02_09',
      browserName,
    });

    await ensureAccountLockedViaApi(
      request,
      freshUser.email,
      tc.input.wrongPassword ?? 'WrongPass999!',
      tc.input.wrongAttemptsToTriggerLock ?? 3,
    );

    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const lockedResp = await loginPage.submitAndWaitForLoginResponse(
      freshUser.email,
      freshUser.password,
    );
    expect(lockedResp.status()).toBe(tc.expected.lockedHttpStatus);

    const body = (await lockedResp.json()) as { error?: string };
    expect(body.error ?? '').toContain(tc.expected.apiErrorContains ?? 'khóa');
    await expect(loginPage.errorBanner).toBeVisible();
    if (tc.expected.uiErrorContains) {
      await expect(loginPage.errorBanner).toContainText(tc.expected.uiErrorContains);
    }
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/login$'));

    const token = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(token).toBeNull();
  });

  // TC_FR02_10: BVA T=31s (Account unlocks automatically after 30s SRS window)
  test(`TC_FR02_10 [${getCaseById('TC_FR02_10').hw02Ref}]: ${getCaseById('TC_FR02_10').title}`, async ({
    page,
    request,
    browserName,
  }) => {
    test.setTimeout(90_000);
    const tc = getCaseById('TC_FR02_10');
    const freshUser = await registerFreshUser(request, {
      prefix: 'tc_fr02_10',
      browserName,
    });

    await ensureAccountLockedViaApi(
      request,
      freshUser.email,
      tc.input.wrongPassword ?? 'WrongPass999!',
      tc.input.wrongAttemptsToTriggerLock ?? 3,
    );

    const beforeWait = await loginViaApi(request, freshUser.email, freshUser.password);
    expect(beforeWait.status).toBe(tc.expected.lockedHttpStatusBeforeWait);

    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // @justified-wait: SRS FR-02 specifies a 30s demo lockout cooldown; waiting 31s verifies unlock boundary
    await page.waitForTimeout((tc.input.waitSecondsAfterLock ?? 31) * 1000);

    const afterWaitResp = await loginPage.submitAndWaitForLoginResponse(
      freshUser.email,
      freshUser.password,
    );
    expect(
      afterWaitResp.status(),
      'SRS FR-02: Account must unlock automatically after 30s cooldown (waited 31s)',
    ).toBe(tc.expected.unlockedHttpStatusAfterWait);
    await expect(page).toHaveURL(new RegExp(tc.expected.urlRegex ?? '/$'));

    const token = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(token).toBeTruthy();
  });

  // TC_FR02_11: BVA L=7 vs L=8 (Password minimum length validation)
  test(`TC_FR02_11 [${getCaseById('TC_FR02_11').hw02Ref}]: ${getCaseById('TC_FR02_11').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR02_11');
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Use real keystroke input (pressSequentially) so HTML5 validity.tooShort evaluates accurately across browsers
    await loginPage.passwordInput.pressSequentially(tc.input.belowBoundaryPassword ?? 'Pass12!');
    await expect
      .soft(loginPage.passwordInput, 'SRS requires minimum password length of 8 characters')
      .toHaveAttribute('minlength', tc.expected.expectedMinLengthAttribute ?? '8');

    const belowValidity = await loginPage.getInputValidity('password');
    expect
      .soft(belowValidity.tooShort, '7-character password must trigger HTML5 validity.tooShort')
      .toBe(tc.expected.belowBoundaryTooShort);
    expect
      .soft(belowValidity.valid, '7-character password must fail HTML5 validity check')
      .toBe(false);

    await loginPage.passwordInput.clear();
    await loginPage.passwordInput.pressSequentially(tc.input.onBoundaryPassword ?? 'Pass123!');
    const onValidity = await loginPage.getInputValidity('password');
    expect(onValidity.tooShort).toBe(tc.expected.onBoundaryTooShort);
    expect(onValidity.valid).toBe(true);
  });

  // TC_FR02_12: GUI / Security — Password input masking
  test(`TC_FR02_12 [${getCaseById('TC_FR02_12').hw02Ref}]: ${getCaseById('TC_FR02_12').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR02_12');
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.passwordInput.fill(tc.input.samplePassword ?? 'MySecretPassword123!');
    await expect(loginPage.passwordInput).toHaveAttribute(
      'type',
      tc.expected.expectedPasswordInputType ?? 'password',
    );
  });

  // TC_FR02_13: GUI — Vietnamese heading, email label, password label, and submit button text
  test(`TC_FR02_13 [${getCaseById('TC_FR02_13').hw02Ref}]: ${getCaseById('TC_FR02_13').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR02_13');
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect.soft(loginPage.heading).toHaveText(tc.expected.expectedHeading ?? 'Đăng nhập');
    await expect.soft(loginPage.emailLabel).toContainText(tc.expected.expectedEmailLabel ?? 'Email');
    await expect
      .soft(loginPage.passwordLabel)
      .toContainText(tc.expected.expectedPasswordLabel ?? 'Mật khẩu');
    await expect
      .soft(loginPage.submitButton)
      .toHaveText(tc.expected.expectedSubmitButtonText ?? 'Đăng nhập');
  });

  // TC_FR02_14: GUI Layout — Error notification positioned strictly above submit button with no overlap
  test(`TC_FR02_14 [${getCaseById('TC_FR02_14').hw02Ref}]: ${getCaseById('TC_FR02_14').title}`, async ({
    page,
  }) => {
    const tc = getCaseById('TC_FR02_14');
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    const response = await loginPage.submitAndWaitForLoginResponse(
      tc.input.email ?? 'unknown-layout@eshop.com',
      tc.input.password ?? 'WrongPass999!',
    );
    expect(response.status()).toBe(tc.expected.httpStatus);
    await expect(loginPage.errorBanner).toBeVisible();
    if (tc.expected.uiErrorContains) {
      await expect(loginPage.errorBanner).toContainText(tc.expected.uiErrorContains);
    }

    const errorBox = await loginPage.errorBanner.boundingBox();
    const submitBox = await loginPage.submitButton.boundingBox();
    expect(errorBox).not.toBeNull();
    expect(submitBox).not.toBeNull();
    expect(errorBox!.y).toBeLessThan(submitBox!.y);
    expect(errorBox!.y + errorBox!.height).toBeLessThanOrEqual(submitBox!.y);
  });
});
