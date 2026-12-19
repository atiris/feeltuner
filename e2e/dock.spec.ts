import { expect, test } from './fixtures';

test('a held finger shows a bead tip, the lift opens nothing and the tip goes a moment later', async ({ page }) => {
  await page.goto('/');
  const journal = page.locator('[data-bead="journal"]');
  const tip = page.locator('[data-role="dock-tip"]');
  const at = (await journal.boundingBox())!;
  const touch = { pointerType: 'touch', isPrimary: true, button: 0, clientX: at.x + at.width / 2, clientY: at.y + at.height / 2, bubbles: true };
  await journal.dispatchEvent('pointerdown', touch);
  await expect(tip).toHaveText('My journal');
  await journal.dispatchEvent('pointerup', touch);
  await journal.dispatchEvent('click', touch);
  await expect(journal).toHaveAttribute('aria-pressed', 'false');
  await expect(tip).toBeVisible();
  await expect(tip).toHaveCount(0, { timeout: 3000 });

  // A finger that moves away takes the tip with it; a short tap still opens the journal.
  await journal.dispatchEvent('pointerdown', touch);
  await expect(tip).toBeVisible();
  await journal.dispatchEvent('pointermove', { ...touch, clientX: touch.clientX + 40 });
  await expect(tip).toHaveCount(0);
  await journal.click();
  await expect(journal).toHaveAttribute('aria-pressed', 'true');
});

