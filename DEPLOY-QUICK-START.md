# 🚀 คู่มือ Deploy แบบย่อ - TryHire.AI

## ⚡ Quick Start (3 ขั้นตอน)

### 1️⃣ เตรียมโค้ดบน GitHub

```bash
# ถ้ายังไม่มี git repository
git init
git add .
git commit -m "Initial commit"
git branch -M main

# เชื่อมต่อกับ GitHub (สร้าง repo ที่ github.com ก่อน)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### 2️⃣ Deploy บน Vercel (แนะนำ - ง่ายที่สุด) ⭐

1. ไปที่ https://vercel.com
2. Sign up ด้วย GitHub account
3. คลิก "Add New..." → "Project"
4. เลือก repository ของคุณ
5. คลิก "Deploy" (ไม่ต้องเปลี่ยนอะไร - Vercel จะ detect อัตโนมัติ)
6. รอ 1-2 นาที → ได้ URL `https://your-project.vercel.app` ✅

### 3️⃣ ทดสอบเว็บ

- เปิด URL ที่ได้มา
- ทดสอบสมัครสมาชิก
- ทดสอบทำแบบทดสอบ

---

## 📋 Checklist ก่อน Deploy

- [ ] โค้ด push ขึ้น GitHub แล้ว
- [ ] ทดสอบรัน local (`npm start`) ทำงานได้
- [ ] ไฟล์ `package.json` มี dependencies ครบ
- [ ] ไฟล์ `vercel.json` หรือ `netlify.toml` มีอยู่ (มีอยู่แล้ว ✅)

---

## ⚠️ สิ่งที่ต้องรู้

### 1. ข้อมูล users.json จะหายทุกครั้งที่ deploy
- เพราะ serverless platforms ไม่เก็บ file system
- **วิธีแก้:** ใช้ database (MongoDB Atlas, Supabase) - ดูใน DEPLOY.md

### 2. รหัสผ่านยังไม่ได้ hash
- ตอนนี้เก็บเป็น plain text
- **วิธีแก้:** ใช้ bcrypt ก่อนเก็บใน database

### 3. Auto-deploy
- ทุกครั้งที่ push code ขึ้น GitHub → Vercel จะ deploy อัตโนมัติ

---

## 🔧 แก้ปัญหา

### Build ล้มเหลว?
```bash
# ทดสอบ local ก่อน
npm install
npm start
```

### API ไม่ทำงาน?
- ตรวจสอบ Network tab ใน Browser DevTools
- ดู logs ใน Vercel Dashboard

### Static files ไม่โหลด?
- ตรวจสอบว่าไฟล์อยู่ใน `public/` folder
- ตรวจสอบ path ใน HTML

---

## 📚 ดูรายละเอียดเพิ่มเติม

ดูไฟล์ `DEPLOY.md` สำหรับ:
- วิธี deploy บน Netlify
- วิธี deploy บน Render
- วิธีตั้งค่า database
- วิธีตั้งค่า custom domain

---

## 💡 Tips

1. **ใช้ Vercel** - ง่ายที่สุด เร็วที่สุด ฟรี
2. **Custom Domain** - เชื่อม domain ของตัวเองได้ฟรี (Settings → Domains)
3. **Environment Variables** - ตั้ง API keys ใน Settings → Environment Variables

