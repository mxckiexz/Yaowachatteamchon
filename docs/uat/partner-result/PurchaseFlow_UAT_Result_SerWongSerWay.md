# PurchaseFlow: รายงานผลการทดสอบ Independent UAT

**เอกสารอ้างอิง:** `PurchaseFlow_UAT_Handoff.pdf` (Independent UAT Handoff)
**ไฟล์ผลลัพธ์:** `PurchaseFlow_UAT_Result_SerWongSerWay.md`

---

## 1. ข้อมูลการทดสอบ

| รายการ | รายละเอียด |
|---|---|
| โครงการ | PurchaseFlow — ระบบขออนุมัติจัดซื้อ (Purchase Request & Approval) |
| ทีมผู้พัฒนา (ผู้ส่งมอบ) | Yaowachatteamchon — Aphisaimai Kulpaibutr, Thanwarat Chanthana |
| ทีมผู้ทดสอบ (ผู้รับมอบ) | SerWongSerWay (PastelPulse) |
| สภาพแวดล้อมที่ทดสอบ (Environment) | Production-like deployment บน Google Cloud Run |
| URL | https://sad61263d-4d7hbszvwq-as.a.run.app |
| Release commit ที่ทดสอบ | `5b161870a996739c250c68193eb0954290d2f6a3` |
| วันที่ทดสอบ | 13 ธันวาคม 2026 |
| ช่วงเวลาทดสอบ | 19:33 – 20:25 (Asia/Bangkok) |
| วิธีทดสอบ | End-to-end ผ่านเบราว์เซอร์จริง (Chromium headless, Playwright 1.66.0, viewport 1440×1100) ด้วยบัญชีผู้ใช้จริงทั้ง 5 บทบาท |
| ขอบเขต | UAT-01, UAT-02, UAT-03, UAT-06 ตามเอกสารส่งมอบ |

---

## 2. การตรวจสอบก่อนทดสอบ (Pre-check)

ตรวจสอบว่า deployment ที่ทดสอบตรงกับ Release commit ที่ระบุในเอกสารส่งมอบ และระบบพร้อมใช้งานจริง

| # | รายการตรวจสอบ | คำสั่ง / Endpoint | ผลที่คาดหวัง | ผลที่ได้จริง | ผล |
|---|---|---|---|---|---|
| 1 | Health & DB connectivity | `GET /api/ready` | `status = ready`, `db = connected` | `{"status":"ready","db":"connected"}` | **PASS** |
| 2 | Release commit ตรงกับเอกสารส่งมอบ | `GET /api/version` | `5b161870a996739c250c68193eb0954290d2f6a3` | `{"commit":"5b161870a996739c250c68193eb0954290d2f6a3"}` | **PASS** |

**สรุป Pre-check: PASS** — ไม่พบความคลาดเคลื่อนของ commit และระบบพร้อมทดสอบ (ไม่เกิดสถานะ BLOCKED)

---

## 3. บัญชีผู้ใช้ที่ใช้ในการทดสอบ

ใช้เฉพาะบัญชีทดสอบที่ทีมผู้พัฒนาจัดเตรียมให้ในเอกสารส่งมอบ (รหัสผ่านไม่แสดงในเอกสารนี้ตามข้อกำหนดความปลอดภัย)

| ชื่อ | อีเมล | บทบาทที่ใช้ทดสอบ |
|---|---|---|
| Ploy | `ploy@purchaseflow.test` | Requester (ผู้ขออนุมัติ) |
| Nattapong | `nattapong@purchaseflow.test` | Requester (ใช้ทดสอบการมองไม่เห็นคำขอของผู้อื่น) |
| Somchai | `somchai@purchaseflow.test` | Approver (ผู้อนุมัติขั้นที่ 1) |
| Malee | `malee@purchaseflow.test` | Approver (ผู้อนุมัติขั้นที่ 2 / ผู้รับมอบอำนาจ) |
| Admin | `admin@purchaseflow.test` | Administrator (จัดการสายอนุมัติ, ดูคำขอทั้งหมด) |

