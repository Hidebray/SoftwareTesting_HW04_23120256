# Kế Hoạch Thực Thi Chi Tiết (Execution Plan) — HW04: Automation Testing

> **Môn học:** Kiểm thử phần mềm (Software Testing) – FIT@HCMUS  
> **Bài tập:** `HW04-AI` — Automation Testing (AI-First + Human Review)  
> **Sinh viên:** Trần Đại Hiệp — **MSSV:** `23120256`  
> **Chiến lược triển khai:** **Generic Skill-First** *(Thiết kế & cài đặt Agent Skill `web-automation-tester` tái sử dụng trước → Dùng chính Skill đó với cấu hình EShop để thực hiện toàn bộ HW04 → Demo tính tái sử dụng của Skill trên tính năng Web thứ 4)*  
> **Công cụ chính:** Playwright (`@playwright/test`, TypeScript) + Chromium / Firefox / WebKit + Custom Attributable HTML Reporter  
> **SUT:** EShop (`eshop-sut/backend` `:3000`, `frontend-web` `:5173`, `frontend-admin` `:5174`)  
> **Thư mục mục tiêu:** `d:\Project\Software Testing\Homework\Week04`  
> **Public GitHub Repo dự kiến:** `https://github.com/Hidebray/SoftwareTesting_HW04_23120256`  
> **Chuẩn Bloom-AI:** **G9.2 (Apply)**, **G9.3 (Analyse)**, **G9.4 (Collaborate)**

---

## 1. Mục Tiêu, Phạm Vi & Bộ 3 Tính Năng Kế Thừa Từ HW02

Theo Mục 5 đề bài [2026.HW04.Automation Testing_En.pdf](requirement/2026.HW04.Automation%20Testing_En.pdf), HW04 tự động hóa **đúng 3 tính năng Web** đã chọn ở HW02 (Pool A, B, C) và **không sử dụng Pool D (Mobile)**:

| STT | Pool | Tính Năng (SRS) | Phân Hệ & URL | Số TC HW02 | Số TC Automate HW04 | Bug Thực Tế Nền (HW02) |
| :-: | :-: | :--- | :--- | :-: | :-: | :--- |
| **Feature A** | **Pool A** | **FR-02:** Login & Account Lockout | `frontend-web` (`:5173/login`) | 23 | **14 TCs** *(≥ 12)* | 9 bugs (`BUG_FR02_01..09`: đếm sai +2/lần, khóa 180s thay vì 30s, `type="text"` cho email & password, tiêu đề "Đăng Ký", nút "Sign In", vị trí lỗi dưới nút, thiếu validate length) |
| **Feature B** | **Pool B** | **FR-08:** Checkout (Web) | `frontend-web` (`:5173/checkout`) | 19 | **14 TCs** *(≥ 12)* | 5 bugs (`BUG_FR08_01..05`: ô tổng tiền `<input type="number">` cho sửa tự do, backend tin `total_amount` client kể cả `0`/`-1`/`1`/`T±1`, không `clearCart()`, thiếu trường địa chỉ, cho checkout giỏ hàng rỗng) |
| **Feature C** | **Pool C** | **FR-13:** Dashboard (Web Admin) | `frontend-admin` (`:5174/`) | 20 | **14 TCs** *(≥ 12)* | 4 bugs (`BUG_FR13_01..04`: nhân đôi doanh thu `total_amount * 2`, BFLA khách hàng gọi được `/api/admin/*`, KPI tổng đơn gộp cả đơn `canceled`, cho phép chuyển `canceled -> delivered`) |
| **Tổng cộng** | **3 Pools** | **3 Web Features** | **2 Frontend Apps + Backend** | **62** | **42 TCs** *(≥ 36)* | **18 SUT Bugs** cần xác minh tự động & log GitHub Issues |

> **Tính năng thứ 4 dành cho Demo tái sử dụng Agent Skill (Mục 7):** **`FR-05: Product Listing & Search`** (`http://localhost:5173/`) — chạy end-to-end bằng chính Skill `web-automation-tester` (sinh DDT + POM + Playwright `.spec.ts` + chạy đa trình duyệt + báo cáo HTML) để chứng minh Skill không bị hardcode cho 3 tính năng chính và phục vụ quay video demo Mục 7.

---

## 2. Cấu Trúc Thư Mục Mục Tiêu (`Homework/Week04`)

