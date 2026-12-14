# Báo Cáo Chính (Main Report) — HW04: Automation Testing (AI-First + Human Review)

> **Môn học:** Kiểm thử phần mềm (Software Testing) – FIT@HCMUS  
> **Bài tập:** `HW04-AI` — Automation Testing  
> **Sinh viên:** Trần Đại Hiệp — **MSSV:** `23120256`  
> **Email:** `23120256@student.hcmus.edu.vn`  
> **Hệ thống kiểm thử (SUT):** EShop (`eshop-sut/backend` `:3000`, `frontend-web` `:5173`, `frontend-admin` `:5174`) — [https://github.com/ttbhanh/eshop-sut](https://github.com/ttbhanh/eshop-sut)  
> **Công cụ chính:** Playwright (`@playwright/test` `v1.59.1`, TypeScript) trên 3 trình duyệt (`Chromium`, `Firefox`, `WebKit`) + Custom Attributable HTML Reporter  
> **Chiến lược triển khai:** **Generic Skill-First** (Xây dựng Agent Skill `web-automation-tester` 100% project-agnostic → Áp dụng cho 3 tính năng HW04 → Tái sử dụng demo trên tính năng thứ 4 `FR-05`)  
> **Chuẩn Bloom-AI:** **G9.2 (Apply)**, **G9.3 (Analyse)**, **G9.4 (Collaborate)**  
> **Public GitHub Repository:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256](https://github.com/Hidebray/SoftwareTesting_HW04_23120256)  
> **GitHub Issues (16 Issues / 17 UI-API Bugs):** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues)  
> **Demo Video (Task 2 — Mục 6 & 11):** *Không quay video YouTube — đã chủ động tự trừ trọn 15/15 điểm trong bảng tự đánh giá (`README.md`); đính kèm kịch bản tham khảo tại `reports/demo_video_script.md`.*  
> **Agent Skill Demo Video (Mục 7):** *Không quay video YouTube — đã chủ động tự trừ 5/10 điểm ở tiêu chí Agent Skills (Tổng điểm tự đánh giá: `080/100`); nộp đầy đủ Skill 0% hardcode, sơ đồ kiến trúc, static validator và bằng chứng chạy thật 3 trình duyệt trên `FR-05`.*

---

## 1. Tổng Quan & Lựa Chọn Bộ 3 Tính Năng Kế Thừa Từ HW02

Theo Mục 5 đề bài `2026.HW04.Automation Testing_En.pdf`, bài tập tự động hóa **đúng 3 tính năng Web** đã chọn ở HW02 thuộc 3 nhóm **Pool A, Pool B, Pool C** (0% trùng lặp với thành viên khác trong nhóm) và **không sử dụng Pool D (Mobile App)** do phạm vi HW04 là kiểm thử tự động giao diện Web.

| STT | Pool | Tính Năng (SRS) | Ứng Dụng & URL | Số TC HW02 | Số TC Automate HW04 | File Dữ Liệu DDT | Spec Cuối Cùng |
| :-: | :-: | :--- | :--- | :-: | :-: | :--- | :--- |
| **1** | **Pool A** | **FR-02:** Login & Account Lockout | `frontend-web` (`http://localhost:5173/login`) | 23 | **14 TCs** *(≥ 12)* | `test-data/fr02_login.json` | `tests/specs/fr02_login.spec.ts` |
| **2** | **Pool B** | **FR-08:** Checkout (Web) | `frontend-web` (`http://localhost:5173/checkout`) | 19 | **14 TCs** *(≥ 12)* | `test-data/fr08_checkout.json` | `tests/specs/fr08_checkout.spec.ts` |
| **3** | **Pool C** | **FR-13:** Dashboard (Web Admin) | `frontend-admin` (`http://localhost:5174/`) | 20 | **14 TCs** *(≥ 12)* | `test-data/fr13_dashboard.json` | `tests/specs/fr13_dashboard.spec.ts` |
| **Tổng** | **3 Pools** | **3 Web Features Chính** | **2 Web Apps + Backend API** | **62** | **42 TCs** *(≥ 36)* | **3 file JSON tách biệt** | **3 file `.spec.ts` chính** |
| *Demo* | *Pool A* | ***FR-05:** Product Listing & Search* | *`frontend-web` (`http://localhost:5173/`)* | *—* | ***16 TCs** (Demo Skill)* | *`demo-skill-fr05/fr05_search.json`* | *`demo-skill-fr05/fr05_search.spec.ts`* |

### Tóm Tắt Kết Quả Thực Thi Tổng Thể (9 Browser Runs Chính + 3 Runs Demo)

- **Số tính năng chính:** `3` (`FR-02`, `FR-08`, `FR-13`), tổng cộng **42 test cases** tự động hóa (`14` TCs/tính năng).
- **Ma trận đa trình duyệt chính:** `3 tính năng × 3 trình duyệt (Chromium, Firefox, WebKit)` = **9 lượt chạy độc lập**, tổng cộng **126 lượt thực thi test case**:
  - **Passed:** `57 / 126` (`45.2%`)
  - **Failed:** `69 / 126` (`54.8%`) — **100% ca FAIL là lỗi thực tế của SUT** (tuyệt đối không có lỗi script hay flaky test; kết quả đồng nhất 100% giữa Chromium, Firefox và WebKit).
  - **Flaky / Skipped:** `0 / 126`.
- **Tổng số lỗi SUT xác minh tự động:** **17 UI/API bugs** được log thành **16 GitHub Issues (`#1`–`#16`)** kèm ảnh chụp RAW tuân thủ Rule 9 (Issue `#4` gộp `BUG_FR02_04` và `BUG_FR02_06` trên cùng trang Login; ngoài ra có `1` lỗi white-box SQLite `BUG_FR02_08` giải trình ở Mục 8).
- **Demo tái sử dụng Agent Skill (`FR-05`):** `16 TCs × 3 trình duyệt` = **48 lượt thực thi** (`21 PASS / 27 FAIL`, `0 flaky`), phát hiện thêm **8 bonus SUT bugs** (`BUG_FR05_01..08`, bao gồm Reflected XSS và SQL Injection).

---

## 2. Kiến Trúc Agent Skill `web-automation-tester` (Mục 7 — Chiến Lược Skill-First)

Thay vì viết prompt rời rạc cho từng tính năng, toàn bộ HW04 được triển khai theo chiến lược **Generic Skill-First**: xây dựng trước một Agent Skill hoàn toàn **project-agnostic** tại `.agents/skills/web-automation-tester/` và đồng bộ 1-1 (khớp SHA-256 trên 6/6 file) sang `agent-skill/skills/web-automation-tester/`.

