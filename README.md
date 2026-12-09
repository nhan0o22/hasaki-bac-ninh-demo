# Hasaki Bắc Ninh · Demo học tập

[Mở website GitHub Pages](https://nhan0o22.github.io/hasaki-bac-ninh-demo/)

Bản riêng cho đề tài nghiên cứu hệ thống gợi ý trong thương mại điện tử và cá nhân hóa sản phẩm tại Hasaki – Chi nhánh Bắc Ninh. Giao diện tham chiếu cửa hàng Hasaki công khai. Sản phẩm, ảnh, giá, kho, tài khoản và đơn hàng đều phục vụ mô phỏng. Dự án học tập không liên kết với Hasaki.

## Chạy local trên Windows

Cần Node.js 22.13.1 trở lên. Trong PowerShell tại thư mục repo:

```powershell
npm.cmd ci
npm.cmd run db:init
npm.cmd run build
npm.cmd start
```

Mở `http://127.0.0.1:4175/`. SQLite được giữ ở `data/hasaki-bac-ninh.sqlite`. Có thể đặt `HBN_DB` và `HBN_PORT` để đổi đường dẫn và cổng. Node.js 22 có thể hiện cảnh báo thực nghiệm của `node:sqlite`.

| Tài khoản | Vai trò | Mật khẩu local mẫu |
|---|---|---|
| `demo-001` | Linh, da dầu | `BacNinhDemo26` |
| `demo-002` | Minh, da khô | `BacNinhDemo26` |
| `admin-demo` | Quản trị | `BacNinhDemo26` |

## Trình diễn cho giảng viên

1. Ở trang chủ, thử danh mục, thương hiệu, ưu đãi và tìm kiếm `rua mat rau ma`. Chọn Linh rồi Minh để đối chiếu gợi ý.
2. Mở sản phẩm **Sữa Rửa Mặt Dịu Nhẹ Rau Má 80 ml**, chọn **Bộ đôi · 80 ml**, thêm hai bộ. Áp mã `BACNINH10` cho đơn từ 250.000 ₫.
3. Chọn điểm giao Bắc Ninh và thanh toán COD hoặc trực tuyến mô phỏng. Với trực tuyến, thử thất bại rồi thành công. Ghi mã đơn và mã bảo mật để tra cứu.
4. Trên Pages, chọn **Mở vai trò quản trị demo** ở trang Tài khoản. Chuyển đơn qua xác nhận, giao và đã giao. Quay lại đúng hồ sơ để đánh giá, gửi phiếu hỗ trợ và yêu cầu đổi trả. Quản trị duyệt và nhận lại hàng để cập nhật tồn kho.
5. Mở **Nghiên cứu** để xem Recall@10 và NDCG@10 cho ba cách xếp hạng.

Pages chạy hoàn toàn trong bộ nhớ của tab. Thao tác quay lại dữ liệu ban đầu khi tải lại trang. Các trường checkout và đánh giá dùng lựa chọn mẫu. Bản local hỗ trợ đăng ký biệt danh và mật khẩu thử, sử dụng cookie phiên trên loopback. Không nhập thông tin thật vào các chế độ demo.

## Kiểm thử và dữ liệu

```powershell
npm.cmd test
npm.cmd run evaluate
npm.cmd run data:export
npx.cmd playwright install chromium
npm.cmd run build:pages
npm.cmd run test:e2e
```

Xem [mô hình CSDL và nguồn tham chiếu](docs/DATA.md). Workflow GitHub Actions xuất bản `dist-pages` khi cập nhật `main`. Bản local phục vụ `dist` và `/api` cùng origin.