---

## 4. สรุปผลการทดสอบ

| เคส | หัวข้อ | สถานะ | จำนวนขั้นตอน | ผล |
|---|---|---|---|---|
| UAT-01 | วงจรคำขอปกติ (Single-step approval) | Approved — `PR-2026-0012` | 6 / 6 | **PASS** |
| UAT-02 | คำขอมูลค่าสูงบังคับ 2 ขั้นอนุมัติ | Approved — `PR-2026-0013` | 8 / 8 | **PASS** |
| UAT-03 | ส่งคืนแก้ไข / ปฏิเสธ / เปิดใหม่ / ส่งซ้ำ | Submitted — `PR-2026-0014` | 10 / 10 | **PASS** |
| UAT-06 | การมอบอำนาจอนุมัติ (Delegation) | Approved — `PR-2026-0015` | 8 / 8 | **PASS** |
| **รวม** | | | **32 / 32** | **PASS 100%** |

- ผ่าน: 4 เคส (32 ขั้นตอน)
- ไม่ผ่าน (FAIL): 0
- ไม่สามารถทดสอบได้ (BLOCKED): 0

---

## 5. รายละเอียดผลการทดสอบ

### 5.1 UAT-01 — วงจรคำขอปกติ (Single-step approval)

**ข้อมูลตั้งต้น:** วงเงินอนุมัติขั้นเดียว ≤ ฿10,000 | **คำขอ:** `PR-2026-0012: [UAT] Laptop stand` | **ผลลัพธ์สุดท้าย:** `Approved` | **ผลรวม: PASS**

| # | ผู้ทดสอบ | การกระทำ | ผลที่คาดหวัง | ผลที่ได้จริง | ผล | หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | Ploy | New request — Item name: `[UAT] Laptop stand`, Description: `Laptop stand for office use`, Quantity: `3`, Unit price: `450.50`, Reason: `Ergonomic setup`, Category: `Equipment` → **Save draft** | สร้างคำขอสถานะ `Draft` และ Total = ฿1,351.50 (3 × 450.50) | สร้าง `PR-2026-0012` สถานะ `Draft`, Total `฿1,351.50` | PASS | `UAT-01-1.png` |
| 2 | Ploy | **Submit request** | สถานะเปลี่ยนเป็น `Submitted` | `Submitted` | PASS | `UAT-01-1.png` |
| 3 | Nattapong | เปิด URL ของคำขอ (ผู้ใช้ที่ไม่เกี่ยวข้อง) | แสดง `Request not found.` (ไม่รั่วไหลข้อมูลข้ามผู้ใช้) | `Request not found.` | PASS | `UAT-01-2.png` |
| 4 | Somchai | Review queue → **Approve** → **Confirm approval** | สถานะเป็น `Approved` | `Approved` | PASS | `UAT-01-2.png` |
| 5 | Ploy | Refresh หน้าคำขอ | สถานะ `Approved` และ History แสดงผู้อนุมัติ | `Approved`, History แสดง `Approved by Somchai` | PASS | `UAT-01-1.png` |
| 6 | Admin | All requests → เปิดคำขอ → History | History ครบ: `Created by Ploy`, `Submitted by Ploy`, `Approved by Somchai` | ครบทั้ง 3 รายการตามลำดับ | PASS | `UAT-01-2.png` |

**สรุป UAT-01: PASS** — วงจรคำขอพื้นฐานทำงานครบถ้วน และการควบคุมสิทธิ์การเข้าถึงคำขอของผู้ใช้อื่นทำงานถูกต้อง

---

### 5.2 UAT-02 — คำขอมูลค่าสูงบังคับ 2 ขั้นอนุมัติ