### 2.1 Nguyên Tắc Không Hardcode & Cấu Hình Ngoài

- **0% thông tin dự án bên trong Skill:** Kiểm tra tự động bằng regex xác nhận không tồn tại chuỗi `eshop`, `23120256`, `5173`, `5174`, `Hidebray` trong `SKILL.md`, 3 file `references/*.md` hay 2 script trong `scripts/`.
- Toàn bộ tham số dự án (`runner_id`, `apps`, `paths`, `thresholds`, `isolation.db_reset_command`, `features`) được truyền từ file cấu hình ngoài:
  - `agent-skill/run_config.eshop.yaml`: áp dụng cho bộ 3 tính năng chính `FR-02`, `FR-08`, `FR-13`.
  - `agent-skill/run_config.demo_fr05.yaml`: tái sử dụng nguyên vẹn Skill cho tính năng thứ 4 `FR-05` mà **không sửa 1 dòng code nào trong Skill**.

### 2.2 Giao Thức 5 Giai Đoạn (5-Stage Protocol)

```text
[Inputs: SRS + Live SUT + run_config.yaml]
        │
        ▼
Stage 1: Spec & DOM Reconnaissance ──► [HUMAN GATE 1: Chốt phạm vi TCs, Locator Map, Isolation Plan]
        │
        ▼
Stage 2: Step-by-Step AI Synthesis (Cấm One-Shot)
         ├── Pass 2A: Externalized DDT Data (test-data/*.json)
         ├── Pass 2B: Page Object Model (tests/pages/*.ts) & API Fixtures (tests/fixtures/sut-helpers.ts)
         └── Pass 2C: Raw-AI Spec (tests/raw-ai/*.raw.spec.ts — lưu nguyên bản làm baseline đối chiếu)
        │
        ▼
Stage 3: Deterministic Static Validation (scripts/validate_automation_suite.py)
         ├── Kiểm tra quota TC >= 12 (kể cả vòng lặp DDT filter)
         ├── Kiểm tra tách dữ liệu DDT (.json/.csv), cấm hardcode inline
         ├── Kiểm tra đa dạng >= 3 nhóm Assertion Patterns
         ├── Chặn anti-patterns (test.only, test.skip không @justified-skip, XPath tuyệt đối, waitForTimeout không @justified-wait)
         └── Kiểm tra cấu hình >= 3 trình duyệt trong playwright.config.ts
         (Nếu FAIL -> Inner Retry Loop tối đa 2 vòng -> chỉ PASS khi validator xác định đạt)
        │
        ▼
Stage 4: Human Review, Fix & Gap Analysis ──► [HUMAN GATE 2: Xác nhận 100% FAIL còn lại là SUT bug thật]
         ├── Chạy bản raw-ai trên SUT thật -> phân loại 5 nhóm lỗi AI & 3 nguyên nhân gốc
         ├── Chuyển sang tests/specs/*.spec.ts -> sửa từng lỗi với Git commit riêng
         └── Quy tắc vàng: TUYỆT ĐỐI không hạ yếu assertion để che giấu SUT bug
        │
        ▼
Stage 5: Multi-Browser Matrix Execution, Attributable HTML Reporting & Defect Triage
         ├── Reset SQLite sạch (scripts/reset_sut.ps1) trước mỗi lượt browser
         ├── Đóng dấu 2 lớp ("Run by: {runner_id}" + ISO 8601) qua attribution-reporter.ts + stamp_html_report.mjs
         └── Phân loại FAIL: Script Defect (quay lại Stage 4) vs. Real SUT Defect (Rule 9 RAW screenshot + GitHub Issue)
```

### 2.3 Kết Quả Kiểm Định Tĩnh Xác Định (`validate_automation_suite.py`)

Cả bộ 3 tính năng chính và tính năng demo `FR-05` đều vượt qua 100% các cổng kiểm định tĩnh (chạy bằng Python stdlib, không để LLM tự chấm):

| Cấu Hình (`--config`) | Chế Độ | Feature | Quota TCs | DDT External | Assertion Patterns | Anti-Patterns | Trình Duyệt | Trạng Thái |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `run_config.eshop.yaml` | `final` | `FR-02` | `14 / 12` | OK | `5 / 3` | `0` | Chromium, Firefox, WebKit | **PASS** |
| `run_config.eshop.yaml` | `final` | `FR-08` | `14 / 12` | OK | `5 / 3` | `0` | Chromium, Firefox, WebKit | **PASS** |
| `run_config.eshop.yaml` | `final` | `FR-13` | `14 / 12` | OK | `5 / 3` | `0` | Chromium, Firefox, WebKit | **PASS** |
| `run_config.demo_fr05.yaml` | `raw` | `FR-05` | `15 / 12` | OK | `5 / 3` | `0` | Chromium, Firefox, WebKit | **PASS** |
| `run_config.demo_fr05.yaml` | `final` | `FR-05` | `16 / 12` | OK | `5 / 3` | `0` | Chromium, Firefox, WebKit | **PASS** |

---

## 3. Thiết Kế Data-Driven Testing (DDT), POM, 5 Assertion Patterns & Cô Lập Đa Trình Duyệt

### 3.1 Tách Dữ Liệu DDT & Kiến Trúc Page Object Model

- **100% Data-Driven:** Toàn bộ đầu vào, ngưỡng biên BVA, tài khoản, kỳ vọng HTTP Status, kỳ vọng chuỗi thông báo và hợp đồng GUI được tách ra `test-data/fr02_login.json`, `test-data/fr08_checkout.json`, `test-data/fr13_dashboard.json`. Các file `.spec.ts` đọc dữ liệu động qua `import` và lặp qua từng nhóm kịch bản bằng `for (const tc of data.testCases.filter(...))` hoặc `getCaseById(...)`.
- **Page Object Model (POM) gọn sạch:**
  - `tests/pages/LoginPage.ts`: định vị cấu trúc bên trong `main > div:has(> form)` để tránh vỡ test do các lỗi nhãn/heading thực tế của SUT (`Đăng Ký`, `Username`, `Sign In`), cung cấp `submitAndWaitForLoginResponse` và `getInputValidity`.
  - `tests/pages/CheckoutPage.ts`: bao gói luồng SPA `Home (/) -> Cart (/cart) -> Checkout (/checkout)` (vì `CartContext` lưu trên bộ nhớ React, reload trực tiếp sẽ mất giỏ hàng), chuẩn hóa tiền tệ xuyên ICU (`parseCurrencyVnd` xử lý `\u00A0` và `\u202F`), và xử lý dialog không deadlock (`submitCheckoutExpectingDialogAndResponse`).
  - `tests/pages/AdminDashboardPage.ts`: đồng bộ React hydration (`waitForOrdersHydrated`) chống race condition đọc nhầm `"0 ₫"` ban đầu trên Firefox/WebKit, xử lý native `window.alert()` an toàn (`submitLoginExpectingDialog`), và parser tiền tệ `parseAdminCurrencyVnd`.
  - `tests/fixtures/sut-helpers.ts`: các API helpers (`registerFreshUser`, `loginViaApi`, `getAdminToken`, `createOrderViaApi`, `updateOrderStatusViaApi`) giúp tạo tài khoản và đơn hàng riêng biệt cho từng test case.

