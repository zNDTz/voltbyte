# Voltbyte

Cửa hàng linh kiện PC bằng JavaScript, Node.js và SQL. Bản demo hỗ trợ tìm kiếm theo thông số, tài khoản Voltbyte, đăng nhập Google, giỏ hàng và lịch sử đơn mô phỏng.

## Chạy trên máy

Dùng Node.js 22.14 trở lên. Từ thư mục `voltbyte` trong PowerShell, chạy `npm.cmd ci` để cài thư viện, sau đó chạy `npm.cmd start` và mở http://localhost:3000. Máy chủ tự tạo `data/voltbyte.sqlite`, áp dụng các migration SQL và nạp 8 sản phẩm khi danh mục trống. Có thể đặt biến môi trường `PORT` và `VOLTBYTE_DB` để đổi cổng hoặc tệp dữ liệu.

## Tài khoản và đăng nhập Google

Mở biểu tượng người dùng trên thanh trên cùng để tạo tài khoản Voltbyte, đăng nhập, sửa tên hiển thị, xem lại đơn hàng hoặc đăng xuất. Khi đăng nhập, giỏ khách được cộng vào giỏ tài khoản (tối đa 99 cho mỗi linh kiện) và các đơn của phiên khách được chuyển vào lịch sử của tài khoản đó.

### Kết nối Google

1. Mở [Google Auth Platform](https://console.cloud.google.com/auth/clients), chọn hoặc tạo dự án Voltbyte. Trong **Branding**, khai báo tên ứng dụng và email hỗ trợ. Trong **Audience**, chọn đối tượng phù hợp. Nếu dùng **External** ở trạng thái **Testing**, thêm email dùng thử trong **Test users**.
2. Vào **Clients → Create client → Web application**. Thêm `http://localhost`, `http://localhost:3000` và `https://voltbyte-pc-studio.sacredredwood4.chatgpt.site` vào **Authorized JavaScript origins**. Bản này dùng nút Google Identity Services với popup và callback JavaScript.
3. Chép **Client ID** dạng `….apps.googleusercontent.com`. Trong PowerShell tại thư mục `voltbyte`, dùng `Copy-Item .env.example .env` cho lần đầu. Mở tệp `.env`, điền giá trị vào dòng `GOOGLE_CLIENT_ID=`, lưu rồi khởi động lại máy chủ. Luồng này chỉ dùng Client ID công khai.
4. Với bản Sites, đặt biến môi trường `GOOGLE_CLIENT_ID` cho cùng Site và triển khai lại. Mở cửa hàng đúng địa chỉ đã đăng ký, nhấn biểu tượng tài khoản rồi chọn nút Google. Cổng truy cập riêng tư của Sites vẫn áp dụng cho bản trực tuyến.

Voltbyte xác minh chữ ký và các trường của Google ID token trên backend, dùng mã người dùng Google để nhận diện tài khoản. Tên hiển thị có thể chỉnh trong Voltbyte. Phiên đăng nhập được quản lý bằng cookie HttpOnly trong 30 ngày. [Tài liệu Google Identity](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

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
| POST | `/api/orders` | Tạo đơn với mã yêu cầu, phiên bản giỏ, người nhận, điện thoại, địa chỉ, phương thức giao và thanh toán; gửi lại cùng mã sẽ nhận lại đơn đã tạo |
| GET | `/api/orders` | Lịch sử đơn của khách hoặc tài khoản đang đăng nhập |
| GET, PATCH | `/api/account` | Đọc hồ sơ hoặc sửa tên hiển thị |
| POST | `/api/auth/register`, `/api/auth/login` | Đăng ký và đăng nhập bằng tên người dùng |
| POST | `/api/auth/google`, `/api/auth/logout` | Đăng nhập Google hoặc kết thúc phiên |

Ở bước thanh toán mô phỏng, giao tiêu chuẩn miễn phí với đơn từ 5.000.000 ₫, giao nhanh tính 55.000 ₫ và giao tiêu chuẩn tính 30.000 ₫ cho đơn thấp hơn. Chuyển khoản chỉ là lựa chọn demo, không phát sinh thanh toán. Đơn và thông tin nhận hàng được lưu để xem trong lịch sử. Hãy dùng thông tin giả lập khi thử sản phẩm.

Các yêu cầu có nội dung dùng JSON. Khi giỏ đã thay đổi ở tab khác, API trả 409 và giao diện tải lại giỏ. Máy chủ tính lại phí giao và tổng đơn từ dữ liệu sản phẩm trong cơ sở dữ liệu.

## Bảo mật tài khoản và phiên

- API yêu cầu xác thực nguồn và CSRF token theo phiên cho các thao tác thay đổi dữ liệu. Cookie phiên dùng `HttpOnly`, `SameSite=Lax` và `Secure` khi chạy HTTPS.
- Mật khẩu được băm bằng bcrypt cost 12. Đăng nhập giới hạn 12 lần mỗi tên tài khoản và 80 lần mỗi địa chỉ IP trong 10 phút. Mật khẩu sai trả thông báo chung.
- Người dùng local có thể đổi mật khẩu. Khi đổi, phiên hiện tại được cấp token mới và các phiên khác bị thu hồi. Tài khoản Google không có mật khẩu Voltbyte.
- Trang áp dụng Content Security Policy, chặn nhúng iframe, giảm lộ referrer và tắt camera, microphone, định vị cùng thanh toán trình duyệt.
- Thông tin giao hàng trong đơn mô phỏng vẫn được lưu trong SQLite/D1. Chỉ nhập dữ liệu giả khi chạy demo.

## Kiểm thử và build

Chạy `npm test` để kiểm tra với SQLite tạm. Để tạo bản triển khai Sites, chạy `npm ci` rồi `npm run build`. Sau khi sửa schema, dùng `npm run db:generate` để tạo migration tiếp theo.
