import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});

try {
  const base = process.env.TEST_BASE_URL || "http://127.0.0.1:5175";
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  await page.route("**/staff-api/v1/session", (route) => route.fulfill({
    json: { data: { user: null, csrfToken: "fictional-test-token", serverTime: new Date().toISOString() } },
  }));
  await page.goto(`${base}/sales/`);
  const signIn = page.getByRole("button", { name: "Sign In", exact: true });
  await signIn.waitFor();
  const palette = await signIn.evaluate((button) => {
    const styles = getComputedStyle(button);
    return [styles.backgroundColor, styles.color, getComputedStyle(document.body).backgroundColor];
  });
  assert.deepEqual(palette, ["rgb(41, 143, 206)", "rgb(23, 26, 31)", "rgb(246, 248, 250)"]);
  await page.unroute("**/staff-api/v1/session");

  await page.goto(`${base}/sales/?preview=1&role=sales`);
  const navigation = page.getByRole("navigation", { name: "Workspace", exact: true });
  await navigation.waitFor();
  const lastButton = navigation.getByRole("button", { name: "Overview", exact: true });
  const navigationBounds = await navigation.boundingBox();
  const initialBounds = await lastButton.boundingBox();
  const startingPath = new URL(page.url()).pathname;
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320,
    "The mobile header and navigation must fit the viewport");
  assert.ok(initialBounds.x + initialBounds.width > navigationBounds.x + navigationBounds.width,
    "The navigation should keep tap targets wide enough to require a swipe on a narrow viewport");

  const cdp = await page.context().newCDPSession(page);
  const gestureY = Math.round(navigationBounds.y + navigationBounds.height / 2);
  const startX = Math.round(navigationBounds.x + navigationBounds.width - 25);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: startX, y: gestureY }] });
  for (const distance of [30, 65, 105, 145, 190]) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: startX - distance, y: gestureY }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForFunction(() => {
    const button = document.querySelector('[data-testid="mobile-nav-overview"]');
    const navigation = document.querySelector('[data-testid="mobile-bottom-nav"]');
    return button.getBoundingClientRect().right <= navigation.getBoundingClientRect().right;
  });
  assert.equal(new URL(page.url()).pathname, startingPath, "A swipe must not activate a tab");
  await lastButton.tap();
  await page.getByRole("heading", { level: 1, name: "Overview", exact: true }).waitFor();
  assert.equal(await lastButton.getAttribute("aria-current"), "page");

  await page.goto(`${base}/dashboard/?preview=1&role=ceo`);
  await page.getByTestId("staff-language-toggle").click();
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  const firstRtlButton = page.getByTestId("mobile-nav-leads");
  const lastRtlButton = page.getByTestId("mobile-nav-overview");
  await firstRtlButton.focus();
  await lastRtlButton.focus();
  await page.keyboard.press("Enter");
  assert.equal(await lastRtlButton.getAttribute("aria-current"), "page");
  const rtlNavigation = await page.getByTestId("mobile-bottom-nav").boundingBox();
  const rtlButton = await lastRtlButton.boundingBox();
  assert.ok(rtlButton.x >= rtlNavigation.x - 1, "Keyboard focus keeps the RTL tab visible");
} finally {
  await browser.close();
}
