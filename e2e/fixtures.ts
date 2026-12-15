import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Every spec but the first-run one skips the welcome overlay when it appears. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addLocatorHandler(page.getByTestId('firstrun-skip'), (skip) => skip.click());
    await use(page);
  },
});