**ข้อมูลตั้งต้น:** วงเงิน ≥ ฿10,000 ต้องมีผู้อนุมัติ 2 ขั้น | **คำขอ:** `PR-2026-0013: [UAT] Monitors` | **ผลลัพธ์สุดท้าย:** `Approved` | **ผลรวม: PASS**

| # | ผู้ทดสอบ | การกระทำ | ผลที่คาดหวัง | ผลที่ได้จริง | ผล | หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | Ploy | New request — Item name: `[UAT] Monitors`, Description: `Monitors for dual screen work`, Quantity: `4`, Unit price: `3000`, Reason: `Dual screen work`, Category: `Equipment` | ระบบคำนวณ Total = ฿12,000.00 และแจ้งว่าต้องใช้อย่างน้อย 2 ขั้นอนุมัติ | Total `฿12,000.00` พร้อมข้อความ `This amount needs at least 2 approval steps.` | PASS | `UAT-02-1.png` |
| 2 | Ploy | **Save draft** | บันทึกเป็น `Draft` ได้ | `Draft` | PASS | `UAT-02-1.png` |
| 3 | Ploy | **Submit request** ก่อนกำหนดสายอนุมัติ | ถูกบล็อกด้วยข้อความ `This amount needs at least 2 approval steps.` | ถูกบล็อกตามที่คาดหวัง สถานะคงเป็น `Draft` | PASS | `UAT-02-1.png` |
| 4 | Admin | All requests → **Add approver** → ลำดับ 1 `Somchai`, ลำดับ 2 `Malee` → **Save approval chain** | สายอนุมัติ 2 ขั้นถูกบันทึก (สถานะ Planned) | บันทึกสายอนุมัติ 2 ขั้นสำเร็จ | PASS | `UAT-02-1.png` |
| 5 | Ploy | **Submit request** | `Submitted` โดยขั้น 1 = `Current`, ขั้น 2 = `Waiting` | `Submitted`; Step 1 `Current`, Step 2 `Waiting` | PASS | `UAT-02-1.png` |
| 6 | Somchai | **Approve** → **Confirm approval** (ขั้นที่ 1) | ขั้น 1 เป็น `Approved` และขั้น 2 กลายเป็น `Current` (คำขอไม่จบที่ขั้นแรก) | ขั้น 1 `Approved`, ขั้น 2 `Current`, คำขอยัง `Submitted` | PASS | `UAT-02-2.png` |
| 7 | Malee | **Approve** พร้อม Comment: `Final approval` → **Confirm approval** (ขั้นที่ 2) | คำขอเป็น `Approved` | `Approved` | PASS | `UAT-02-2.png` |
| 8 | Ploy | Logout → Login ใหม่ → เปิดคำขอ → History | History แสดง `Approved by Malee (Final approval)` | แสดงครบตามที่คาดหวัง | PASS | `UAT-02-2.png` |

**สรุป UAT-02: PASS** — การบังคับจำนวนขั้นอนุมัติตามมูลค่า (Maker–Checker) ทำงานถูกต้อง และไม่สามารถข้ามขั้นอนุมัติได้

---

### 5.3 UAT-03 — ส่งคืนแก้ไข / ปฏิเสธ / เปิดใหม่ / ส่งซ้ำ

**คำขอ:** `PR-2026-0014: [UAT] Headset` | **ผลลัพธ์สุดท้าย:** `Submitted` (พร้อมประวัติเต็ม) | **ผลรวม: PASS**

