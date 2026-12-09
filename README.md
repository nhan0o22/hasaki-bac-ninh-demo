# Hasaki Bắc Ninh · Demo học tập

[Mở website GitHub Pages](https://nhan0o22.github.io/hasaki-bac-ninh-demo/)

Bản riêng cho đề tài nghiên cứu hệ thống gợi ý trong thương mại điện tử và cá nhân hóa sản phẩm tại Hasaki – Chi nhánh Bắc Ninh. Giao diện tham chiếu cửa hàng Hasaki công khai. Sản phẩm, ảnh, giá, kho, tài khoản và đơn hàng đều phục vụ mô phỏng. Dự án học tập không liên kết với Hasaki.

## Chạy gói offline trên Windows x64

1. Giải nén toàn bộ `Hasaki-Bac-Ninh-1.1.0-Windows-x64.zip` vào thư mục có quyền ghi.
2. Bấm đúp **`Cai-dat-va-chay.cmd`**. Gói đã có Node.js portable, bản build và phụ thuộc. Launcher chuẩn bị thư mục dữ liệu, mở server tại `http://127.0.0.1:4175/` rồi mở trình duyệt mặc định. Máy đích không cần Internet hoặc quyền quản trị Windows.
3. Giữ cửa sổ lệnh mở khi dùng. Nhấn `Ctrl+C` để dừng. Lần chạy sau tiếp tục dùng cùng `data/hasaki-bac-ninh.sqlite`.

Đây là bản local đầy đủ, có quyền quản trị và SQLite lưu dữ liệu. ZIP chứa bản sao CSDL demo lúc đóng gói. Kiểm tra SHA-256 bằng `Get-FileHash -Algorithm SHA256 -LiteralPath '<đường-dẫn-ZIP>'` và so với tệp `.sha256` bàn giao.

## Cài từ mã nguồn trên Windows

Cần Node.js 22.13.1 trở lên. Trong PowerShell tại thư mục repo:

```powershell
npm.cmd ci
npm.cmd run db:init
npm.cmd run build
npm.cmd start
```

Hoặc cài Node.js trước rồi bấm `Cai-dat-va-chay.cmd` trong thư mục mã nguồn. Lần chạy đầu tự tải phụ thuộc và build khi thiếu. Mở `http://127.0.0.1:4175/`. CSDL v1 nâng cấp tự động ở lần khởi động đầu. Node.js 22 có thể hiện cảnh báo thực nghiệm của `node:sqlite`. [Tải Node.js](https://nodejs.org/en/download)

| Tài khoản | Vai trò | Mật khẩu local mẫu |
|---|---|---|
| `demo-001` | Linh, da dầu | `BacNinhDemo26` |
| `demo-002` | Minh, da khô | `BacNinhDemo26` |
| `admin-demo` | Quản trị | `BacNinhDemo26` |

## Dashboard quản trị

- Đăng nhập **admin-demo** trên bản local, mở **Quản trị**. Trên Pages, mở **Tài khoản → Mở vai trò quản trị demo → Vào trang quản trị**.
- **Tổng quan** dẫn đến đơn chờ, SKU tồn ≤ 5, đổi trả chờ duyệt và phiếu hỗ trợ mở. Dùng bộ lọc trạng thái, tìm theo tên hoặc mã, và phân trang để thu gọn danh sách.
- **Hàng hóa** quản lý danh mục, thương hiệu, sản phẩm, từng SKU, kho và mã ưu đãi. Dùng **Thao tác → Ẩn và lưu trữ** để ngừng hiển thị hoặc **Khôi phục hiển thị** để bật lại. **Xóa vĩnh viễn** yêu cầu xác nhận, chỉ dành cho mục chưa có tham chiếu. SKU duy nhất có thể ẩn trong biểu mẫu sản phẩm.
- **Bán hàng** xử lý đơn, giao hàng, đổi trả và phiếu hỗ trợ. **Khách hàng** khóa hoặc mở tài khoản thử và ẩn hoặc hiện đánh giá. Khóa tài khoản sẽ kết thúc phiên đang mở của khách trên bản local.

## Sao lưu và chuyển CSDL

Gói offline có thể dùng các lệnh dưới đây ngay cả khi máy chưa cài Node toàn hệ thống. Nếu chạy từ mã nguồn, dùng `node` thay cho `\.\runtime\node.exe` trong các lệnh này.

```powershell
.\runtime\node.exe scripts/database-copy.mjs backup 'data/ban-sao.sqlite'
.\runtime\node.exe scripts/database-copy.mjs restore 'data/ban-sao.sqlite' '../Hasaki-khoi-phuc/hasaki-bac-ninh.sqlite'
$env:HBN_DB = (Resolve-Path -LiteralPath '../Hasaki-khoi-phuc/hasaki-bac-ninh.sqlite').Path
.\Cai-dat-va-chay.cmd
```

Lệnh restore yêu cầu đường dẫn mới. Sau khi thử CSDL khôi phục, xóa biến phiên PowerShell bằng `Remove-Item Env:HBN_DB -ErrorAction SilentlyContinue` để quay về CSDL mặc định. CSDL lưu tài khoản mẫu và đơn hàng trong một file SQLite. Sao lưu tạo snapshot nhất quán cả khi WAL đang mở. Gửi file này riêng cho người nhận.

Nếu báo cổng đang dùng, đóng cửa sổ server đang mở hoặc đặt `$env:HBN_PORT = '4176'` rồi chạy lại. Nếu Windows không tự mở trình duyệt, mở địa chỉ được in trong cửa sổ lệnh. Với lỗi thiếu file trong gói offline, giải nén lại ZIP vào thư mục trống.

## Chuyển hoặc sao chép sang tài khoản GitHub khác

**Chuyển quyền sở hữu và giữ lịch sử repo, issue, PR**

1. Mở repo hiện tại bằng tài khoản chủ. Vào **Settings → General → Danger Zone → Transfer** và nhập tài khoản đích. Tài khoản mới xác nhận lời mời của GitHub.
2. Trong thư mục local, cập nhật remote bằng `git remote set-url origin https://github.com/TAI-KHOAN-MOI/TEN-REPO.git`.
3. Mở repo đích, xác nhận **Settings → Pages → Source → GitHub Actions** và chạy workflow **Deploy educational demo** từ nhánh `main`. Kiểm tra URL mới và một trang chi tiết. GitHub không tự chuyển hướng URL Pages cũ. [GitHub Docs về chuyển repo](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)

**Tạo bản GitHub thứ hai và giữ bản hiện tại**

1. Trên tài khoản mới, tạo repo public rỗng. Đăng nhập bằng tài khoản có quyền đẩy lên repo đó.
2. Trong thư mục local hiện tại, chạy `git remote add ban-moi https://github.com/TAI-KHOAN-MOI/TEN-REPO.git`, rồi `git push ban-moi main`. Lệnh này đẩy lịch sử Git nhánh `main`. Issue và PR thuộc repo gốc.
3. Bật **Settings → Pages → Source → GitHub Actions**, chạy **Deploy educational demo** trên repo mới và mở `https://TAI-KHOAN-MOI.github.io/TEN-REPO/`. Workflow tự lấy đường dẫn nền từ Pages kể cả khi tên repo đổi. File SQLite chuyển riêng theo phần sao lưu. [GitHub Docs về cấu hình Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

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

## Tạo lại ZIP bàn giao

Trên Windows x64 có Node, Git và Internet, chạy từ thư mục clone của repo bằng `powershell.exe -NoProfile -File .\scripts\package-windows.ps1`. Nếu PowerShell chặn script, chạy script từ một tiến trình có chính sách thực thi phù hợp với máy. Script lấy Node Windows x64 từ Node.js, kiểm tra SHA-256 đã ghim, cài phụ thuộc theo lockfile, tạo snapshot CSDL và ghi ZIP cùng checksum trong `artifacts/`. Có thể chỉ định `-Database`, `-OutputDirectory` hoặc `-NodeArchive`. Gói gồm đúng các tệp nguồn Git đang theo dõi cùng bản build, runtime, phụ thuộc và CSDL đã kiểm tra.
