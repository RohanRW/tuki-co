import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'test-results', 'screenshots');

test.describe('Tuki & Co. Full Platform E2E', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('Storefront homepage, organized categories, Boy/Girl filter, PDP variants, cart, guest checkout & admin fulfillment', async ({
    page,
  }) => {
    // 1. Homepage dynamic render, organized category showcase, Boy/Girl quick pills & images
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /A Little Joy in Every Day/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Tuki Wear/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Tuki Play/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Tuki Feet/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Shop Girls/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Shop Boys/i }).first()).toBeVisible();

    await page.evaluate(async () => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => window.scrollTo(0, 0));

    const brokenImages = await page.evaluate(async () => {
      const imgs = Array.from(document.images);
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              })
        )
      );
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenImages).toEqual([]);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-homepage.png'), fullPage: true });

    // 2. Verify Boy / Girl filter on Shop & School Bags + verify all main categories
    await page.goto('/shop');
    await expect(page.getByTestId('gender-filter-bar').first()).toBeVisible();
    await page.getByTestId('gender-tab-boy').first().click();
    await expect(page).toHaveURL(/gender=boy/);
    await expect(page.getByText('Tabletop Football Game').first()).toBeVisible();

    await page.getByTestId('gender-tab-girl').first().click();
    await expect(page).toHaveURL(/gender=girl/);
    // The catalog holds more girls' items than one page (12), so look across all of them.
    await page.goto('/shop?gender=girl&limit=48');
    await expect(page.getByText('Cream Ruffle Blouse & Jeans Set').first()).toBeVisible();

    // Verify School Bags Boy filter, Tuki Play, and Tuki Feet categories
    await page.goto('/category/school-bags');
    await page.getByTestId('gender-tab-boy').first().click();
    await expect(page).toHaveURL(/gender=boy/);
    await expect(page.getByText('Character Patch School Backpack').first()).toBeVisible();

    await page.goto('/category/tuki-play');
    await expect(page.getByText('Tabletop Football Game').first()).toBeVisible();

    await page.goto('/category/tuki-feet');
    await expect(page.getByText('Everyday Mesh Kids Sneakers').first()).toBeVisible();

    // 3. Navigate to Tuki Wear & Product Detail Page
    await page.goto('/category/tuki-wear?limit=48');
    await expect(page.getByText('Cream Ruffle Blouse & Jeans Set').first()).toBeVisible();

    await page.getByRole('link', { name: /Cream Ruffle Blouse & Jeans Set/i }).first().click();
    await expect(page).toHaveURL(/\/products\/tuki-wear-dress-01/);
    await expect(page.getByTestId('pdp-product-code')).toHaveText('TUKI-WEAR-DRESS-01');

    const size45 = page.getByTestId('size-option-4–5Y');
    await expect(size45).toBeEnabled();
    await size45.click();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-pdp.png') });

    await page.getByTestId('add-to-cart-btn').click();
    // The product photo flies into the header bag (no drawer); the badge confirms the add.
    await expect(page.getByTestId('cart-badge')).toHaveText('1');

    await page.reload();
    await expect(page.getByTestId('cart-badge')).toHaveText('1');

    // 4. Guest Checkout — WhatsApp conditional field, BD phone validation, read-only product code
    await page.goto('/checkout');
    await expect(page.getByTestId('checkout-summary-code')).toHaveText('TUKI-WEAR-DRESS-01');

    const waCheckbox = page.getByLabel('This phone number is also my WhatsApp number.');
    await expect(waCheckbox).toBeChecked();
    await waCheckbox.click();
    await expect(page.getByLabel(/Alternative WhatsApp Number/i)).toBeVisible();
    await waCheckbox.click();
    await expect(page.getByLabel(/Alternative WhatsApp Number/i)).toHaveCount(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-checkout.png') });

    const phoneInput = page.getByRole('textbox', { name: /Phone Number \(Bangladesh\)/i });
    await page.getByLabel(/Full Name/i).fill('Ayesha Siddiqua');
    await phoneInput.fill('12345');
    await page.getByLabel(/Full Delivery Address/i).fill('House 12, Road 9, Dhanmondi');
    await page.getByTestId('place-order-btn').click();
    await expect(
      page.getByText(/Please enter a valid Bangladesh mobile number/i)
    ).toBeVisible();

    await phoneInput.fill('01755443322');
    await page.getByTestId('place-order-btn').click();

    await expect(page).toHaveURL(/\/order-confirmation\/TK-\d{4}-\d{6}/);
    const orderRef = (await page.getByTestId('order-reference').textContent())?.trim() ?? '';
    expect(orderRef).toMatch(/^TK-\d{4}-\d{6}$/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-confirmation.png') });

    // 5. Protected Admin Guard & Admin Login + Order Management (then cancel test order to restore stock)
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.getByLabel(/Administrator Email/i).fill('admin@tukiandco.com');
    await page.getByLabel(/Password/i).fill('TukiAdmin@2026!');
    await page.getByRole('button', { name: /Sign In to Admin/i }).click();

    await expect(page).toHaveURL(/\/admin\/orders/);
    await expect(page.getByText(orderRef)).toBeVisible();

    await page.getByRole('link', { name: 'Overview', exact: true }).first().click();
    await expect(page.getByRole('heading', { name: 'Store Overview' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-admin-overview.png') });

    await page.getByRole('link', { name: 'Orders', exact: true }).first().click();
    await page.getByRole('link', { name: orderRef }).click();
    await expect(page).toHaveURL(/\/admin\/orders\/.+/);

    await page.locator('#orderStatus').selectOption('CONFIRMED');
    await page.getByRole('button', { name: 'Update Status' }).click();
    await expect(page.getByText('Order marked CONFIRMED')).toBeVisible();

    // Cancel test order so catalog variant stock returns cleanly
    await page.locator('#orderStatus').selectOption('CANCELLED');
    await page.getByRole('button', { name: 'Update Status' }).click();
    await page.getByRole('button', { name: 'Confirm CANCELLED' }).click();
    await expect(page.getByText('Order marked CANCELLED')).toBeVisible();
  });
});
