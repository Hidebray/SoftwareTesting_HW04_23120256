# AI Usage Critical Assessment

| Field | Value |
|---|---|
| **Project / Task** | HW04 — Automation Testing (`web-automation-tester` Skill, `FR-02`, `FR-08`, `FR-13`, Demo `FR-05`, 9-Browser Matrix & Independent Review) |
| **Conversation IDs** | `8106279e` (Mục 1), `dddb99ae` (Mục 2), `b1ff1aa3` (Mục 3), `ab70d7ab` (Mục 4), `2909539f` (Mục 5), `d0b155cf` (Mục 6) |
| **Assessment Date** | `2026-12-14` |
| **Exchanges analyzed** | `20` user inputs, `218` AI responses, `514` tool calls |
| **Source completeness** | `COMPLETE` (Mục 1–5); `PARTIAL` (Mục 6 — `RUN_STATE_RUNNING` ở Exchange #2) |
| **Language** | Vietnamese |

---

## Assessment

Trong sáu phiên tương tác HW04 gồm 20 lượt trao đổi và 514 lời gọi công cụ, AI hỗ trợ tạo Agent Skill `web-automation-tester` đồng bộ hai thư mục, dựng hạ tầng Playwright và kho GitHub (`8106279e`), triển khai 42 ca DDT cho `FR-02`, `FR-08`, `FR-13` (`dddb99ae`, `b1ff1aa3`, `ab70d7ab`), demo Skill trên `FR-05` kèm 9 báo cáo HTML, 16 ảnh RAW và 16 GitHub Issues (`2909539f`), và rà soát độc lập trả kết luận `NEEDS_FIX` (`d0b155cf`). Các đầu ra kỹ thuật Phase 1–6 được xác minh qua mã thoát 0 gồm kiểm định tĩnh, TypeScript, SHA-256, xác thực dấu attribution trên 9/9 báo cáo và đồng nhất trên Chromium, Firefox, WebKit. Tuy nhiên, nhật ký lộ rõ nhiều lỗi AI mà kiểm thử tự chạy bỏ sót: trong `8106279e`, phản hồi lượt 4 mới phát hiện regex đếm vòng lặp DDT trả về 0 trên `data.filter(...)` và thiếu luật chặn `test.skip`; các bản `raw-ai` dù qua kiểm định tĩnh vẫn dính locator dễ vỡ làm fail oan `TC_FR02_01`, nguy cơ deadlock `window.alert` ở `TC_FR08_04`, race condition đọc KPI trước khi React cập nhật ở `FR-13`, cùng 4 ca fail giả và khác biệt `HTTP 304` trên Firefox/WebKit ở `FR-05`. Sinh viên giữ vai trò chia pha, duyệt Human Gate 1–2, chỉ rõ lỗi sửa vào `specs` mà không che bug SUT, và kích hoạt rà soát độc lập phát hiện thiếu tài liệu Phase 7. Do lượt 2 phiên `d0b155cf` đang chạy và `step 36` phiên `8106279e` thiếu kết quả trả về, tiến độ xuất PDF chưa được xác minh. Tổng thể, AI phù hợp dựng khung và sinh nháp khi đi kèm kiểm định xác định cùng rà soát độc lập từ con người.
