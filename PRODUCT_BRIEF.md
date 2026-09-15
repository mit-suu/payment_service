# HOOKKIT — PRODUCT BRIEF v2 (VALIDATION HYPOTHESIS)

> **Trạng thái:** Bản giả thuyết v2 (Đã tái định vị theo feedback: Thu hẹp ICP về Vibe Coder, loại bỏ phân tán RAG, tập trung kiểm chứng bài toán VietQR Payment).
> **Nguyên tắc giai đoạn:** Đây là **tập hợp các giả thuyết mạnh nhất cần đi xác thực (Hypotheses to Validate)** trước khi code sản phẩm lớn, không phải bản chốt khẳng định đã thành công. Các mục đánh dấu 🔍 là giả định bắt buộc phải kiểm chứng bằng dữ liệu thật.
> **Cập nhật:** 2026-09-16

---

## 0. Executive Summary — 7 Câu hỏi sống còn (Trả lời Mentor Thang Tran)

| # | Câu hỏi cốt lõi | Câu trả lời giả thuyết v2 |
|---|---|---|
| **1** | **Người dùng đầu tiên là ai?** | **Vibe Coder / Solo Founder tại Việt Nam** (1 người hoặc nhóm 2 người) đang dùng Cursor, Claude Code, Windsurf để xây dựng web app / micro-SaaS kiếm tiền phục vụ thị trường nội địa. |
| **2** | **Họ đang đau ở bước nào?** | **Bước Monetization & Webhook Lifecycle Management (VietQR):** Dựng UI rất nhanh bằng AI (1-2 ngày), nhưng khi cần thu tiền tự động qua ngân hàng thì bị "tắc" ở khâu hạ tầng backend: mở port hứng webhook, bảo mật chữ ký HMAC, chống trùng lặp đơn (idempotency), và cực hình khi phải test bằng tiền thật. |
| **3** | **Họ đang dùng gì để xử lý?** | 1. **Duyệt tay (Manual):** Để ảnh QR cá nhân, bắt khách chuyển khoản chụp màn hình gửi Zalo/Telegram rồi kích hoạt tài khoản thủ công.<br>2. **Tự tích hợp SePay / PayOS:** Yêu cầu AI viết code kết nối API và tự dựng webhook handler.<br>3. **Stripe:** Muốn dùng nhưng bị chặn vì người dùng VN chuộng VietQR, và Stripe đòi hỏi pháp nhân nước ngoài phức tạp. |
| **4** | **Vì sao cách hiện tại chưa đủ tốt?** | • **Duyệt tay:** Mất khách vì không tự động 24/7, tốn thời gian vận hành.<br>• **SePay:** Chỉ là *Raw Bank Feed* (báo biến động số dư thô), không quản lý đơn hàng. Vibe coder vẫn phải tự viết DB lưu transaction, tự đối soát cú pháp.<br>• **PayOS:** Cổng thanh toán tốt nhưng viết cho Backend Engineer (docs dài, không tối ưu ngữ cảnh cho AI Agent), bắt buộc phải tự host backend server để hứng Webhook IPN, dễ lỗi bảo mật HMAC khi AI sinh code.<br>• **Thiếu môi trường Sandbox chuẩn:** Phải dùng tiền thật để test đi test lại rất ức chế. |
| **5** | **Họ có khả năng trả tiền không?** | **CÓ 🔍.** Solo founder xây app kiếm tiền rất quý trọng thời gian (time-to-market). Họ sẵn sàng trả **99.000đ – 199.000đ/tháng** hoặc một khoản phí nhỏ theo đơn nếu Hookkit giúp họ: Bỏ qua khâu viết backend server, có Sandbox test 1-click, cắm 1 file `AGENTS.md` là thu được tiền ngay trong 15 phút, tiền về thẳng tài khoản ngân hàng của họ. |
| **6** | **MVP nhỏ nhất nên là gì?** | **BỎ HẲN RAG RA KHỎI MVP v1.** Tập trung duy nhất vào: **"Zero-Backend VietQR Checkout & Webhook Relay cho Vibe Coder"**.<br>• Tính năng: Sinh dynamic VietQR + Nhận SePay webhook + Khớp đơn & retry tự động + **1-Click Sandbox Simulator** (giả lập thanh toán không tốn tiền thật) + 1 file `AGENTS.md` đưa vào Cursor là tự chạy. |
| **7** | **Giả định nguy hiểm nhất (RAT)?** | **"Sự tiện lợi của việc không cần tự dựng/host backend webhook + có sẵn Sandbox test có ĐỦ LỚN để Vibe Coder trả phí định kỳ thay vì tự bảo Cursor viết code dùng PayOS miễn phí hay không?"** |

