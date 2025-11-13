# 🗄️ คู่มือตั้งค่า MongoDB สำหรับ TryHire.AI

## 📋 วิธีที่ 1: ใช้ MongoDB Atlas (แนะนำ - ฟรี)

### ขั้นตอนที่ 1: สร้าง MongoDB Atlas Account

1. ไปที่ https://www.mongodb.com/cloud/atlas/register
2. Sign up ด้วย Google/GitHub หรือ Email
3. เลือก Plan: **FREE (M0 Sandbox)** - ฟรีตลอดชีพ!

### ขั้นตอนที่ 2: สร้าง Cluster

1. หลังจาก login เข้าไป:
   - เลือก **"Build a Database"**
   - เลือก Plan: **FREE (M0 Sandbox)**
   - เลือก Cloud Provider: **AWS** (หรือ Azure, GCP)
   - เลือก Region: **Singapore** (ใกล้ที่สุด)
   - ตั้งชื่อ Cluster: `tryhier-ai-cluster` (หรือชื่ออื่น)
   - คลิก **"Create"**

2. รอสร้าง Cluster (ประมาณ 3-5 นาที)

### ขั้นตอนที่ 3: สร้าง Database User

1. ในหน้า **"Database Access"** (เมนูซ้าย)
2. คลิก **"Add New Database User"**
3. เลือก **"Password"** authentication
4. ตั้งค่า:
   - Username: `tryhier-admin` (หรือชื่ออื่น)
   - Password: สร้างรหัสผ่านที่แข็งแรง (บันทึกไว้!)
   - Database User Privileges: **"Atlas admin"**
5. คลิก **"Add User"**

### ขั้นตอนที่ 4: ตั้งค่า Network Access

1. ในหน้า **"Network Access"** (เมนูซ้าย)
2. คลิก **"Add IP Address"**
3. เลือก **"Allow Access from Anywhere"** (หรือเพิ่ม IP เฉพาะ)
   - สำหรับ development: `0.0.0.0/0` (อนุญาตทุก IP)
   - สำหรับ production: ควรระบุ IP เฉพาะ
4. คลิก **"Confirm"**

### ขั้นตอนที่ 5: ดึง Connection String

1. กลับไปหน้า **"Database"** (เมนูซ้าย)
2. คลิก **"Connect"** ที่ Cluster ของคุณ
3. เลือก **"Connect your application"**
4. เลือก Driver: **Node.js**, Version: **5.5 or later**
5. Copy Connection String ที่ได้มา
   - ตัวอย่าง: `mongodb+srv://tryhier-admin:<password>@tryhier-ai-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority`
6. แทนที่ `<password>` ด้วยรหัสผ่านที่สร้างไว้
7. แทนที่ `?retryWrites=true&w=majority` ด้วย `/tryhier-ai?retryWrites=true&w=majority`
   - ตัวอย่างสุดท้าย: `mongodb+srv://tryhier-admin:yourpassword@tryhier-ai-cluster.xxxxx.mongodb.net/tryhier-ai?retryWrites=true&w=majority`

### ขั้นตอนที่ 6: ตั้งค่าในโปรเจกต์

1. สร้างไฟล์ `.env` ใน root directory:
   ```bash
   MONGODB_URI=mongodb+srv://tryhier-admin:yourpassword@tryhier-ai-cluster.xxxxx.mongodb.net/tryhier-ai?retryWrites=true&w=majority
   PORT=3000
   ```

2. ติดตั้ง dependencies:
   ```bash
   npm install
   ```

3. ทดสอบรัน:
   ```bash
   npm start
   ```

---

## 📋 วิธีที่ 2: ใช้ MongoDB Local (สำหรับ Development)

### ติดตั้ง MongoDB บนเครื่อง

#### macOS:
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

#### Windows:
- ดาวน์โหลดจาก https://www.mongodb.com/try/download/community
- ติดตั้งตาม wizard
- MongoDB จะรันอัตโนมัติ

#### Linux (Ubuntu/Debian):
```bash
sudo apt-get install mongodb
sudo systemctl start mongodb
```

### ตั้งค่าในโปรเจกต์

1. สร้างไฟล์ `.env`:
   ```bash
   MONGODB_URI=mongodb://localhost:27017/tryhier-ai
   PORT=3000
   ```

2. ติดตั้ง dependencies:
   ```bash
   npm install
   ```

3. ทดสอบรัน:
   ```bash
   npm start
   ```

---

## 🔧 สำหรับการ Deploy บน Vercel/Netlify/Render

### ตั้งค่า Environment Variables

1. **Vercel:**
   - ไปที่ Project Settings → Environment Variables
   - เพิ่ม: `MONGODB_URI` = connection string จาก MongoDB Atlas

2. **Netlify:**
   - ไปที่ Site Settings → Environment Variables
   - เพิ่ม: `MONGODB_URI` = connection string จาก MongoDB Atlas

3. **Render:**
   - ไปที่ Environment → Environment Variables
   - เพิ่ม: `MONGODB_URI` = connection string จาก MongoDB Atlas

---

## ✅ ทดสอบการเชื่อมต่อ

หลังจากตั้งค่าแล้ว:

1. รัน server:
   ```bash
   npm start
   ```

2. ตรวจสอบ console:
   - ควรเห็น: `MongoDB Connected: ...`

3. ทดสอบสมัครสมาชิก:
   - เปิดเว็บ `http://localhost:3000`
   - สมัครสมาชิกใหม่
   - ตรวจสอบใน MongoDB Atlas → Collections → users

---

## 🎯 ข้อมูลที่เก็บใน MongoDB

- **Collection:** `users`
- **Fields:**
  - `firstName` (String)
  - `lastName` (String)
  - `email` (String, unique)
  - `password` (String, hashed with bcrypt)
  - `createdAt` (Date, auto)
  - `updatedAt` (Date, auto)

---

## ⚠️ ข้อควรระวัง

1. **อย่า commit `.env` ขึ้น GitHub** - มีใน `.gitignore` แล้ว ✅
2. **รหัสผ่านถูก hash อัตโนมัติ** - ใช้ bcrypt
3. **Email ต้อง unique** - ไม่สามารถสมัครซ้ำได้
4. **Network Access** - ตรวจสอบว่า MongoDB Atlas อนุญาต IP ของคุณ

---

## 🔍 แก้ปัญหา

### Connection Error?
- ตรวจสอบ Connection String ถูกต้องหรือไม่
- ตรวจสอบ Network Access ใน MongoDB Atlas
- ตรวจสอบ username/password ถูกต้อง

### Authentication Failed?
- ตรวจสอบ Database User ใน MongoDB Atlas
- ตรวจสอบ password ใน Connection String

### Timeout?
- ตรวจสอบ Internet connection
- ลองเปลี่ยน Region ใน MongoDB Atlas

---

## 📚 เอกสารเพิ่มเติม

- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [bcrypt Documentation](https://www.npmjs.com/package/bcrypt)