```text
Homework/Week04/
├── PLAN.md                                         # Kế hoạch thực thi chi tiết (file này)
├── README.md                                       # Bảng tự đánh giá (100đ) + Test Summary + Link Repo & Video
├── package.json                                    # Playwright, TypeScript, npm scripts chạy 9 browser runs
├── tsconfig.json                                   # Cấu hình TypeScript cho Playwright tests
├── playwright.config.ts                            # Cấu hình 3 browsers (chromium, firefox, webkit) + attribution metadata
├── git-commit-log.txt                              # Toàn bộ lịch sử Git commit (≥ 8 commits sửa .spec.ts)
├── .gitignore                                      # Loại trừ node_modules, test-results tạm, giữ HTML reports cần nộp
│
├── requirement/
│   └── 2026.HW04.Automation Testing_En.pdf         # Đề bài gốc
│
├── agent-skill/                                    # Hạng mục Mục 7 (10 điểm) — Thiết kế & cài đặt TRƯỚC
│   ├── architecture_diagram.md                     # Sơ đồ Mermaid kiến trúc 5 giai đoạn của Skill
│   ├── run_config.eshop.yaml                       # File cấu hình ngoài cho EShop (FR-02, FR-08, FR-13)
│   ├── run_config.demo_fr05.yaml                   # File cấu hình ngoài cho demo tái sử dụng (FR-05)
│   └── skills/
│       └── web-automation-tester/                  # Đồng bộ 1-1 với .agents/skills/web-automation-tester/
│           ├── SKILL.md                            # Giao thức 5-Stage chuẩn project-agnostic
│           ├── references/
│           │   ├── selector_and_assertion_guide.md # Quy chuẩn Locator bền vững + ≥3 Assertion Patterns
│           │   ├── human_review_rubric.md          # Checklist bắt lỗi AI (fragile selector, flaky wait, weak assert)
│           │   └── cross_browser_isolation.md      # Chiến lược cô lập state DB/Auth giữa Chromium/Firefox/WebKit
│           └── scripts/
│               ├── validate_automation_suite.py    # Deterministic Validator kiểm tra quota TC, DDT, assertion patterns
│               └── stamp_html_report.mjs           # Gắn & kiểm chứng "Run by: {StudentID}" + ISO timestamp lên HTML report
│
├── reporters/
│   └── attribution-reporter.ts                     # Custom Playwright Reporter ghi metadata + tiêm banner hiển thị rõ
│
├── scripts/
│   ├── reset_sut.ps1                               # Reset SQLite DB về trạng thái sạch giữa các lượt chạy
│   ├── run_matrix_9_reports.mjs                    # Chạy 9 lượt độc lập (3 features × 3 browsers) + tạo Hub Index HTML
│   ├── export_pdfs.py                              # Xuất Markdown -> PDF (Main Report, AI Audit, AI Critique, Bug Report)
│   └── package_submission.py                       # Kiểm tra checklist Mục 14 & đóng gói 23120256_HW04_AI_Automation_XXX.zip
│
├── test-data/                                      # Dữ liệu DDT tách rời 100% (KHÔNG hardcode trong .spec.ts)
│   ├── fr02_login.json                             # Test data cho 14 TCs của FR-02
│   ├── fr08_checkout.json                          # Test data cho 14 TCs của FR-08
│   └── fr13_dashboard.json                         # Test data cho 14 TCs của FR-13
│
├── tests/
│   ├── fixtures/
│   │   └── sut-helpers.ts                          # API helpers: registerFreshUser, seedOrder, clearLockout, getAuthToken
│   ├── pages/                                      # Page Object Models (POM)
│   │   ├── LoginPage.ts
│   │   ├── CheckoutPage.ts
│   │   └── AdminDashboardPage.ts
│   ├── raw-ai/                                     # Lưu nguyên bản bản nháp AI sinh ra trước khi Human Review/Fix
│   │   ├── fr02_login.raw.spec.ts
│   │   ├── fr08_checkout.raw.spec.ts
│   │   └── fr13_dashboard.raw.spec.ts
│   └── specs/                                      # Bộ kịch bản cuối cùng sau Human Review & Fix (được chạy thật)
│       ├── fr02_login.spec.ts
│       ├── fr08_checkout.spec.ts
│       └── fr13_dashboard.spec.ts
│
├── demo-skill-fr05/                                # Bằng chứng chạy thực tế Agent Skill trên tính năng thứ 4 (FR-05)
│   ├── fr05_search.json
│   ├── fr05_search.spec.ts
│   └── html-report/
│
├── html-reports/                                   # 9 HTML Reports độc lập + 1 Hub Index (hiển thị Run by: 23120256 + ISO)
│   ├── index.html                                  # Trang tổng hợp điều hướng nhanh 9 báo cáo
│   ├── fr02-chromium/index.html
│   ├── fr02-firefox/index.html
│   ├── fr02-webkit/index.html
│   ├── fr08-chromium/index.html
│   ├── fr08-firefox/index.html
│   ├── fr08-webkit/index.html
│   ├── fr13-chromium/index.html
│   ├── fr13-firefox/index.html
│   └── fr13-webkit/index.html
│
├── proof-image/                                    # Ảnh chụp RAW 100% (Rule 9) cho Bug Report & GitHub Issues
│   ├── bugs/                                       # Ảnh lỗi thực tế trên EShop từ Playwright failure screenshots
│   └── github-issues/                              # Ảnh chụp danh sách & chi tiết GitHub Issues trên web
│
├── reports/                                        # Báo cáo kỹ thuật (Markdown + PDF)
│   ├── HW04_Main_Report.md & .pdf                  # Báo cáo chính + Review/Gap Analysis code AI + Non-automated TCs
│   ├── bug_report.md & .pdf                        # Chi tiết các SUT bugs phát hiện + link GitHub Issues + ảnh RAW
│   └── demo_video_script.md                        # Kịch bản quay 2 video YouTube (Task 2 ≥5 phút + Agent Skill demo)
│
└── AI/                                             # Hồ sơ kiểm toán AI bắt buộc (Mục 9 & 10)
    ├── AI_Audit.md & .pdf                          # Nhật ký tương tác nguyên văn (Tool, Date/Time, Prompt, Output)
    └── AI_Critique.md & .pdf                       # Bài phê bình AI đúng 200–300 từ
```

---

## 3. Thiết Kế Agent Skill `web-automation-tester` (Làm Trước — Skill-First)

Agent Skill được xây dựng hoàn toàn **project-agnostic** (không hardcode EShop, URL hay MSSV bên trong `SKILL.md` — mọi tham số đọc từ `run_config.yaml`), lưu song song tại:
- `.agents/skills/web-automation-tester/` *(để Agent nạp & thực thi ngay trong quá trình làm lab)*
- `Homework/Week04/agent-skill/skills/web-automation-tester/` *(để đóng gói nộp bài & push GitHub)*