---

## 1. One-liner

**Hookkit là dịch vụ thanh toán VietQR không cần dựng server backend dành riêng cho Vibe Coder: Cung cấp sẵn luồng checkout, sandbox giả lập 1-click và file hướng dẫn chuẩn hóa để AI Agent (Cursor / Claude Code) tự động tích hợp xong trong 15 phút.**

---

## 2. Target Customer (Khách hàng mục tiêu — Đã khu trú sắc bén)

### 2.1 Nhóm khách hàng chính (Ideal Customer Profile - ICP)
**Solo Founder / Vibe Coder tại Việt Nam**, có đặc điểm:
- Sử dụng các công cụ AI Coding (Cursor, Claude Code, Windsurf, Lovable, v0) để xây dựng micro-SaaS, web tools, hoặc bot tự động hóa.
- Tự làm một mình hoặc nhóm 2 người; giỏi về giao diện (frontend) và ý tưởng sản phẩm, nhưng **rất ngại hoặc không muốn tự vận hành hạ tầng backend/serverless phức tạp** để quản lý giao dịch tài chính.
- Khách hàng cuối của họ là người Việt Nam (bắt buộc phải thanh toán bằng hình thức quét mã VietQR / chuyển khoản ngân hàng).

### 2.2 Chân dung khách hàng cụ thể (Persona)
> **Hoàng, 25 tuổi, Vibe Coder / Indie Maker:**  
> Hoàng dùng Claude Code và Next.js dựng một web tool tạo CV thông minh trong 3 ngày cuối tuần. Hoàng muốn bán gói 49.000đ/lượt tải qua VietQR.  
> **Điểm nghẽn:** Hoàng deploy web lên Vercel rất mượt, nhưng khi tích hợp thanh toán ngân hàng thì bị "ngợp": Hoàng không muốn thuê VPS dựng server riêng để hứng webhook, AI viết code kiểm tra HMAC hay bị lỗi chữ ký, và Hoàng phải lấy tài khoản ngân hàng thật ra chuyển 2.000đ nhiều lần để debug. Hoàng muốn một service chỉ cần gọi 1 API tạo QR và nhận thông báo thanh toán thành công về thẳng frontend/Supabase mà không phải đau đầu về hạ tầng.

---

## 3. Vấn đề & Bằng chứng thực tế (Pain Points with Evidence)

AI Coding Agent giúp dev tạo giao diện và logic ứng dụng cực nhanh, nhưng **khâu tích hợp thanh toán ngân hàng nội địa (VietQR) vẫn là "cơn ác mộng" ở khâu cuối (Last-mile problem)**:

| Điểm nghẽn | Việc phải tự làm hiện nay | Hậu quả với Vibe Coder |
|---|---|---|
| **Hạ tầng Webhook** | Phải có public domain, cấu hình SSL, mở port (ngrok khi local), xử lý serverless timeout trên Vercel. | Không biết cấu hình, webhook bị drop làm mất đơn hàng của khách. |
| **Bảo mật & Đối soát** | Tự viết logic verify chữ ký HMAC, kiểm tra số tiền, khớp `reference_code`, chống replay attack. | AI thường sinh code lỏng lẻo, dễ bị giả mạo webhook hoặc xử lý trùng giao dịch. |
| **Môi trường Test** | Phải dùng app ngân hàng thật quét mã chuyển tiền thật (tốn phí, mất thời gian, rác sao kê cá nhân). | Trải nghiệm debug cực kỳ ức chế, làm chậm tốc độ launch sản phẩm. |

