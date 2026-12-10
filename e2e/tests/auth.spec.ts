import { WebDriver } from 'selenium-webdriver';
import { createDriver } from '../driver';
import { LoginPage } from '../pages/LoginPage';

describe('E2E - Autenticacion INTIS Vault', () => {
  let driver: WebDriver;
  let loginPage: LoginPage;

  beforeAll(async () => {
    driver = await createDriver();
    loginPage = new LoginPage(driver);
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  beforeEach(async () => {
    await driver.get('http://localhost:4200/login');
    await driver.executeScript(
      'window.localStorage.clear(); window.sessionStorage.clear();',
    );
    await new Promise((r) => setTimeout(r, 800));
  });

  test('1. La pagina de login carga correctamente', async () => {
    await loginPage.goto();
    const url = await loginPage.currentUrl();
    expect(url).toContain('/login');
    await loginPage.screenshot('01-login-carga');
    console.log('OK - Login cargado:', url);
  });

  test('2. Login falla con contrasena incorrecta', async () => {
    await loginPage.goto();
    await loginPage.login('admin@intis.com', 'incorrecto123');
    const msg = await loginPage.waitForError();
    expect(msg.length).toBeGreaterThan(0);
    await loginPage.screenshot('02-login-fallido');
    console.log('OK - Error mostrado:', msg);
  });

  test('3. Login exitoso como Administrador va a /users', async () => {
    await loginPage.goto();
    await loginPage.login('admin@intis.com', 'admin123');
    await loginPage.waitForDashboard();
    const url = await loginPage.currentUrl();
    expect(url).toContain('/users');
    await loginPage.screenshot('03-login-admin');
    console.log('OK - Admin redirigido a:', url);
  });

  test('4. Login exitoso como Tecnico va a /resources', async () => {
    await loginPage.goto();
    await loginPage.login('tecnico@intis.com', 'admin123');
    await loginPage.waitForDashboard();
    const url = await loginPage.currentUrl();
    expect(url).toContain('/resources');
    await loginPage.screenshot('04-login-tecnico');
    console.log('OK - Tecnico redirigido a:', url);
  });

  test('5. Login exitoso como Auditor va a /resources', async () => {
    await loginPage.goto();
    await loginPage.login('auditor@intis.com', 'admin123');
    await loginPage.waitForDashboard();
    const url = await loginPage.currentUrl();
    expect(url).toContain('/resources');
    await loginPage.screenshot('05-login-auditor');
    console.log('OK - Auditor redirigido a:', url);
  });

  test('6. Email invalido no envia el formulario', async () => {
    await loginPage.goto();
    await loginPage.fillEmail('sin-arroba');
    await loginPage.fillPassword('admin123');
    await loginPage.clickLogin();
    await new Promise((r) => setTimeout(r, 1500));
    const url = await loginPage.currentUrl();
    expect(url).toContain('/login');
    await loginPage.screenshot('06-email-invalido');
    console.log('OK - Email invalido bloqueado por el frontend');
  });

  test('7. Contrasena corta no envia el formulario', async () => {
    await loginPage.goto();
    await loginPage.fillEmail('admin@intis.com');
    await loginPage.fillPassword('123');
    await loginPage.clickLogin();
    await new Promise((r) => setTimeout(r, 1500));
    const url = await loginPage.currentUrl();
    expect(url).toContain('/login');
    await loginPage.screenshot('07-pass-corta');
    console.log('OK - Contrasena corta bloqueada por el frontend');
  });

  test('8. Login responde en menos de 5 segundos', async () => {
    await loginPage.goto();
    const start = Date.now();
    await loginPage.login('admin@intis.com', 'admin123');
    await loginPage.waitForDashboard();
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(5000);
    await loginPage.screenshot('08-performance');
    console.log(`OK - Login en ${elapsed}ms (<5000ms)`);
  });
});