### Kiến trúc 5 Giai Đoạn (5-Stage Protocol)
1. **Stage 1 — Spec & DOM Reconnaissance (Human Gate 1):**
   - Đọc đặc tả SRS + bộ test case đầu vào + inspect DOM/source thực tế (hoặc live page) để lập bản đồ locator, trạng thái DB/Auth và phụ thuộc giữa các test.
   - Chốt danh sách test cases (tối thiểu `min_cases_per_feature` = 12, phân bổ Positive / Negative / Edge-BVA / GUI) và chiến lược cô lập state.
2. **Stage 2 — Step-by-Step AI Synthesis (Cấm One-Shot Prompting):**
   - **Pass 2A (Data Externalization):** Tách toàn bộ dữ liệu đầu vào & kỳ vọng ra file `.json`/`.csv` riêng (tuyệt đối không hardcode mảng inline).
   - **Pass 2B (POM & Helpers):** Sinh Page Object Model gọn sạch, ưu tiên locator ngữ nghĩa (`getByRole`, `getByLabel`, `getByPlaceholder`, `locator` có cấu trúc).
   - **Pass 2C (Spec Generation):** Sinh kịch bản `.spec.ts` đọc dữ liệu từ file DDT, dùng tối thiểu **3 assertion patterns khác nhau**, lưu bản gốc AI vào `tests/raw-ai/` để làm cơ sở so sánh (diff) khi review.
3. **Stage 3 — Deterministic Static Validator (`validate_automation_suite.py`):**
   - Không để LLM tự chấm bài! Script Python kiểm tra xác định trên code vừa sinh:
     - Đếm số lượng test case thực thi (tính cả vòng lặp DDT `for (const tc of data)`): phải `>= 12` / tính năng.
     - Kiểm tra có `import`/`fs.readFileSync` từ `.json`/`.csv`, cấm mảng dữ liệu hardcode inline lớn trong `.spec.ts`.
     - Kiểm tra dùng **≥ 3 nhóm assertion patterns khác nhau** trong mỗi file `.spec.ts`.
     - Quét anti-patterns: `test.only`, XPath tuyệt đối `/html/body/...`, `waitForTimeout` không kèm chú thích lý do kỹ thuật (`@justified-wait`).
     - Kiểm tra `playwright.config.ts` cấu hình đủ ≥ 3 trình duyệt.
4. **Stage 4 — Human Review, Fix & Gap Analysis (Human Gate 2):**
   - Chạy bản `raw-ai` trên SUT thật để phát hiện lỗi của AI: *Fragile Selectors*, *Weak/Missing Assertions*, *Flaky Waits / State Pollution*, *Missing Edge Cases*, *Misinterpreting Bug as Expected Behavior*.
   - Chuyển sang `tests/specs/`, sửa dứt điểm từng lỗi kèm **Git commit riêng** và ghi nhật ký phân tích nguyên nhân gốc (*prompt quality / model limitations / feature characteristics*).
   - **Quy tắc vàng:** Không bao giờ hạ yếu assertion để "ép pass" che giấu lỗi thật của SUT.
5. **Stage 5 — Multi-Browser Execution, Attributable HTML Reporting & Defect Triage:**
   - Chạy ma trận `N features × 3 browsers` với cơ chế reset/cô lập trạng thái DB.
   - Đóng dấu định danh chống gian lận **`Run by: {student_id}` + ISO 8601 Timestamp** hiển thị trực quan lên mọi HTML report.
   - Phân loại kết quả FAIL thành *Script Defect* (sửa lại ở Stage 4) vs *Real SUT Defect* (thu thập ảnh RAW Rule 9, tạo Bug Report Markdown + GitHub Issues).

---

## 4. Cơ Chế Gắn `"Run by: 23120256"` + ISO Timestamp Vào HTML Report (Mục 6 & 11)

Đề bài yêu cầu rất chặt ở cả Mục 6 và Mục 11:
> *"Each run must produce an HTML report (Allure or the Playwright HTML reporter) that visibly displays `'Run by: {StudentID}'` (in the title, header, footer, or report metadata)... together with an ISO timestamp."*

Để đảm bảo **hiển thị trực quan 100% ngay khi TA mở file `index.html`** (không bị ẩn trong JSON nội bộ của Playwright bundle), áp dụng giải pháp **2 lớp đồng bộ**:

1. **Lớp 1 — Playwright Native Metadata & Suite Metadata (`playwright.config.ts`):**
   - Thiết lập biến môi trường `RUN_TIMESTAMP = new Date().toISOString()` tại thời điểm bắt đầu chạy mỗi browser run.
   - Truyền trực tiếp vào `defineConfig({ metadata: { runBy: 'Run by: 23120256', timestamp: RUN_TIMESTAMP, feature: FEATURE, browser: BROWSER } })` và `testInfo.annotations` để Playwright HTML report ghi nhận trong cấu trúc gốc của Playwright.