### Bằng chứng thực tế (Evidence)
1. **Dữ liệu nội bộ team:** Team đã tái sử dụng module `payment_service` **5 lần** cho 5 dự án khác nhau. Mỗi lần tự làm lại từ đầu mất **2–3 ngày** để viết webhook, cấu hình DB, test chữ ký HMAC; khi dùng module đóng gói sẵn chỉ mất **30 phút** (tiết kiệm hơn 80% thời gian).
2. **Khảo sát cộng đồng AI Coder Việt Nam & Vibe Coding:** Nhiều bạn dùng Cursor dựng xong web app hoàn chỉnh trong 48h, nhưng khi đến phần thanh toán VietQR thì bị tắc, cuối cùng phải chọn giải pháp "dán ảnh QR cá nhân lên web và bắt khách chụp màn hình gửi Zalo để duyệt tay".
3. **Phản ánh kỹ thuật trên các diễn đàn Dev:** Rất nhiều thảo luận trên GitHub/Facebook Group của cộng đồng PayOS và SePay xoay quanh lỗi: *"Webhook không nhận được trên localhost"*, *"Lỗi sai chữ ký checksum khi deploy Vercel"*, *"Làm sao để test giả lập mà không cần chuyển tiền thật"*.

---

## 4. Phân tích đối thủ & Định vị cạnh tranh (Competitive Positioning)

> **Quyết định chiến lược v2:** **Tạm thời loại bỏ RAG/AI Chatbot ra khỏi Core MVP v1**.  
> *Lý do:* Các giải pháp quốc tế như Vercel AI SDK, Supabase pgvector, LangChain và Dify đã làm quá tốt mảng AI. Cạnh tranh với họ lúc này là phân tán nguồn lực và không có lợi thế. Hookkit tập trung 100% vào khoảng trống mà các ông lớn bỏ lại: **Thanh toán VietQR cho Vibe Coder**.

### Ma trận định vị giải pháp:

| Giải pháp | Điểm mạnh | Hạn chế cốt tử với Vibe Coder | Vì sao vẫn cần Hookkit? |
|---|---|---|---|
| **Stripe** | Trải nghiệm dev số 1 thế giới, tài liệu mẫu mực cho AI. | **Không hỗ trợ chuyển khoản VietQR nội địa** (chiếm >85% giao dịch VN); yêu cầu pháp nhân quốc tế. | Hookkit đem trải nghiệm mượt mà kiểu Stripe về cho cổng thanh toán **VietQR ngân hàng Việt Nam**. |
| **Supabase / Firebase / Clerk** | Quản lý Auth, Database, Storage xuất sắc. | **Hoàn toàn không có tính năng thanh toán** qua ngân hàng nội địa Việt Nam. | Hookkit đóng vai trò mảnh ghép thanh toán (Payment Plug-in) kết nối thẳng vào Supabase/Firebase. |
| **SePay / Casso** | Bắt biến động số dư ngân hàng rất ổn định. | Chỉ là **Raw Bank Feed**, không có quản trị đơn hàng (order management). Dev phải tự viết toàn bộ logic matching và bảo mật. | Hookkit là tầng xử lý hoàn chỉnh đứng trên SePay: tự quản lý order, tự đối soát, bảo mật HMAC và relay sự kiện. |
| **PayOS** | Miễn phí, có cổng thanh toán và SDK. | Viết cho Backend Engineer (docs dài, không tối ưu cho AI prompt); **bắt buộc dev phải tự dựng server backend** để hứng Webhook; thiếu bộ công cụ Sandbox 1-click. | Hookkit cung cấp **Hosted State** (không cần dev dựng server) + **Sandbox test 1-click** + **File chuẩn `AGENTS.md`** cho AI Agent tự tích hợp. |

---

## 5. Giá trị cốt lõi (Value Proposition)

**"Không cần dựng server backend, không sợ AI sinh lỗi bảo mật. Đưa guide cho Cursor, test sandbox 1-click là chạy."**

