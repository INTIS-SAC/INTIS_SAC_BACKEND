import { WebDriver } from 'selenium-webdriver';
import { createDriver } from '../driver';
import { LoginPage } from '../pages/LoginPage';

describe('E2E - Bloqueo por intentos fallidos', () => {
  let driver: WebDriver;
  let loginPage: LoginPage;

  beforeAll(async () => {
    driver = await createDriver();
    loginPage = new LoginPage(driver);
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  test('5 intentos fallidos bloquean la cuenta', async () => {
    for (let i = 1; i <= 5; i++) {
      await loginPage.goto();
      await loginPage.login('solicitante@intis.com', 'mala');
      const err = await loginPage.waitForError();
      console.log(`   Intento ${i}/5 -> ${err}`);
      await new Promise((r) => setTimeout(r, 1200));
    }

    await loginPage.goto();
    await loginPage.login('solicitante@intis.com', 'admin123');
    const msg = await loginPage.waitForError();
    expect(msg.toLowerCase()).toMatch(/bloqueada|intenta nuevamente/);
    await loginPage.screenshot('09-cuenta-bloqueada');
    console.log('OK - Bloqueo verificado:', msg);
  });
});