2. **Lớp 2 — Custom Attribution Reporter (`reporters/attribution-reporter.ts`) + `stamp_html_report.mjs`:**
   - Reporter tùy chỉnh lắng nghe lifecycle `onBegin` (ghi chính xác `ISO 8601 timestamp` thật của hệ thống khi chạy) và `onEnd` (chỉ chạy sau khi Playwright xuất xong `index.html`).
   - Cập nhật thẻ `<title>` của `index.html` thành:
     `Playwright Report — Run by: 23120256 | 2026-12-13T...Z | FR-02 [chromium]`
   - Tiêm một thanh tiêu đề tĩnh (top attribution banner) **chỉ chứa thông tin định danh chạy thật** ngay đầu `<body>`:
     `Run by: 23120256 | Executed at (ISO): 2026-12-13T01:45:12.345Z | Feature: FR-02 | Browser: chromium`
   - **Tuyệt đối không sửa đổi dữ liệu kết quả Pass/Fail/Trace/Screenshot bên trong Playwright report** — toàn bộ số liệu test đều là kết quả thực thi thật từ engine Playwright.
   - Script `run_matrix_9_reports.mjs` chạy tuần tự **9 lượt chạy độc lập** (`3 features × 3 browsers`), mỗi lượt xuất 1 thư mục `html-reports/<feature>-<browser>/index.html` và tự động tạo trang tổng hợp `html-reports/index.html` liên kết tới cả 9 báo cáo.

---

## 5. Danh Sách 42 Test Cases Chọn Lọc Từ HW02 (14 TCs / Tính Năng)

Toàn bộ dữ liệu test tách ra 3 file JSON trong `test-data/`. Mỗi file `.spec.ts` bắt buộc áp dụng tối thiểu **5 Assertion Patterns khác nhau** *(vượt chuẩn ≥ 3)*:
- **Pattern 1 (Visibility & Text):** `toBeVisible()`, `toContainText()`, `toHaveText()`
- **Pattern 2 (URL, Attribute & HTML5 Constraint):** `toHaveURL()`, `toHaveAttribute()`, `toHaveValue()`, `validity.valueMissing`
- **Pattern 3 (Count, State & Visual Geometry):** `toHaveCount()`, `toBeDisabled()`, `boundingBox()`
- **Pattern 4 (Browser Storage & Native Dialogs):** `localStorage` (`token`/`adminToken`), `page.waitForEvent('dialog')`
- **Pattern 5 (Network / API Contract):** `page.waitForResponse()` / `request` kiểm tra HTTP Status & JSON payload

### 5.1 Feature A — `FR-02: Login and Account Lockout` (`test-data/fr02_login.json` — 14 TCs)

| STT | TC ID (HW04) | Truy Vết HW02 | Loại | Kịch Bản & Dữ Liệu DDT | Kỳ Vọng Theo Đặc Tả (SRS) | Dự Kiến Kết Quả Trên SUT |
| :-: | :--- | :--- | :-: | :--- | :--- | :--- |
| 1 | `TC_FR02_01` | `TC_DT_FR02_01` | Positive | `test@eshop.com` / `Test1234!` | HTTP 200, redirect `/`, `localStorage.token` tồn tại | **PASS** |
| 2 | `TC_FR02_02` | `TC_DT_FR02_02` | Negative | `unknown@eshop.com` / `Test1234!` | HTTP 401, giữ `/login`, hiện thông báo lỗi chung | **PASS** |
| 3 | `TC_FR02_03` | `TC_DT_FR02_03` | Negative | User cô lập nhập sai mật khẩu 1 lần (`WrongPass999!`) | HTTP 401, hiện lỗi; tài khoản chưa khóa | **PASS** *(UI)* / kiểm chứng đếm ở TC08 |
| 4 | `TC_FR02_04` | `TC_DT_FR02_04` | Negative | Email `""`, Password `"Test1234!"` | HTML5 `required` chặn submit (`valueMissing=true`) | **PASS** |
| 5 | `TC_FR02_05` | `TC_DT_FR02_05` | Negative | Email `"test@eshop.com"`, Password `""` | HTML5 `required` chặn submit (`valueMissing=true`) | **PASS** |
| 6 | `TC_FR02_06` | `TC_DT_FR02_06` | Negative | Email `"testeshop.com"` (thiếu `@`) | Input phải là `type="email"` & bị HTML5 chặn submit | **FAIL** (`BUG_FR02_05`) |
| 7 | `TC_FR02_07` | `EMAIL_IEP_03` | Edge | Email `"test@"` (thiếu domain) | Bị HTML5 `type="email"` chặn submit | **FAIL** (`BUG_FR02_05`) |
| 8 | `TC_FR02_08` | `TC_BVA_FR02_02` | BVA (`N=2`) | User mới nhập sai đúng 2 lần liên tiếp → lần 3 nhập ĐÚNG mật khẩu | Lần 3 phải HTTP 200 (chưa chạm ngưỡng khóa 3 lần) | **FAIL** (`BUG_FR02_01`: khóa sớm từ lần 2!) |
| 9 | `TC_FR02_09` | `TC_BVA_FR02_03/04`, `TC_DT_FR02_07` | BVA (`N≥3`) | User đã bị khóa → thử đăng nhập lại với mật khẩu đúng | Bị từ chối HTTP 403, hiện thông báo lỗi, không cấp token | **PASS** |
| 10 | `TC_FR02_10` | `TC_BVA_FR02_07` | BVA (`T=31s`) | User bị khóa → chờ `31s` (> 30s đặc tả) → đăng nhập đúng | HTTP 200, mở khóa thành công sau 30s | **FAIL** (`BUG_FR02_02`: khóa 180s!) |
| 11 | `TC_FR02_11` | `TC_BVA_FR02_08/09` | BVA (`L=7,8`) | Nhập mật khẩu 7 ký tự (`Pass12!`) so sánh chuẩn 8 ký tự | Frontend reject mật khẩu < 8 ký tự trước khi gọi API (hoặc kiểm chứng chuẩn biên) | **FAIL** (`BUG_FR02_09`) |
| 12 | `TC_FR02_12` | `TC_GUI_FR02_02` | GUI / Sec | Kiểm tra thuộc tính input mật khẩu | `toHaveAttribute('type', 'password')` | **FAIL** (`BUG_FR02_03`: `type="text"`!) |
| 13 | `TC_FR02_13` | `TC_GUI_FR02_01/04` | GUI | Kiểm tra tiêu đề form & nhãn nút submit | Heading = `"Đăng nhập"`, Button = `"Đăng nhập"`, Label = `"Email"` | **FAIL** (`BUG_FR02_04, 05, 06`) |
| 14 | `TC_FR02_14` | `TC_GUI_FR02_05` | GUI Layout | Đăng nhập sai → đo tọa độ `boundingBox()` lỗi & nút submit | Thông báo lỗi phải nằm **phía trên** nút submit (`error.y < btn.y`) | **FAIL** (`BUG_FR02_07`) |