1. **Zero-Backend Architecture:** Vibe coder không cần viết API backend hứng webhook. Hookkit quản lý trạng thái đơn hàng và relay sự kiện an toàn về app của khách.
2. **1-Click Sandbox Simulator:** Giả lập thanh toán thành công chỉ bằng một nút bấm trên Dashboard để test toàn bộ luồng app mà không tốn 1 xu tiền thật.
3. **Agent-First Integration (`AGENTS.md`):** Cung cấp file đặc tả chuẩn hóa tối ưu ngữ cảnh cho Cursor / Claude Code. Dev chỉ cần gõ prompt: `Tích hợp Hookkit thanh toán gói 99k`, AI sẽ tự sinh code chuẩn 100%, không bị lỗi bảo mật.
4. **Tiền về thẳng tài khoản:** Hookkit không giữ tiền trung gian. Tiền từ người mua về thẳng tài khoản ngân hàng chính chủ của founder.

---

## 6. Phạm vi MVP v1 (Tối giản & Cắt bỏ tính năng thừa)

### 6.1 Việc LÀM trong MVP v1 (Mũi nhọn đâm thủng thị trường)
- [x] **Hosted Order API:** Tạo đơn hàng, sinh mã VietQR động kèm mã giao dịch duy nhất.
- [x] **Webhook Processor:** Kết nối SePay cá nhân của khách, đối soát mã đơn và số tiền, chống trùng lặp.
- [x] **1-Click Sandbox Mode:** Giả lập chuyển khoản thành công ngay trên giao diện để test luồng checkout.
- [x] **Webhook Relay / Client-friendly Polling:** Cung cấp giải pháp nhận trạng thái thanh toán mà không bắt buộc dev phải có server riêng.
- [x] **Bộ Agent Kit (`AGENTS.md` + Cursor Rule):** Hướng dẫn chuẩn hóa đưa vào AI IDE để tự động tích hợp UI Checkout & Callback trong 15 phút.
- [x] **Dashboard tối giản:** Quản lý API Key, cấu hình tài khoản ngân hàng/SePay, xem lịch sử giao dịch và logs webhook.

### 6.2 Việc CHƯA LÀM (Tránh bẫy dàn trải)
- ❌ **Tạm hoãn RAG / Knowledge Base Engine** (Chỉ xem xét lại ở v2 sau khi đã có khách hàng trả tiền cho Payment).
- ❌ Chưa làm Subscription định kỳ tự động trừ tiền (chỉ làm one-time payment qua QR).
- ❌ Chưa hỗ trợ nhiều cổng (chỉ tập trung tối ưu luồng SePay VietQR trước).
- ❌ Chưa làm tính năng hoàn tiền tự động hoặc chi hộ.

---

## 7. Business Model & Khả năng trả tiền 🔍

### 7.1 Khách hàng có trả tiền không?
- **Khách hàng B2B / Solo Founder rất thực dụng:** Nếu tự viết backend webhook mất 3 ngày công (trị giá vài triệu đồng) và rủi ro mất đơn hàng, việc trả vài ly cafe mỗi tháng để có một hạ tầng ổn định và launch ngay lập tức là một bài toán kinh tế quá hời.
- **Hookkit bán "Sự an tâm về bảo mật và Tốc độ ra mắt sản phẩm", không chỉ bán một cái API.**

### 7.2 Bảng giá dự kiến (Hypothesis)

| Gói | Giá dự kiến | Quyền lợi | Mục đích kiểm chứng |
|---|---|---|---|
| **Hobby / Free** | 0đ | Sandbox không giới hạn, **20 đơn live đầu tiên** | Thu hút Vibe Coder dùng thử, kiểm chứng trải nghiệm tích hợp qua AI. |
| **Starter** | **99.000đ / tháng** | 500 đơn live / tháng, Webhook Relay, hỗ trợ support | Kiểm chứng mức độ sẵn sàng trả tiền của các Micro-SaaS nhỏ. |
| **Pro** | **249.000đ / tháng** | 3.000 đơn live / tháng, Multi-project, Custom Webhook Retry | Dành cho solo founder có dòng tiền ổn định. |

