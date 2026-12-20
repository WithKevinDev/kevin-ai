# Kevin AI

Kevin AI là chatbot trên web, được host bằng Cloudflare Pages.

## Dùng thử

Mở [https://kevin-ai.pages.dev](https://kevin-ai.pages.dev), rồi nhắn với Kevin. Bạn có thể:

- Tạo project và nhiều cuộc trò chuyện; danh sách chat được lưu trong trình duyệt trên thiết bị.
- Đính kèm ảnh để Kevin xem và trò chuyện về ảnh.
- Chọn **Sửa ảnh**, đính kèm ảnh rồi mô tả điều muốn thay đổi.
- Bật **Tạo ảnh**, nhập mô tả rồi gửi để tạo ảnh bằng Cloudflare Workers AI.

## Chạy trên máy

Mở `index.html` trong trình duyệt để xem giao diện. Các tính năng AI cần Pages Function chạy trên Cloudflare.

## Cách hoạt động

- `index.html` là giao diện chat.
- `functions/chat.js` gọi Cloudflare Workers AI cho hội thoại, xem ảnh, sửa ảnh và tạo ảnh.
- Cloudflare Pages lấy mã từ nhánh `main` và tự deploy sau mỗi lần cập nhật GitHub.

Lưu ý: Workers AI có hạn mức miễn phí theo tài khoản; nếu dùng vượt hạn mức, Cloudflare có thể tính phí theo mức sử dụng. [Bảng giá Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/).