| # | ผู้ทดสอบ | การกระทำ | ผลที่คาดหวัง | ผลที่ได้จริง | ผล | หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | Ploy | Item name: `[UAT] Headset`, Description: `Headset for calls`, Quantity: `2`, Unit price: `1200`, Reason: `Daily calls`, Category: `Equipment` → **Save draft** → **Submit request** | Total ฿2,400.00 และสถานะ `Submitted` | Total `฿2,400.00`, `Submitted` | PASS | `UAT-03-1.png` |
| 2 | Somchai | Comment: `Which model do you need?` → **Post comment** | ความคิดเห็นถูกบันทึกและแสดงกับคำขอ | แสดง `Somchai, 13 Dec 2026, 19:45 — Which model do you need?` | PASS | `UAT-03-1.png` |
| 3 | Somchai | **Return for editing** โดยไม่กรอกเหตุผล → **Confirm return** | ระบบบล็อก: `A return reason is required (5 to 500 characters).` | แสดงข้อความบล็อกตามที่คาดหวัง | PASS | `UAT-03-1.png` |
| 4 | Somchai | กรอกเหตุผล: `Please add the supplier quote reference.` → **Confirm return** | คำขอถูกส่งคืน สถานะเป็น `Returned for editing` และ Ploy แก้ไขได้ | ส่งคืนสำเร็จ Ploy แก้ไขได้ (History บันทึก `Returned for editing by Somchai ... (Please add the supplier quote reference.)`) | PASS | `UAT-03-2.png` |
| 5 | Ploy | แก้ Quantity เป็น `3` → **Save changes** → **Submit request** | Total เปลี่ยนเป็น ฿3,600.00 และกลับเป็น `Submitted` | Total `฿3,600.00`, `Submitted` | PASS | `UAT-03-2.png` |
| 6 | Malee | **Reject** ด้วยเหตุผล `abcd` → **Confirm rejection** | ระบบบล็อก: `A rejection needs a reason of at least 5 characters.` | แสดงข้อความบล็อกตามที่คาดหวัง | PASS | `UAT-03-2.png` |
| 7 | Malee | **Reject** ด้วยเหตุผล `Over budget this month` → **Confirm rejection** | สถานะเป็น `Rejected` และแสดงเหตุผลการปฏิเสธ | `Rejected` พร้อมบรรทัด `Rejection reason: Over budget this month` และ History `Rejected by Malee, 13 Dec 2026, 20:18 (Over budget this month)` | PASS | `UAT-03-3.png` |
| 8 | Ploy | Refresh → **Reopen request** | สถานะกลับเป็น `Draft`, แก้ไขได้อีกครั้ง และ History มีบรรทัดการปฏิเสธตามด้วย `Reopened by Ploy` | `Draft`; ฟอร์ม `Edit draft` ใช้งานได้ (Estimated total ฿3,600.00); History: `... Rejected by Malee, 13 Dec 2026, 20:18 (Over budget this month)` → `Reopened by Ploy, 13 Dec 2026, 20:18` | PASS | ถ่ายภาพประกอบการตรวจสอบ (ไม่ใช่หลักฐานส่งมอบ) |
| 9 | Somchai | เปิด URL ของคำขอเดิม (`/requests/14`) ขณะเป็น `Draft` | แสดง `Request not found.` (ฉบับร่างไม่ปรากฏต่อผู้อนุมัติ) | `Request not found.` | PASS | ถ่ายภาพประกอบการตรวจสอบ (ไม่ใช่หลักฐานส่งมอบ) |
| 10 | Ploy | แก้ Reason เป็น `Daily calls, corrected` → **Save changes** → **Submit request** | สถานะ `Submitted` และประวัติเดิมครบถ้วน | `Submitted`; Reason แสดง `Daily calls, corrected`; History ครบ 7 บรรทัดตามลำดับ (Created → Submitted → Returned for editing → Submitted → Rejected → Reopened → Submitted) | PASS | ถ่ายภาพประกอบการตรวจสอบ (ไม่ใช่หลักฐานส่งมอบ) |

**สรุป UAT-03: PASS** — กลไกส่งคืน/ปฏิเสธ/เปิดใหม่ทำงานถูกต้อง ทั้งการบังคับความยาวเหตุผล (5–500 ตัวอักษร) การล็อกไม่ให้ผู้อนุมัติเห็นฉบับร่าง และการรักษาประวัติเดิมไว้ครบถ้วนเมื่อเปิดใหม่และส่งซ้ำ