### 3.2 Áp Dụng 5 Nhóm Assertion Patterns Khác Nhau (Vượt Chuẩn ≥ 3)

| Nhóm Pattern | Kỹ Thuật / API Playwright Sử Dụng | Ví Dụ Áp Dụng Trong Bộ Suite |
| :--- | :--- | :--- |
| **1. Visibility & Text** | `toBeVisible()`, `toBeHidden()`, `toHaveText()`, `toContainText()`, `toMatch()` | Kiểm tra tiêu đề, nhãn form, banner lỗi, màn hình `Thanh toán thành công!`, định dạng tiền tệ `₫`, badge trạng thái đơn hàng (`Đã giao`, `Đã hủy`) |
| **2. URL, Attribute & HTML5 Constraint** | `toHaveURL()`, `toHaveAttribute()`, `toHaveValue()`, `toHaveClass()`, `input.validity` (`valueMissing`, `typeMismatch`, `tooShort`) | Kiểm tra redirect `/` vs `/login`, kiểm tra `type="email"`, `type="password"`, `minlength="8"`, màu class `bg-green-100`/`bg-red-100`, giá trị input tổng tiền |
| **3. Count, State & Visual Geometry** | `toHaveCount()`, `isDisabled()`, `toBeEnabled()`, `boundingBox()` | Đếm số mục giỏ hàng `summaryItems`, đếm `editableTotalInput` (`0`), `shippingAddressInputs` (`1`), nút `Đánh dấu Đã giao` (`0`), đo tọa độ `errorBox.y + errorBox.height <= submitBox.y` và vị trí sidebar/KPI cards |
| **4. Browser Storage & Native Dialogs** | `window.localStorage.getItem('token' / 'adminToken')`, `page.on/once('dialog')` | Kiểm tra phát hành/xóa JWT `token`/`adminToken` sau đăng nhập/đăng xuất/token giả; bắt và xác minh nội dung `window.alert()` (`Lỗi khi thanh toán`, `Bạn không phải là admin!`, `Đăng nhập thất bại`) |
| **5. Network & API Contract** | `page.waitForResponse()`, `request.get/post/put()`, `postDataJSON()`, `response.json()` | Kiểm tra HTTP Status (`200`, `400`, `401`, `403`), xác minh JSON request gửi đi (`total_amount`, `items`, `coupon_id`), JSON response trả về (`orderId`, `discount_amount`, `error`), và chặn request `POST /api/login` bằng `page.on('request')` |

### 3.3 Cơ Chế Anti-AI-Cheat 2 Lớp Cho 9 HTML Reports (Mục 6 & Mục 11)

Để mỗi HTML report đều chứng minh rõ nguồn gốc thực thi thật (`"Run by: 23120256"` + ISO 8601 timestamp) mà **tuyệt đối không can thiệp vào dữ liệu Pass/Fail/Trace/Screenshot gốc của Playwright**, hệ thống áp dụng đồng bộ 2 lớp:

1. **Lớp 1 — Native Playwright Metadata (`playwright.config.ts`):** Truyền `metadata: { runBy: 'Run by: 23120256', studentId: '23120256', executedAtISO: RUN_TIMESTAMP, feature, browser }` trực tiếp vào `report.json` của Playwright.
2. **Lớp 2 — Custom Attribution Reporter (`reporters/attribution-reporter.ts` + `stamp_html_report.mjs`):** Sau khi Playwright xuất xong `index.html`, cập nhật thẻ `<title>` và tiêm một thanh banner định danh cố định ngay đầu `<body>` hiển thị `Run by: 23120256 | Executed at (ISO): ... | Feature: ... | Browser: ...`, sau đó chạy `stamp_html_report.mjs --verify` để kiểm chứng tự động.
3. **Cô lập DB & Trình duyệt (`scripts/run_matrix_9_reports.mjs` + `scripts/reset_sut.ps1`):** Trước mỗi lượt chạy trong 9 lượt (`3 features × 3 browsers`), script tự động dừng backend, xóa/tái khởi tạo SQLite sạch về trạng thái seed gốc, khởi động lại backend, chạy Playwright với `workers: 1`, `locale: 'vi-VN'`, `timezoneId: 'Asia/Ho_Chi_Minh'`, và tạo Hub tổng hợp `html-reports/index.html`.

---

## 4. Ma Trận Thực Thi 9 Browser Runs & Chi Tiết 42 Test Cases

### 4.1 Kết Quả Thực Thi 9 Lượt Chạy Độc Lập (3 Features × 3 Browsers)

