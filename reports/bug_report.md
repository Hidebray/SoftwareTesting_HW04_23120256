# Báo Cáo Lỗi (Bug Report) — HW04: Automation Testing

> **Môn học:** Kiểm thử phần mềm (Software Testing) – FIT@HCMUS  
> **Sinh viên:** Trần Đại Hiệp — **MSSV:** `23120256`  
> **Hệ thống kiểm thử (SUT):** EShop (`eshop-sut/backend` `:3000`, `frontend-web` `:5173`, `frontend-admin` `:5174`)  
> **Trang GitHub Issues Công Khai:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues)  
> **Tiêu chuẩn bằng chứng:** **100% ảnh chụp RAW nguyên bản (Rule 9)** trích trực tiếp từ lần chạy thất bại của Playwright và trình duyệt trên GitHub Issues — không vẽ khung đỏ, không mũi tên, không chèn chữ đè.

---

## 1. Tổng Quan Danh Sách Lỗi Đã Xác Minh Tự Động & Log GitHub Issues

Qua 9 lượt chạy đa trình duyệt (`FR-02`, `FR-08`, `FR-13` × `Chromium`, `Firefox`, `WebKit`), bộ kiểm thử tự động đã phát hiện và tái hiện **100% đồng nhất trên cả 3 trình duyệt** tổng cộng **17 lỗi UI/API thực tế** (tương ứng **69 lượt FAIL**), được ghi nhận thành **16 GitHub Issues (`#1`–`#16`)** đang ở trạng thái `OPEN`.

