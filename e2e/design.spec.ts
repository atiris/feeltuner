import { expect, test } from './fixtures';
import { ICON } from '../src/app/icons';

test('the design catalogue renders every component, reached from settings about', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/settings/about');
  await page.getByTestId('about-design').click();
  await expect(page).toHaveURL(/#\/design$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Design manual');
  const catalogue = page.getByTestId('design');
  await expect(catalogue.locator('section')).toHaveCount(20);
  await expect(catalogue.getByRole('switch')).toHaveCount(4);
  await expect(catalogue.getByRole('switch', { name: 'Feelings with faces' })).toHaveAccessibleDescription(/Misty gets a face/);

  const paths = catalogue.locator('.icon-grid path');
  await expect(paths).toHaveCount(Object.keys(ICON).length);
  const invalid = await paths.evaluateAll((nodes) => nodes.filter((node) => {
    const box = (node as SVGPathElement).getBBox();
    const style = getComputedStyle(node);
    return box.x < 2 || box.y < 2 || box.x + box.width > 22 || box.y + box.height > 22 ||
      !box.width || style.strokeWidth !== '1.5px' || style.vectorEffect !== 'non-scaling-stroke' ||
      style.strokeLinecap !== 'round' || style.strokeLinejoin !== 'round' || style.fill !== 'none';
  }).map((node) => node.getAttribute('d')));
  expect(invalid).toEqual([]);

  await page.getByTestId('design-sheet-open').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});
