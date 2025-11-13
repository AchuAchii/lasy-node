# 🚀 TryHire.AI - Professional Assessment Platform

แอปพลิเคชันประเมินความพร้อมในการทำงาน พร้อม **14 ฟีเจอร์สุดล้ำ** รวมถึง Gamification, Achievements, Dark Mode, และอีกมากมาย!

## ✨ ฟีเจอร์ใหม่ที่เพิ่มมา

### 🎮 Gamification & Engagement
- **🎉 Confetti Animations** - ฉลองทุกความสำเร็จ
- **🏆 Achievement System** - 10 เหรียญรางวัลสุดพิเศษ
- **📊 Progress Tracker** - ติดตามเวลาและความคืบหน้า
- **⭐ Micro-interactions** - Animation ลื่นไหลทุกจุด

### 🎨 UI/UX ที่ปรับปรุง
- **🌙 Dark Mode** - โหมดกลางคืนสวยงาม
- **💡 Tooltips** - คำแนะนำเมื่อ hover
- **🎬 Page Transitions** - เปลี่ยนหน้าแบบ smooth
- **📊 Charts & Graphs** - แสดงผลด้วย charts
- **🔝 Progress Bar** - แถบความคืบหน้าบนสุด

### 🛠️ Productivity Features
- **💾 Auto-Save** - บันทึกอัตโนมัติทุก 30 วินาที
- **⌨️ Keyboard Shortcuts** - ใช้คีย์ลัด (D, A, Esc, ←, →)
- **📜 Certificate Generator** - ดาวน์โหลดใบประกาศนียบัตร
- **📱 Social Share** - แชร์บน LinkedIn, Facebook, Twitter
- **⏱️ Visual Timer** - Timer แบบมี visual effects

## 🎮 วิธีใช้งานฟีเจอร์ใหม่

### การใช้งานพื้นฐาน:
1. **สร้างบัญชี** → ปลดล็อค "Welcome Aboard"
2. **เริ่มการประเมิน** → ระบบเริ่มจับเวลา
3. **ผ่านแต่ละด่าน** → รับเหรียญรางวัล + Confetti
4. **จบทั้งหมด** → ดาวน์โหลดใบประกาศ + แชร์ผลลัพธ์

### Keyboard Shortcuts:
- `D` - เปิด/ปิด Dark Mode
- `A` - ดู Achievements
- `Esc` - ปิด Modal
- `←` / `→` - ไปด่านก่อนหน้า/ถัดไป
- `⌨️` - ดูคีย์ลัดทั้งหมด

### ปุ่มลอย:
- **🌙/☀️** (ขวาล่าง) - สลับโหมด
- **🏆** (ขวาล่าง) - แผงรางวัล
- **⌨️** (ขวาล่าง) - คู่มือคีย์ลัด

## 📁 โครงสร้างโปรเจกต์

```
tryhier-ai/
├── public/
│   ├── css/                      # Stylesheets
│   └── js/                       # 17 JavaScript modules!
│       ├── main.js              # Core logic
│       ├── confetti.js          # 🎉 Confetti animations
│       ├── achievements.js      # 🏆 Achievement system
│       ├── progress-tracker.js  # 📊 Progress tracking
│       ├── dark-mode.js         # 🌙 Dark mode
│       ├── certificate.js       # 📜 Certificate generator
│       ├── tooltips.js          # 💡 Tooltips
│       ├── social-share.js      # 📱 Social sharing
│       ├── visual-timer.js      # ⏱️ Enhanced timer
│       ├── save-progress.js     # 💾 Auto-save
│       ├── charts.js            # 📈 Charts
│       ├── stage-progress-bar.js # 📊 Progress bar
│       ├── keyboard-shortcuts.js # ⌨️ Shortcuts
│       ├── loading-animations.js # 🎨 Loading
│       └── page-transitions.js  # 🎬 Transitions
├── routes/                       # API routes
├── views/                        # EJS templates
├── data/                         # JSON data
├── server.js                     # Express server
├── FEATURES.md                   # ⭐ เอกสารฟีเจอร์ใหม่
└── README.md                     # เอกสารนี้
```

## การติดตั้ง

```bash
npm install
```

## การรัน

```bash
npm start
# หรือ
npm run dev  # สำหรับ development (nodemon)
```

Server จะรันที่ `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - สมัครสมาชิก
- `POST /api/auth/login` - เข้าสู่ระบบ

### Quiz
- `GET /api/quiz/questions` - ดึงคำถาม
- `POST /api/quiz/submit` - ส่งคำตอบ

## การ Deploy ขึ้นเว็บจริง

### วิธีที่ 1: Vercel (แนะนำ - ง่ายที่สุด) 🚀

1. **เตรียมโปรเจกต์บน GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/your-repo.git
   git push -u origin main
   ```

2. **Deploy บน Vercel:**
   - ไปที่ https://vercel.com
   - คลิก "Sign Up" (ใช้ GitHub account)
   - คลิก "New Project"
   - เลือก repository ของคุณ
   - Vercel จะ detect โปรเจกต์ Node.js อัตโนมัติ
   - คลิก "Deploy" (ไฟล์ `vercel.json` จะถูกใช้อัตโนมัติ)

3. **รอสักครู่** เว็บจะได้ URL แบบ `https://your-project.vercel.app`

### วิธีที่ 2: Netlify

1. **Push โปรเจกต์ขึ้น GitHub** (เหมือนขั้นตอนแรกของ Vercel)

2. **Deploy บน Netlify:**
   - ไปที่ https://netlify.com
   - คลิก "Sign up" (ใช้ GitHub account)
   - คลิก "Add new site" → "Import an existing project"
   - เลือก repository ของคุณ
   - Build settings:
     - Build command: `npm install`
     - Publish directory: `.` (ใช้ root directory)
   - คลิก "Deploy site"

### วิธีที่ 3: Render

1. **Push โปรเจกต์ขึ้น GitHub**

2. **Deploy บน Render:**
   - ไปที่ https://render.com
   - คลิก "New" → "Web Service"
   - เชื่อมต่อ GitHub repository
   - ตั้งค่า:
     - Name: ชื่อโปรเจกต์
     - Environment: Node
     - Build Command: `npm install`
     - Start Command: `npm start`
   - คลิก "Create Web Service"

### ⚠️ หมายเหตุสำคัญ:

- **ข้อมูล users.json** จะถูก reset ทุกครั้งที่ deploy (เพราะใช้ file system)
- สำหรับ production จริง ควรใช้ database เช่น:
  - MongoDB Atlas (ฟรี)
  - PostgreSQL (บน Render/Railway)
  - Supabase (ฟรี)
- **รหัสผ่าน** ควร hash ด้วย bcrypt ก่อนเก็บใน database
- ไฟล์ `data/users.json` ถูก ignore แล้วใน `.gitignore` เพื่อความปลอดภัย

## หมายเหตุ

- ข้อมูลผู้ใช้และคำถามเก็บใน JSON files (เหมาะสำหรับ development)
- ใน production ควรใช้ database แทน
- รหัสผ่านยังไม่ได้ hash (ควรใช้ bcrypt ใน production)
