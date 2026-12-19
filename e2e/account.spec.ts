import { expect, gotoMe, test } from './fixtures';

const API = 'https://api.feeltuner.com';

test('account and security: the portal sends a new account back, the card signs in with it and signs out', async ({ page }) => {
  const asked: string[] = [];
  await page.route(`${API}/**`, (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    asked.push(path);
    if (path === '/v1/plans') return route.fulfill({ json: { plans: [{ code: 'monthly', months: 1, priceCents: 150, currency: 'EUR' }] } });
    if (path.endsWith('/salt')) return route.fulfill({ json: { kdfSalt: 'AAAAAAAAAAAAAAAAAAAAAA', kdf: { name: 'PBKDF2-SHA256', rounds: 600000 } } });
    if (path === '/v1/sessions') return route.fulfill({ status: 201, json: { token: 'misty-token', expiresAt: Date.now() + 3_600_000 } });
    if (path === '/v1/backup' && request.method() === 'GET') return route.fulfill({ status: 404, json: { error: 'not_found' } });
    return route.fulfill({ status: 204 });
  });
  // The portal puts its query before the app's place, as docs/server-api.md asks.
  await page.route('https://account.feeltuner.com/**', (route) => {
    const back = new URL(new URL(route.request().url()).searchParams.get('return') ?? '');
    back.search = 'registered=mira';
    return route.fulfill({ status: 302, headers: { location: back.href } });
  });

  await gotoMe(page);
  const card = page.getByTestId('me-account');
  // Local mode asks the relay nothing, not even the price.
  await expect(card.getByTestId('pin-status')).toBeVisible();
  expect(asked).toEqual([]);
  await card.getByTestId('account-registered').click();
  await expect(card.getByTestId('account-price')).toHaveText('Price: €1.50 a month');
  await card.getByTestId('account-register').click();

  await expect(page).toHaveURL(/#\/me$/);
  await expect(card.getByTestId('account-panel')).toContainText('Sign-up complete');
  await expect(card.getByTestId('account-login')).toHaveValue('mira');
  await card.getByTestId('account-password').fill('misty-pond-42');
  await card.getByTestId('account-signin').click();
  await expect(card.getByTestId('account-name')).toContainText('mira', { timeout: 15_000 });

  await card.getByTestId('account-signout').click();
  await card.getByTestId('account-signout-yes').click();
  await expect(card.getByTestId('account-name')).toHaveCount(0);
  await expect(card.getByTestId('account-mode').getByRole('button', { name: 'Local mode' })).toHaveAttribute('aria-pressed', 'true');
});
