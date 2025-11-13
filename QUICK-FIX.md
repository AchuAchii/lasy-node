# 🔧 แก้ปัญหา npm บน Windows

## ปัญหา: npm ไม่ทำงาน (Execution Policy)

ถ้าเห็น error:
```
npm cannot be loaded because running scripts is disabled on this system
```

## ✅ วิธีแก้ไข

### วิธีที่ 1: แก้แบบถาวร (แนะนำ)

1. **เปิด PowerShell as Administrator:**
   - คลิกขวาที่ Start Menu
   - เลือก "Windows PowerShell (Admin)" หรือ "Terminal (Admin)"

2. **รันคำสั่งนี้:**
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

3. **ตอบ "Y"** เมื่อถูกถาม

4. **ปิดและเปิด PowerShell ใหม่** (ไม่ต้องเป็น Admin)

5. **ทดสอบ:**
   ```powershell
   npm --version
   ```

### วิธีที่ 2: แก้ชั่วคราว (เฉพาะ session นี้)

รันคำสั่งนี้ใน PowerShell ปกติ (ไม่ต้องเป็น Admin):
```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
```

**หมายเหตุ:** วิธีนี้จะแก้แค่ session ปัจจุบัน พอปิด PowerShell แล้วจะกลับมาเหมือนเดิม

---

## ✅ หลังจากแก้แล้ว

1. **ไปที่โฟลเดอร์โปรเจกต์:**
   ```powershell
   cd "C:\Users\rienk\OneDrive\เดสก์ท็อป\lasy"
   ```

2. **รันเซิร์ฟเวอร์:**
   ```powershell
   npm start
   ```
   หรือ
   ```powershell
   node server.js
   ```

3. **เปิดเบราว์เซอร์:**
   - ไปที่ `http://localhost:3000`

---

## 🔍 ตรวจสอบว่าทำงานหรือยัง

```powershell
node --version   # ควรเห็น v24.11.0
npm --version    # ควรเห็น version ของ npm
```

ถ้ายังไม่ได้ ลองปิดและเปิด PowerShell ใหม่

