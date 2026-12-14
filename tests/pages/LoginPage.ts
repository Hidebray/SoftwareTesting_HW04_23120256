import type { Locator, Page, Response } from '@playwright/test';

export interface InputValiditySnapshot {
  valid: boolean;
  valueMissing: boolean;
  typeMismatch: boolean;
  tooShort: boolean;
  validationMessage: string;
}

/**
 * Page Object Model for FR-02: Login & Account Lockout (/login).
 *
 * Locators are scoped structurally inside `main` / `main form` so functional
 * tests stay resilient even when the SUT exhibits known UI defects
 * (e.g., heading "Đăng Ký", label "Username" without htmlFor, both inputs
 * rendered with type="text", and submit button captioned "Sign In").
 *
 * Business & UI-contract assertions remain explicitly in `.spec.ts`.
 */
export class LoginPage {
  readonly page: Page;
  readonly card: Locator;
  readonly form: Locator;
  readonly heading: Locator;
  readonly emailLabel: Locator;
  readonly emailInput: Locator;
  readonly passwordLabel: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly forgotPasswordLink: Locator;
  readonly registerLink: Locator;
  readonly errorBanner: Locator;
  readonly header: Locator;

  constructor(page: Page) {
    this.page = page;
    // Scope strictly to the login card containing a direct <form> child so
    // post-login redirects to `/` (Home) never collide with Home layout divs.
    this.card = page.locator('main > div:has(> form)');
    this.form = this.card.locator(':scope > form');
    this.heading = this.card.locator(':scope > h2');
    this.emailLabel = this.form.locator(':scope > div').nth(0).locator('label');
    this.emailInput = this.form.locator('input').nth(0);
    this.passwordLabel = this.form.locator(':scope > div').nth(1).locator('label');
    this.passwordInput = this.form.locator('input').nth(1);
    this.submitButton = this.form.locator('button[type="submit"]');
    this.forgotPasswordLink = this.form.locator('a[href="/forgot-password"]');
    this.registerLink = this.form.locator('a[href="/register"]');
    // Narrow error banner strictly to alert / red error banner inside the login card.
    this.errorBanner = this.card.locator('[role="alert"], .bg-red-100.text-red-700');
    this.header = page.locator('header');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
    await this.form.waitFor({ state: 'visible' });
  }

  async fillCredentials(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  async clickSubmit(): Promise<void> {
    await this.submitButton.click();
  }

  /**
   * Submits credentials and deterministically captures the POST /api/login
   * response using Promise.all to avoid race conditions across engines.
   */
  async submitAndWaitForLoginResponse(email: string, password: string): Promise<Response> {
    await this.fillCredentials(email, password);
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/api/login') && res.request().method() === 'POST',
      ),
      this.submitButton.click(),
    ]);
    return response;
  }

  async getStoredToken(): Promise<string | null> {
    return this.page.evaluate(() => window.localStorage.getItem('token'));
  }

  async getInputValidity(field: 'email' | 'password'): Promise<InputValiditySnapshot> {
    const target = field === 'email' ? this.emailInput : this.passwordInput;
    return target.evaluate((el) => {
      const input = el as HTMLInputElement;
      return {
        valid: input.validity.valid,
        valueMissing: input.validity.valueMissing,
        typeMismatch: input.validity.typeMismatch,
        tooShort: input.validity.tooShort,
        validationMessage: input.validationMessage,
      };
    });
  }
}