> หมายเหตุ: การทดสอบรอบนี้ดำเนินการต่อเนื่องจากคำขอ `PR-2026-0014` ที่สร้างไว้ในรอบก่อนหน้า (commit เดียวกัน) เพื่อรักษาความต่อเนื่องของประวัติ

---

### 5.4 UAT-06 — การมอบอำนาจอนุมัติ (Delegation)

**ข้อมูลตั้งต้น:** การมอบอำนาจมีอายุได้ไม่เกิน 30 วัน | **คำขอ:** `PR-2026-0015: [UAT] Delegation A` | **ผลลัพธ์สุดท้าย:** `Approved` (โดยผู้รับมอบอำนาจ) | **ผลรวม: PASS**

| # | ผู้ทดสอบ | การกระทำ | ผลที่คาดหวัง | ผลที่ได้จริง | ผล | หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | Ploy | Item name: `[UAT] Delegation A`, Description: `Delegation test`, Quantity: `1`, Unit price: `900`, Reason: `Delegation test`, Category: `Stationery` → **Save draft** | Total ฿900.00 สถานะ `Draft` | `PR-2026-0015` สถานะ `Draft`, Estimated total `฿900.00` | PASS | ถ่ายภาพประกอบการตรวจสอบ |
| 2 | Admin | เปิดคำขอ → **Add approver** → เลือก `Somchai` เพียงคนเดียว → **Save approval chain** | สายอนุมัติ 1 ขั้น: Somchai | บันทึกสำเร็จ (ภายหลังแสดง `Step 1 of 1: Somchai`) | PASS | ถ่ายภาพประกอบการตรวจสอบ |
| 3 | Ploy | Refresh → **Submit request** | `Submitted` และ Somchai เป็น `Current` | `Submitted`; `Step 1 of 1: Somchai — Current` | PASS | ถ่ายภาพประกอบการตรวจสอบ |
| 4 | Malee | เปิดคำขอ (ยังไม่มีการมอบอำนาจ) | ต้องไม่แสดงส่วน `Your decision` | ไม่มีทั้งส่วน `Your decision` และส่วน Decision (หน้ามีเฉพาะ `Approval steps`) | PASS | ถ่ายภาพประกอบการตรวจสอบ |
| 5 | Somchai | Delegations → เลือก `Malee`, Start = 13 Dec 2026, End = 22 Jan 2027 (40 วัน) → **Delegate** | ระบบบล็อก: `A delegation can last at most 30 days.` | แสดงข้อความบล็อกตามที่คาดหวัง และไม่สร้างรายการมอบอำนาจ | PASS | ถ่ายภาพประกอบการตรวจสอบ |
| 6 | Somchai | เปลี่ยน End = 19 Dec 2026 (6 วัน) → **Delegate** | แสดง `Delegation created.` และรายการสถานะ `Active` | `Delegation created.`; ตาราง: Malee, 2026-12-13 → 2026-12-19, `Active` | PASS | `UAT-06-1.png` |
| 7 | Malee | Refresh คำขอ → **Approve** → **Confirm approval** | แสดง `You are acting for Somchai.`, สถานะ `Approved` และ History `Approved by Malee for Somchai` | แสดง `You are acting for Somchai.`; หลังยืนยัน สถานะ `Approved`; History: `Approved by Malee for Somchai, 13 Dec 2026, 20:21`; Approval steps: `Decided by Malee for Somchai` | PASS | `UAT-06-2.png` |
| 8 | Somchai | Delegations → **Cancel** → **Confirm cancel** | แสดง `Delegation cancelled.` และรายการสถานะ `Cancelled` | `Delegation cancelled.`; สถานะ `Cancelled` และปุ่ม Cancel หายไป | PASS | ถ่ายภาพประกอบการตรวจสอบ |