> **TC không automate bằng thuần Web UI (sẽ ghi nhận rõ trong Main Report):** `TC_SEC_FR02_01` (kiểm tra thuật toán hash mật khẩu trong bảng `users` của file `database.sqlite`) — thuộc phạm vi kiểm thử CSDL/White-box chứ không quan sát được qua DOM trình duyệt.

### 5.2 Feature B — `FR-08: Checkout (Web)` (`test-data/fr08_checkout.json` — 14 TCs)

| STT | TC ID (HW04) | Truy Vết HW02 | Loại | Kịch Bản & Dữ Liệu DDT | Kỳ Vọng Theo Đặc Tả (SRS) | Dự Kiến Kết Quả Trên SUT |
| :-: | :--- | :--- | :-: | :--- | :--- | :--- |
| 1 | `TC_FR08_01` | `TC_DT_FR08_01`, `TC_BVA_FR08_08` | Positive (`N=1`) | User đăng nhập, thêm 1 SP vào giỏ → Checkout → bấm Xác nhận | HTTP 200, hiển thị `"Thanh toán thành công!"` & nút quay lại trang chủ | **PASS** |
| 2 | `TC_FR08_02` | `TC_BVA_FR08_09` | Positive (`N=2`) | Thêm 2 SP khác nhau vào giỏ → kiểm tra danh sách & tổng tiền → Checkout | Hiển thị đủ 2 mục `<li>`, tổng tiền bằng $\sum(p_i \times q_i)$, HTTP 200 | **PASS** |
| 3 | `TC_FR08_03` | FR-08 + FR-09 | Positive | Giỏ ≥ 500.000₫, áp mã `BIGBUY` (-50.000₫) → Thanh toán | Hiển thị tiết kiệm `50,000 ₫`, tổng giảm đúng, đặt hàng HTTP 200 | **PASS** |
| 4 | `TC_FR08_04` | `TC_DT_FR08_02` | Negative Auth | Guest (chưa đăng nhập) vào `/checkout` bấm thanh toán | Redirect `/login` hoặc API trả HTTP 401 (hiện alert lỗi) | **PASS** |
| 5 | `TC_FR08_05` | `TC_DT_FR08_03`, `TC_BVA_FR08_07` | BVA (`N=0`) | User đã đăng nhập vào `/checkout` khi giỏ rỗng (`[]`) bấm thanh toán | Chặn nút checkout hoặc backend từ chối HTTP 400 | **FAIL** (`BUG_FR08_05`) |
| 6 | `TC_FR08_06` | `TC_DT_FR08_05`, `TC_BVA_FR08_02` | BVA (`T=0`) | Sửa tổng tiền trên UI thành `0` rồi bấm thanh toán | Backend từ chối HTTP 400 (không tạo đơn 0₫) | **FAIL** (`BUG_FR08_01, 02`) |
| 7 | `TC_FR08_07` | `TC_DT_FR08_06`, `TC_BVA_FR08_01` | BVA (`T=-1`) | Sửa tổng tiền trên UI thành `-1` rồi bấm thanh toán | Backend từ chối HTTP 400 (không tạo đơn âm) | **FAIL** (`BUG_FR08_01, 02`) |
| 8 | `TC_FR08_08` | `TC_DT_FR08_07`, `TC_BVA_FR08_03` | BVA (`T=1`) | Sửa tổng tiền trên UI thành `1` rồi bấm thanh toán | Backend từ chối HTTP 400 (sai lệch giá niêm yết) | **FAIL** (`BUG_FR08_01, 02`) |
| 9 | `TC_FR08_09` | `TC_BVA_FR08_04` | BVA (`T-1`) | Sửa tổng tiền thành `total - 1` rồi bấm thanh toán | Backend từ chối HTTP 400 | **FAIL** (`BUG_FR08_02`) |
| 10 | `TC_FR08_10` | `TC_BVA_FR08_06` | BVA (`T+1`) | Sửa tổng tiền thành `total + 1` rồi bấm thanh toán | Backend từ chối HTTP 400 | **FAIL** (`BUG_FR08_02`) |
| 11 | `TC_FR08_11` | Edge (Coupon) | Negative | Nhập mã hết hạn `EXPIRED` tại trang Checkout | Hiện lỗi màu đỏ, không thay đổi tổng thanh toán | **PASS** |
| 12 | `TC_FR08_12` | `TC_GUI_FR08_01` | GUI / Sec | Kiểm tra ô tổng tiền trên `/checkout` | Không tồn tại `<input type="number">` cho phép user sửa giá | **FAIL** (`BUG_FR08_01`) |
| 13 | `TC_FR08_13` | `TC_GUI_FR08_02`, `TC_DT_FR08_04` | GUI / Data | Kiểm tra sự hiện diện ô nhập Địa chỉ giao hàng | Phải có input/textarea nhập địa chỉ giao hàng bắt buộc | **FAIL** (`BUG_FR08_04`) |
| 14 | `TC_FR08_14` | `TC_GUI_FR08_03` | State | Thanh toán thành công → điều hướng sang `/cart` | Giỏ hàng phải trống (`0` sản phẩm, badge biến mất/về 0) | **FAIL** (`BUG_FR08_03`) |