test('Misty stays centred during pointer movement and the menu opens the grouped drawer', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  const misty = page.getByRole('button', { name: 'Misty' });
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  const { width } = page.viewportSize()!;
  const at = (await misty.boundingBox())!;
  expect(Math.abs(at.x + at.width / 2 - width / 2)).toBeLessThan(2);
  expect((await menu.boundingBox())!.x).toBeGreaterThan(width / 2);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  // The drop opens the drawer with its groups; a tap on the scrim closes it.
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  for (const group of ['Record', 'My overview', 'Help me', 'Settings', 'Study and about']) {
    await expect(drawer.getByRole('heading', { name: group })).toBeAttached();
  }
  await page.mouse.click(10, 400);
  await expect(drawer).toHaveCount(0);

  // Keyboard: Enter opens with the focus inside, Tab stays inside, Escape hands the focus back.
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(drawer.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(menu).toBeFocused();

  // Choosing an item opens its view: Patterns, then Settings.
  await menu.click();
  await drawer.getByRole('link', { name: 'Patterns' }).click();
  await expect(page).toHaveURL(/#\/journal\/stats$/);
  await expect(drawer).toHaveCount(0);
  await menu.click();
  await drawer.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveURL(/#\/settings$/);

  // A tap on Misty builds the quick menu without moving him; a pill opens the composer; Escape closes it.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const before = await misty.boundingBox();
  await misty.click();
  const quick = page.getByTestId('misty-menu');
  await expect(quick.getByRole('button')).toContainText(['Feelings', 'Body', 'People', 'My day']);
  expect(await misty.boundingBox()).toEqual(before);
  await quick.getByRole('button', { name: 'Feelings' }).click();
  await expect(page.getByRole('dialog', { name: 'New entry' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);

  // The games bead builds its own bead menu; its one game opens the conversation cards.
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Games', exact: true }).click();
  const games = page.getByTestId('games-menu');
  await expect(games.getByRole('button')).toHaveText(['Conversation cards']);
  await games.getByRole('button', { name: 'Conversation cards' }).click();
  await expect(page).toHaveURL(/#\/talk$/);
  await expect(games).toHaveCount(0);

  // Moving away from the button cancels the press without moving Misty or opening a card.
  await page.goto('/#/');
  const feeling = await page.locator('.home-drops .dot').first().boundingBox();
  const box = (await misty.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y - 60, { steps: 6 });
  await page.mouse.move(feeling!.x + 30, feeling!.y + 30, { steps: 8 });
  expect(await misty.boundingBox()).toEqual(box);
  await page.mouse.up();
  await expect(page.getByTestId('concept-card')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  await expect
    .poll(async () => {
      const b = (await misty.boundingBox())!;
      return Math.abs(Math.round(b.x + b.width / 2 - at.x - at.width / 2)) + Math.abs(Math.round(b.y + b.height / 2 - at.y - at.height / 2));
    })
    .toBe(0);
  expect(errors).toEqual([]);
});

test('the beads in Misty\'s row are toggles that open their view and go back', async ({ page }) => {
  await page.goto('/');
  const misty = (await page.getByRole('button', { name: 'Misty' }).boundingBox())!;
  const row = misty.y + misty.height / 2;
  const centres: number[] = [];
  for (const name of ['Find a feeling', 'Journal', 'Study', 'Games']) {
    const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
    expect(Math.abs(box.y + box.height / 2 - row)).toBeLessThan(2);
    expect(box.width).toBe(48);
    expect(box.height).toBe(48);
    centres.push(box.x + box.width / 2);
  }
  // Search, journal | Misty | help, games; the menu sits in the header.
  const mid = misty.x + misty.width / 2;
  const [search, journal, help, games] = centres as [number, number, number, number];
  expect(Math.abs(mid - search - (help - mid))).toBeLessThan(2);
  expect(Math.abs(mid - journal - (games - mid))).toBeLessThan(2);
  expect(((await page.getByRole('button', { name: 'Menu', exact: true }).boundingBox())!.y)).toBeLessThan(row - 100);
  // One clear room edge to edge, bead to bead and Misty's rim (radius 32, his button is
  // wider) to the nearest bead; 14 px at 390, 1.8 times from 900 px.
  const width = page.viewportSize()!.width;
  const room = 14 * (1 + 0.8 * Math.min(Math.max((width - 390) / 510, 0), 1));
  expect(Math.abs(games - help - 48 - room)).toBeLessThan(2);
  expect(Math.abs(search - journal - 48 - room)).toBeLessThan(2);
  expect(Math.abs(help - 24 - (mid + 32) - room)).toBeLessThan(2);

  // Every other route keeps the same header place and the same row.
  // The bead and the line's start; the place's own length changes only the line's end.
  const lead = async (): Promise<number[]> => {
    const bead = (await page.locator('header .bead').first().boundingBox())!;
    const line = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    return [bead.x, bead.y, bead.width, line.x];
  };
  const header = await lead();
  await page.goto('/#/settings');
  expect(await lead()).toEqual(header);
  const searchThere = (await page.getByRole('button', { name: 'Find a feeling', exact: true }).boundingBox())!;
  expect(Math.abs(searchThere.x + searchThere.width / 2 - search)).toBeLessThan(2);
  await page.goto('/');

  // Search opens the one finder sheet over the drops; the bead again closes it.
  const finderBead = page.getByRole('button', { name: 'Find a feeling', exact: true });
  await finderBead.click();
  await expect(finderBead).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-finder]')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  await finderBead.click();
  await expect(page.locator('[data-finder]')).toHaveCount(0);

  // Journal and help turn on and off: the second tap goes back to the view they started from.
  for (const [name, url] of [['Journal', /#\/journal$/], ['Study', /#\/help$/]] as const) {
    const toggle = page.getByRole('button', { name, exact: true });
    await toggle.click();
    await expect(page).toHaveURL(url);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  }
  // From the journal, search switches (keeping the first return) and its second tap goes home.
  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  await finderBead.click();
  await expect(page.locator('[data-finder]')).toBeVisible();
  await finderBead.click();
  await expect(page.locator('[data-finder]')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
  await page.getByRole('button', { name: 'Study', exact: true }).click();
  await expect(page).toHaveURL(/#\/help$/);
  // The beads stay in Misty's row on every route.
  await expect(page.getByRole('button', { name: 'Find a feeling' })).toBeVisible();
});

test('the profile page keeps a feature switched off hidden', async ({ page }) => {
  await page.goto('/#/me');
  await page.getByTestId('me-tuning').locator('summary').click();
  const row = page.getByTestId('me-tuning').locator('.srow').filter({ has: page.getByRole('switch', { name: 'Feelings with faces' }) });
  await expect(row.locator('.hint')).toBeVisible();
  const distance = await row.evaluate((el) =>
    el.querySelector('.name')!.getBoundingClientRect().left - el.querySelector('[role=switch]')!.getBoundingClientRect().right
  );
  expect(distance).toBeGreaterThanOrEqual(0);
  expect(distance).toBeLessThanOrEqual(12);
  const spacing = await row.evaluate((el) => {
    const name = el.querySelector('.name')!.getBoundingClientRect();
    const hint = el.querySelector('.hint')!.getBoundingClientRect();
    return { gap: hint.top - name.bottom, padding: el.getBoundingClientRect().bottom - hint.bottom };
  });
  expect(spacing.gap).toBeLessThan(spacing.padding);
  expect(spacing.padding).toBeGreaterThanOrEqual(8);
  await page.getByRole('switch', { name: 'Sharing with a partner' }).click();
  await page.goto('/#/settings');
  await expect(page.getByTestId('fold-share')).toHaveCount(0);
  await page.goto('/#/me');
  await page.getByTestId('me-tuning').locator('summary').click();
  await page.getByRole('switch', { name: 'Sharing with a partner' }).click();
  await page.goto('/#/settings');
  await expect(page.getByTestId('fold-share')).toHaveCount(1);
});

test('the scroll thumb stays between the header and the footer band', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/settings');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const thumb = page.getByTestId('scroll-thumb').locator('.thumb');
  await expect(thumb).toBeVisible();
  const [t, head, foot] = await Promise.all([
    thumb.boundingBox(),
    page.locator('[data-frame="head"]').boundingBox(),
    page.locator('[data-frame="foot"]').boundingBox(),
  ]);
  expect(t!.y).toBeGreaterThanOrEqual(head!.y + head!.height - 1);
  expect(t!.y + t!.height).toBeLessThanOrEqual(foot!.y + 1);
});

test('the menu drawer has its own thumb inside its bounds and no native bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 360 });
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const drawer = page.getByTestId('menu-drawer');
  await expect(drawer).toBeVisible();
  await drawer.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  const thumb = page.getByTestId('scroll-thumb').last().locator('.thumb');
  await expect(thumb).toBeVisible();
  const [t, d] = await Promise.all([thumb.boundingBox(), drawer.boundingBox()]);
  expect(t!.y).toBeGreaterThanOrEqual(d!.y);
  expect(t!.y + t!.height).toBeLessThanOrEqual(d!.y + d!.height);
  expect(await drawer.evaluate((el: HTMLElement) => el.offsetWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});
