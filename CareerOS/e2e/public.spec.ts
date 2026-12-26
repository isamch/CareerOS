import { expect, test } from '@playwright/test';

test.describe('public pages', () => {
  test('renders the landing page with links to auth pages', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/CareerOS/);
    await expect(
      page.getByRole('heading', { name: /land your next role/i })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /start tracking for free/i })
    ).toHaveAttribute('href', '/register');
    await expect(page.getByRole('link', { name: /sign in/i }).first()).toHaveAttribute(
      'href',
      '/login'
    );
  });

  test('navigates from the landing page to register', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /start tracking for free/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByRole('heading', { name: /create an account/i })).toBeVisible();
  });

  test('redirects protected pages to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
  });
});
