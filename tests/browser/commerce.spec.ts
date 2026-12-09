import { expect, test } from '@playwright/test';

test('bản Pages đổi gợi ý, thử checkout lỗi rồi thành công, tra cứu và đổi trả', async ({
  page,
  baseURL,
}) => {
  const expected = new URL(baseURL!);
  const errors: string[] = [];
  const network: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.method() !== 'GET' || !request.url().startsWith(expected.href)) network.push(request.url());
  });
  await page.goto('');
  await expect(page.getByRole('heading', { name: 'Ưu đãi nổi bật' })).toBeVisible();
  const cards = page.locator('.recommend [data-product]');
  await page.getByRole('main').getByRole('link', { name: 'Hồ sơ cá nhân hóa', exact: true }).click();
  await page.getByRole('button', { name: /Linh/ }).click();
  await page.getByRole('link', { name: 'Xem gợi ý' }).click();
  await expect(page.getByRole('heading', { name: 'Gợi ý cho bạn · Linh' })).toBeVisible();
  const lin = await cards.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('data-product')),
  );
  await page.getByRole('main').getByRole('link', { name: 'Hồ sơ cá nhân hóa', exact: true }).click();
  await page.getByRole('button', { name: /Minh/ }).click();
  await page.getByRole('link', { name: 'Xem gợi ý' }).click();
  await expect(page.getByRole('heading', { name: 'Gợi ý cho bạn · Minh' })).toBeVisible();
  const minh = await cards.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('data-product')),
  );
  expect(lin).not.toEqual(minh);
  await page.getByRole('button', { name: 'DANH MỤC' }).click();
  await page.getByRole('link', { name: 'Chăm sóc da mặt', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Chăm sóc da mặt' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Tìm sản phẩm' }).fill('rua mat rau ma');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.getByText('4 sản phẩm', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sữa Rửa Mặt Dịu Nhẹ Rau Má 80 ml', exact: true }).last().click();
  await page.getByRole('button', { name: 'Bộ đôi · 80 ml' }).click();
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await page.getByRole('link', { name: 'Giỏ hàng (2)' }).click();
  await page.getByRole('textbox', { name: 'Mã ưu đãi' }).fill('BACNINH10');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ mã BACNINH10' })).toBeVisible();
  await page.getByRole('button', { name: 'Tiến hành đặt hàng' }).click();
  await page.getByRole('radio', { name: 'Thanh toán trực tuyến' }).check();
  await expect(page.getByRole('combobox', { name: 'Kết quả giao dịch' })).toHaveCount(0);
  await page.goto(`${baseURL}#/thanh-toan?ma=BACNINH10&kiem-thu=1`);
  await page.getByRole('radio', { name: 'Thanh toán trực tuyến' }).check();
  await page.getByRole('combobox', { name: 'Kết quả giao dịch' }).selectOption('fail');
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Thanh toán mô phỏng thất bại');
  await expect(page.getByRole('link', { name: 'Giỏ hàng (2)' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Kết quả giao dịch' }).selectOption('success');
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đặt hàng thành công' })).toBeVisible();
  const id = await page.getByRole('heading', { name: /^Đơn BN-/ }).textContent();
  const lookup = await page.locator('.mono').textContent();
  await page.getByRole('main').getByRole('link', { name: 'Tra cứu đơn', exact: true }).click();
  await page.getByLabel('Mã bảo mật').fill(lookup!);
  await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
  await expect(page.getByRole('heading', { name: new RegExp(id!.replace('Đơn ', '')) })).toContainText(
    'Chờ xác nhận',
  );
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('button', { name: 'Chuyển sang quản trị' }).click();
  await page.getByRole('link', { name: 'Vào trang quản trị' }).click();
  await page.getByRole('button', { name: 'Đơn hàng', exact: true }).click();
  for (const name of ['Đã xác nhận', 'Đang giao', 'Đã giao'])
    await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('button', { name: /Minh/ }).click();
  await page.getByRole('link', { name: 'Đơn hàng của tôi' }).click();
  await page.getByRole('link', { name: /BN-/ }).click();
  await page.getByRole('button', { name: 'Lưu đánh giá' }).click();
  await expect(page.getByRole('status')).toContainText('Đã lưu đánh giá');
  await page.getByRole('button', { name: 'Gửi yêu cầu đổi trả' }).click();
  await expect(page.getByText(/RT-.*Chờ duyệt/)).toBeVisible();
  await page.getByRole('link', { name: 'Tài khoản', exact: true }).click();
  await page.getByRole('button', { name: 'Chuyển sang quản trị' }).click();
  await page.getByRole('link', { name: 'Vào trang quản trị' }).click();
  await page
    .getByRole('navigation', { name: 'Chức năng quản trị' })
    .getByRole('button', { name: 'Đánh giá', exact: true })
    .click();
  await page.getByRole('button', { name: 'Ẩn đánh giá' }).click();
  await expect(page.getByRole('button', { name: 'Hiện đánh giá' })).toBeVisible();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([
    0,
    0,
    '',
  ]);
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});

test('mở link sâu, đổi banner, kiểm biến thể hết hàng và số liệu nghiên cứu', async ({ page, baseURL }) => {
  await page.goto('');
  await page.getByRole('button', { name: 'Banner 2' }).click();
  await expect(page.getByRole('heading', { name: 'Chăm da theo nhu cầu' })).toBeVisible();
  await page.goto(`${baseURL}#/san-pham/face-20`);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Thêm vào giỏ' })).toBeDisabled();
  await page.goto(`${baseURL}#/nghien-cuu`);
  await expect(page.getByRole('columnheader', { name: 'Recall@10' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth),
  );
});