**สรุป UAT-06: PASS** — การมอบอำนาจอนุมัติทำงานครบวงจร ตรวจสอบขีดจำกัด 30 วันได้ถูกต้อง ผู้รับมอบอำนาจเห็นสิทธิ์ที่ได้รับและอนุมัติในนามผู้มอบอำนาจได้ โดยประวัติระบุชื่อผู้ปฏิบัติงานจริงชัดเจนและแยกจากผู้มอบอำนาจ

> หมายเหตุ: ระหว่างตรวจสอบว่าข้อความ `Delegation cancelled.` แสดงจริง ได้ทดสอบยกเลิกซ้ำอีกหนึ่งรอบ (มอบอำนาจ 3 วันแล้วยกเลิกทันที) ทำให้มีรายการมอบอำนาจสถานะ `Cancelled` เพิ่มอีก 1 รายการในระบบทดสอบ — ไม่กระทบข้อมูลหรือผลการทดสอบ

---

## 6. ข้อบกพร่องที่พบ (Defects)

| ระดับความรุนแรง | จำนวน |
|---|---|
| Critical | 0 |
| Major | 0 |
| Minor | 0 |
| Cosmetic | 0 |

**ไม่พบข้อบกพร่อง (No defects found)** ในขอบเขตการทดสอบทั้ง 4 เคส — ทุกขั้นตอนให้ผลตรงตามที่เอกสารส่งมอบกำหนด รวมถึงกรณีขอบเขต (Boundary/Negative) ที่สำคัญ ได้แก่
- การบังคับความยาวเหตุผลการปฏิเสธ (≥ 5 ตัวอักษร) และเหตุผลการส่งคืน (5–500 ตัวอักษร)
- การบังคับจำนวนขั้นอนุมัติตามมูลค่า (≥ ฿10,000 ต้องมี 2 ขั้น)
- การจำกัดอายุการมอบอำนาจไม่เกิน 30 วัน
- การไม่เปิดเผยคำขอ (`Request not found.`) ต่อผู้ใช้ที่ไม่มีสิทธิ์ และต่อผู้อนุมัติเมื่อคำขออยู่ในสถานะ `Draft`

### 6.1 ข้อสังเกตที่ไม่ใช่ข้อบกพร่อง (Non-defect observations)

| # | ข้อสังเกต | ผลกระทบ | ข้อเสนอแนะ |
|---|---|---|---|
| 1 | ข้อความแจ้งผลสำเร็จ (`Delegation created.` / `Delegation cancelled.`) เป็นข้อความชั่วคราวและหายไปเมื่อ refresh | ไม่มี — สถานะในตาราง (`Active` / `Cancelled`) ยังคงถูกต้องและตรวจสอบย้อนหลังได้ | พิจารณาเก็บข้อความแจ้งผลไว้จนกว่าผู้ใช้จะเปลี่ยนหน้า เพื่อให้ผู้ใช้ที่ refresh ทันทีไม่พลาดข้อมูล |
| 2 | หน้าคำขอสถานะ `Draft` แสดงยอดเป็น "Estimated total" ไม่ใช่ "Total" | ไม่มี — เป็นไปตามที่ระบุว่าเซิร์ฟเวอร์เป็นผู้คำนวณยอดสุดท้าย | — |
| 3 | ระบบทดสอบมีคำขอ/รายการมอบอำนาจคงค้างจากรอบทดสอบก่อนหน้า (เช่น `PR-2026-0001`–`0011`) | ไม่มี — เป็นข้อมูลทดสอบ ไม่กระทบพฤติกรรมระบบ | ควรล้างข้อมูลทดสอบก่อนส่งมอบรอบสุดท้าย |

---

## 7. สรุปผลและความเห็นของผู้ทดสอบ

