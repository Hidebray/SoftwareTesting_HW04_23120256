# Kịch Bản Quay Video Demo (YouTube Unlisted) — HW04: Automation Testing

> **Sinh viên:** Trần Đại Hiệp — **MSSV:** `23120256`  
> **Yêu cầu đề bài (Mục 6 Task 2, Mục 7 & Mục 11):**
> 1. **Video 1 (Task 2 — Bắt buộc, 15 điểm):** YouTube **Unlisted**, thời lượng **tối thiểu 5 phút**, thuyết minh bằng **tiếng Việt** (giọng nói thật của sinh viên), bắt buộc chứng minh chính chủ bằng **terminal chạy `whoami` và `hostname`** (hoặc face-cam), chạy thực tế 1 tính năng đa trình duyệt, mở HTML report chỉ rõ `"Run by: 23120256"` + ISO timestamp, và thuyết minh ít nhất **1 lỗi code AI đã tự sửa**.
> 2. **Video 2 (Agent Skill — Mục 7, 10 điểm):** YouTube **Unlisted**, thuyết minh bằng **tiếng Việt**, trình diễn đầu-cuối (end-to-end) cách áp dụng Agent Skill `web-automation-tester` trên một tính năng hoàn chỉnh (tính năng thứ 4 **`FR-05: Product Listing & Search`**).

---

## Chuẩn Bị Trước Khi Bấm Quay (Pre-Flight Checklist)

1. Mở sẵn 3 tiến trình SUT đang chạy ổn định:
   - Backend API: `http://localhost:3000`
   - Frontend Web: `http://localhost:5173`
   - Frontend Admin: `http://localhost:5174`
2. Mở VS Code tại thư mục `d:\Project\Software Testing\Homework\Week04` với font chữ lớn (`16–18px`) để TA đọc rõ code và terminal.
3. Mở sẵn PowerShell Terminal tại `d:\Project\Software Testing\Homework\Week04`, kiểm tra mic thu âm rõ tiếng Việt, và bật quay toàn màn hình `1920x1080` (OBS Studio / Windows Snipping Tool / Loom).
4. **Tính năng khuyến nghị chạy live cho Video 1:** **`FR-13: Dashboard (Web Admin)`** hoặc **`FR-08: Checkout (Web)`** (tốc độ chạy cả 3 trình duyệt chỉ khoảng ~1.5–2 phút, nhanh hơn `FR-02` vì `FR-02` có bước chờ 31 giây lockout boundary).

---

## VIDEO 1 — Task 2: Demo Chạy Đa Trình Duyệt, HTML Report & Human Fix (Mục Tiêu: 6:00 – 7:00 phút)

### Cảnh 1 (`0:00 – 0:45`) — Xác Thực Chính Chủ (Anti-AI-Cheat Mục 11)
- **Thao tác trên Terminal:**
  ```powershell
  cd "d:\Project\Software Testing\Homework\Week04"
  whoami
  hostname
  git remote -v
  ```
- **Lời thuyết minh tiếng Việt gợi ý:**
  > *"Xin chào quý Thầy Cô và các bạn TA. Mình là Trần Đại Hiệp, mã số sinh viên 23120256. Đây là video demo bài tập HW04 Automation Testing trên hệ thống EShop. Đầu tiên, mình chạy lệnh `whoami` và `hostname` trên máy cá nhân để xác thực chính chủ, đồng thời kiểm tra remote kho GitHub công khai `Hidebray/SoftwareTesting_HW04_23120256`."*

### Cảnh 2 (`0:45 – 1:50`) — Giới Thiệu Cấu Trúc Dự Án, DDT & 5 Assertion Patterns
- **Thao tác trong VS Code:**
  - Mở cây thư mục `Homework/Week04` chỉ nhanh: `agent-skill/`, `test-data/` (3 file JSON tách rời), `tests/pages/` (POM), `tests/raw-ai/` (bản gốc AI), `tests/specs/` (bản sau Human Review), `reporters/attribution-reporter.ts`, `playwright.config.ts`.
  - Mở nhanh `test-data/fr13_dashboard.json` (14 TCs tách dữ liệu 100%) và `playwright.config.ts` (chỉ 3 projects `chromium`, `firefox`, `webkit` + `metadata.runBy`).
  - Chạy nhanh deterministic validator trên terminal:
    ```powershell
    python agent-skill/skills/web-automation-tester/scripts/validate_automation_suite.py --config agent-skill/run_config.eshop.yaml
    ```
- **Lời thuyết minh gợi ý:**
  > *"Toàn bộ 3 tính năng kế thừa từ HW02 là FR-02, FR-08 và FR-13 đều có 14 test cases mỗi tính năng, tổng 42 test cases. Dữ liệu đầu vào và kỳ vọng được tách hoàn toàn ra 3 file JSON trong `test-data/`, kết hợp Page Object Model và 5 nhóm assertion patterns khác nhau. Kết quả chạy script kiểm định tĩnh `validate_automation_suite.py` xác nhận cả 3 tính năng đều PASS 14/12 TCs, DDT OK, 5/3 patterns và 0 anti-patterns."*

