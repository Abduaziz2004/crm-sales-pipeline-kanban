# 💼 CRM Sales Pipeline — Kanban

Savdo bo'limi uchun **drag & drop Kanban doska**: bitimlarni bosqichdan bosqichga sudrab o'tkazing, prognoz daromadni real vaqtda ko'ring va hisobotni Excel'ga yuklab oling.

> A framework-free, strictly typed TypeScript Kanban board for a CRM sales pipeline with forecasting and CSV export.

## ✨ Imkoniyatlar
- 🖱 **HTML5 Drag & Drop** — bitimni ustunlar orasida sudrash
- 📈 **Weighted forecast** — `summa × ehtimollik` asosida kutilayotgan daromad
- ✏️ **CRUD** — qo'shish, ikki marta bosib tahrirlash, o'chirish
- 🔍 **Jonli qidiruv**
- ⬇ **CSV eksport** (Excel uchun UTF-8 BOM bilan)
- 💾 **localStorage** — ma'lumotlar brauzerda saqlanadi
- 🛡 **XSS himoyasi** — foydalanuvchi matni ekranlanadi
- 🧠 **Arxitektura** — Observer pattern'li store, event delegation, qat'iy TypeScript

## 🚀 Ishga tushirish
```bash
npm install
npm run dev
npm run build   # tip tekshiruvi + production build
```

## 📁 Tuzilma
```
src/
 ├─ types.ts   # Deal, Stage turlari va bosqich ranglari
 ├─ store.ts   # holat boshqaruvi (observer + localStorage)
 ├─ utils.ts   # formatlash, prognoz, CSV eksport, XSS himoya
 └─ main.ts    # render va drag & drop hodisalari
```

## 💼 Buyurtmachi uchun
Doska backend'ga (REST yoki WebSocket) ulanib, butun jamoa uchun real vaqtda sinxron ishlashi mumkin.

MIT License