| Issue | Bug ID | Tính Năng | Mức Độ | Thành Phần | Failing Automated TC(s) | Liên Kết GitHub Issue |
| :-: | :--- | :---: | :---: | :--- | :--- | :--- |
| `#1` | `BUG_FR02_01` | `FR-02` | **CRITICAL** | Backend (`server.js:54`) | `TC_FR02_08` | [Issue #1](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/1) |
| `#2` | `BUG_FR02_02` | `FR-02` | **HIGH** | Backend (`server.js:57`) | `TC_FR02_10` | [Issue #2](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/2) |
| `#3` | `BUG_FR02_03` | `FR-02` | **CRITICAL** | Frontend (`Login.jsx`) | `TC_FR02_12` | [Issue #3](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/3) |
| `#4` | `BUG_FR02_04 & 06` | `FR-02` | **MEDIUM** | Frontend (`Login.jsx`) | `TC_FR02_13` | [Issue #4](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/4) |
| `#5` | `BUG_FR02_05` | `FR-02` | **MEDIUM** | Frontend (`Login.jsx`) | `TC_FR02_06`, `TC_FR02_07` | [Issue #5](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/5) |
| `#6` | `BUG_FR02_07` | `FR-02` | **LOW** | Frontend (`Login.jsx`) | `TC_FR02_14` | [Issue #6](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/6) |
| `#7` | `BUG_FR02_09` | `FR-02` | **MEDIUM** | Frontend (`Login.jsx`) | `TC_FR02_11` | [Issue #7](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/7) |
| `#8` | `BUG_FR08_01` | `FR-08` | **CRITICAL** | Frontend (`Checkout.jsx`) | `TC_FR08_12` | [Issue #8](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/8) |
| `#9` | `BUG_FR08_02` | `FR-08` | **CRITICAL** | Backend (`server.js:297-309`) | `TC_FR08_06..10` | [Issue #9](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/9) |
| `#10` | `BUG_FR08_03` | `FR-08` | **HIGH** | Frontend (`Checkout.jsx`) | `TC_FR08_14` | [Issue #10](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/10) |
| `#11` | `BUG_FR08_04` | `FR-08` | **MEDIUM** | Frontend (`Checkout.jsx`) | `TC_FR08_13` | [Issue #11](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/11) |
| `#12` | `BUG_FR08_05` | `FR-08` | **HIGH** | Frontend + Backend | `TC_FR08_05` | [Issue #12](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/12) |
| `#13` | `BUG_FR13_01` | `FR-13` | **CRITICAL** | Admin (`Dashboard.jsx`) | `TC_FR13_09`, `10`, `11` | [Issue #13](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/13) |
| `#14` | `BUG_FR13_02` | `FR-13` | **CRITICAL** | Backend (`server.js:100-110`) | `TC_FR13_04` | [Issue #14](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/14) |
| `#15` | `BUG_FR13_03` | `FR-13` | **MEDIUM** | Admin (`Dashboard.jsx`) | `TC_FR13_12` | [Issue #15](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/15) |
| `#16` | `BUG_FR13_04` | `FR-13` | **HIGH** | Backend (`server.js:550`) + `Orders.jsx` | `TC_FR13_13` | [Issue #16](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/16) |

> **Ghi chú về `BUG_FR02_08` (ngoài phạm vi Web UI E2E):** Trong 18 lỗi nền ở HW02, `BUG_FR02_08` (lưu mật khẩu dạng plaintext trong bảng `users` của SQLite — `TC_SEC_FR02_01`) là lỗi kiểm thử tầng CSDL white-box không quan sát trực tiếp được qua DOM trình duyệt nên được giải trình trong mục *Non-Automated TCs* của `HW04_Main_Report.md`. Issue `#4` gộp `BUG_FR02_04` và `BUG_FR02_06` vì cùng là lỗi nhãn/tiêu đề trên trang `/login` được kiểm bởi `TC_FR02_13`.

---

## 2. Ảnh Chụp Bằng Chứng Trang GitHub Issues (Rule 9 — RAW)

### 2.1 Danh sách đầy đủ 16 GitHub Issues trên kho công khai

![Danh sách 16 GitHub Issues trên Hidebray/SoftwareTesting_HW04_23120256](../proof-image/github-issues/github_issues_list_raw.png)

### 2.2 Ảnh chụp chi tiết đại diện trên GitHub Issues (kèm ảnh RAW hiển thị trực tiếp)

**Đại diện FR-02 — Issue `#3` (`BUG_FR02_03`):**

![Chi tiết GitHub Issue #3 (FR-02)](../proof-image/github-issues/github_issue_03_fr02_detail_raw.png)

**Đại diện FR-08 — Issue `#8` (`BUG_FR08_01`):**

![Chi tiết GitHub Issue #8 (FR-08)](../proof-image/github-issues/github_issue_08_fr08_detail_raw.png)

**Đại diện FR-13 — Issue `#13` (`BUG_FR13_01`):**

![Chi tiết GitHub Issue #13 (FR-13)](../proof-image/github-issues/github_issue_13_fr13_detail_raw.png)

---

## 3. Chi Tiết Từng Lỗi Theo Tính Năng (16 GitHub Issues)

### Nhóm A — Feature `FR-02: Login & Account Lockout` (`Issues #1 – #7`)

#### 3.1 `BUG_FR02_01` — Khóa tài khoản sớm sau 2 lần sai vì đếm `+2` mỗi lần (`Issue #1`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/1](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/1)
- **Mức độ:** **CRITICAL** | **Thành phần:** Backend (`eshop-sut/backend/server.js`, line 54) | **TC FAIL:** `TC_FR02_08` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-02`):** Mỗi lần sai mật khẩu chỉ được tăng bộ đếm thêm `+1`; chỉ khóa tài khoản khi sai liên tiếp `>= 3` lần.
- **Các bước tái hiện:** (1) Đăng ký user cô lập qua `POST /api/register`; (2) Đăng nhập sai mật khẩu đúng 2 lần liên tiếp tại `/login`; (3) Ở lần thứ 3 nhập mật khẩu **đúng**.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng HTTP `200 OK` cấp JWT token (mới sai 2 lần < 3). Thực tế trả HTTP `403 Forbidden` (*"Tài khoản đã bị khóa"*) vì backend tính `newAttempts = user.login_attempts + 2` (sau 2 lần đã bằng `4 >= 3`).

![BUG_FR02_01 Raw Proof](../proof-image/bugs/BUG_FR02_01_lockout_increment_by_2_raw.png)

#### 3.2 `BUG_FR02_02` — Thời gian khóa tài khoản là 180s thay vì 30s theo SRS (`Issue #2`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/2](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/2)
- **Mức độ:** **HIGH** | **Thành phần:** Backend (`eshop-sut/backend/server.js`, line 57) | **TC FAIL:** `TC_FR02_10` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-02`):** Thời gian khóa tài khoản trong môi trường demo là `30 giây`.
- **Các bước tái hiện:** (1) Kích hoạt khóa tài khoản user cô lập (HTTP 403); (2) Chờ `31 giây` (> ngưỡng 30s); (3) Đăng nhập lại bằng mật khẩu đúng.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng HTTP `200 OK` (tự động mở khóa sau 30s). Thực tế vẫn trả HTTP `403 Forbidden` vì backend gắn `Date.now() + 180000` (180s = 3 phút).

![BUG_FR02_02 Raw Proof](../proof-image/bugs/BUG_FR02_02_lockout_duration_180s_raw.png)

#### 3.3 `BUG_FR02_03` — Ô nhập mật khẩu dùng `type="text"`, hiển thị rõ mật khẩu (`Issue #3`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/3](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/3)
- **Mức độ:** **CRITICAL (Security)** | **Thành phần:** Frontend Web (`Login.jsx`) | **TC FAIL:** `TC_FR02_12` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-22`):** Ô nhập mật khẩu phải có `type="password"` để ẩn ký tự nhạy cảm.
- **Các bước tái hiện:** Mở `/login`, nhập `MySecretPassword123!` vào ô mật khẩu và kiểm tra thuộc tính `type`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng `type="password"` và che ký tự. Thực tế render `type="text"`, lộ nguyên chuỗi mật khẩu trên màn hình.

![BUG_FR02_03 Raw Proof](../proof-image/bugs/BUG_FR02_03_plaintext_password_input_raw.png)

#### 3.4 `BUG_FR02_04 & BUG_FR02_06` — Sai tiêu đề `"Đăng Ký"`, nhãn `"Username"` và nút tiếng Anh `"Sign In"` (`Issue #4`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/4](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/4)
- **Mức độ:** **MEDIUM** | **Thành phần:** Frontend Web (`Login.jsx`) | **TC FAIL:** `TC_FR02_13` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-21`):** Giao diện phải thống nhất tiếng Việt và hiển thị đúng nghiệp vụ đăng nhập (`Đăng nhập`, `Email`, `Đăng nhập`).
- **Các bước tái hiện:** Mở `/login` và kiểm tra tiêu đề `<h2>`, nhãn ô email và văn bản nút submit.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng tiêu đề `Đăng nhập`, nhãn `Email`, nút `Đăng nhập`. Thực tế hiển thị tiêu đề `Đăng Ký`, nhãn `Username` và nút `Sign In`.

![BUG_FR02_04_06 Raw Proof](../proof-image/bugs/BUG_FR02_04_06_login_heading_label_button_raw.png)

#### 3.5 `BUG_FR02_05` — Ô Email dùng `type="text"` thay vì `type="email"`, bỏ qua validate HTML5 (`Issue #5`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/5](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/5)
- **Mức độ:** **MEDIUM** | **Thành phần:** Frontend Web (`Login.jsx`) | **TC FAIL:** `TC_FR02_06`, `TC_FR02_07` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-02`, `FR-22`):** Ô nhập email phải có `type="email"` để trình duyệt chặn chuỗi sai định dạng ngay phía client.
- **Các bước tái hiện:** Mở `/login`, nhập `testeshop.com` hoặc `test@` rồi bấm submit.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng `type="email"`, `validity.typeMismatch === true`, chặn không gửi `POST /api/login`. Thực tế là `type="text"`, `typeMismatch === false`, và request vẫn gửi thẳng lên API.

![BUG_FR02_05 Raw Proof](../proof-image/bugs/BUG_FR02_05_email_input_missing_html5_type_raw.png)

#### 3.6 `BUG_FR02_07` — Banner thông báo lỗi nằm dưới nút submit thay vì phía trên (`Issue #6`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/6](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/6)
- **Mức độ:** **LOW** | **Thành phần:** Frontend Web (`Login.jsx`) | **TC FAIL:** `TC_FR02_14` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-22`):** Thông báo lỗi của biểu mẫu phải hiển thị **phía trên** nút gửi.
- **Các bước tái hiện:** Mở `/login`, nhập sai tài khoản/mật khẩu và đo `boundingBox().y` của banner lỗi so với nút submit.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng `errorBox.y + errorBox.height <= submitBox.y`. Thực tế banner lỗi đỏ hiển thị ở bên dưới nút `Sign In` (`errorBox.y > submitBox.y`).

![BUG_FR02_07 Raw Proof](../proof-image/bugs/BUG_FR02_07_error_banner_below_submit_raw.png)

#### 3.7 `BUG_FR02_09` — Ô mật khẩu thiếu ràng buộc client `minLength="8"` (`Issue #7`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/7](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/7)
- **Mức độ:** **MEDIUM** | **Thành phần:** Frontend Web (`Login.jsx`) | **TC FAIL:** `TC_FR02_11` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-01`, `FR-02`):** Mật khẩu yêu cầu tối thiểu 8 ký tự; giá trị biên `L=7` (`Pass12!`) cần bị ràng buộc client `minlength="8"` cảnh báo (`validity.tooShort === true`).
- **Các bước tái hiện:** Mở `/login`, gõ 7 ký tự `Pass12!` bằng `pressSequentially()` và kiểm tra thuộc tính `minlength` cùng `validity.tooShort`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng `minlength="8"` và `validity.tooShort === true`. Thực tế thiếu thuộc tính `minlength` (`null`) và `tooShort === false`.

![BUG_FR02_09 Raw Proof](../proof-image/bugs/BUG_FR02_09_missing_password_minlength_raw.png)

---

### Nhóm B — Feature `FR-08: Checkout (Web)` (`Issues #8 – #12`)

#### 3.8 `BUG_FR08_01` — Giao diện Checkout render `<input type="number">` cho phép sửa tự do tổng tiền (`Issue #8`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/8](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/8)
- **Mức độ:** **CRITICAL (Security)** | **Thành phần:** Frontend Web (`Checkout.jsx`) | **TC FAIL:** `TC_FR08_12` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-08`):** Tổng tiền thanh toán phải được tính tự động từ giỏ hàng và chỉ đọc (read-only), không cho phép người dùng chỉnh sửa trực tiếp.
- **Các bước tái hiện:** Đăng nhập, thêm 1 sản phẩm (`4,000,000 ₫`) vào giỏ, đi tới `/checkout` và kiểm tra DOM phần tổng tiền.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng 0 thẻ `<input type="number">` cho tổng tiền. Thực tế hiển thị một ô `<input type="number">` đang bật cho phép sửa bất kỳ giá trị nào.

![BUG_FR08_01 Raw Proof](../proof-image/bugs/BUG_FR08_01_editable_total_amount_input_raw.png)

#### 3.9 `BUG_FR08_02` — Backend `POST /api/checkout` tin tưởng `total_amount` do client gửi lên (`Issue #9`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/9](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/9)
- **Mức độ:** **CRITICAL (Security)** | **Thành phần:** Backend (`eshop-sut/backend/server.js`, lines 297–309) | **TC FAIL:** `TC_FR08_06..10` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-08`):** Backend phải tự tính lại tổng tiền từ giá niêm yết trên server và từ chối HTTP `400` khi `total_amount` bị giả mạo.
- **Các bước tái hiện:** Thêm sản phẩm `4,000,000 ₫`, đi tới `/checkout`, sửa ô tổng tiền thành `0`, `-1`, `1`, `3999999`, hoặc `4000001` rồi bấm `Xác Nhận Thanh Toán`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng backend từ chối HTTP `400 Bad Request`. Thực tế backend trả HTTP `200 OK` (*"Thanh toán thành công!"*) và lưu thẳng số tiền giả mạo (`0 ₫`, `-1 ₫`, `1 ₫`...) vào bảng `orders`.

![BUG_FR08_02 Raw Proof](../proof-image/bugs/BUG_FR08_02_backend_accepts_tampered_total_raw.png)

#### 3.10 `BUG_FR08_03` — Không xóa giỏ hàng sau khi thanh toán thành công (`Issue #10`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/10](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/10)
- **Mức độ:** **HIGH** | **Thành phần:** Frontend Web (`Checkout.jsx`) | **TC FAIL:** `TC_FR08_14` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-08`):** Sau khi đặt hàng thành công, giỏ hàng phải được làm rỗng tự động.
- **Các bước tái hiện:** Thanh toán thành công 1 sản phẩm (`Thanh toán thành công!`), sau đó bấm liên kết `Giỏ hàng` trên thanh điều hướng để về `/cart`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng giỏ hàng trống (`0` dòng sản phẩm, hiện `"Giỏ hàng của bạn đang trống"`). Thực tế sản phẩm vừa mua vẫn còn nguyên trong bảng giỏ hàng do `Checkout.jsx` không gọi `clearCart()`.

![BUG_FR08_03 Raw Proof](../proof-image/bugs/BUG_FR08_03_cart_not_cleared_after_checkout_raw.png)

#### 3.11 `BUG_FR08_04` — Trang Checkout thiếu ô nhập Địa chỉ giao hàng bắt buộc (`Issue #11`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/11](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/11)
- **Mức độ:** **MEDIUM** | **Thành phần:** Frontend Web (`Checkout.jsx`) | **TC FAIL:** `TC_FR08_13` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-08`):** Form thanh toán cần thu thập thông tin địa chỉ giao hàng (`shipping_address`).
- **Các bước tái hiện:** Mở `/checkout` khi đã có sản phẩm trong giỏ và kiểm tra tất cả các ô nhập liệu.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng tồn tại `<input>`/`<textarea>` nhập địa chỉ giao hàng. Thực tế hoàn toàn không có trường địa chỉ nào; đơn hàng tạo ra có `shipping_address = NULL`.

![BUG_FR08_04 Raw Proof](../proof-image/bugs/BUG_FR08_04_missing_shipping_address_field_raw.png)

#### 3.12 `BUG_FR08_05` — Cho phép thanh toán thành công khi giỏ hàng rỗng (`N=0`) (`Issue #12`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/12](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/12)
- **Mức độ:** **HIGH** | **Thành phần:** Frontend Web (`Checkout.jsx`) & Backend (`server.js`) | **TC FAIL:** `TC_FR08_05` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-08`):** Không được phép tạo đơn hàng khi giỏ hàng có `0` sản phẩm (UI khóa nút hoặc backend trả HTTP `400`).
- **Các bước tái hiện:** Đăng nhập với giỏ hàng rỗng, truy cập `/checkout` và bấm `Xác Nhận Thanh Toán`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng nút bị vô hiệu hóa hoặc API trả HTTP `400`. Thực tế nút vẫn kích hoạt và `POST /api/checkout` trả HTTP `200 OK`, tạo đơn hàng ma `0 ₫`.

![BUG_FR08_05 Raw Proof](../proof-image/bugs/BUG_FR08_05_empty_cart_checkout_allowed_raw.png)

---

### Nhóm C — Feature `FR-13: Dashboard (Web Admin)` (`Issues #13 – #16`)

#### 3.13 `BUG_FR13_01` — Admin Dashboard nhân đôi KPI Tổng doanh thu (`total_amount * 2`) (`Issue #13`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/13](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/13)
- **Mức độ:** **CRITICAL** | **Thành phần:** Frontend Admin (`eshop-sut/frontend-admin/src/pages/Dashboard.jsx`) | **TC FAIL:** `TC_FR13_09`, `TC_FR13_10`, `TC_FR13_11` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-13`):** KPI `Tổng doanh thu (Delivered)` phải bằng tổng chính xác `total_amount` của các đơn có `status = 'delivered'`.
- **Các bước tái hiện:** Tạo 1 đơn `300,000 ₫`, chuyển trạng thái `pending -> confirmed -> shipping -> delivered` rồi kiểm tra Dashboard `:5174`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng doanh thu tăng đúng `+300,000 ₫` (`delta = A`). Thực tế tăng gấp đôi thành `600.000 ₫` (`delta = 2 × A` trên mọi giá trị biên: `1 -> 2`, `299,999 -> 599,998`, `300,001 -> 600,002`).

![BUG_FR13_01 Raw Proof](../proof-image/bugs/BUG_FR13_01_doubled_delivered_revenue_kpi_raw.png)

#### 3.14 `BUG_FR13_02` — Lỗ hổng phân quyền BFLA: JWT khách hàng gọi được `/api/admin/*` và mở được Admin Dashboard (`Issue #14`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/14](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/14)
- **Mức độ:** **CRITICAL (Security)** | **Thành phần:** Backend (`server.js`, lines 100–110, 494–523) | **TC FAIL:** `TC_FR13_04` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-12`, `SEC-03`):** Mọi endpoint `/api/admin/*` bắt buộc xác thực cả JWT hợp lệ lẫn `role === 'admin'`, từ chối HTTP `403 Forbidden` với khách hàng thường.
- **Các bước tái hiện:** Lấy JWT của tài khoản khách hàng (`role = 'user'`), gọi `GET /api/admin/orders` & `/api/admin/users`, sau đó tiêm token đó vào `localStorage.adminToken` tại `:5174` và reload.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng API trả HTTP `403` và UI Admin chặn truy cập. Thực tế API trả HTTP `200 OK` lộ toàn bộ đơn hàng/người dùng và giao diện Admin Dashboard hiển thị đầy đủ dữ liệu.

![BUG_FR13_02 Raw Proof](../proof-image/bugs/BUG_FR13_02_bfla_customer_access_admin_api_raw.png)

#### 3.15 `BUG_FR13_03` — KPI `Tổng số đơn hàng` tính gộp cả đơn đã hủy (`canceled`) (`Issue #15`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/15](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/15)
- **Mức độ:** **MEDIUM** | **Thành phần:** Frontend Admin (`Dashboard.jsx`) | **TC FAIL:** `TC_FR13_12` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-13`):** KPI tổng số đơn hàng hoạt động cần loại trừ các đơn có trạng thái `canceled`.
- **Các bước tái hiện:** Ghi nhận KPI `Tổng số đơn hàng`, tạo 1 đơn mới rồi chuyển sang `canceled`, reload Dashboard.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng số đơn hàng hoạt động không đổi (`delta = 0`). Thực tế tăng thêm `+1` vì Dashboard đếm thô `orders.length` không lọc trạng thái `canceled`.

![BUG_FR13_03 Raw Proof](../proof-image/bugs/BUG_FR13_03_total_orders_includes_canceled_raw.png)

#### 3.16 `BUG_FR13_04` — Máy trạng thái đơn hàng cho phép chuyển bất hợp lệ `canceled -> delivered` (`Issue #16`)
- **GitHub Issue:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/16](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues/16)
- **Mức độ:** **HIGH** | **Thành phần:** Backend (`server.js:550`) & Admin UI (`Orders.jsx`) | **TC FAIL:** `TC_FR13_13` (`Chromium`, `Firefox`, `WebKit`)
- **Vi phạm SRS (`FR-10`, `FR-18`):** `canceled` là trạng thái kết thúc; giao diện không được hiển thị nút chuyển sang `Đã giao` và API phải trả HTTP `400`.
- **Các bước tái hiện:** Tạo 1 đơn hàng, hủy sang `canceled`, mở tab `Đơn hàng` tại `:5174` và gửi `PUT /api/admin/orders/:id/status` với `{"status": "delivered"}`.
- **Kỳ vọng vs. Thực tế:** Kỳ vọng không có nút `Đánh dấu Đã giao` và API trả HTTP `400`. Thực tế dòng đơn `Đã hủy` vẫn hiển thị nút xanh `Đánh dấu Đã giao` và backend cố tình cho phép (`if (currentStatus === 'canceled' && status === 'delivered') isValidTransition = true;`) trả HTTP `200 OK`.

![BUG_FR13_04 Raw Proof](../proof-image/bugs/BUG_FR13_04_canceled_to_delivered_transition_raw.png)

---

## 4. Tóm Tắt Bonus Bugs Từ Demo Agent Skill (`FR-05`)

Khi tái sử dụng Skill `web-automation-tester` cho tính năng thứ 4 (`FR-05: Product Listing & Search` tại `demo-skill-fr05/`), bộ kiểm thử tự động tiếp tục phát hiện **8 lỗi SUT bổ sung** đồng nhất trên cả 3 trình duyệt:
- `BUG_FR05_01` (`TC_FR05_12`): Ảnh sản phẩm thiếu mô tả `alt=""`.
- `BUG_FR05_02` (`TC_FR05_13`): Đơn vị tiền tệ hiển thị `VND` thay vì `₫`.
- `BUG_FR05_03` (`TC_FR05_09` — **CRITICAL Security**): Lỗ hổng **Reflected XSS** qua `dangerouslySetInnerHTML={{ __html: search }}` trong `Home.jsx`.
- `BUG_FR05_04` (`TC_FR05_10`, `TC_FR05_11` — **CRITICAL Security**): Lỗ hổng **SQL Injection** trên `GET /api/products?search=` (`' OR '1'='1` trả toàn bộ sản phẩm; `'` trả HTTP 500 rò rỉ thông báo lỗi SQLite).
- `BUG_FR05_05` (`TC_FR05_08`): Không có thông báo empty-state khi không tìm thấy sản phẩm.
- `BUG_FR05_06` (`TC_FR05_14`): Trang Home có tới 2 thẻ `<h1>`.
- `BUG_FR05_07` (`TC_FR05_15`): Không hiển thị trạng thái loading khi gọi API danh sách sản phẩm.
- `BUG_FR05_08` (`TC_FR05_16`): Bấm `Thêm vào giỏ` không có badge số lượng hay toast thông báo phản hồi.
