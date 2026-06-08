import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object for the Admin login panel at /admin
 */
export class AdminLoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.locator('#username');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.locator('#doLogin');
    this.errorMessage = page.locator('.alert');
  }

  async goto() {
    await this.page.goto('/admin');
    await expect(this.loginButton).toBeVisible();
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async loginAsAdmin() {
    await this.login('admin', 'password');
    // Wait for redirect to admin panel
    await this.page.waitForURL('**/admin/**', { timeout: 10_000 });
  }
}
