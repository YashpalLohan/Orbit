import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1280, 1536]) {
  test(`marketing homepage fits a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Work Together\. Stay Aligned\. Ship Faster\./ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    if (width < 1024) {
      await page.waitForLoadState('networkidle');
      const menuToggle = page.getByRole('button', { name: 'Open navigation menu' });
      await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
      await menuToggle.click();
      await expect(page.getByRole('button', { name: 'Close navigation menu' })).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    } else {
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    }
  });
}

test('public pages and sample MDX articles render', async ({ page }) => {
  const pages = [
    ['/', /Work Together/],
    ['/features', /The right tools/],
    ['/pricing', /clear plan/],
    ['/about', /make room for/],
    ['/blog', /better workday/],
    ['/login', /Welcome back/],
    ['/signup', /find your flow/],
    ['/blog/a-sustainable-week', /sustainable way to plan/],
    ['/blog/async-updates-that-help', /Writing async updates/],
    ['/blog/celebrate-small-wins', /small wins deserve/],
  ] as const;
  for (const [path, heading] of pages) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    await expect(page).toHaveTitle(/ORBIT/);
  }
  const favicon = await page.request.get('/icon.svg');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('image/svg+xml');
});

test('dark theme keeps featured pricing and primary buttons readable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/pricing');
  const initiallyDark = await page.locator('html').evaluate((node) => node.classList.contains('dark'));
  if (!initiallyDark) await page.getByRole('button', { name: 'Switch to dark mode' }).first().click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  const featuredPlan = page.getByTestId('featured-plan');
  await expect(featuredPlan).toHaveCSS('background-color', 'rgb(41, 38, 31)');
  await expect(featuredPlan).toHaveCSS('color', 'rgb(248, 245, 238)');
  const primaryButton = featuredPlan.getByRole('button', { name: /Try Pro free/ });
  await expect(primaryButton).toHaveCSS('background-color', 'rgb(164, 214, 31)');
  await expect(primaryButton).toHaveCSS('color', 'rgb(38, 53, 6)');
  await expect(page.getByRole('button', { name: 'My Account' })).toHaveCSS('background-color', 'rgb(164, 214, 31)');
  await expect(page.getByTestId('marketing-cta-panel')).toHaveCSS('background-color', 'rgb(30, 28, 23)');
  await page.goto('/signup');
  await expect(page.locator('html')).toHaveClass(/dark/);
  const authPromo = page.getByTestId('auth-promo-panel');
  await expect(authPromo).toHaveCSS('background-color', 'rgb(30, 28, 23)');
  await expect(authPromo).toHaveCSS('color', 'rgb(248, 245, 238)');
  await page.goto('/login');
  const authLogin = page.getByTestId('auth-login-panel');
  await expect(authLogin).toHaveCSS('background-color', 'rgb(30, 28, 23)');
  await expect(authLogin).toHaveCSS('color', 'rgb(248, 245, 238)');
});
