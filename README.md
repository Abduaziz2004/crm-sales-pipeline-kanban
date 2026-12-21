<div align="center">

# 📈 PipelineIQ — savdo voronkasi va prognoz

**Savdo jamoasi uchun Kanban doska: oy oxirida qancha pul tushishini oldindan ko'rsatadi**

Drag & drop voronka · Oylik prognoz · Reja bajarilishi · Menejerlar reytingi · Qotib qolgan bitimlar

### 🔗 [Jonli demoni ochish →](https://abduaziz2004.github.io/crm-sales-pipeline-kanban/)

[![CI & Deploy](https://github.com/Abduaziz2004/crm-sales-pipeline-kanban/actions/workflows/deploy.yml/badge.svg)](https://github.com/Abduaziz2004/crm-sales-pipeline-kanban/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen)
![Tests](https://img.shields.io/badge/tests-28%20passed-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

*A framework-free, strictly typed TypeScript sales pipeline: drag-and-drop Kanban, weighted monthly forecast (won / commit / weighted / best case), quota attainment, team leaderboard and stale-deal alerts. Zero runtime dependencies.*

<img src="docs/board.png" alt="PipelineIQ doskasi" width="900">

</div>

---

## 📌 Qanday muammoni hal qiladi?

Savdo bo'limi rahbari har oy bir xil savolga javob izlaydi: **"Oy oxirigacha rejani bajaramizmi?"**. Odatda bu Excel'da qo'lda hisoblanadi va kech bilinadi.

PipelineIQ buni avtomatik hisoblaydi:
- har bir bitimning **yopilish ehtimoli** bosqichiga qarab olinadi (Yangi 10% … Muzokara 75%);
- **summa × ehtimollik** yig'indisi oy oxiriga kutilayotgan pulni beradi;
- natija **jamoa rejasi** bilan solishtiriladi: 🟢 bajariladi · 🟡 yaqin · 🔴 xavf ostida;
- 14 kundan ortiq bir joyda turgan yoki muddati o'tgan bitimlar **"Diqqat talab"** ro'yxatiga chiqadi.

## ✨ Imkoniyatlar

| | |
|---|---|
| 🖱 **Drag & drop Kanban** | 6 bosqich; kartani sudrash yoki klaviatura bilan (`←` `→`) ko'chirish |
| 📊 **Oylik prognoz** | Yutilgan · Commit · Vaznli prognoz · Best case + reja bajarilish chizig'i |
| 📅 **3 oylik ko'rinish** | Keyingi oylar bo'yicha kutilayotgan tushum va reja chizig'i |
| 🏆 **Jamoa reytingi** | Har bir menejer: reja %, win rate, ochiq bitimlar; bosilsa — doska shu menejerga filtrlanadi |
| ⚠️ **Diqqat talab** | Qotib qolgan (14+ kun) va muddati o'tgan bitimlar, summasi bo'yicha |
| ↩️ **Bekor qilish** | Har bir ko'chirish va o'chirishdan keyin "Bekor qilish" tugmasi |
| 🕓 **Bosqich tarixi** | Har o'tish sanasi bilan yoziladi → "necha kundan beri shu bosqichda" va o'rtacha savdo sikli |
| ⌨️ **Klaviatura** | `N` yangi bitim, `/` qidiruv, `Enter` tahrirlash, `←` `→` bosqich |
| ⬇️ **Excel eksport** | Vaznli summa va menejer bilan CSV (UTF-8 BOM) |
| 🛡 **Xavfsizlik** | Foydalanuvchi matni HTML'ga qo'yilishidan oldin ekranlanadi (XSS testi bor) |

## 🖼 Skrinshotlar

| Menejer bo'yicha filtr | Klaviatura bilan ko'chirish + bekor qilish |
|---|---|
| <img src="docs/manager-filter.png" alt="Menejer filtri"> | <img src="docs/move-toast.png" alt="Bekor qilish"> |
| **Bitimni tahrirlash** | **Telefonda** |
| <img src="docs/edit-dialog.png" alt="Tahrirlash"> | <p align="center"><img src="docs/mobile.png" alt="Mobil" width="240"></p> |

## 🧮 Prognoz qanday hisoblanadi

| Ko'rsatkich | Formula |
|---|---|
| **Yutilgan** | shu oyda "Yutildi"ga o'tgan bitimlar summasi |
| **Commit** | "Muzokara" bosqichidagi va shu oyda yopilishi kutilayotgan bitimlar |
| **Vaznli prognoz** | Σ (summa × ehtimollik) — shu oyda yopiladigan ochiq bitimlar |
| **Best case** | Yutilgan + barcha ochiq bitimlar to'liq yutilsa |
| **Reja bajarilishi** | (Yutilgan + Vaznli) ÷ jamoa kvotasi |

Yopilish sanasi o'tib ketgan, lekin hali ochiq bitimlar joriy oyga qo'shiladi. Menejer ehtimollikni qo'lda o'zgartirishi mumkin; bitim boshqa bosqichga o'tganda u yana bosqichnikiga qaytadi.

## 🏗 Arxitektura

```
src/
 ├─ types.ts      # Deal, Manager, Stage — qat'iy turlar, bosqich ehtimolliklari
 ├─ forecast.ts   # ⭐ prognoz va analitika — faqat toza funksiyalar
 ├─ store.ts      # PipelineStore: observer, bosqich tarixi, undo, localStorage
 ├─ views.ts      # HTML shablonlar (ma'lumot -> satr), XSS himoyasi bilan
 ├─ main.ts       # hodisalar: drag & drop, klaviatura, dialog, filtrlar
 ├─ seed.ts       # demo ma'lumot — sanalar "bugun"ga nisbatan, demo doim dolzarb
 ├─ dates.ts      # sana yordamchilari (kutubxonasiz)
 └─ utils.ts      # pul formati, CSV, ekranlash
tests/            # 28 ta test: forecast, store, views
```

**Nega framework'siz?** Bundle ~10 KB (gzip), ishga tushish bir zumda, hech qanday runtime bog'liqlik yo'q. Mantiq (`forecast.ts`, `store.ts`) DOM'dan to'liq ajratilgan. Shuning uchun uni React, Vue yoki backend'ga (Node) o'zgarishsiz ko'chirish mumkin.

## 🚀 Ishga tushirish

```bash
git clone https://github.com/Abduaziz2004/crm-sales-pipeline-kanban.git
cd crm-sales-pipeline-kanban
npm install
npm run dev        # http://localhost:5173
npm test           # 28 ta test
npm run build      # tip tekshiruvi + production build
```

Har bir push'da GitHub Actions tiplarni va testlarni tekshiradi, keyin jonli demoni yangilaydi.

## 🗺 Rivojlantirish rejasi

- [ ] [crm-backend-api](https://github.com/Abduaziz2004/crm-backend-api) bilan sinxronlash
- [ ] Bosqichlar orasidagi konversiya (funnel) tahlili
- [ ] Menejer rejalarini interfeysdan tahrirlash
- [ ] Haftalik hisobotni Telegram'ga yuborish ([crm-telegram-bot](https://github.com/Abduaziz2004/crm-telegram-bot))

## 💼 Buyurtmachilar uchun

Bu doska **sizning savdo jarayoningizga** moslab beriladi: o'z bosqichlaringiz va ehtimolliklaringiz, menejerlar rejasi, amoCRM / Bitrix24 / 1C'dan import. Rahbar har kuni ertalab "oy oxirida qancha pul bo'ladi" degan savolga aniq javob oladi.

📩 Bog'lanish: GitHub profilim orqali yoki issue qoldiring.

---

<div align="center">MIT License · © 2026 Abduaziz Tojiboyev</div>