| รายการ | รายละเอียด |
|---|---|
| ทีมผู้ทดสอบ | SerWongSerWay (PastelPulse) |
| ผู้ทดสอบ 1 | Khanatip Nokkhunthot (GitHub: @Khanatip112) |
| ผู้ทดสอบ 2 | Chetsada Kiatkamonwong (GitHub: @JKNIGHTSX) |
| Commit ที่ทดสอบ | `5b161870a996739c250c68193eb0954290d2f6a3` |
| จำนวนเคสที่ทดสอบ | 4 เคส / 32 ขั้นตอน |
| ผลการทดสอบ | PASS 4/4 (100%) |
| Critical / Major | 0 / 0 |
| **ผลสรุป (Verdict)** | **ยอมรับ (Accept)** |

### เหตุผลประกอบการตัดสินใจ

1. **ตรงตามสเปกครบทุกข้อ:** ทั้ง 4 เคส (UAT-01, UAT-02, UAT-03, UAT-06) ผ่านทุกขั้นตอน รวม 32/32 ขั้นตอน โดยผลลัพธ์ตรงกับที่เอกสารส่งมอบกำหนดทุกจุด ทั้งข้อความ ข้อผิดพลาด สถานะ และลำดับประวัติ
2. **กฎธุรกิจหลักทำงานถูกต้อง:** การบังคับ 2 ขั้นอนุมัติเมื่อมูลค่า ≥ ฿10,000, การห้ามส่งคำขอที่มีมูลค่าสูงโดยไม่มีสายอนุมัติที่เพียงพอ, การจำกัดอายุการมอบอำนาจ 30 วัน และการห้ามอนุมัติแทนตนเองเมื่อไม่มีการมอบอำนาจ
3. **การควบคุมสิทธิ์และความโปร่งใส:** ผู้ใช้ที่ไม่เกี่ยวข้องและผู้อนุมัติไม่สามารถเข้าถึงคำขอที่ไม่มีสิทธิ์หรือฉบับร่างได้ (`Request not found.`) ขณะที่ประวัติ (History) บันทึกทุกเหตุการณ์อย่างต่อเนื่องและไม่สูญหายเมื่อเปิดใหม่/ส่งซ้ำ รวมถึงระบุผู้ปฏิบัติงานจริงในกรณีมอบอำนาจ (`Approved by Malee for Somchai`)
4. **สภาพแวดล้อมตรงกับที่ส่งมอบ:** `/api/version` ยืนยัน commit `5b161870a996739c250c68193eb0954290d2f6a3` และ `/api/ready` ยืนยันการเชื่อมต่อฐานข้อมูล จึงมั่นใจได้ว่าผลทดสอบนี้ใช้กับ Release ที่ต้องการรับรองจริง
5. **ไม่พบข้อบกพร่องทุกระดับ:** ไม่มี Critical, Major, Minor หรือ Cosmetic defect จึงไม่มีเงื่อนไขที่ต้องยอมรับอย่างมีข้อจำกัด ข้อสังเกตที่เหลือ (ข้อความแจ้งผลชั่วคราว, การแสดง "Estimated total" ในฉบับร่าง, ข้อมูลทดสอบคงค้าง) เป็นเรื่อง Cosmetic/Operational และไม่กระทบการใช้งานจริง

### ข้อจำกัดของการทดสอบ (Limitations)

- ทดสอบเฉพาะ 4 เคสตามเอกสารส่งมอบ ไม่ได้ครอบคลุมฟีเจอร์อื่นนอกขอบเขต (Dashboard, Reports/CSV, Audit log, การจัดการผู้ใช้/แผนก, การแนบไฟล์)
- ทดสอบบนเบราว์เซอร์ Chromium (desktop) เท่านั้น ไม่ได้ทดสอบเบราว์เซอร์อื่นหรืออุปกรณ์พกพา
- ไม่ได้ทดสอบภายใต้ภาระโหลดพร้อมกันหลายผู้ใช้ (concurrency/performance) และไม่ได้ทดสอบการกู้คืนระบบ (DR/failover)
- การทดสอบใช้บัญชีและข้อมูลทดสอบที่จัดเตรียมไว้ ไม่ได้ทดสอบกับข้อมูลการเงินจริงหรือระบบภายนอก (ERP/บัญชี)

