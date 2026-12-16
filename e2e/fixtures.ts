import { test as base, type Page } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Opens the settings with every collapsed section expanded. */
export async function gotoSettings(page: Page): Promise<void> {
  await page.goto('/#/settings');
  await openFolds(page);
}

/** Expands every collapsed settings section on the page. */
export async function openFolds(page: Page): Promise<void> {
  await page.getByTestId('look-settings').waitFor();
  await page.locator('details.fold').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

/** Opens the profile page with every row expanded. */
export async function gotoMe(page: Page): Promise<void> {
  await page.goto('/#/me');
  await openMe(page);
}

/** Expands every collapsed row of the profile page. */
export async function openMe(page: Page): Promise<void> {
  await page.getByTestId('me-header').waitFor();
  await page.locator('details.row').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

/** Every spec but the first-run one skips the welcome overlay when it appears. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addLocatorHandler(page.getByTestId('firstrun-skip'), (skip) => skip.click());
    await use(page);
  },
});
