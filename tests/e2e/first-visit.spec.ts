import { expect, test } from '@playwright/test';

test.describe('Turkish browser', () => {
  test.use({ locale: 'tr-TR' });
  test('a first visit follows the browser language and a chosen language wins afterwards', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(page.getByRole('button', { name: 'Bir miks dene', exact: true })).toBeVisible();
    await page.getByRole('combobox', { name: 'Dil', exact: true }).selectOption('en');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Try a mix', exact: true })).toBeVisible();
  });
});

test('headphone outputs hidden by the browser are explained instead of offered', async ({ page }) => {
  await page.addInitScript(() => {
    if (!navigator.mediaDevices || !('setSinkId' in HTMLMediaElement.prototype)) return;
    // What Chrome and Edge report until microphone access is allowed for the site.
    Object.defineProperty(navigator.mediaDevices, 'selectAudioOutput', { value: undefined, configurable: true });
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'audiooutput', deviceId: '', groupId: '', label: '', toJSON: () => ({}) }];
  });
  await page.goto('/');
  test.skip(await page.evaluate(() => !navigator.mediaDevices || !('setSinkId' in HTMLMediaElement.prototype)), 'This browser has no separate headphone output.');
  await page.getByRole('button', { name: 'Headphone monitoring', exact: true }).click();
  await page.getByRole('button', { name: 'Choose headphone output', exact: true }).click();
  await expect(page.getByText('This browser hides separate outputs until microphone access is allowed')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Headphone output', exact: true }).locator('option')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Start headphone monitoring', exact: true })).toBeDisabled();
});