---

## 8. ภาคผนวก

### 8.1 รายการหลักฐาน (Screenshots)

| ไฟล์ | เคส / ขั้นตอน | สิ่งที่แสดง |
|---|---|---|
| `UAT-01-1.png` | UAT-01 (ขั้น 1–2, 5) | สร้าง `[UAT] Laptop stand` Total ฿1,351.50, ส่งคำขอ, สถานะ `Approved` |
| `UAT-01-2.png` | UAT-01 (ขั้น 3–4, 6) | `Request not found.` สำหรับผู้ใช้ที่ไม่เกี่ยวข้อง, การอนุมัติของ Somchai, History ครบถ้วน |
| `UAT-02-1.png` | UAT-02 (ขั้น 1–5) | Total ฿12,000.00, ข้อความบังคับ 2 ขั้นอนุมัติ, การกำหนดสายอนุมัติ Somchai → Malee |
| `UAT-02-2.png` | UAT-02 (ขั้น 6–8) | ขั้นที่ 2 `Current`, การอนุมัติพร้อม Comment `Final approval`, `Approved by Malee (Final approval)` |
| `UAT-03-1.png` | UAT-03 (ขั้น 1–3) | สร้าง/ส่ง `[UAT] Headset`, ความคิดเห็นของ Somchai, การบล็อกเหตุผลส่งคืนที่สั้นเกินไป |
| `UAT-03-2.png` | UAT-03 (ขั้น 4–6) | การส่งคืนเพื่อแก้ไข, ปรับ Quantity เป็น 3 (฿3,600.00), การบล็อกเหตุผลปฏิเสธ `abcd` |
| `UAT-03-3.png` | UAT-03 (ขั้น 7) | สถานะ `Rejected` พร้อม `Rejection reason: Over budget this month` และ History |
| `UAT-06-1.png` | UAT-06 (ขั้น 6) | `Delegation created.` และรายการมอบอำนาจ Malee 13–19 Dec 2026 สถานะ `Active` |
| `UAT-06-2.png` | UAT-06 (ขั้น 7) | สถานะ `Approved`, Approval steps `Decided by Malee for Somchai`, History `Approved by Malee for Somchai` |

### 8.2 ข้อมูลหลักฐานอ้างอิงในระบบ

| คำขอ | หัวข้อ | สถานะสุดท้าย | หมายเหตุ |
|---|---|---|---|
| `PR-2026-0012` | [UAT] Laptop stand | `Approved` | UAT-01 (อนุมัติ 1 ขั้น) |
| `PR-2026-0013` | [UAT] Monitors | `Approved` | UAT-02 (อนุมัติ 2 ขั้น, ฿12,000.00) |
| `PR-2026-0014` | [UAT] Headset | `Submitted` | UAT-03 (ส่งคืน → ส่งซ้ำ → ปฏิเสธ → เปิดใหม่ → ส่งซ้ำ) |
| `PR-2026-0015` | [UAT] Delegation A | `Approved` | UAT-06 (อนุมัติโดยผู้รับมอบอำนาจ) |

### 8.3 สรุปสาระสำคัญของ Release ที่ทดสอบ

| รายการ | ค่า |
|---|---|
| Release commit | `5b161870a996739c250c68193eb0954290d2f6a3` |
| สถานะ `/api/ready` | `{"status":"ready","db":"connected"}` |
| สถานะ `/api/version` | `{"commit":"5b161870a996739c250c68193eb0954290d2f6a3"}` |
| วันที่ทดสอบ | 13 ธันวาคม 2026 |
| ผู้จัดทำรายงาน | SerWongSerWay (PastelPulse) |

---

**เอกสารนี้ไม่มีการบันทึกรหัสผ่านหรือข้อมูลลับใด ๆ** — บัญชีผู้ใช้แสดงเฉพาะอีเมลทดสอบตามเอกสารส่งมอบ
