import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const entry = join(process.env.VERIFY_DIR, 'node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(entry).href);
const browser = await chromium.launch({ channel: 'chrome' });
const url = process.env.VERIFY_COURSE_URL;

try {
  const page = await browser.newPage();
  const heading = page.getByRole('heading', { name: 'Web Programming' });
  const task = page.getByText('Build the Express routes', { exact: true });
  const opened = await page.goto(url);
  assert.equal(opened.status(), 200);
  await heading.waitFor();
  await task.waitFor();
  console.log(`Opened ${url} (HTTP ${opened.status()})`);

  const refreshed = await page.reload();
  assert.equal(refreshed.status(), 200);
  await heading.waitFor();
  await task.waitFor();
  console.log(`Reloaded ${page.url()} (HTTP ${refreshed.status()})`);
  console.log('Web Programming and its task Build the Express routes were visible after refresh.');
  await page.getByRole('button', { name: 'Delete course' }).click();
  await page.getByRole('alert').getByText('This course still has tasks').waitFor();
  console.log('The course page displayed the API message: This course still has tasks');
} finally {
  await browser.close();
}
