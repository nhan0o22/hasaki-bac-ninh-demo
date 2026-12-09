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

- Bố cục mua sắm, giỏ hàng và quy trình đổi trả được tham khảo từ website Hasaki vào ngày 09/12/2026. [Website Hasaki](https://hasaki.vn/) · [Hướng dẫn đặt hàng](https://hotro.hasaki.vn/huong-dan-dat-hang.html) · [Chính sách đổi trả](https://hotro.hasaki.vn/doi-tra-hoan-tien.html)
- Ảnh bìa và ảnh minh họa sản phẩm được tạo bằng ImageGen. Các ảnh WebP trong `public/images/` dùng cho danh mục mô phỏng.

<!-- ImageGen · public/images/hero-editorial.webp
Wide 3:1 editorial skincare photograph, no text or logos. On the right half, assorted unbranded amber and frosted glass skincare bottles on low ivory stone risers with a small eucalyptus sprig. Soft studio daylight, muted jade green background, subtle shadows, understated premium aesthetic. Leave the left 45% dark jade and empty for an HTML headline. No seasonal decor.
-->