- *Nguyên tắc thu phí:* Không cắt % trên giá trị giao dịch của khách (Hookkit không giữ tiền), chỉ tính phí cố định theo tháng dựa trên hạn mức đơn hàng.

---

## 8. Nguyên tắc pháp lý & Dòng tiền

- **Mô hình dòng tiền:** Tiền người mua chuyển **thẳng 100% vào tài khoản ngân hàng của founder** (thông qua SePay).
- **Pháp lý:** Hookkit thuần túy là **nền tảng cung cấp giải pháp công nghệ phần mềm (Software Provider / BaaS)**. Hookkit **không thu hộ, không chi hộ, không ví điện tử, không giữ tiền**, tránh hoàn toàn rủi ro thuộc diện hoạt động trung gian thanh toán cần giấy phép Ngân hàng Nhà nước.

---

## 9. Success Metrics (Chỉ số kiểm chứng trong 4 tuần tới)

| Nhóm chỉ số | Mục tiêu cụ thể | Cách đo lường |
|---|---|---|
| **Trải nghiệm Agent** | ≥ 80% Vibe Coder tích hợp thành công | Cho dev dùng Cursor/Claude Code tự tích hợp qua `AGENTS.md` trong < 20 phút mà không cần hỗ trợ kỹ thuật. |
| **Độ hấp dẫn (Adoption)** | 30 người đăng ký sử dụng thử nghiệm | Chia sẻ bộ tool vào các cộng đồng AI Coder VN / Vibe Coding. |
| **Mức độ kích hoạt (Activation)** | 10 dự án có giao dịch live đầu tiên | Theo dõi số lượng project kích hoạt chế độ Live qua SePay. |
| **Khả năng chi trả (Willingness to pay)** | **Tối thiểu 3 founder chịu trả phí gói Starter** | Đo lường tỷ lệ nâng cấp sau khi dùng hết 20 đơn miễn phí. |

---

## 10. Kế hoạch kiểm chứng giả định nguy hiểm nhất (Riskiest Assumption Testing - RAT)

| # | Giả định nguy hiểm | Mức độ rủi ro | Kế hoạch hành động kiểm chứng (Trong 1–2 tuần tới) |
|---|---|---|---|
| **1** | Vibe Coder chịu trả tiền thay vì tự bảo Cursor viết code dùng PayOS miễn phí | **CỰC CAO** | • Phỏng vấn sâu 5–7 Vibe Coder / Solo Founder đang vận hành app tại VN.<br>• Làm Landing Page có bảng giá rõ ràng + form Pre-order / Early Access để đo tỷ lệ để lại email/đặt cọc. |
| **2** | File `AGENTS.md` đủ chuẩn để AI tích hợp đúng ngay lần đầu không sinh lỗi | **Trung bình** | • Test "Blind-test" với 3 dev: Gửi repo mẫu + file `AGENTS.md`, quan sát màn hình xem AI của họ có tích hợp trơn tru không. |
| **3** | Người dùng không gặp rào cản khi phải tự đăng ký tài khoản SePay | **Cao** | • Đo lường tỷ lệ drop-off ở bước kết nối SePay API key trong quá trình onboarding. |

---

## 11. Hành động tiếp theo ngay sau bản Brief này

1. **Tuần 1: Validation Sprint (Không viết thêm code phức tạp)**
   - Thực hiện 5 cuộc phỏng vấn với Solo Founder / Vibe Coder về nỗi đau thanh toán VietQR.
   - Hoàn thiện bản so sánh trải nghiệm tích hợp giữa PayOS vs SePay vs Hookkit.
2. **Tuần 2: Thử nghiệm Agent Kit trên nền `payment_service` hiện có**
   - Đóng gói file `AGENTS.md` cho module thanh toán hiện tại.
   - Đưa cho 3 developer ngoài team test thử với Cursor và đo thời gian hoàn thành.
3. **Cập nhật Brief v3:** Tổng hợp dữ liệu thực tế từ các cuộc phỏng vấn và buổi test để chốt quyết định đầu tư tính năng.