| # | Tính Năng | Trình Duyệt | Thời Điểm Chạy (ISO 8601) | Tổng TCs | Passed | Failed *(SUT Bugs)* | Flaky / Skip | Attribution Check (`Run by: 23120256` + ISO) | Đường Dẫn HTML Report |
| :-: | :--- | :---: | :---: | :-: | :-: | :-: | :-: | :---: | :--- |
| 1 | `FR-02` | `chromium` | `2026-12-14T04:27:11.072Z` | 14 | 6 | 8 | 0 / 0 | **VERIFIED** | `html-reports/fr02-chromium/index.html` |
| 2 | `FR-02` | `firefox` | `2026-12-14T04:29:13.608Z` | 14 | 6 | 8 | 0 / 0 | **VERIFIED** | `html-reports/fr02-firefox/index.html` |
| 3 | `FR-02` | `webkit` | `2026-12-14T04:31:29.564Z` | 14 | 6 | 8 | 0 / 0 | **VERIFIED** | `html-reports/fr02-webkit/index.html` |
| 4 | `FR-08` | `chromium` | `2026-12-14T04:33:29.561Z` | 14 | 5 | 9 | 0 / 0 | **VERIFIED** | `html-reports/fr08-chromium/index.html` |
| 5 | `FR-08` | `firefox` | `2026-12-14T04:34:32.088Z` | 14 | 5 | 9 | 0 / 0 | **VERIFIED** | `html-reports/fr08-firefox/index.html` |
| 6 | `FR-08` | `webkit` | `2026-12-14T04:36:03.269Z` | 14 | 5 | 9 | 0 / 0 | **VERIFIED** | `html-reports/fr08-webkit/index.html` |
| 7 | `FR-13` | `chromium` | `2026-12-14T04:37:10.403Z` | 14 | 8 | 6 | 0 / 0 | **VERIFIED** | `html-reports/fr13-chromium/index.html` |
| 8 | `FR-13` | `firefox` | `2026-12-14T04:37:32.664Z` | 14 | 8 | 6 | 0 / 0 | **VERIFIED** | `html-reports/fr13-firefox/index.html` |
| 9 | `FR-13` | `webkit` | `2026-12-14T04:38:44.103Z` | 14 | 8 | 6 | 0 / 0 | **VERIFIED** | `html-reports/fr13-webkit/index.html` |
| **Tổng** | **3 Features** | **9 Runs** | **Hub:** `2026-12-14T04:39:12.293Z` | **126** | **57** | **69** | **0 / 0** | **9/9 VERIFIED** | `html-reports/index.html` |

**Phân tích Cross-Browser Parity:** Cả 3 trình duyệt (`Chromium`, `Firefox`, `WebKit`) cho ra **tập hợp ca PASS và ca FAIL giống hệt nhau 100%** trên cả 3 tính năng (`0` sai lệch trình duyệt, `0` flaky). Điều này chứng minh mọi vấn đề timing, ICU currency whitespace (`\u00A0`/`\u202F`), native dialog và React hydration đã được xử lý triệt để ở Stage 4.

### 4.2 Chi Tiết Kết Quả 14 Test Cases — Feature A (`FR-02: Login & Account Lockout`)

| TC ID | Truy Vết HW02 | Loại | Mô Tả Kịch Bản | Chromium / Firefox / WebKit | Bug SUT Xác Nhận |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `TC_FR02_01` | `TC_DT_FR02_01` | Positive | Đăng nhập hợp lệ (`test@eshop.com` / `Test1234!`) -> HTTP 200, redirect `/`, có `token` | **PASS** (3/3) | — |
| `TC_FR02_02` | `TC_DT_FR02_02` | Negative | Email chưa đăng ký -> HTTP 401, giữ `/login`, hiện banner lỗi chung | **PASS** (3/3) | — |
| `TC_FR02_03` | `TC_DT_FR02_03` | Negative | User cô lập sai mật khẩu 1 lần -> HTTP 401, chưa khóa (lần sau đăng nhập đúng HTTP 200) | **PASS** (3/3) | — |
| `TC_FR02_04` | `TC_DT_FR02_04` | Negative | Email rỗng -> HTML5 `required` chặn submit (`valueMissing=true`, 0 request API) | **PASS** (3/3) | — |
| `TC_FR02_05` | `TC_DT_FR02_05` | Negative | Password rỗng -> HTML5 `required` chặn submit (`valueMissing=true`, 0 request API) | **PASS** (3/3) | — |
| `TC_FR02_06` | `TC_DT_FR02_06` | Negative | Email thiếu `@` (`testeshop.com`) -> phải là `type="email"` & chặn gửi API | **FAIL** (3/3) | `BUG_FR02_05` (Issue `#5`) |
| `TC_FR02_07` | `EMAIL_IEP_03` | Edge | Email thiếu domain (`test@`) -> phải là `type="email"` & chặn gửi API | **FAIL** (3/3) | `BUG_FR02_05` (Issue `#5`) |
| `TC_FR02_08` | `TC_BVA_FR02_02` | BVA `N=2` | Sai 2 lần liên tiếp rồi nhập đúng -> phải HTTP 200 (chưa đủ ngưỡng 3 lần) | **FAIL** (3/3) | `BUG_FR02_01` (Issue `#1`) |
| `TC_FR02_09` | `TC_BVA_FR02_03/04` | BVA `N≥3` | Tài khoản đã khóa nhập đúng mật khẩu -> từ chối HTTP 403, không cấp token | **PASS** (3/3) | — |
| `TC_FR02_10` | `TC_BVA_FR02_07` | BVA `T=31s` | Tài khoản khóa chờ 31s (> 30s SRS) rồi đăng nhập đúng -> phải mở khóa HTTP 200 | **FAIL** (3/3) | `BUG_FR02_02` (Issue `#2`) |
| `TC_FR02_11` | `TC_BVA_FR02_08/09` | BVA `L=7/8` | Nhập mật khẩu 7 ký tự (`Pass12!`) -> phải có `minlength="8"` & `validity.tooShort=true` | **FAIL** (3/3) | `BUG_FR02_09` (Issue `#7`) |
| `TC_FR02_12` | `TC_GUI_FR02_02` | GUI / Sec | Ô mật khẩu phải có `type="password"` để ẩn ký tự | **FAIL** (3/3) | `BUG_FR02_03` (Issue `#3`) |
| `TC_FR02_13` | `TC_GUI_FR02_01/04` | GUI | Tiêu đề `Đăng nhập`, nhãn `Email`/`Mật khẩu`, nút `Đăng nhập` | **FAIL** (3/3) | `BUG_FR02_04 & 06` (Issue `#4`) |
| `TC_FR02_14` | `TC_GUI_FR02_05` | GUI Layout | Banner lỗi phải nằm phía trên nút submit (`errorBox.y + height <= submitBox.y`) | **FAIL** (3/3) | `BUG_FR02_07` (Issue `#6`) |

### 4.3 Chi Tiết Kết Quả 14 Test Cases — Feature B (`FR-08: Checkout Web`)