### Cảnh 3 (`1:50 – 4:10`) — Thực Thi End-to-End 1 Tính Năng Trên Cả 3 Trình Duyệt & Xem HTML Report
- **Thao tác trên Terminal (chạy live `FR-13` trên cả Chromium, Firefox, WebKit):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/reset_sut.ps1
  $env:STUDENT_ID="23120256"; $env:PW_FEATURE="FR-13"; $env:PW_BROWSER="chromium,firefox,webkit"; $env:PW_HTML_REPORT_DIR="html-reports/demo-live-fr13"; $env:RUN_TIMESTAMP=(Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
  npx playwright test tests/specs/fr13_dashboard.spec.ts --project=chromium --project=firefox --project=webkit
  ```
  *(Lưu ý: Nếu chạy liên tiếp 3 project trong 1 lệnh mà `TC_FR13_06` yêu cầu DB sạch `K=0`, nên chạy tuần tự với `reset_sut.ps1` giống `run_matrix_9_reports.mjs` — cực kỳ chắc chắn 100% pass đúng chuẩn!)*
  ```powershell
  foreach ($b in @("chromium","firefox","webkit")) {
    powershell -ExecutionPolicy Bypass -File scripts/reset_sut.ps1
    $env:STUDENT_ID="23120256"; $env:PW_FEATURE="FR-13"; $env:PW_BROWSER=$b; $env:PW_HTML_REPORT_DIR="html-reports/fr13-$b"; $env:RUN_TIMESTAMP=(Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
    npx playwright test tests/specs/fr13_dashboard.spec.ts --project=$b
  }
  ```
- **Mở HTML Report vừa tạo bằng trình duyệt:**
  ```powershell
  Start-Process "d:\Project\Software Testing\Homework\Week04\html-reports\fr13-chromium\index.html"
  Start-Process "d:\Project\Software Testing\Homework\Week04\html-reports\index.html"
  ```
- **Thao tác trên trình duyệt:**
  - Di chuột chỉ rõ thanh banner trên cùng: **`Run by: 23120256 | Executed at (ISO): ... | Feature: FR-13 | Browser: chromium`** và thẻ tiêu đề tab trình duyệt.
  - Bấm mở 1 test PASS (vd `TC_FR13_01`) và 1 test FAIL thật do lỗi SUT (vd `TC_FR13_09` — doanh thu nhân đôi `600.000 ₫` thay vì `300.000 ₫`, chỉ luôn ảnh screenshot chụp lỗi tự động đính kèm trong report).
  - Chuyển sang tab Hub `html-reports/index.html` cho thấy đủ **9/9 báo cáo đa trình duyệt** (`FR-02`, `FR-08`, `FR-13` × 3 browsers).
- **Lời thuyết minh gợi ý:**
  > *"Trước mỗi trình duyệt, script `reset_sut.ps1` tự động đưa SQLite về trạng thái sạch để đảm bảo không ô nhiễm dữ liệu. Như Thầy Cô thấy, trên cả Chromium, Firefox và WebKit, kết quả đồng nhất tuyệt đối: 8 PASS và 6 FAIL — cả 6 ca FAIL đều là lỗi thực tế của SUT như lỗi nhân đôi doanh thu ở `TC_FR13_09..11` hay lỗi BFLA ở `TC_FR13_04`. Mở HTML report vừa sinh ra, ta thấy rõ dòng `Run by: 23120256` kèm ISO timestamp thật ở cả tiêu đề trang và banner đầu trang."*

### Cảnh 4 (`4:10 – 5:45`) — Thuyết Minh Chi Tiết Human Review & Sửa Code AI (Bắt Buộc Mục 6)
- **Thao tác trong VS Code:**
  - Chạy lệnh so sánh trực tiếp bản nháp AI với bản đã sửa (hoặc mở Compare Files trong VS Code):
    ```powershell
    git show --stat 69d0b51
    git diff --no-index tests/raw-ai/fr13_dashboard.raw.spec.ts tests/specs/fr13_dashboard.spec.ts
    ```
  - Trình bày rõ **2 lỗi tiêu biểu** của AI và cách đã sửa:
    1. **Lỗi 1 (`FR-13` — Hydration Race & Native Dialog Deadlock, commit `69d0b51`):** Bản `raw-ai` đọc KPI ngay sau khi `GET /api/admin/orders` trả về trước khi React kịp commit state `setOrders`, gây flaky trên Firefox/WebKit; đồng thời `TC_FR13_02/03` chưa accept `window.alert()` trước khi assert nên có nguy cơ treo modal. Mình đã bổ sung `waitForOrdersHydrated()` và `submitLoginExpectingDialog()` trong `AdminDashboardPage.ts`, cùng kiểm tra logout bền vững sau `page.reload()` ở `TC_FR13_14`.
    2. **Lỗi 2 (`FR-02` — HTML5 `validity.tooShort` & SQLite Race Condition, commit `62ac91d`):** Mở nhanh diff `fr02_login.raw.spec.ts` vs `fr02_login.spec.ts`: AI dùng `.fill()` làm `validity.tooShort` không kích hoạt đúng chuẩn trình duyệt, và gọi 3 lần API khóa tài khoản bỏ qua việc `db.run` trong `server.js` không `await`. Mình đã đổi sang `pressSequentially()` và thêm hàm `ensureAccountLockedViaApi` dùng `expect.poll(...)` chờ xác nhận chắc chắn HTTP 403.
- **Lời thuyết minh gợi ý:**
  > *"Đây là điểm quan trọng nhất của quy trình Human Review: mình giữ nguyên bản nháp AI ở `tests/raw-ai/` để đối chiếu với bản đã sửa ở `tests/specs/`. Ở đây, AI mắc lỗi xử lý `window.alert()` và đọc DOM trước khi React hydrate xong, cộng thêm lỗi dùng `.fill()` cho `validity.tooShort` ở FR-02. Mình đã sửa trực tiếp bằng từng commit riêng biệt và tuyệt đối không hạ yếu bất kỳ assertion nào để che giấu lỗi của SUT."*

### Cảnh 5 (`5:45 – 6:30`) — GitHub Issues, Ảnh RAW Rule 9 & Kết Thúc
- **Thao tác:** Mở trình duyệt tới `https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues`, chỉ danh sách **16 Issues**, bấm mở 1 Issue (vd `#13` `BUG_FR13_01`) cho thấy ảnh chụp RAW Rule 9 hiển thị trực tiếp, và kết thúc video.
- **Tải lên YouTube:** Đặt chế độ **Unlisted (Không công khai)**, sao chép URL cập nhật vào `README.md` và `reports/HW04_Main_Report.md` (sau đó chạy lại `python scripts/export_pdfs.py`).

---

## VIDEO 2 — Mục 7: Demo Tái Sử Dụng Agent Skill `web-automation-tester` Trên `FR-05` (Mục Tiêu: 3:00 – 4:30 phút)

### Cảnh 1 (`0:00 – 1:00`) — Kiến Trúc Project-Agnostic & Cấu Hình Ngoài
- **Thao tác:**
  - Mở `agent-skill/skills/web-automation-tester/SKILL.md` và `agent-skill/architecture_diagram.md` giới thiệu giao thức 5 giai đoạn.
  - Mở `agent-skill/run_config.demo_fr05.yaml` cho thấy chỉ cần khai báo file YAML mới cho tính năng thứ 4 `FR-05: Product Listing & Search` mà **không sửa 1 dòng code nào trong Skill**.

### Cảnh 2 (`1:00 – 2:30`) — Chạy Static Validator & Đa Trình Duyệt End-to-End Cho `FR-05`
- **Thao tác trên Terminal:**
  ```powershell
  cd "d:\Project\Software Testing\Homework\Week04"
  python agent-skill/skills/web-automation-tester/scripts/validate_automation_suite.py --config agent-skill/run_config.demo_fr05.yaml --mode raw
  python agent-skill/skills/web-automation-tester/scripts/validate_automation_suite.py --config agent-skill/run_config.demo_fr05.yaml --mode final
  node demo-skill-fr05/run_demo_fr05.mjs
  ```
- **Lời thuyết minh gợi ý:**
  > *"Mình chạy script kiểm định tĩnh của Skill ở cả chế độ `raw` (15/12 TCs) và `final` (16/12 TCs sau khi mình review sửa strict-mode 2 thẻ `h1`, bổ sung kiểm tra cart feedback `TC_FR05_16`, và xử lý HTTP 304 ETag trên Firefox/WebKit). Tiếp theo mình chạy runner `run_demo_fr05.mjs` để thực thi `FR-05` trên đủ 3 trình duyệt."*

### Cảnh 3 (`2:30 – 3:45`) — Mở Báo Cáo HTML `FR-05` & Tổng Kết Lỗi XSS / SQLi Phát Hiện
- **Thao tác:**
  ```powershell
  Start-Process "d:\Project\Software Testing\Homework\Week04\demo-skill-fr05\html-report\index.html"
  ```
  - Mở 1 report (vd `fr05-chromium/index.html`) chỉ rõ banner `"Run by: 23120256"` + ISO timestamp, kết quả `7 PASS / 9 FAIL` đồng nhất 3/3 trình duyệt, và bấm xem 2 lỗi bảo mật nghiêm trọng mà bộ test từ Skill tự động phát hiện được (`TC_FR05_09` Reflected XSS và `TC_FR05_10` SQL Injection).
- **Tải lên YouTube:** Đặt chế độ **Unlisted**, sao chép URL cập nhật vào `README.md` và `reports/HW04_Main_Report.md`.
