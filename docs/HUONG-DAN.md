# Hướng dẫn sử dụng và bàn giao

## Chạy gói offline trên Windows x64

1. Giải nén toàn bộ gói `Hasaki-Bac-Ninh-1.3.0-Windows-x64.zip` vào một thư mục có quyền ghi.
2. Bấm đúp **`Cai-dat-va-chay.cmd`**. Gói có sẵn Node.js portable, ứng dụng và phụ thuộc. Công cụ khởi động mở website tại `http://127.0.0.1:4175/` trong trình duyệt mặc định.
3. Giữ cửa sổ lệnh mở trong khi sử dụng. Nhấn `Ctrl+C` để dừng. Dữ liệu được lưu tại `data/hasaki-bac-ninh.sqlite` và dùng lại ở lần chạy sau.

Máy đích có thể chạy offline. Kiểm tra tệp ZIP bằng `Get-FileHash -Algorithm SHA256 -LiteralPath '<đường-dẫn-ZIP>'` rồi đối chiếu với tệp `.sha256` bàn giao.

## Cài từ mã nguồn trên Windows

Cài Node.js 22.13.1 trở lên. Chạy các lệnh sau trong PowerShell tại thư mục repo. [Tải Node.js](https://nodejs.org/en/download)

```powershell
npm.cmd ci
npm.cmd run db:init
npm.cmd run build
npm.cmd start
```

Mở `http://127.0.0.1:4175/`. Nếu đã cài Node.js, có thể bấm `Cai-dat-va-chay.cmd` để cài phụ thuộc và build khi thiếu. CSDL được nâng cấp tự động ở lần khởi động đầu. Node.js 22 có thể hiển thị cảnh báo thực nghiệm của `node:sqlite`.

Tài khoản local dùng chung mật khẩu mẫu `BacNinhDemo26`.

- `demo-001` — Linh, da dầu.
- `demo-002` — Minh, da khô.
- `admin-demo` — Quản trị viên.

## Kịch bản trình diễn

1. Duyệt danh mục, thương hiệu và ưu đãi. Tìm `rua mat rau ma` để kiểm tra tìm kiếm không dấu. Mở **Hồ sơ cá nhân hóa**, chọn Linh rồi Minh và quay lại trang chủ sau mỗi lần chọn để đối chiếu gợi ý.
2. Mở **Sữa Rửa Mặt Dịu Nhẹ Rau Má 80 ml**, chọn **Bộ đôi · 80 ml** và thêm hai bộ. Áp mã `BACNINH10` cho đơn từ 250.000 ₫.
3. Chọn địa chỉ có sẵn ở Bắc Ninh và chọn **Thanh toán khi nhận hàng** hoặc **Thanh toán trực tuyến**. Đặt đơn rồi ghi mã đơn và mã bảo mật để tra cứu. Để thử giao dịch thất bại, thêm `&kiem-thu=1` vào URL thanh toán nếu đã áp mã, hoặc `?kiem-thu=1` nếu chưa có tham số. Chọn thanh toán trực tuyến và dùng mục **Kết quả giao dịch**.
4. Mở quản trị, xác nhận đơn rồi chuyển qua **Đang giao** và **Đã giao**. Quay lại hồ sơ đã đặt đơn để đánh giá, gửi phiếu hỗ trợ hoặc yêu cầu đổi trả. Vào quản trị để duyệt và xác nhận nhận lại hàng.
5. Mở **Nghiên cứu** để xem Recall@10 và NDCG@10 của ba phương pháp xếp hạng.

### Trình diễn gợi ý combo

1. Mở [Nước Tẩy Trang Dịu Nhẹ](https://nhan0o22.github.io/hasaki-bac-ninh-demo/#/san-pham/face-02). Trong bản Windows, tìm cùng tên sản phẩm. Dưới phần mua hàng, xem combo **Làm sạch kép**.
2. Bỏ chọn một món mua kèm để xem giá lẻ, rồi chọn lại và bấm **Thêm 3 món vào giỏ**. Mở giỏ để thấy dòng giảm combo. Thử xóa một trong ba món khi giỏ chỉ có một bộ. Giảm giá sẽ được tính lại.
3. Mở **Kem Chống Nắng Daily UV SPF50** để xem combo ban ngày. Mở **Tinh Chất Hyaluronic B5** để xem combo buổi tối. So sánh món mua kèm giữa hai hồ sơ bằng cách mở lại cùng sản phẩm.

Nếu giỏ có nhiều bộ dùng chung món, hệ thống xét làm sạch kép, ban ngày rồi buổi tối. Mã ưu đãi áp dụng khi giá trị hàng lẻ đạt mức tối thiểu. Hàng đã hưởng giảm combo được tính riêng.

Trên GitHub Pages, mở **Tài khoản → Chuyển sang quản trị → Vào trang quản trị**. Dữ liệu của từng phiên trở về trạng thái ban đầu khi tải lại trang. Bản Windows lưu dữ liệu vào SQLite. Cả hai bản dùng thông tin và giao dịch mô phỏng.

## Quản trị

- **Tổng quan** — Mở danh sách phù hợp từ ô **SKU hết hàng** (tồn 0), **SKU sắp hết** (tồn 1–5), đơn chờ, đổi trả hoặc phiếu hỗ trợ.
- **Hàng hóa** — Danh mục, thương hiệu, sản phẩm, SKU, kho và ưu đãi. Dùng **Ẩn và lưu trữ** để ngừng hiển thị hoặc **Khôi phục hiển thị** để bật lại. **Xóa vĩnh viễn** áp dụng cho mục chưa có tham chiếu.
- **Combo** — Chọn **Sửa** để đổi tên, mức giảm từ 1–50%, bật hoặc tắt và thêm hoặc bỏ sản phẩm theo từng bước. Mục **Chưa đủ hàng** chỉ bước thiếu sản phẩm đang bán và còn tồn.
- **Tìm và sửa tồn** — Tìm theo mã SKU, mã hoặc tên sản phẩm. Có thể kết hợp danh mục, thương hiệu, trạng thái và mức tồn. Bấm **Sửa tồn** bên cạnh SKU để lưu số lượng mới. Nếu có thay đổi trong lúc sửa, bấm **Tải lại tồn kho** để xem số mới.
- **Bán hàng** — Quản lý trạng thái đơn, giao hàng, đổi trả và phiếu hỗ trợ.
- **Khách hàng** — Khóa hoặc mở tài khoản thử, ẩn hoặc hiện đánh giá. Bản Windows kết thúc phiên đang mở của tài khoản bị khóa.

### Thêm hoặc thay ảnh

1. Vào **Sản phẩm và kho**, chọn **Thêm sản phẩm** hoặc mở **Sửa** một sản phẩm.
2. Trong mục **Ảnh sản phẩm**, chọn tệp JPG, PNG hoặc WebP tối đa 5 MB. Trên bản Windows, có thể dán link HTTPS dẫn trực tiếp đến tệp ảnh rồi bấm **Nhập ảnh**. Dùng ảnh bạn có quyền sử dụng. Nếu nguồn không tải được, chọn tệp từ máy.
3. Kiểm tra bản xem trước rồi bấm **Lưu sản phẩm và tồn kho**. Chọn **Dùng ảnh mặc định** để bỏ ảnh do quản trị thêm.

Bản Windows lưu bản sao ảnh trong SQLite, kể cả ảnh nhập từ link. Chỉ lúc nhập link mới cần Internet. Trên GitHub Pages, ảnh tải từ máy có hiệu lực trong tab hiện tại và mất khi tải lại.

## Sao lưu và khôi phục SQLite

Các lệnh sau chạy trực tiếp từ gói offline. Khi chạy từ mã nguồn, dùng `node` thay cho `.\runtime\node.exe`.

```powershell
.\runtime\node.exe scripts/database-copy.mjs backup 'data/ban-sao.sqlite'
.\runtime\node.exe scripts/database-copy.mjs restore 'data/ban-sao.sqlite' '../Hasaki-khoi-phuc/hasaki-bac-ninh.sqlite'
$env:HBN_DB = (Resolve-Path -LiteralPath '../Hasaki-khoi-phuc/hasaki-bac-ninh.sqlite').Path
.\Cai-dat-va-chay.cmd
```

Lệnh khôi phục yêu cầu đường dẫn mới. Chạy `Remove-Item Env:HBN_DB -ErrorAction SilentlyContinue` trong PowerShell để quay về CSDL mặc định. Tệp sao lưu giữ tài khoản, đơn hàng, cấu hình combo và ảnh do quản trị thêm. Khi nâng cấp, đặt tệp khôi phục bằng `HBN_DB` rồi khởi động bản mới để tự bổ sung bảng còn thiếu.

Nếu cổng đã được dùng, đóng server đang chạy hoặc đặt `$env:HBN_PORT = '4176'` rồi mở lại. Nếu trình duyệt chưa mở, truy cập địa chỉ in trong cửa sổ lệnh. Nếu thiếu tệp, giải nén lại toàn bộ ZIP vào thư mục trống.

## Chuyển sang tài khoản GitHub khác

**Chuyển quyền sở hữu.** Trong repo gốc, vào **Settings → General → Danger Zone → Transfer** rồi nhập tài khoản đích. Sau khi tài khoản mới chấp nhận, chạy `git remote set-url origin https://github.com/TAI-KHOAN-MOI/TEN-REPO.git`. [Tài liệu GitHub về chuyển repo](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)

**Sao chép sang repo mới.** Tạo repo công khai rỗng rồi chạy `git remote add ban-moi https://github.com/TAI-KHOAN-MOI/TEN-REPO.git` và `git push ban-moi main`. Lịch sử Git của nhánh `main` được đẩy sang repo mới. Issue và pull request thuộc repo gốc.

Ở repo đích, vào **Settings → Pages → Source → GitHub Actions** rồi chạy workflow **Deploy educational demo**. Dùng URL mới `https://TAI-KHOAN-MOI.github.io/TEN-REPO/`. GitHub không tự chuyển hướng URL Pages cũ. [Tài liệu GitHub về cấu hình Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Kiểm thử và đóng gói

```powershell
npm.cmd test
npm.cmd run evaluate
npm.cmd run data:export
npx.cmd playwright install chromium
npm.cmd run build:pages
npm.cmd run test:e2e
```

Để tạo lại ZIP, chạy `powershell.exe -NoProfile -File .\scripts\package-windows.ps1` từ thư mục clone trên Windows x64 có Git, Node.js và Internet. Kết quả nằm trong `artifacts/`, gồm ZIP và tệp kiểm tra SHA-256. Có thể chỉ định `-Database`, `-OutputDirectory` hoặc `-NodeArchive`. Xem thêm [mô hình dữ liệu và phương pháp đánh giá](DATA.md).