| TC ID | Truy Vết HW02 | Loại | Mô Tả Kịch Bản | Chromium / Firefox / WebKit | Bug SUT Xác Nhận |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `TC_FR08_01` | `TC_DT_FR08_01`, `TC_BVA_FR08_08` | Positive `N=1` | Thanh toán 1 SP (`4,000,000 ₫`) -> HTTP 200, hiện `Thanh toán thành công!` | **PASS** (3/3) | — |
| `TC_FR08_02` | `TC_BVA_FR08_09` | Positive `N=2` | Thanh toán 2 SP (`10,000,000 ₫`) -> tổng khớp, payload khớp, HTTP 200 | **PASS** (3/3) | — |
| `TC_FR08_03` | `FR-08 + FR-09` | Positive | Áp mã `BIGBUY` (-50,000 ₫ -> `3,950,000 ₫`) -> checkout + `/api/coupon-usage` HTTP 200 | **PASS** (3/3) | — |
| `TC_FR08_04` | `TC_DT_FR08_02` | Negative Auth | Guest chưa đăng nhập bấm thanh toán -> HTTP 401 + alert `Lỗi khi thanh toán` | **PASS** (3/3) | — |
| `TC_FR08_05` | `TC_DT_FR08_03`, `TC_BVA_FR08_07` | BVA `N=0` | User đã đăng nhập checkout giỏ rỗng (`0` SP) -> phải chặn hoặc HTTP 400 | **FAIL** (3/3) | `BUG_FR08_05` (Issue `#12`) |
| `TC_FR08_06` | `TC_DT_FR08_05`, `TC_BVA_FR08_02` | BVA `T=0` | Sửa `total_amount` trên UI thành `0` -> backend phải từ chối HTTP 400 | **FAIL** (3/3) | `BUG_FR08_02` (Issue `#9`) |
| `TC_FR08_07` | `TC_DT_FR08_06`, `TC_BVA_FR08_01` | BVA `T=-1` | Sửa `total_amount` thành `-1` -> backend phải từ chối HTTP 400 | **FAIL** (3/3) | `BUG_FR08_02` (Issue `#9`) |
| `TC_FR08_08` | `TC_DT_FR08_07`, `TC_BVA_FR08_03` | BVA `T=1` | Sửa `total_amount` thành `1` -> backend phải từ chối HTTP 400 | **FAIL** (3/3) | `BUG_FR08_02` (Issue `#9`) |
| `TC_FR08_09` | `TC_BVA_FR08_04` | BVA `T-1` | Sửa `total_amount` thành `3,999,999` -> backend phải từ chối HTTP 400 | **FAIL** (3/3) | `BUG_FR08_02` (Issue `#9`) |
| `TC_FR08_10` | `TC_BVA_FR08_06` | BVA `T+1` | Sửa `total_amount` thành `4,000,001` -> backend phải từ chối HTTP 400 | **FAIL** (3/3) | `BUG_FR08_02` (Issue `#9`) |
| `TC_FR08_11` | `Edge (Coupon)` | Negative | Nhập mã hết hạn `EXPIRED` -> HTTP 400, hiện lỗi màu đỏ, giữ nguyên tổng tiền | **PASS** (3/3) | — |
| `TC_FR08_12` | `TC_GUI_FR08_01` | GUI / Sec | Ô tổng tiền phải read-only (0 thẻ `<input type="number">` cho sửa giá) | **FAIL** (3/3) | `BUG_FR08_01` (Issue `#8`) |
| `TC_FR08_13` | `TC_GUI_FR08_02`, `TC_DT_FR08_04` | GUI / Data | Form checkout phải có trường nhập địa chỉ giao hàng (`shipping_address`) | **FAIL** (3/3) | `BUG_FR08_04` (Issue `#11`) |
| `TC_FR08_14` | `TC_GUI_FR08_03` | State | Sau thanh toán thành công quay về `/cart` -> giỏ hàng phải trống (`0` dòng) | **FAIL** (3/3) | `BUG_FR08_03` (Issue `#10`) |

### 4.4 Chi Tiết Kết Quả 14 Test Cases — Feature C (`FR-13: Dashboard Web Admin`)

| TC ID | Truy Vết HW02 | Loại | Mô Tả Kịch Bản | Chromium / Firefox / WebKit | Bug SUT Xác Nhận |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `TC_FR13_01` | `TC_DT_FR13_01` | Positive | Admin đăng nhập hợp lệ -> hiện Sidebar `EShop Admin`, heading `Dashboard`, 2 KPI cards, layout đúng | **PASS** (3/3) | — |
| `TC_FR13_02` | `TC_DT_FR13_02` | Negative Role | Customer đăng nhập tại cổng Admin -> alert `Bạn không phải là admin!`, không lưu `adminToken` | **PASS** (3/3) | — |
| `TC_FR13_03` | `Negative Auth` | Negative | Admin sai mật khẩu -> HTTP 401 + alert `Đăng nhập thất bại`, reset attempts sạch sau test | **PASS** (3/3) | — |
| `TC_FR13_04` | `TC_DT_FR13_03/04` | Security BFLA | JWT khách hàng gọi `/api/admin/orders`, `/api/admin/users` & tiêm vào Admin UI -> phải HTTP 403 & bị chặn | **FAIL** (3/3) | `BUG_FR13_02` (Issue `#14`) |
| `TC_FR13_05` | `TC_DT_FR13_05/06` | Negative Token | Thiếu token / JWT giả mạo -> API từ chối 401/403, UI xóa `adminToken` về `Admin Login` | **PASS** (3/3) | — |
| `TC_FR13_06` | `TC_BVA_FR13_01` | BVA `K=0` | Chưa có đơn `delivered` -> KPI doanh thu hiển thị đúng `0 ₫` | **PASS** (3/3) | — |
| `TC_FR13_07` | `TC_DT_FR13_07` | Domain State | Tạo đơn `pending` -> doanh thu `Delivered` không tăng (`delta = 0`) | **PASS** (3/3) | — |
| `TC_FR13_08` | `TC_DT_FR13_08` | Domain State | Chuyển đơn `confirmed -> shipping` -> doanh thu `Delivered` không tăng (`delta = 0`) | **PASS** (3/3) | — |
| `TC_FR13_09` | `TC_BVA_FR13_02`, `TC_DT_FR13_09` | BVA `K=1` | Giao 1 đơn `300,000 ₫` qua UI Admin -> doanh thu phải tăng đúng `+300,000 ₫` | **FAIL** (3/3) | `BUG_FR13_01` (Issue `#13`) |
| `TC_FR13_10` | `TC_BVA_FR13_03` | BVA `K=2` | Giao 2 đơn (`300,000 ₫ × 2`) -> doanh thu phải tăng đúng `+600,000 ₫` | **FAIL** (3/3) | `BUG_FR13_01` (Issue `#13`) |
| `TC_FR13_11` | `TC_BVA_FR13_04..07` | BVA Amount | Giao các đơn giá trị biên (`0`, `1`, `299,999`, `300,001 ₫`) -> `delta = A` | **FAIL** (3/3) | `BUG_FR13_01` (Issue `#13`) |
| `TC_FR13_12` | `TC_GUI_FR13_01` | KPI Logic | Đơn bị hủy (`canceled`) -> không được cộng vào KPI `Tổng số đơn hàng` | **FAIL** (3/3) | `BUG_FR13_03` (Issue `#15`) |
| `TC_FR13_13` | `TC_DT_FR13_10`, `TC_GUI_FR13_02` | State Machine | Đơn `canceled` phải ẩn nút `Đánh dấu Đã giao` & API từ chối `canceled -> delivered` (HTTP 400) | **FAIL** (3/3) | `BUG_FR13_04` (Issue `#16`) |
| `TC_FR13_14` | `TC_GUI_FR13_03` | Positive GUI | Định dạng tiền tệ khớp `/^[\d.,]+\s*₫$/` và luồng `Đăng xuất` bền vững sau reload | **PASS** (3/3) | — |

