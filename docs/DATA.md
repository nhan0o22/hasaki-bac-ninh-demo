# Dữ liệu, nghiệp vụ và nguồn mẫu

Website dùng dữ liệu mô phỏng gồm 8 nhóm, 160 sản phẩm, 320 SKU, 200 hồ sơ nghiên cứu và 5.000 sự kiện. Script sinh dữ liệu cố định trong `shared/seed.ts`. Lệnh `npm run data:export` tạo `data/dataset.json` để dùng trong báo cáo.

## Cấu trúc SQLite

```mermaid
erDiagram
    CATALOG_GROUPS ||--o{ PRODUCTS : organizes
    BRANDS ||--o{ PRODUCTS : identifies
    PRODUCTS ||--|{ SKUS : lists
    PRODUCTS ||--o{ ACTIVITY : receives
    PROFILES ||--o{ ACTIVITY : creates
    PROFILES ||--o| CREDENTIALS : signs_in
    ORDERS ||--|| PAYMENTS : charges
    ORDERS ||--o{ RETURNS : requests
    SKUS ||--o{ RETURNS : restores
    ORDERS ||--o{ REVIEWS : qualifies
    PRODUCTS ||--o{ REVIEWS : receives
    ORDERS ||--o{ TICKETS : supports
```

Phiên khách và phiên đăng nhập có định danh riêng. Giỏ và yêu thích lưu theo định danh phiên hoặc tài khoản. Đơn lưu dòng hàng cùng tên, giá và SKU tại thời điểm mua. Trạng thái đơn, dòng hàng, lịch sử và giá được lưu dưới dạng JSON trong SQLite. Khóa tham chiếu bảo vệ quan hệ SKU, trả hàng, thanh toán và đánh giá. Checkout ghi tồn kho, đơn, giao dịch và xoá giỏ trong một transaction SQLite. Khóa duy nhất `(actor, request_key)` chống trùng đơn khi gửi lại.

Quyền tra cứu công khai cần cả mã đơn và mã bảo mật. Chỉ chủ đơn gửi được đánh giá, hỗ trợ và đổi trả. Quản trị điều phối giao hàng, xử lý yêu cầu, cập nhật tồn kho và mã giảm giá. Khi nhận một phần hàng trả, tiền hàng hoàn theo phần đã nhận và phân bổ giảm giá theo giá trị dòng hàng. Hoàn toàn bộ đơn bao gồm phí giao mô phỏng.

Migration `catalog-v2` lưu danh mục và thương hiệu ở bảng riêng. Ứng dụng kiểm tra các quan hệ danh mục và thương hiệu khi cập nhật sản phẩm. ID danh mục và ID thương hiệu là khóa ổn định. Tên thương hiệu từ dữ liệu v1 vẫn dùng được ở link lọc cũ. Mục đang được tham chiếu có thể lưu trữ để giữ lịch sử. Phiên khách bị khóa bị thu hồi và đánh giá được ẩn khỏi cửa hàng theo cờ kiểm duyệt.

## Đánh giá gợi ý

Hệ thống xếp hạng kết hợp với 50% nội dung, 30% hành vi và 20% phổ biến. Xem, yêu thích, thêm giỏ và mua có trọng số lần lượt 1, 3, 4, 6. Cửa sổ xu hướng là 60 ngày. Khi chưa có hồ sơ, hệ thống dùng độ phổ biến của lượt mua. Chia tập theo thời gian, đánh giá trên các lượt mua sau mốc 22/03/2026 UTC. Loại sản phẩm không hợp lệ khỏi tập gợi ý. Recall@10 và NDCG@10 trung bình qua các hồ sơ đủ điều kiện.

## Nguồn tham chiếu

- Bố cục trang chủ, danh mục, sản phẩm và giỏ hàng dựa trên giao diện công khai được quan sát ngày 09/12/2026. Luồng checkout tham chiếu hướng dẫn công khai khi trang giỏ yêu cầu đăng nhập. [Hasaki](https://hasaki.vn/) · [Hướng dẫn đặt hàng](https://hotro.hasaki.vn/huong-dan-dat-hang.html) · [Đổi trả](https://hotro.hasaki.vn/doi-tra-hoan-tien.html)
- Playwright dùng để chụp mốc desktop và mobile, đối chiếu và kiểm thử. PerfectClone lưu trang chủ, nhưng có 33 URL tài nguyên không tải được. SingleFile lưu một bản HTML trang chủ bằng Chromium. Các bản chụp và HTML nằm trong `.research/`, được Git bỏ qua. [PerfectClone](https://github.com/eshaangulati123/rea-website) · [SingleFile](https://github.com/gildas-lormeau/SingleFile) · [Playwright](https://github.com/microsoft/playwright)
- Trang chủ dùng bố cục thanh khuyến mãi, header xanh, banner chính và hai banner phụ, danh mục nhanh và Flash deals. Trang danh mục có dải thương hiệu và bộ lọc cạnh lưới. Trang chi tiết dùng thư viện ảnh, nhóm chọn SKU và cột thông tin giao hàng. Khác biệt chủ yếu là ảnh, nội dung khuyến mãi, dữ liệu sản phẩm, thông tin kho Bắc Ninh và nhãn demo. Màn thanh toán tham chiếu quy trình trong hướng dẫn vì màn giỏ công khai hiển thị hộp đăng nhập.
- ImageGen tích hợp tạo ảnh banner lễ hội đỏ với bộ ba mỹ phẩm và ảnh gói sản phẩm tám nhóm trên nền trắng. Ảnh đã tối ưu dưới dạng WebP trong `public/images/`. Một ảnh minh họa được dùng chung theo nhóm sản phẩm.

<details>
<summary>Prompt ImageGen</summary>

> Very wide horizontal 3.5:1 online pharmacy / beauty mega sale banner background, for December in Vietnam. Glossy bright festive winter red color, photographic-vivid e-commerce advertising. Split composition: left 42% is a quieter uninterrupted deep saturated red gradient with soft glitter and room for headline overlay. On the RIGHT half display a line of three unrelated unbranded skincare packages: amber dropper, pale lavender paper box, and cream jar, each on a separate polished red circular pedestal, modest golden bokeh and a small gift box. Subtle green fir sprigs at far edges, mild snow sparkle. No people, no typography, no letters, no logos or watermarks. Image fills banner, sharp vivid lighting, horizon consistent. Main products fully visible within central height, as image will be cropped into a wide 3.5:1 strip.

> Create a landscape product photography 4 by 2 perfectly aligned contact sheet, 8 equal rectangular cells, precisely no gaps no margins, for a Vietnamese cosmetics supermarket catalog mockup. Each cell a separate front-facing attractive multi-coloured fictional retail pack photographed against a totally pure white studio background. Center each pack horizontally and vertically with 20 percent padding all around; generous whitespace. From left to right top row: tall bright cyan gentle cleanser pump with small invented typography; a coral-pink modern lipstick with separate casing; an apricot body lotion pump bottle; green and yellow shampoo bottle with cap. Lower row from left: white and sky blue toothbrush/oral hygiene boxed set; frosted lilac perfume bottle and cap; mint green with orange fictional vitamin pill bottle; pastel blue beauty accessory boxed cotton pads. All packages entirely fictional, no existing brand marks, no readable text needed. Crisp front-lit studio ecommerce photography, clean true whites and saturated colorful accents. No overarching text or decorations. Landscape 2:1 canvas or widest possible.

</details>
