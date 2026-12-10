import { expect, test } from '@playwright/test';

test('chọn món mua kèm, áp giá combo ở giỏ và giữ giá trên đơn', async ({ page, baseURL }) => {
  for (const [id, name] of [['face-03', 'Dưỡng da ban ngày'], ['face-05', 'Chăm sóc buổi tối'], ['face-02', 'Làm sạch kép']]) {
    await page.goto(`${baseURL}#/san-pham/${id}`);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  const offer = page.getByRole('region', { name: 'Gợi ý mua theo chu trình' });
  const pad = offer.getByRole('checkbox', { name: 'Chọn bông tẩy trang' });
  await pad.uncheck();
  await expect(offer.getByRole('button', { name: 'Thêm 2 món vào giỏ' })).toBeVisible();
  await expect(offer.getByText(/Tiết kiệm/)).toHaveCount(0);
  await pad.check();
  await expect(offer.getByText(/Tiết kiệm/)).toBeVisible();
  await offer.getByRole('button', { name: 'Thêm 3 món vào giỏ' }).click();
  await expect(page.getByRole('link', { name: 'Giỏ hàng (3)' })).toBeVisible();
  await offer.getByRole('link', { name: 'Xem giỏ hàng' }).click();
  const discount = page.getByText('Giảm combo · Làm sạch kép', { exact: true });
  await expect(discount).toBeVisible();
  await page.getByLabel('Mã ưu đãi').fill('BACNINH10');
  await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
  await expect(page.getByText(/Hàng lẻ chưa đủ/)).toBeVisible();
  await page.getByRole('button', { name: 'Tiến hành đặt hàng' }).click();
  await expect(discount).toBeVisible();
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đặt hàng thành công' })).toBeVisible();
  await expect(discount).toBeVisible();
});

test('quản trị chỉnh combo và cấu hình có hiệu lực ở cửa hàng', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}#/tai-khoan`);
  await page.getByRole('button', { name: 'Chuyển sang quản trị' }).click();
  await page.getByRole('link', { name: 'Vào trang quản trị' }).click();
  await page.getByRole('button', { name: 'Combo', exact: true }).click();
  await page.getByRole('button', { name: 'Sửa Chăm sóc buổi tối' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên combo').fill('Chu trình tối');
  await dialog.getByLabel('Mức giảm (%)').fill('14');
  await dialog.getByLabel('Tìm sản phẩm để thêm').fill('face-01');
  await dialog.getByLabel('Thêm vào bước tẩy trang').selectOption('face-01');
  await expect(dialog.getByRole('button', { name: 'Bỏ face-01', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Lưu combo' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Chu trình tối' })).toBeVisible();
  await page.goto(`${baseURL}#/san-pham/face-05`);
  await expect(page.getByRole('heading', { name: 'Chu trình tối' })).toBeVisible();
  await expect(page.getByText('Giảm 14% khi đủ bộ')).toBeVisible();
});