---

## 5. Human Review & Gap Analysis (`tests/raw-ai/` vs. `tests/specs/`)

Đây là trọng tâm năng lực **Bloom-AI G9.3 (Analyse)** và **G9.4 (Collaborate)**. Toàn bộ bản nháp do AI sinh ở Pass 2C được giữ nguyên vẹn trong `tests/raw-ai/*.raw.spec.ts` để đối chiếu trực tiếp với bản cuối cùng đã được sinh viên rà soát và sửa lỗi trong `tests/specs/*.spec.ts`.

### 5.1 Bảng Phân Tích Chi Tiết Những Gì AI Làm Sai / Bỏ Sót & Nguyên Nhân Gốc

| Tính Năng | TC / Vị Trí | Phân Loại Lỗi AI | Nguyên Nhân Gốc | Bản Nháp AI (`tests/raw-ai/`) Làm Gì? | Sinh Viên Đã Sửa Gì (`tests/specs/` & `tests/pages/`) | Commit Chứng Minh |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **Skill Validator** | `validate_automation_suite.py` | **False Zero / Missing Gate** | *Model Limitation* | Regex đếm vòng lặp DDT chỉ bắt `for (const x of data.testCases)` nên trả về `0` khi spec dùng `.filter(...)`; đồng thời chưa chặn `test.skip` không có lý do | Nâng cấp parser hỗ trợ biểu thức `.filter(...)` và bổ sung luật chặn `test.skip` thiếu chú thích `@justified-skip` | `f031464` |
| **FR-02** | `LoginPage.ts` (`card`, `errorBanner`) | **Fragile Selector** | *Feature Characteristic* | Selector rộng dễ trùng phần tử khi chuyển hướng từ `/login` sang Home `/` | Khóa chặt scope vào `main > div:has(> form)` và `[role="alert"], .bg-red-100.text-red-700` trong card | `ef80b2e` |
| **FR-02** | `TC_FR02_04..07` | **Weak Assertion** | *Prompt Quality* | Chỉ kiểm tra `input.validity` ở DOM, không kiểm tra xem form có thực sự chặn gửi `POST /api/login` ra mạng hay không | Gắn `page.on('request')` theo dõi `loginRequests`, xác minh `checkValidity() === false` và `loginRequests.length === 0` (hoặc lộ request khi `BUG_FR02_05` xảy ra) | `ef80b2e` |
| **FR-02** | `TC_FR02_13`, `TC_FR02_14` | **Weak / Missing Assertion** | *Prompt Quality* | Bỏ sót kiểm tra `passwordLabel` ở `TC_FR02_13`; không kiểm tra nội dung `uiErrorContains` và chỉ so `errorBox.y < submitBox.y` (chưa kiểm tra không chồng lấn) | Bổ sung `expect.soft(passwordLabel)`, `uiErrorContains`, và khẳng định hình học chặt `errorBox.y + errorBox.height <= submitBox.y` | `ef80b2e` |
| **FR-02** | `TC_FR02_09`, `TC_FR02_10` | **Flaky Wait / State Pollution** | *Feature Characteristic* | Gọi 3 lần `loginViaApi` tuần tự nhưng backend `server.js` chạy `db.run(UPDATE ...)` **không `await`**, gây race condition khiến đôi lúc trạng thái khóa chưa kịp commit vào SQLite | Viết hàm `ensureAccountLockedViaApi` dùng `expect.poll(...)` chờ xác nhận chắc chắn HTTP `403` trước khi chạy phần UI | `62ac91d` |
| **FR-02** | `TC_FR02_11` | **Model Misunderstanding (Browser API)** | *Model Limitation* | Dùng `.fill('Pass12!')` để kiểm tra HTML5 `validity.tooShort` — theo chuẩn HTML5, `.fill()` (set value programmatic) không bật cờ `dirty value` nên `tooShort` có thể luôn là `false` dù có `minlength`; còn tạo thừa `registerFreshUser` | Đổi sang gõ phím thật `pressSequentially()` để kích hoạt chuẩn `validity.tooShort` trên cả 3 engine và loại bỏ API setup thừa | `62ac91d` |
| **FR-08** | `TC_FR08_04` | **Flaky Wait / Native Dialog Deadlock** | *Model Limitation* | Dùng `page.waitForEvent('dialog')` rồi `await Promise.all([responsePromise, dialogPromise])` sau `.click()` — trên Chromium/WebKit, `window.alert()` chặn luồng JS nên có nguy cơ treo deadlock | Viết phương thức `submitCheckoutExpectingDialogAndResponse()` trong `CheckoutPage.ts` gắn `page.once('dialog', ...)` accept ngay trong callback và phối hợp `Promise.all` | `0486ed3` |
| **FR-08** | `TC_FR08_01..03`, `05..10` | **Weak Assertion** | *Prompt Quality* | Chỉ kiểm tra HTTP status phản hồi mà chưa kiểm chứng payload gửi lên `POST /api/checkout` và `POST /api/coupon-usage` | Kiểm chứng toàn bộ `postDataJSON()`: `total_amount`, `items.length`, `coupon_id`, và `applyErrorBody.error` với mã `EXPIRED`; thêm `computeExpectedSubtotal` | `0486ed3`, `f6ee1ce` |
| **FR-08** | `TC_FR08_05`, `TC_FR08_14` | **Missing Edge / Weak State Check** | *Feature Characteristic* | `TC_FR08_05` không xử lý trường hợp nút bị disable theo SRS; `TC_FR08_14` không kiểm tra URL `/cart$` và không dùng `expect.soft` để báo cả 2 dấu hiệu giỏ chưa xóa | Tối ưu `authenticateAndOpenDirectCheckout` cho `N=0`, kiểm tra `isDisabled()`/`toBeEnabled()`, kiểm chứng `orderId`, URL `/cart$`, và dùng `expect.soft` cho cả số dòng bảng và tiêu đề giỏ trống | `0486ed3`, `f6ee1ce` |
| **FR-13** | `TC_FR13_01..03`, `AdminDashboardPage.ts` | **Flaky Wait / Hydration Race & Dialog** | *Feature Characteristic* | Đọc KPI ngay sau `GET /api/admin/orders` trước khi React commit `setOrders(...)` (trên WebKit/Firefox có thể đọc nhầm `"0"` ban đầu); `TC_FR13_02/03` chưa accept dialog an toàn trước assertion; `finally` reset admin attempts không kiểm tra HTTP 200 | Thêm `waitForOrdersHydrated()` trong POM, thêm `submitLoginExpectingDialog()`, cấu hình `test.describe.configure({ mode: 'default' })`, và assert `resetRes.status === 200` trong `finally` | `69d0b51` |
| **FR-13** | `TC_FR13_04`, `09`, `11..14` | **Weak / Missing Assertion** | *Prompt Quality* | Chưa kiểm tra `dashboardHeading` bị ẩn ở `TC_FR13_04`, chưa kiểm tra badge màu `bg-green-100`/`bg-red-100`, chưa kiểm tra `canceled` record sau reload, chưa kiểm tra logout bền vững sau `page.reload()` | Siết chặt đồng loạt: BFLA kiểm tra cả `loginHeading` + `dashboardHeading`, kiểm tra `refreshedOrdersRes`, badge CSS class, `totalOrdersAfter`, `transitionRes.body.error`, và reload persistence ở `TC_FR13_14` | `69d0b51`, `7050fb5` |
| **FR-05** *(Demo)* | `TC_FR05_01..05`, `09..16` | **Fragile Selector / Flaky Wait / Missing Edge** | *All 3 Causes* | Strict-mode vỡ vì trang có 2 thẻ `<h1>`; gọi `allTextContents()` trước khi React re-render; thiếu kiểm tra `window.__fr05XssExecuted` và thiếu `TC_FR05_16`; ép HTTP `200` gây fail trên Firefox/WebKit do HTTP `304 Not Modified` ETag | Khóa `.first()` tách biệt lỗi 2 `<h1>` ra `TC_FR05_14`; chuyển sang auto-retrying `expect`; thêm `TC_FR05_16` (cart feedback); chấp nhận `[200, 304]` theo RFC 9110 trên Firefox/WebKit | `1a47c91`, `54f3efd` |

