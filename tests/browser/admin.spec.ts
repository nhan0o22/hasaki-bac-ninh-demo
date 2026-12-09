import { expect, test } from '@playwright/test';

test('quản trị có tổng quan và quản lý danh mục, thương hiệu, sản phẩm, tài khoản', async ({ page }) => {
  await page.goto('#/quan-tri');
  await expect(page.getByRole('link', { name: 'Mở tài khoản' })).toBeVisible();
  await page.getByRole('link', { name: 'Mở tài khoản' }).click();
  await page.getByRole('button', { name: 'Chuyển sang quản trị' }).click();
  await page.getByRole('link', { name: 'Vào trang quản trị' }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth),
  );
  await page.getByRole('button', { name: 'SKU sắp hết' }).click();
  await expect(page.getByRole('combobox', { name: 'Tồn kho', exact: true })).toHaveValue('low');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
  await page.getByRole('button', { name: 'Tổng quan', exact: true }).click();
  await page.getByRole('button', { name: 'SKU hết hàng' }).click();
  await expect(page.getByRole('combobox', { name: 'Tồn kho', exact: true })).toHaveValue('out');
  await expect(page.getByRole('row', { name: /face-20/ })).toContainText('Hết hàng');
  await page
    .getByRole('navigation', { name: 'Chức năng quản trị' })
    .getByRole('button', { name: 'Danh mục', exact: true })
    .click();
  await page.getByRole('button', { name: 'Thêm danh mục' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Mã cố định').fill('bo-thu');
  await form.getByLabel('Tên danh mục').fill('Bộ dùng thử');
  await form.getByRole('button', { name: 'Lưu danh mục' }).click();
  const groupRow = page.getByRole('row', { name: /bo-thu/ });
  await expect(groupRow).toContainText('Hiển thị');

  await page.getByRole('button', { name: 'Thương hiệu', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm thương hiệu' }).click();
  await form.getByLabel('Mã cố định').fill('thuong-hieu-thu');
  await form.getByLabel('Tên thương hiệu').fill('Nhãn thử');
  await form.getByRole('button', { name: 'Lưu thương hiệu' }).click();
  await expect(page.getByRole('row', { name: /thuong-hieu-thu/ })).toBeVisible();

  await page.getByRole('button', { name: 'Sản phẩm và kho' }).click();
  await expect(page.getByRole('button', { name: 'Trang sau' })).toBeEnabled();
  await page.getByRole('button', { name: 'Thêm sản phẩm' }).click();
  await form.getByLabel('Mã sản phẩm').fill('hop-thu');
  await form.getByLabel('Tên sản phẩm').fill('Hộp thử');
  await form.getByLabel('Thương hiệu').selectOption('thuong-hieu-thu');
  await form.getByLabel('Danh mục').selectOption('bo-thu');
  await form.getByLabel('Quy cách').fill('1 hộp');
  await form.getByLabel('Mô tả').fill('Sản phẩm thử của bảng quản trị');
  await form.getByLabel('Tải ảnh từ máy').setInputFiles('public/images/face.webp');
  await expect(form.getByAltText('Xem trước ảnh sản phẩm')).toBeVisible();
  await expect(form.getByLabel('Dán link ảnh')).toHaveCount(0);
  await form.getByLabel('Mã SKU').fill('hop-thu-01');
  await form.getByLabel('Tên biến thể').fill('Hộp');
  await form.getByLabel('Giá bán').fill('120000');
  await form.getByLabel('Tồn kho').fill('4');
  await form.getByRole('button', { name: 'Lưu sản phẩm và tồn kho' }).click();
  await expect(form).toBeHidden();
  await page.getByRole('searchbox', { name: 'Tìm trong danh sách' }).fill('hop-thu-01');
  await page.getByRole('combobox', { name: 'Danh mục', exact: true }).selectOption('bo-thu');
  await page.getByRole('combobox', { name: 'Thương hiệu', exact: true }).selectOption('thuong-hieu-thu');
  await page.getByRole('combobox', { name: 'Tồn kho', exact: true }).selectOption('low');
  const productRow = page.getByRole('row', { name: /hop-thu/ });
  await expect(productRow).toContainText('Nhãn thử');
  await expect(productRow.locator('img')).toHaveAttribute('src', /^blob:/);
  await productRow.getByRole('button', { name: 'Sửa tồn hop-thu-01' }).click();
  await form.getByLabel('Tồn kho mới').fill('6');
  await form.getByRole('button', { name: 'Lưu tồn kho' }).click();
  await expect(productRow).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Tồn kho', exact: true }).selectOption('');
  await expect(productRow).toContainText('Hộp · 6');
  await productRow.getByRole('button', { name: 'Sửa hop-thu' }).click();
  await form.getByRole('button', { name: 'Dùng ảnh mặc định' }).click();
  await form.getByRole('button', { name: 'Lưu sản phẩm và tồn kho' }).click();
  await expect(productRow.locator('img')).not.toHaveAttribute('src', /^blob:/);
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await page.getByRole('searchbox', { name: 'Tìm trong danh sách' }).fill('hop-thu');
  await productRow.locator('summary').click();
  await productRow.getByRole('button', { name: 'Ẩn và lưu trữ' }).click();
  await expect(productRow).toContainText('Đã ẩn');
  await productRow.locator('summary').click();
  await productRow.getByRole('button', { name: 'Khôi phục hiển thị' }).click();
  await expect(productRow).toContainText('Đang bán');
  await productRow.locator('summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await productRow.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();
  await expect(productRow).toHaveCount(0);

  await page.getByRole('button', { name: 'Tài khoản khách' }).click();
  const customer = page.getByRole('row', { name: /demo-001/ });
  page.once('dialog', (dialog) => dialog.accept());
  await customer.getByRole('button', { name: 'Khóa tài khoản' }).click();
  await expect(customer).toContainText('Đã khóa');
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('button', { name: /Linh/ }).click();
  await expect(page.getByRole('alert')).toContainText('Tài khoản đã bị khóa');
});
