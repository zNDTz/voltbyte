# Voltbyte

Cửa hàng linh kiện PC bằng JavaScript, Node.js và SQL. Bản demo hỗ trợ tìm kiếm theo thông số, giỏ hàng khách và lịch sử đơn mô phỏng.

## Chạy trên máy

Dùng Node.js 22.14 trở lên. Từ thư mục dự án, chạy `npm start` rồi mở http://127.0.0.1:3000. Máy chủ tự tạo `data/voltbyte.sqlite`, áp dụng các migration SQL và nạp 8 sản phẩm khi danh mục trống. Có thể đặt biến môi trường `PORT` và `VOLTBYTE_DB` để đổi cổng hoặc tệp dữ liệu.

## Thiết kế

- `public/` chứa giao diện. Danh mục được tải từ API, tìm kiếm và lọc được thực hiện trên các sản phẩm đã tải.
- `server/api.mjs` xử lý danh mục, phiên khách, giỏ hàng và đơn hàng. Cookie HttpOnly nhận diện phiên khách. Giữ cookie để xem lại giỏ và đơn trên cùng trình duyệt.
- `server/local.mjs` phục vụ cả API và giao diện bằng Node.js. Bản Sites dùng `server/worker.mjs` với Cloudflare D1. Hai môi trường có cơ sở dữ liệu riêng và dùng chung logic xử lý.
- `db/schema.js` và `drizzle/` quản lý các bảng `products`, `carts`, `orders` và `order_lines`. Khi đặt hàng, máy chủ lấy giá từ SQL rồi lưu đơn, chi tiết và cập nhật giỏ trong một giao dịch.

## API

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| GET | `/api/products` | Danh mục kèm thông số kỹ thuật |
| POST | `/api/session` | Mở hoặc tiếp tục phiên khách |
| GET | `/api/cart` | Đọc giỏ và số phiên bản |
| PUT | `/api/cart` | Gửi `productId`, `quantity` và `revision` để đổi số lượng |
| POST | `/api/orders` | Tạo đơn với `requestId` (UUID v4) và `revision`; gửi lại cùng mã sẽ nhận lại đơn đã tạo |
| GET | `/api/orders` | Lịch sử đơn của phiên khách |

Các yêu cầu có nội dung dùng JSON. Khi giỏ đã thay đổi ở tab khác, API trả 409 và giao diện tải lại giỏ.

## Kiểm thử và build

Chạy `npm test` để kiểm tra với SQLite tạm. Để tạo bản triển khai Sites, chạy `npm ci` rồi `npm run build`. Sau khi sửa schema, dùng `npm run db:generate` để tạo migration tiếp theo.