### 5.2 Tổng Kết Nguyên Nhân Tại Sao AI Bỏ Sót / Mắc Lỗi

1. **Đặc thù ứng dụng (Feature Characteristics):** AI không tự nhận ra các đặc thù runtime nếu không thực thi thật trên trình duyệt — tiêu biểu là `db.run` không `await` của SQLite trong `server.js`, `CartContext` chỉ nằm trong bộ nhớ React, việc trình duyệt Firefox/WebKit trả HTTP `304 ETag` khi lặp GET tìm kiếm rỗng, và lỗi DOM 2 thẻ `<h1>` trên trang Home.
2. **Giới hạn mô hình (Model Limitations):** AI thường sinh code Playwright theo thói quen bề mặt (dùng `.fill()` thay vì `pressSequentially()` cho `validity.tooShort`, xử lý `dialog` theo thứ tự dễ deadlock trên WebKit, hoặc dùng `allTextContents()` không có cơ chế auto-retry).
3. **Chất lượng ngữ cảnh / Prompt (Prompt Quality):** Nếu không yêu cầu tường minh việc đối chiếu outgoing `postDataJSON()`, kiểm tra không chồng lấn hình học (`boundingBox`), hay kiểm chứng logout bền vững sau `page.reload()`, AI có xu hướng dừng ở các assertion tối thiểu (chỉ check HTTP status hoặc `toBeVisible()`).

---

## 6. Bằng Chứng Tái Sử Dụng Agent Skill Trên Tính Năng Thứ 4 (`FR-05`)

Để chứng minh Agent Skill `web-automation-tester` thực sự tái sử dụng được cho các bài kiểm thử Web khác (Mục 7), toàn bộ quy trình 5 giai đoạn đã được chạy đầu-cuối trên **`FR-05: Product Listing & Search`** (`http://localhost:5173/`) thông qua file cấu hình ngoài `agent-skill/run_config.demo_fr05.yaml` lưu tại thư mục `demo-skill-fr05/`:

- **Artifacts sinh bởi Skill:** `fr05_search.json` (16 TCs DDT), `ProductSearchPage.ts` (POM), `fr05_search.raw.spec.ts` (baseline AI), `fr05_search.spec.ts` (bản sau Human Review), `static_validation_raw.json` & `static_validation_final.json`.
- **Kết quả chạy 3 trình duyệt (`node demo-skill-fr05/run_demo_fr05.mjs`):**

| Trình Duyệt | ISO 8601 Timestamp | Tổng TCs | Passed | Failed *(Real SUT Bugs)* | Attribution Verified | HTML Report |
| :---: | :---: | :-: | :-: | :-: | :---: | :--- |
| `chromium` | `2026-12-14T04:23:53.691Z` | 16 | 7 | 9 | **PASS** | `demo-skill-fr05/html-report/fr05-chromium/index.html` |
| `firefox` | `2026-12-14T04:24:26.265Z` | 16 | 7 | 9 | **PASS** | `demo-skill-fr05/html-report/fr05-firefox/index.html` |
| `webkit` | `2026-12-14T04:25:19.615Z` | 16 | 7 | 9 | **PASS** | `demo-skill-fr05/html-report/fr05-webkit/index.html` |

- **8 Bonus SUT Bugs phát hiện bởi demo `FR-05`:** `BUG_FR05_01` (`alt=""` rỗng trên ảnh SP), `BUG_FR05_02` (hiển thị `VND` thay vì `₫`), `BUG_FR05_03` (**Reflected XSS** qua `dangerouslySetInnerHTML`), `BUG_FR05_04` (**SQL Injection** trên `GET /api/products?search=` trả toàn bộ SP với `' OR '1'='1` và HTTP 500 raw SQLite error với `'`), `BUG_FR05_05` (thiếu empty-state khi tìm không thấy SP), `BUG_FR05_06` (2 thẻ `<h1>` trên cùng trang), `BUG_FR05_07` (thiếu loading indicator), và `BUG_FR05_08` (bấm `Thêm vào giỏ` không có badge số lượng hay toast phản hồi).