### 5.3 Feature C — `FR-13: Dashboard (Web Admin)` (`test-data/fr13_dashboard.json` — 14 TCs)

| STT | TC ID (HW04) | Truy Vết HW02 | Loại | Kịch Bản & Dữ Liệu DDT | Kỳ Vọng Theo Đặc Tả (SRS) | Dự Kiến Kết Quả Trên SUT |
| :-: | :--- | :--- | :-: | :--- | :--- | :--- |
| 1 | `TC_FR13_01` | `TC_DT_FR13_01` | Positive | Đăng nhập `admin@eshop.com` / `Admin123!` tại `:5174` | Hiện Sidebar `"EShop Admin"`, heading `"Dashboard"`, 2 KPI cards, lưu `adminToken` | **PASS** |
| 2 | `TC_FR13_02` | `TC_DT_FR13_02` | Negative Role | Đăng nhập bằng `test@eshop.com` (role `user`) trên form Admin | Dialog alert `"Bạn không phải là admin!"`, giữ nguyên form login | **PASS** |
| 3 | `TC_FR13_03` | Negative Auth | Negative | Đăng nhập `admin@eshop.com` với sai mật khẩu | Dialog alert `"Đăng nhập thất bại"`, không cấp `adminToken` | **PASS** |
| 4 | `TC_FR13_04` | `TC_DT_FR13_03/04` | Security BFLA | Dùng JWT của `test@eshop.com` gọi `/api/admin/orders` & `/api/admin/users` (và mở UI bằng token đó) | HTTP 403 Forbidden; không hiển thị dữ liệu Dashboard | **FAIL** (`BUG_FR13_02`) |
| 5 | `TC_FR13_05` | `TC_DT_FR13_05/06` | Negative Token | Không token / fake JWT gọi `/api/admin/orders` + tiêm fake token vào `localStorage` | API trả 401/403; UI tự xóa `adminToken` và quay về `"Admin Login"` | **PASS** |
| 6 | `TC_FR13_06` | `TC_BVA_FR13_01` | BVA (`K=0`) | Khi chưa có đơn `delivered` nào trong DB | KPI `"Tổng doanh thu (Delivered)"` hiển thị đúng `0 ₫` | **PASS** |
| 7 | `TC_FR13_07` | `TC_DT_FR13_07` | Domain State | Tạo 1 đơn trạng thái `pending` → mở lại Dashboard | Doanh thu `Delivered` không đổi (không cộng đơn `pending`) | **PASS** |
| 8 | `TC_FR13_08` | `TC_DT_FR13_08` | Domain State | Chuyển đơn `pending → confirmed → shipping` → kiểm tra Dashboard | Doanh thu `Delivered` không đổi | **PASS** |
| 9 | `TC_FR13_09` | `TC_BVA_FR13_02`, `TC_DT_FR13_09` | BVA (`K=1`) | Chuyển 1 đơn `300.000₫` sang `delivered` → kiểm tra KPI Doanh thu | Doanh thu tăng đúng `+300,000 ₫` | **FAIL** (`BUG_FR13_01`: tăng `600,000 ₫`!) |
| 10 | `TC_FR13_10` | `TC_BVA_FR13_03` | BVA (`K=2`) | Có 2 đơn `delivered` (`300.000₫` + `300.000₫`) | Doanh thu tổng tăng đúng `+600,000 ₫` | **FAIL** (`BUG_FR13_01`: tăng `1,200,000 ₫`!) |
| 11 | `TC_FR13_11` | `TC_BVA_FR13_05/06/07` | BVA (`A=1, T±1`) | Đơn `delivered` giá trị biên (`1₫`, `299.999₫`, `300.001₫`) | Doanh thu cộng dồn khớp chính xác $\Delta = A$ | **FAIL** (`BUG_FR13_01`: cộng $2A$!) |
| 12 | `TC_FR13_12` | `TC_GUI_FR13_01` | KPI Logic | Có thêm 1 đơn bị hủy (`canceled`) → kiểm tra KPI `"Tổng số đơn hàng"` | Không tính gộp đơn `canceled` vào số đơn hợp lệ | **FAIL** (`BUG_FR13_03`) |
| 13 | `TC_FR13_13` | `TC_DT_FR13_10`, `TC_GUI_FR13_02` | State Machine | Kiểm tra đơn `canceled` ở tab `"Đơn hàng"` & thử chuyển sang `delivered` | Không có nút `"Đánh dấu Đã giao"` và API trả HTTP 400 | **FAIL** (`BUG_FR13_04`) |
| 14 | `TC_FR13_14` | `TC_GUI_FR13_03` + Session | Positive GUI | Kiểm tra định dạng tiền tệ KPI (`₫` + phân cách hàng nghìn) & luồng `"Đăng xuất"` | Khớp regex `/^[\d,.]+\s*₫$/`; bấm Đăng xuất xóa `adminToken` & về `"Admin Login"` | **PASS** |

---

## 6. Kế Hoạch Git Commit Log (Đảm Bảo ≥ 10 Commits Sửa `.spec.ts` — Mục 12)

> **Quy định Mục 12:** *Tối thiểu 8 commits có ý nghĩa; **CHỈ các commit thay đổi file test script (`.spec.ts` / `.spec.js`) mới được tính**.*

