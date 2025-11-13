# คู่มือการ Deploy เว็บ TryHire.AI

## 📋 สิ่งที่ต้องเตรียม

1. **GitHub Account** - สำหรับเก็บโค้ด
2. **Account บน Platform** - Vercel/Netlify/Render (เลือกหนึ่ง)
3. **MongoDB Atlas Account** - สำหรับเก็บข้อมูลผู้ใช้ (ฟรี) - [ดูคู่มือตั้งค่า](./MONGODB-SETUP.md)

---

## 🚀 วิธีที่ 1: Deploy บน Vercel (แนะนำ)

### ขั้นตอนที่ 1: Push โค้ดขึ้น GitHub

1. **สร้าง Repository ใหม่บน GitHub:**
   - ไปที่ https://github.com/new
   - ตั้งชื่อ repository (เช่น `tryhier-ai`)
   - เลือก Public หรือ Private
   - **อย่า** tick "Initialize with README"
   - คลิก "Create repository"

2. **Push โค้ดจากเครื่อง:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

   **หมายเหตุ:** แทนที่ `YOUR_USERNAME` และ `YOUR_REPO` ด้วย username และชื่อ repo ของคุณ

### ขั้นตอนที่ 2: Deploy บน Vercel

1. **ไปที่ Vercel:**
   - เปิด https://vercel.com
   - คลิก "Sign Up"
   - เลือก "Continue with GitHub"
   - อนุญาต Vercel เข้าถึง GitHub repositories

2. **Import Project:**
   - คลิก "Add New..." → "Project"
   - เลือก repository ที่เพิ่งสร้าง
   - Vercel จะ detect โปรเจกต์ Node.js อัตโนมัติ

3. **ตั้งค่า Environment Variables:**
   - ไปที่ Settings → Environment Variables
   - เพิ่ม: `MONGODB_URI` = connection string จาก MongoDB Atlas
   - ดูคู่มือตั้งค่า MongoDB: [MONGODB-SETUP.md](./MONGODB-SETUP.md)

4. **Deploy:**
   - ตรวจสอบว่า:
     - Framework Preset: **Other**
     - Root Directory: `./`
     - Build Command: `npm install` (หรือเว้นว่าง)
     - Output Directory: `./`
   - คลิก "Deploy"

4. **รอสักครู่** (ประมาณ 1-2 นาที)
   - จะเห็นหน้าจอ "Congratulations!"
   - ได้ URL แบบ `https://your-project.vercel.app`

5. **ทดสอบเว็บ:**
   - เปิด URL ที่ได้มา
   - ทดสอบการสมัครสมาชิก, เข้าสู่ระบบ, ทำแบบทดสอบ

### ✅ เสร็จแล้ว!

ตอนนี้เว็บของคุณออนไลน์แล้ว! ทุกครั้งที่คุณ push code ขึ้น GitHub, Vercel จะ deploy อัตโนมัติ

---

## 🌐 วิธีที่ 2: Deploy บน Netlify

### ขั้นตอนที่ 1: Push โค้ดขึ้น GitHub
(ทำเหมือนวิธีที่ 1)

### ขั้นตอนที่ 2: Deploy บน Netlify

1. **ไปที่ Netlify:**
   - เปิด https://netlify.com
   - คลิก "Sign up" → "Sign up with GitHub"

2. **Import Project:**
   - คลิก "Add new site" → "Import an existing project"
   - เลือก "GitHub"
   - เลือก repository ของคุณ

3. **ตั้งค่า Build:**
   - Build command: `npm install`
   - Publish directory: `.` (root directory)
   - Advanced → Add variable:
     - Key: `NODE_VERSION`
     - Value: `18`

4. **Deploy:**
   - คลิก "Deploy site"
   - รอสักครู่
   - ได้ URL แบบ `https://random-name-123.netlify.app`

---

## 🎨 วิธีที่ 3: Deploy บน Render

### ขั้นตอนที่ 1: Push โค้ดขึ้น GitHub
(ทำเหมือนวิธีที่ 1)

### ขั้นตอนที่ 2: Deploy บน Render

1. **ไปที่ Render:**
   - เปิด https://render.com
   - คลิก "Get Started for Free" → "Sign up with GitHub"

2. **สร้าง Web Service:**
   - คลิก "New" → "Web Service"
   - เลือก repository ของคุณ

3. **ตั้งค่า:**
   - **Name:** ชื่อโปรเจกต์ (เช่น `tryhier-ai`)
   - **Environment:** `Node`
   - **Region:** เลือกใกล้ที่สุด (เช่น Singapore)
   - **Branch:** `main`
   - **Root Directory:** `.` (เว้นว่าง)
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

4. **Deploy:**
   - เลือก Plan: **Free**
   - คลิก "Create Web Service"
   - รอ build และ deploy (ประมาณ 3-5 นาที)
   - ได้ URL แบบ `https://your-project.onrender.com`

---

## ⚠️ ข้อควรระวัง

### 1. ข้อมูล users.json จะถูกรีเซ็ต
- File system บน serverless platforms ไม่คงอยู่
- ทุกครั้งที่ deploy ข้อมูล user จะหาย
- **แนะนำ:** ใช้ database เช่น MongoDB Atlas หรือ Supabase (ฟรี)

### 2. Environment Variables
- ถ้าต้องใช้ API keys ให้ตั้งใน Settings → Environment Variables

### 3. Custom Domain
- สามารถเชื่อม domain ของตัวเองได้ (ฟรีบน Vercel)
- ไปที่ Settings → Domains

---

## 🔧 แก้ไขปัญหา

### Problem: Build ล้มเหลว
- ตรวจสอบว่า `package.json` มี dependencies ครบ
- ตรวจสอบ log ใน Dashboard

### Problem: เว็บไม่โหลด
- ตรวจสอบว่า static files (CSS, JS) โหลดได้หรือไม่
- ตรวจสอบ Console ใน Browser Developer Tools

### Problem: API ไม่ทำงาน
- ตรวจสอบว่า routes ถูกต้อง
- ตรวจสอบ Network tab ใน Browser

---

## 📚 เอกสารเพิ่มเติม

- [Vercel Documentation](https://vercel.com/docs)
- [Netlify Documentation](https://docs.netlify.com)
- [Render Documentation](https://render.com/docs)

---

## 💡 Tips

1. **ใช้ Vercel** - ง่ายที่สุด รวดเร็วที่สุด ฟรี
2. **GitHub Actions** - สามารถตั้ง CI/CD เพิ่มเติมได้
3. **Database** - ควรย้ายไปใช้ database แทน JSON files สำหรับ production