---

## 7. Tóm Tắt Lỗi SUT Đã Log Lên GitHub Issues

Toàn bộ **17 lỗi UI/API thực tế** của bộ 3 tính năng chính (69 lượt FAIL trên 9 browser runs) đều đã được chụp ảnh RAW nguyên bản (Rule 9, lưu tại `proof-image/bugs/`) và mở **16 GitHub Issues công khai (`#1`–`#16`)** kèm ảnh đính kèm tại [Hidebray/SoftwareTesting_HW04_23120256/issues](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues).

| Feature | Số Bugs Xác Minh | Phân Bố Mức Độ (Critical / High / Medium / Low) | Phạm Vi GitHub Issues | Chi Tiết |
| :--- | :---: | :---: | :---: | :--- |
| **FR-02:** Login & Lockout | **8** *(7 Issues; Issue `#4` gộp `04 & 06`)* | 2 Critical · 1 High · 3 Medium · 1 Low | `#1` – `#7` | Xem đầy đủ trong `reports/bug_report.md` |
| **FR-08:** Checkout (Web) | **5** | 2 Critical · 2 High · 1 Medium · 0 Low | `#8` – `#12` | Xem đầy đủ trong `reports/bug_report.md` |
| **FR-13:** Admin Dashboard | **4** | 2 Critical · 1 High · 1 Medium · 0 Low | `#13` – `#16` | Xem đầy đủ trong `reports/bug_report.md` |
| **Tổng cộng** | **17 UI/API Bugs** | **6 Critical · 4 High · 5 Medium · 1 Low** *(16 Issues)* | **`#1` – `#16`** | Đính kèm 16 ảnh RAW + 4 ảnh trang GitHub Issues |

---

## 8. Các Test Cases Không Tự Động Hóa Bằng Web UI & Giải Trình (Non-Automated TCs)

Theo yêu cầu Mục 6 đề bài (*"Document any test cases you could not automate and explain why"*), các trường hợp sau không được tự động hóa trong bộ Playwright Web E2E và được giải trình minh bạch:

| Phạm Vi / TC HW02 | Lý Do Không Tự Động Hóa Trong Playwright Web E2E | Hướng Kiểm Chứng Phù Hợp |
| :--- | :--- | :--- |
| **`TC_SEC_FR02_01` (`BUG_FR02_08`)** — Lưu mật khẩu dạng bản rõ (plaintext) trong bảng `users` của SQLite | Là kiểm thử **White-box cơ sở dữ liệu / tầng lưu trữ**: trình duyệt Web chỉ quan sát được DOM và phản hồi HTTP từ API, không có quyền truy cập trực tiếp tệp `database.sqlite` trên máy chủ. | Kiểm thử tích hợp Backend / kiểm định trực tiếp CSDL SQLite hoặc truy vấn API `GET /api/users/me` (đã xác minh ở HW02 và HW06). |
| **Nhóm `Pool D` (`FR-08: Checkout Mobile`)** từ HW02 | Đề bài Mục 5 quy định tường minh: *"The Pool D (mobile) feature is **not** used in this homework, because here you automate the web frontend."* | Ngoài phạm vi HW04 (thuộc kiểm thử ứng dụng di động Flutter). |
| **Các ca trùng phân vùng tương đương trong 62 TCs HW02** (`20` TCs còn lại so với `42` TCs đã automate) | HW02 tách riêng từng bảng Domain Testing, BVA và GUI Checklist nên có nhiều biến thể cùng một lỗi/phân vùng (ví dụ nhiều chuỗi email sai tương đương nhau, hoặc nhiều biến thể lặp của cùng một lỗi nhãn tiếng Anh). HW04 chọn lọc **14 đại diện có độ phủ tối đa / feature** (tổng 42 TCs, vượt ngưỡng `≥ 12/feature`), bao phủ 100% đường dẫn nghiệp vụ và **100% (17/17)** lỗi UI/API từng phát hiện ở HW02. | Không mất độ phủ lỗi; toàn bộ 17/17 lỗi UI/API nền của HW02 đều đã bị bắt tự động bởi 42 TCs HW04. |

---

## 9. Tóm Tắt Lịch Sử Git Commit (Mục 12)

Kho mã nguồn công khai [https://github.com/Hidebray/SoftwareTesting_HW04_23120256](https://github.com/Hidebray/SoftwareTesting_HW04_23120256) duy trì lịch sử commit tăng dần phản ánh đúng vòng đời **Skill-First → Raw AI Draft → Human Review & Fix → Boundary Hardening → Cross-Browser Demo**:

- **Tổng số commits thay đổi trực tiếp file `.spec.ts`:** **12 commits** *(vượt chuẩn tối thiểu ≥ 8 commits theo Mục 12)*:
  1. `743e5e6` — `test(fr02): add raw AI-generated draft spec and external JSON test data for FR-02`
  2. `ef80b2e` — `fix(fr02): fix fragile selectors, weak assertions, and error-position check in fr02_login.spec.ts`
  3. `62ac91d` — `test(fr02): harden lockout BVA N=2/3, 31s unlock, and password length BVA across browsers in fr02_login.spec.ts`
  4. `ab85469` — `test(fr08): add raw AI-generated draft spec and external JSON test data for FR-08`
  5. `0486ed3` — `fix(fr08): stabilize cart setup helpers, response assertions, and price-tampering checks in fr08_checkout.spec.ts`
  6. `f6ee1ce` — `test(fr08): add coupon boundary and post-checkout cart cleanup verification to fr08_checkout.spec.ts`
  7. `f69d2ca` — `test(fr13): add raw AI-generated draft spec and external JSON test data for FR-13`
  8. `69d0b51` — `fix(fr13): fix native dialog handling, BFLA security test, and revenue KPI parser in fr13_dashboard.spec.ts`
  9. `7050fb5` — `test(fr13): add revenue amount BVA and canceled-to-delivered state checks to fr13_dashboard.spec.ts`
  10. `1ead6a0` — `test(fr05): add raw AI-generated draft spec and external JSON test data for FR-05 skill demo`
  11. `1a47c91` — `fix(fr05): fix strict-mode selectors, React render race, XSS/SQLi assertions, and add cart feedback TC in fr05_search.spec.ts`
  12. `54f3efd` — `fix(fr05): handle Firefox/WebKit HTTP 304 ETag revalidation on empty search reset in fr05_search.spec.ts`

Chi tiết đầy đủ lịch sử commit kèm danh sách file thay đổi được xuất tại `git-commit-log.txt`.