Kế hoạch chia **13 commits** tuần tự, trong đó có **10 commits chỉnh sửa trực tiếp file `.spec.ts`** (phản ánh đúng tiến trình *AI Draft → Human Review & Fix → Edge Extension → Cross-Browser Hardening*):

| # | Loại | Commit Message Dự Kiến | Tính Vào Mốc ≥8? |
| :-: | :-: | :--- | :-: |
| 1 | Setup | `chore(init): initialize Playwright TS workspace, SUT reset script, and attribution HTML reporter` | — |
| 2 | Skill | `feat(skill): add project-agnostic web-automation-tester Agent Skill and static validator` | — |
| 3 | **Spec #1** | `test(fr02): add raw AI-generated draft spec and external JSON test data for FR-02` | ✅ (#1) |
| 4 | **Spec #2** | `fix(fr02): fix fragile selectors, per-test user isolation, and error-position check in fr02_login.spec.ts` | ✅ (#2) |
| 5 | **Spec #3** | `test(fr02): add lockout boundary N=2/3, 31s unlock check, and password length BVA to fr02_login.spec.ts` | ✅ (#3) |
| 6 | **Spec #4** | `test(fr08): add raw AI-generated draft spec and external JSON test data for FR-08` | ✅ (#4) |
| 7 | **Spec #5** | `fix(fr08): stabilize cart setup helpers, response assertions, and price-tampering checks in fr08_checkout.spec.ts` | ✅ (#5) |
| 8 | **Spec #6** | `test(fr08): add coupon boundary and post-checkout cart cleanup verification to fr08_checkout.spec.ts` | ✅ (#6) |
| 9 | **Spec #7** | `test(fr13): add raw AI-generated draft spec and external JSON test data for FR-13` | ✅ (#7) |
| 10 | **Spec #8** | `fix(fr13): fix native dialog handling, BFLA security test, and revenue KPI parser in fr13_dashboard.spec.ts` | ✅ (#8) |
| 11 | **Spec #9** | `test(fr13): add revenue amount BVA and canceled-to-delivered state checks to fr13_dashboard.spec.ts` | ✅ (#9) |
| 12 | **Spec #10** | `test(cross-browser): fix Firefox/WebKit timing diffs and add Agent Skill demo spec for FR-05` | ✅ (#10) |
| 13 | Docs | `docs(final): add 9-run HTML reports, bug reports, GitHub Issues proofs, AI audit/critique, and README` | — |

---

## 7. Quy Trình Thực Thi 7 Pha (Leader → Developer → Leader Review)

### Phase 1 — Thiết Kế & Cài Đặt Agent Skill `web-automation-tester` (Skill-First)
- **Mục tiêu:** Xây dựng xong toàn bộ Skill tổng quát trước khi viết bất kỳ script HW04 nào.
- **Deliverables:**
  - `.agents/skills/web-automation-tester/SKILL.md` + `references/*` + `scripts/validate_automation_suite.py` + `scripts/stamp_html_report.mjs`
  - Bản đồng bộ tại `Homework/Week04/agent-skill/skills/web-automation-tester/` + `architecture_diagram.md` + `run_config.eshop.yaml` + `run_config.demo_fr05.yaml`.
- **Tiêu chí nghiệm thu (Leader Gate 1):** Skill 0% hardcode tên dự án/URL/MSSV; `validate_automation_suite.py` chạy được trên Python 3.14; `stamp_html_report.mjs` chạy được trên Node 24.

### Phase 2 — Khởi Tạo Workspace Playwright, Public GitHub Repo & Hạ Tầng Chạy 9 Browser Runs
- **Mục tiêu:** Cài đặt Playwright (`chromium`, `firefox`, `webkit`), khởi tạo Git repo trong `Homework/Week04` (liên kết Public GitHub repo `Hidebray/SoftwareTesting_HW04_23120256`), tạo `scripts/reset_sut.ps1`, `reporters/attribution-reporter.ts`, `scripts/run_matrix_9_reports.mjs`, và kiểm tra 3 server `eshop-sut` (`:3000`, `:5173`, `:5174`) chạy ổn định.
- **Tiêu chí nghiệm thu:** Chạy smoke test xác nhận cả 3 trình duyệt (`chromium`, `firefox`, `webkit`) mở được `localhost:5173` & `localhost:5174`, và HTML report hiển thị rõ dòng `"Run by: 23120256"` + ISO timestamp.

