# HW04 – Automation Testing on EShop Web & Admin (Playwright + Multi-Browser + Agent Skill)

> **Môn học:** Kiểm thử phần mềm (Software Testing) – FIT@HCMUS  
> **Bài tập:** `HW04-AI` — Automation Testing (AI-First + Human Review, Bloom-AI G9.2 → G9.4)  
> **Sinh viên:** Trần Đại Hiệp  
> **Mã số sinh viên (MSSV):** `23120256`  
> **Email:** `23120256@student.hcmus.edu.vn`  
> **Hệ thống kiểm thử (SUT):** [EShop (`eshop-sut`)](https://github.com/ttbhanh/eshop-sut) — Backend `:3000`, Frontend Web `:5173`, Frontend Admin `:5174`  
> **Công cụ kiểm thử:** Playwright (`@playwright/test` `v1.59.1`, TypeScript) trên **Chromium / Firefox / WebKit** + Custom Attributable HTML Reporter  
> **Bộ 3 Tính Năng Web Kế Thừa Từ HW02 (Pools A, B, C — không dùng Pool D Mobile):**
> - **Feature A (Pool A):** `FR-02` — Login & Account Lockout (`http://localhost:5173/login`)
> - **Feature B (Pool B):** `FR-08` — Checkout Web (`http://localhost:5173/checkout`)
> - **Feature C (Pool C):** `FR-13` — Dashboard Web Admin (`http://localhost:5174/`)
> - **Demo tái sử dụng Agent Skill (Feature 4):** `FR-05` — Product Listing & Search (`http://localhost:5173/`)
>
> **Public GitHub Repository:** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256](https://github.com/Hidebray/SoftwareTesting_HW04_23120256)  
> **GitHub Issues (16 Issues / 17 UI-API Bugs kèm ảnh RAW):** [https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues)  
> **Demo Video — Task 2 (Mục 6 & 11):** *Không quay video YouTube — đã chủ động tự trừ trọn **15/15 điểm** ở tiêu chí Task 2 trong bảng tự đánh giá; vẫn đính kèm kịch bản quay chi tiết tại `reports/demo_video_script.md` cùng đầy đủ 9 HTML reports chạy thật có `"Run by: 23120256"` + ISO 8601 timestamp.*  
> **Demo Video — Agent Skill (Mục 7):** *Không quay video YouTube riêng — đã chủ động tự trừ **5/10 điểm** ở tiêu chí Agent Skills; vẫn nộp đầy đủ Agent Skill `web-automation-tester` 0% hardcode, sơ đồ kiến trúc `agent-skill/architecture_diagram.md`, static validator `validate_automation_suite.py`, stamper `stamp_html_report.mjs`, cấu hình ngoài và bằng chứng chạy thật 3 trình duyệt trên tính năng thứ 4 (`demo-skill-fr05/`).*

---

## 1. Bảng Tự Đánh Giá (Self-Assessment Table — Mục 15)

| No. | Criteria | Grade | Self-Assessed Grade |
| :---: | :--- | :---: | :---: |
| **1** | Task 1 - Feature A (`FR-02: Login & Account Lockout` — 14 TCs DDT, 5 patterns, 3 browsers, Human Review, 7 Issues) | 25 | **25** |
| **1** | Task 1 - Feature B (`FR-08: Checkout Web` — 14 TCs DDT, 5 patterns, 3 browsers, Human Review, 5 Issues) | 25 | **25** |
| **1** | Task 1 - Feature C (`FR-13: Dashboard Admin` — 14 TCs DDT, 5 patterns, 3 browsers, Human Review, 4 Issues) | 25 | **25** |
| **2** | Task 2 — Demo video *(không quay video YouTube — tự trừ trọn **15/15 điểm**)* | 15 | **0** |
| **3** | Agent Skills (`web-automation-tester` — *tự trừ **5/10 điểm** do không quay video YouTube demo Mục 7; đã nộp đủ Skill 0% hardcode, sơ đồ kiến trúc, static validator, stamper, cấu hình ngoài & demo chạy thật 3 trình duyệt trên `FR-05`*) | 10 | **5** |
| | **Total** | **100** | **080** |

> **Tên file nộp bài chuẩn (Mục 14):** `23120256_HW04_AI_Automation_080.zip`

---

## 2. Test Summary Report (Mục 14)

### 2.1 Thống Kê Tổng Hợp

| Chỉ Số (Metric) | Bộ 3 Tính Năng Chính (`FR-02`, `FR-08`, `FR-13`) | Demo Tái Sử Dụng Skill (`FR-05`) | Tổng Cộng |
| :--- | :---: | :---: | :---: |
| **Number of features** | **3** (`FR-02`, `FR-08`, `FR-13`) | 1 (`FR-05`) | **4** |
| **Number of test cases automated** | **42** (`14 + 14 + 14`, 100% DDT JSON) | 16 (`fr05_search.json`) | **58** |
| **Number of browser runs** | **9** (`3 features × 3 browsers`) | 3 (`Chromium`, `Firefox`, `WebKit`) | **12** |
| **Number of test cases executed** | **126** (`42 × 3 browsers`) | 48 (`16 × 3 browsers`) | **174** |
| **Number of test cases passed** | **57** (`45.2%`) | 21 (`43.8%`) | **78** |
| **Number of test cases failed** | **69** (`54.8%` — *100% Real SUT Bugs*) | 27 (`56.2%` — *100% Real SUT Bugs*) | **96** |
| **Flaky / Skipped** | **0 / 0** (*100% Cross-Browser Parity*) | 0 / 0 | **0 / 0** |
| **Number of unique bugs confirmed** | **17 UI/API Bugs** (**16 GitHub Issues `#1`–`#16`**) + 1 non-automated DB bug (`BUG_FR02_08`) | 8 Bonus Bugs (`BUG_FR05_01..08`, gồm XSS & SQLi) | **25 UI/API Bugs** (+1 DB) |
| **Commits modifying `.spec.ts`** | **9** (`3` raw-ai + `6` final specs) | **3** (`1` raw + `2` fixes) | **12 commits** *(≥ 8)* |

### 2.2 Kết Quả Chi Tiết Ma Trận 9 Browser Runs (3 Features × 3 Browsers)

Mọi báo cáo đều được đóng dấu chống gian lận 2 lớp (**`"Run by: 23120256"` + ISO 8601 timestamp**) và xác minh `9/9 VERIFIED` bằng `stamp_html_report.mjs --verify`:

| # | Feature | Browser | Executed At (ISO 8601) | Executed | Passed | Failed *(SUT Bugs)* | HTML Report |
| :-: | :--- | :---: | :---: | :-: | :-: | :-: | :--- |
| 1 | `FR-02` (Login & Lockout) | `chromium` | `2026-12-14T04:27:11.072Z` | 14 | 6 | 8 | [fr02-chromium](html-reports/fr02-chromium/index.html) |
| 2 | `FR-02` (Login & Lockout) | `firefox` | `2026-12-14T04:29:13.608Z` | 14 | 6 | 8 | [fr02-firefox](html-reports/fr02-firefox/index.html) |
| 3 | `FR-02` (Login & Lockout) | `webkit` | `2026-12-14T04:31:29.564Z` | 14 | 6 | 8 | [fr02-webkit](html-reports/fr02-webkit/index.html) |
| 4 | `FR-08` (Checkout Web) | `chromium` | `2026-12-14T04:33:29.561Z` | 14 | 5 | 9 | [fr08-chromium](html-reports/fr08-chromium/index.html) |
| 5 | `FR-08` (Checkout Web) | `firefox` | `2026-12-14T04:34:32.088Z` | 14 | 5 | 9 | [fr08-firefox](html-reports/fr08-firefox/index.html) |
| 6 | `FR-08` (Checkout Web) | `webkit` | `2026-12-14T04:36:03.269Z` | 14 | 5 | 9 | [fr08-webkit](html-reports/fr08-webkit/index.html) |
| 7 | `FR-13` (Admin Dashboard) | `chromium` | `2026-12-14T04:37:10.403Z` | 14 | 8 | 6 | [fr13-chromium](html-reports/fr13-chromium/index.html) |
| 8 | `FR-13` (Admin Dashboard) | `firefox` | `2026-12-14T04:37:32.664Z` | 14 | 8 | 6 | [fr13-firefox](html-reports/fr13-firefox/index.html) |
| 9 | `FR-13` (Admin Dashboard) | `webkit` | `2026-12-14T04:38:44.103Z` | 14 | 8 | 6 | [fr13-webkit](html-reports/fr13-webkit/index.html) |
| **Hub** | **Trang Tổng Hợp 9 Reports** | **All 3** | `2026-12-14T04:39:12.293Z` | **126** | **57** | **69** | [html-reports/index.html](html-reports/index.html) |

---

## 3. Hướng Dẫn Cài Đặt & Chạy Lại Bộ Kiểm Thử

```powershell
# 1. Cài đặt phụ thuộc & trình duyệt Playwright
npm install
npx playwright install chromium firefox webkit

# 2. Kiểm định tĩnh xác định bộ test (Stage 3 Validator)
python agent-skill/skills/web-automation-tester/scripts/validate_automation_suite.py --config agent-skill/run_config.eshop.yaml

# 3. Chạy đủ 9 browser runs độc lập (tự động reset SQLite DB + đóng dấu Run by: 23120256 + ISO)
node scripts/run_matrix_9_reports.mjs

# 4. Chạy demo tái sử dụng Agent Skill trên tính năng thứ 4 (FR-05)
node demo-skill-fr05/run_demo_fr05.mjs

# 5. Xuất lại toàn bộ báo cáo Markdown sang PDF
python scripts/export_pdfs.py
```

---

## 4. Liên Kết Nhanh Tài Liệu Nộp Bài (Checklist Mục 14)

| # | Tài Liệu Yêu Cầu (Mục 14) | Đường Dẫn Trong Repository / `.zip` |
| :-: | :--- | :--- |
| 1 | **Main Report (Markdown + PDF)** | [reports/HW04_Main_Report.md](reports/HW04_Main_Report.md) \| [reports/HW04_Main_Report.pdf](reports/HW04_Main_Report.pdf) |
| 2 | **Bug Report (Markdown + PDF) & GitHub Issues Proofs** | [reports/bug_report.md](reports/bug_report.md) \| [reports/bug_report.pdf](reports/bug_report.pdf) \| [proof-image/bugs/](proof-image/bugs/) \| [proof-image/github-issues/](proof-image/github-issues/) |
| 3 | **Public GitHub Repository & Issues** | [SoftwareTesting_HW04_23120256](https://github.com/Hidebray/SoftwareTesting_HW04_23120256) \| [Issues #1–#16](https://github.com/Hidebray/SoftwareTesting_HW04_23120256/issues) |
| 4 | **Multi-Browser HTML Reports (9 Runs + Hub)** | [html-reports/index.html](html-reports/index.html) |
| 5 | **Automation Scripts (`raw-ai` vs `specs`), POM & DDT JSON** | [test-data/](test-data/) \| [tests/raw-ai/](tests/raw-ai/) \| [tests/specs/](tests/specs/) \| [tests/pages/](tests/pages/) |
| 6 | **Agent Skill (`web-automation-tester`) & Demo `FR-05`** | [agent-skill/skills/web-automation-tester/SKILL.md](agent-skill/skills/web-automation-tester/SKILL.md) \| [agent-skill/architecture_diagram.md](agent-skill/architecture_diagram.md) \| [demo-skill-fr05/README.md](demo-skill-fr05/README.md) |
| 7 | **AI Audit Report & AI Critique (285 từ, MD + PDF)** | [AI/AI_Audit.md](AI/AI_Audit.md) ([PDF](AI/AI_Audit.pdf)) \| [AI/AI_Critical.md](AI/AI_Critical.md) ([PDF](AI/AI_Critical.pdf)) |
| 8 | **Git Commit Log (Text — 12 `.spec.ts` commits)** | [git-commit-log.txt](git-commit-log.txt) |
| 9 | **Kịch Bản Quay 2 Video Demo YouTube Unlisted** | [reports/demo_video_script.md](reports/demo_video_script.md) |
