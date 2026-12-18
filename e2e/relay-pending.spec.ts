import { expect, gotoSettings, test } from './fixtures';

const API = 'https://api.feeltuner.com';
const json = { 'content-type': 'application/json' };

test('a relay that holds new accounts for approval shows the waiting line and the portal link', async ({ page }) => {
  await page.route(`${API}/**`, (route) => {
    const request = route.request();
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/v1/accounts') {
      return route.fulfill({ status: 202, headers: json, body: '{"status":"pending"}' });
    }
    return route.fulfill({ status: 200, headers: json, body: '{}' });
  });
  await gotoSettings(page);
  await page.getByTestId('relay-url').fill(API);
  await page.getByTestId('relay-settings').getByRole('switch', { name: 'Connect through a server' }).click();
  await expect(page.getByTestId('relay-status')).toBeVisible();

  const section = page.getByTestId('relay-backup');
  await section.getByRole('switch', { name: 'Back up to the relay' }).click();
  await section.getByTestId('relay-backup-name').fill('misty.pond');
  await section.getByTestId('relay-backup-password').fill('misty-pond-42');
  await section.getByTestId('relay-backup-submit').click();

  await expect(section.getByTestId('relay-backup-message')).toContainText('waits for approval');
  await expect(section.getByTestId('relay-portal-link')).toHaveAttribute('href', 'https://account.feeltuner.com');
  await expect(section.getByTestId('relay-backup-as')).toHaveCount(0);
});
