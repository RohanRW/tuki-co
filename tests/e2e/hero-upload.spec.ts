import path from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('Admin Media & Hero Slider Upload', () => {
  test('uploads an image on /admin/hero-slider after /_next/image loads Sharp in-process', async ({
    page,
  }) => {
    // 1. Load storefront homepage first so /_next/image initializes Next's Sharp in-process
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // 2. Sign in as administrator
    await page.goto('/admin/login');
    await page.getByLabel(/Administrator Email/i).fill('admin@tukiandco.com');
    await page.getByLabel(/Password/i).fill('TukiAdmin@2026!');
    await page.getByRole('button', { name: /Sign In to Admin/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // 3. Navigate to Hero Slider and open Media Library Picker via Add Slide
    await page.getByRole('link', { name: 'Hero Slider', exact: true }).first().click();
    await expect(page).toHaveURL(/\/admin\/hero-slider/);
    await page.getByRole('button', { name: 'Add Slide' }).click();
    await page
      .getByPlaceholder('/api/media/hero/...')
      .locator('..')
      .getByRole('button')
      .click();
    await expect(page.getByRole('heading', { name: 'Media Library Picker' })).toBeVisible();

    // 4. Upload a real JPEG file via the file input and assert HTTP 201 (no colourspace error)
    const uploadRespPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/api/admin/media/upload') &&
        resp.request().method() === 'POST'
    );
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.resolve(process.cwd(), 'prisma', 'seed-assets', 'hero-1.jpg'));

    const uploadResp = await uploadRespPromise;
    expect(uploadResp.status()).toBe(201);
    const body = (await uploadResp.json()) as {
      asset: { id: string; url: string };
    };
    expect(body.asset.url).toMatch(/^\/api\/media\/hero\//);
    await expect(page.getByText('Image uploaded & optimized')).toBeVisible();

    // 5. Verify uploaded WebP asset is served both directly and via Next Image Optimizer
    const directRes = await page.request.get(body.asset.url);
    expect(directRes.status()).toBe(200);
    const optimizerRes = await page.request.get(
      `/_next/image?url=${encodeURIComponent(body.asset.url)}&w=828&q=75`
    );
    expect(optimizerRes.status()).toBe(200);

    // 6. Clean up temporary test upload asset
    const cleanupRes = await page.request.delete(`/api/admin/media/${body.asset.id}`);
    expect(cleanupRes.status()).toBe(200);
  });
});
