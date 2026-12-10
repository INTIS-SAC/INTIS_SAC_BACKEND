import { By, until, WebDriver } from 'selenium-webdriver';
import { BASE_URL, takeScreenshot } from '../driver';

export class LoginPage {
  constructor(private driver: WebDriver) {}

  // Selectores robustos para Angular con ngModel
  private emailInput = By.css(
    'input[type="email"], input[name="email"], input#email, input[placeholder*="orreo" i], input[placeholder*="mail" i]',
  );

  private passwordInput = By.css(
    'input[type="password"], input[name="password"], input#password, input#pass, input[placeholder*="ontrase" i]',
  );

  private loginButton = By.css(
    'button[type="submit"], button.btn-primary, button:not([disabled])',
  );

  private errorBox = By.css(
    '.error, .error-toast, .bg-red-100, .bg-red-500, .text-red-600, .text-red-500, [class*="error" i]',
  );

  // Navegacion
  async goto(): Promise<void> {
    await this.driver.get(`${BASE_URL}/login`);
    await this.driver.wait(until.elementLocated(this.emailInput), 15000);
  }

  // Acciones
  async fillEmail(email: string): Promise<void> {
    const el = await this.driver.findElement(this.emailInput);
    await el.clear();
    await el.sendKeys(email);
  }

  async fillPassword(password: string): Promise<void> {
    const el = await this.driver.findElement(this.passwordInput);
    await el.clear();
    await el.sendKeys(password);
  }

  async clickLogin(): Promise<void> {
    const btn = await this.driver.findElement(this.loginButton);
    await btn.click();
  }

  async login(email: string, password: string): Promise<void> {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickLogin();
  }

  // Esperas
  async waitForDashboard(timeoutMs = 20000): Promise<void> {
    await this.driver.wait(async () => {
      const url = await this.driver.getCurrentUrl();
      return url.includes('/users') || url.includes('/resources');
    }, timeoutMs);
  }

  async waitForError(timeoutMs = 10000): Promise<string> {
    const el = await this.driver.wait(
      until.elementLocated(this.errorBox),
      timeoutMs,
    );
    return el.getText();
  }

  // Estado
  async currentUrl(): Promise<string> {
    return this.driver.getCurrentUrl();
  }

  async screenshot(name: string): Promise<void> {
    await takeScreenshot(this.driver, name);
  }
}