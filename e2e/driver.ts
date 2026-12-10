import { Builder, WebDriver } from 'selenium-webdriver';
import * as chrome from 'selenium-webdriver/chrome';
import * as fs from 'fs';
import * as path from 'path';

export const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';
export const API_URL = process.env.API_URL || 'http://localhost:3000/api';

export const SCREENSHOTS_DIR = path.resolve(
  process.cwd(),
  'e2e',
  'screenshots',
);

export async function createDriver(): Promise<WebDriver> {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  }

  const options = new chrome.Options();
  options.addArguments('--no-sandbox');
  options.addArguments('--disable-dev-shm-usage');
  options.addArguments('--window-size=1366,768');
  options.addArguments('--lang=es-PE');
  // options.addArguments('--headless=new');

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({
    implicit: 5000,
    pageLoad: 30000,
    script: 30000,
  });

  return driver;
}

export async function takeScreenshot(
  driver: WebDriver,
  name: string,
): Promise<void> {
  const filePath = path.join(SCREENSHOTS_DIR, `${name}-${Date.now()}.png`);
  const image = await driver.takeScreenshot();
  fs.writeFileSync(filePath, image, 'base64');
  console.log(`Screenshot guardado: ${filePath}`);
}