const { chromium } = require(process.env.PLAYWRIGHT_DRIVER);
const path = require('path');
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_PATH});
  const page = await browser.newPage();
  await page.goto('file:///' + path.resolve('tests/api-client.html').replace(/\\/g,'/'));
  await page.waitForFunction(() => document.title === 'PASS' || document.title === 'FAIL');
  const result = await page.locator('#result').textContent();
  console.log(result);
  await browser.close();
  if (!result.startsWith('PASS')) process.exitCode=1;
})().catch(error => { console.error(error.message); process.exitCode=1; });
