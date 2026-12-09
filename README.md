# Hasaki – Bắc Ninh | Hệ thống gợi ý sản phẩm

Website mô phỏng phục vụ đề tài **Nghiên cứu hệ thống gợi ý trong thương mại điện tử và cá nhân hóa sản phẩm tại Hasaki – Chi nhánh Bắc Ninh**.

[Mở website](https://nhan0o22.github.io/hasaki-bac-ninh-demo/) · [Hướng dẫn sử dụng và bàn giao](docs/HUONG-DAN.md) · [Mô hình dữ liệu và phương pháp đánh giá](docs/DATA.md)

## Phạm vi

- **Mua sắm** — Duyệt danh mục và thương hiệu, tìm kiếm, chọn biến thể, đặt hàng, tra cứu và yêu cầu đổi trả.
- **Cá nhân hóa** — Xếp hạng theo độ phổ biến, nội dung và mô hình kết hợp. Trang nghiên cứu so sánh các phương pháp bằng Recall@10 và NDCG@10 trên dữ liệu mô phỏng.
- **Quản trị** — Quản lý danh mục, thương hiệu, sản phẩm, SKU, tồn kho, ưu đãi, đơn hàng, yêu cầu hỗ trợ, tài khoản và đánh giá.

## Kiến trúc

Giao diện sử dụng React, TypeScript và Vite. Bản trên GitHub Pages giữ dữ liệu trong phiên trình duyệt. Bản chạy trên Windows sử dụng Express và SQLite để lưu dữ liệu qua các lần khởi động.

Đây là dự án nghiên cứu độc lập, không liên kết với Hasaki. Dữ liệu và giao dịch phục vụ mô phỏng.
