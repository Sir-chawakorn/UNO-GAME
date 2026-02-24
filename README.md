# 🎴 UNO! Card Game

เกมการ์ด UNO ออนไลน์ เล่นผ่านเว็บเบราว์เซอร์ พร้อม AI บอท 3 ตัว ดีไซน์สวยงามทันสมัย

![UNO Game](https://img.shields.io/badge/Game-UNO!-red?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJ3aGl0ZSI+PHBhdGggZD0iTTIgMmgyMHYyMEgyeiIvPjwvc3ZnPg==)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

## ✨ Features

- 🤖 **AI Bots** — เล่นกับบอท 3 ตัว มี 3 ระดับ: ง่าย / ปกติ / ยาก
- 🃏 **กฎ UNO ครบ** — Wild, Wild +4, Skip, Reverse, Draw Two, Challenge
- 🎨 **Color Picker** — เลือกสีเมื่อเล่นไพ่ Wild
- 🔀 **จัดเรียงไพ่** — จัดไพ่ในมือตามสีและประเภท
- 🏆 **Victory Screen** — หน้าจอชนะพร้อม Confetti Effect
- ⏱️ **Turn Timer** — จับเวลาแต่ละตา
- 💬 **AI Chat Bubbles** — บอทพูดคุยระหว่างเล่น
- 🎨 **Dark/Light Theme** — สลับธีมมืด/สว่าง
- 📱 **Responsive** — เล่นได้ทั้ง Desktop, Tablet และ Mobile
- ⚙️ **Settings** — ปรับเสียง, ความเร็ว AI, เอฟเฟกต์

## 🎮 วิธีเล่น

1. เปิดไฟล์ `index.html` ในเบราว์เซอร์
2. เลือกระดับความยาก (ง่าย / ปกติ / ยาก)
3. กด **เริ่มเกม**
4. เล่นไพ่ที่มี Glow สีทอง (เล่นได้)
5. กด **จั่วไพ่** ถ้าไม่มีไพ่เล่น
6. กด **UNO!** เมื่อเหลือไพ่ใบสุดท้าย!

## 🏗️ โครงสร้างโปรเจกต์

```
UNO-GAME/
├── index.html          # หน้าเว็บหลัก
├── css/
│   └── style.css       # Styles ทั้งหมด (Responsive + Themes)
├── js/
│   ├── game.js         # Game Logic (กฎเกม, การ์ด, เทิร์น)
│   ├── ui.js           # UI Rendering (แสดงผลการ์ด, อนิเมชัน)
│   ├── ai.js           # AI Bot Logic (3 ระดับความยาก)
│   ├── app.js          # App Controller (เชื่อมทุกส่วน)
│   ├── sound.js        # Sound Effects
│   ├── particles.js    # Particle Effects
│   ├── start-screen.js # Start Screen Animations
│   └── visual-polish.js# Visual Polish & Themes
└── .gitignore
```

## 🎯 กฎเกม UNO

| การ์ด | ผล |
|-------|-----|
| **ตัวเลข (0-9)** | เล่นตรงสีหรือตรงเลข |
| **Skip (🚫)** | ข้ามผู้เล่นถัดไป |
| **Reverse (🔄)** | สลับทิศทางการเล่น |
| **Draw Two (+2)** | ผู้เล่นถัดไปจั่ว 2 ใบ |
| **Wild (🌈)** | เลือกสีใหม่ได้ |
| **Wild +4 (🌈+4)** | เลือกสีใหม่ + ผู้เล่นถัดไปจั่ว 4 ใบ |

## 🖥️ รองรับขนาดจอ

| ขนาดจอ | สถานะ |
|--------|--------|
| Desktop (1920px+) | ✅ สมบูรณ์ |
| Laptop (1024px) | ✅ สมบูรณ์ |
| Tablet (768px) | ✅ ดี |
| Mobile (375px+) | ✅ เล่นได้ |

## 🛠️ Tech Stack

- **HTML5** — โครงสร้างหน้าเว็บ
- **CSS3** — Styling, Animations, Responsive
- **Vanilla JavaScript** — Game Logic, AI, UI
- ไม่ใช้ Framework ใดๆ — เปิดไฟล์เล่นได้เลย!

## 📄 License

MIT License — ใช้งานได้อิสระ