### Phase 3 — Áp Dụng Agent Skill Cho Feature A (`FR-02: Login & Account Lockout`)
- **Mục tiêu:** Thực thi đầy đủ Stage 1 → Stage 4 của `web-automation-tester`:
  - Sinh `test-data/fr02_login.json`, `tests/pages/LoginPage.ts`, `tests/raw-ai/fr02_login.raw.spec.ts` (Commit #3).
  - Chạy `validate_automation_suite.py` + chạy thật bản raw để ghi nhận lỗi AI → Human Review & Fix vào `tests/specs/fr02_login.spec.ts` (Commit #4 & #5).
- **Tiêu chí nghiệm thu:** ≥ 14 TCs DDT, ≥ 3 assertion patterns, chạy ổn định trên cả 3 trình duyệt (không flaky), các ca FAIL 100% là SUT bugs thật.

### Phase 4 — Áp Dụng Agent Skill Cho Feature B (`FR-08: Checkout Web`)
- **Mục tiêu:** Thực thi Stage 1 → Stage 4 cho FR-08:
  - Sinh `test-data/fr08_checkout.json`, `tests/pages/CheckoutPage.ts`, `tests/raw-ai/fr08_checkout.raw.spec.ts` (Commit #6).
  - Human Review & Fix vào `tests/specs/fr08_checkout.spec.ts` (Commit #7 & #8).
- **Tiêu chí nghiệm thu:** ≥ 14 TCs DDT, ≥ 3 assertion patterns, chạy ổn định trên 3 trình duyệt, bắt đầy đủ 5 bugs của FR-08.

### Phase 5 — Áp Dụng Agent Skill Cho Feature C (`FR-13: Admin Dashboard`)
- **Mục tiêu:** Thực thi Stage 1 → Stage 4 cho FR-13:
  - Sinh `test-data/fr13_dashboard.json`, `tests/pages/AdminDashboardPage.ts`, `tests/raw-ai/fr13_dashboard.raw.spec.ts` (Commit #9).
  - Human Review & Fix vào `tests/specs/fr13_dashboard.spec.ts` (Commit #10 & #11).
- **Tiêu chí nghiệm thu:** ≥ 14 TCs DDT, ≥ 3 assertion patterns, chạy ổn định trên 3 trình duyệt, bắt đầy đủ 4 bugs của FR-13.

### Phase 6 — Chạy Toàn Bộ Ma Trận 9 Browser Runs + Demo Skill Trên Feature 4 (`FR-05`) + GitHub Issues
- **Mục tiêu:**
  - Chạy `node scripts/run_matrix_9_reports.mjs` sinh trọn bộ **9 HTML Reports** (`fr02/fr08/fr13 × chromium/firefox/webkit`) + `html-reports/index.html`, xác minh bằng mắt thường & script rằng **9/9 reports** hiển thị `"Run by: 23120256"` + ISO timestamp.
  - Áp dụng Skill `web-automation-tester` cho tính năng thứ 4 (`FR-05: Product Listing & Search`) tại `demo-skill-fr05/` (Commit #12).
  - Thu thập ảnh RAW (Rule 9) từ các ca FAIL thật, mở các **GitHub Issues** trên `Hidebray/SoftwareTesting_HW04_23120256` kèm ảnh chụp từng bug, và chụp lại ảnh trang GitHub Issues lưu vào `proof-image/github-issues/`.

### Phase 7 — Báo Cáo Cuối Cùng, Hồ Sơ AI, Kịch Bản Video, Verification & Đóng Gói `.zip`
- **Mục tiêu:**
  - Viết `reports/HW04_Main_Report.md` (tổng hợp automation + bảng Review/Gap Analysis *AI sai/thiếu gì & vì sao* cho cả 3 features + mục Non-automated TCs) → xuất `.pdf`.
  - Viết `reports/bug_report.md` (kèm ảnh RAW + link GitHub Issues + ảnh trang Issues) → xuất `.pdf`.
  - Dùng skill `ai-audit-extractor` sinh `AI/AI_Audit.md` + `AI/AI_Audit.pdf` (đủ 4 trường: Tool, Date/Time, Prompt, Output) và viết `AI/AI_Critique.md` + `.pdf` (**kiểm đếm chính xác trong khoảng 200–300 từ**).
  - Soạn `reports/demo_video_script.md` hướng dẫn chi tiết cho User tự quay 2 video YouTube Unlisted:
    1. **Video Task 2 (≥ 5 phút, tiếng Việt):** mở terminal chạy `whoami` & `hostname` → giới thiệu cấu trúc → chạy multi-browser 1 feature → mở HTML report chỉ rõ `"Run by: 23120256"` + ISO timestamp → mở diff thuyết minh ≥ 1 fix cho code AI.
    2. **Video Agent Skill (Mục 7):** demo chạy end-to-end Skill `web-automation-tester` trên `FR-05`.
  - Xuất `git-commit-log.txt`, hoàn thiện `README.md` (Bảng tự đánh giá + Test Summary + link GitHub + link Video), push public GitHub, và chạy `scripts/package_submission.py` đóng gói `23120256_HW04_AI_Automation_<Grade>.zip`.

---

## 8. Tiêu Chí Nghiệm Thu Tổng Thể (Leader Final Checklist)

1. **Agent Skill:** Có đầy đủ `SKILL.md`, `references/`, `scripts/validate_automation_suite.py`, `scripts/stamp_html_report.mjs`, `run_config*.yaml`, và bằng chứng chạy thật trên `FR-05`.
2. **Test Suite:** 3 features × 14 TCs = **42 TCs** (≥ 12/feature), 100% DDT từ `.json` tách biệt, ≥ 3 assertion patterns/spec, lưu cả bản `raw-ai/` và bản `specs/` đã fix.
3. **9 Browser Runs & Anti-Cheat:** Đủ **9 HTML Reports** độc lập (`3 × 3`), mỗi report hiển thị trực quan `"Run by: 23120256"` cùng ISO timestamp thật; ảnh bug tuân thủ 100% Rule 9 (raw, không vẽ overlay).
4. **Git & GitHub:** Public repo hoạt động; `git-commit-log.txt` có **≥ 8 commits thay đổi trực tiếp file `.spec.ts`**; GitHub Issues có đầy đủ bug + ảnh chụp.
5. **Tài Liệu Bắt Buộc (Mục 14):** Đủ Main Report (MD+PDF), Bug Report (MD+PDF), AI Audit (MD+PDF), AI Critique 200–300 từ (MD+PDF), `README.md` (có bảng tự đánh giá + Test Summary), `git-commit-log.txt`, HTML reports, và 2 link YouTube Unlisted *(lưu ý: User sẽ trực tiếp quay 2 video có giọng nói tiếng Việt + `whoami`/`hostname` trước khi chốt bản `.zip` cuối cùng)*.
