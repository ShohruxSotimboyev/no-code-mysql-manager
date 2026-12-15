# No-Code Visual MySQL Database Management System

To'liq ishlaydigan, vizual (No-Code) MySQL ma'lumotlar bazasini boshqarish tizimi. SQL yozmasdan baza, jadval va ma'lumotlar bilan ishlash, vizual so'rov (query builder), 3D neumorfik login va harakatlar tarixi (audit log) mavjud.

## Texnologiyalar
- **Backend:** Node.js, Express, mysql2 (promise), JWT, dotenv, cors
- **Frontend:** React (Vite), Tailwind CSS, Framer Motion, Lucide React, Axios
- **DB:** MySQL (lokal XAMPP/MySQL Workbench yoki cloud: Aiven/Railway/TiDB Cloud)

## Loyiha tuzilmasi
```text
/backend   -> Express API (MySQL bilan ishlaydi)
/frontend  -> React UI (Uzbek tilida)
```

## 1) Lokal ishga tushirish

### Talablar
- Node.js 18+
- MySQL server (XAMPP yoki MySQL Workbench orqali)

### Backend
```bash
cd backend
cp .env.example .env   # Windowsda: copy .env.example .env
npm install
npm run dev
```
Backend: `http://localhost:5000`

`.env` sozlamalari:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_SSL=false

PORT=5000
JWT_SECRET=super_secret_change_me
ADMIN_USER=admin
ADMIN_PASS=admin123
```

### Frontend
```bash
cd frontend
cp .env.example .env   # Windowsda: copy .env.example .env
npm install
npm run dev
```
Frontend: `http://localhost:5173`

Frontend `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### Kirish
- Login: `admin`
- Parol: `admin123` (yoki `.env` dagi qiymat)

## 2) MySQL Workbench bilan ishlash
- Lokal rejimda backend `.env` dagi `DB_HOST/DB_USER/DB_PASSWORD` orqali aynan MySQL Workbench ulangan serverga ulanadi.
- Tizim orqali yaratilgan baza/jadvallar MySQL Workbench'da ham ko'rinadi.
- Xavfsizlik: tizim faqat identifikatorlarni (baza/jadval/ustun nomlari) tekshiradi va qiymatlar uchun parametrlangan so'rovlar (`?`) ishlatadi.

## 3) Production deploy (Render + Vercel + Cloud MySQL)

### A. Cloud MySQL (Aiven / Railway / TiDB Cloud)
1. Cloud MySQL instance yarating.
2. Host, port, user, password, database access ma'lumotlarini oling.
3. SSL talab qilinsa `DB_SSL=true` qiling.
4. Xohlasangiz shu cloud bazaga MySQL Workbench orqali ham ulaning (bir xil credentials).

### B. Backend -> Render
1. GitHub repo ga yuklang.
2. Render'da **New Web Service** yarating, root: `backend`.
3. Build command: `npm install`
4. Start command: `npm start`
5. Environment Variables:
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true` (agar kerak bo'lsa)
   - `PORT` (Render o'zi beradi, bo'sh qoldirsa ham bo'ladi)
   - `JWT_SECRET`
   - `ADMIN_USER`, `ADMIN_PASS`

### C. Frontend -> Vercel
1. Vercel'da import qiling, root: `frontend`.
2. Framework: Vite (auto-detect).
3. Environment Variable:
   - `VITE_API_URL=https://YOUR-RENDER-BACKEND.onrender.com/api`
4. Deploy qiling. `frontend/vercel.json` SPA routing uchun qo'shilgan.

## 4) Asosiy imkoniyatlar
- 3D Neumorfik login (JWT himoya)
- Bazalar: ko'rish, yaratish, o'chirish (tasdiqlash bilan)
- Jadvallar: yaratish (vizual ustun konstruktor), tuzilmani ko'rish, ustun qo'shish/o'chirish, nomini o'zgartirish, o'chirish
- Ma'lumotlar: ko'rish, qidirish, saralash, pagination, inline tahrirlash (saqlashdan oldin tasdiq modali), qo'shish, o'chirish
- Vizual Query Builder: filter/join/sort/group/limit + Generated SQL Preview
- Audit log: barcha amallar saqlanadi (`backend/data/activity.log.json`)

## 5) Eslatma
- Backend MySQL'ga ulana olmasa, `.env` dagi DB sozlamalarni tekshiring.
- Production'da kuchli `JWT_SECRET` va admin parol ishlating.
