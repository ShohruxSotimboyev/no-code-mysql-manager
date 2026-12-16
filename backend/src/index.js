require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { authMiddleware } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const dbRoutes = require('./routes/databases');
const tableRoutes = require('./routes/tables');
const rowRoutes = require('./routes/rows');
const queryRoutes = require('./routes/query');
const studioRoutes = require('./routes/studio');
const { testConnection } = require('./db');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '20mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await testConnection();
    res.json({ ok: true, message: 'Server va MySQL ishlayapti' });
  } catch (e) {
    res.status(500).json({ ok: false, message: 'MySQL ulanishida xatolik', error: e.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/databases', authMiddleware, dbRoutes);
app.use('/api/databases/:db/studio', authMiddleware, studioRoutes);
app.use('/api/databases/:db/tables', authMiddleware, tableRoutes);
app.use('/api/databases/:db/query', authMiddleware, queryRoutes);
app.use('/api/databases/:db', authMiddleware, rowRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  const msg = err.code === 'ER_DB_CREATE_EXISTS' ? "Bu nomdagi baza allaqachon mavjud"
    : err.code === 'ER_TABLE_EXISTS_ERROR' ? "Bu nomdagi jadval allaqachon mavjud"
    : err.code === 'ER_BAD_DB_ERROR' ? "Baza topilmadi"
    : err.code === 'ER_NO_SUCH_TABLE' ? "Jadval topilmadi"
    : err.code === 'ER_DUP_ENTRY' ? "Bu qiymat allaqachon mavjud (dublikat)"
    : err.code === 'ECONNREFUSED' ? "MySQL serverga ulanib bo'lmadi. MySQL ishga tushganini tekshiring."
    : err.code === 'ER_ACCESS_DENIED_ERROR' ? "MySQL ga kirish rad etildi (login/parolni tekshiring)"
    : err.sqlMessage || err.message || 'Server xatosi';
  res.status(status).json({ message: msg, code: err.code });
});

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, () => {
  console.log(`Backend http://localhost:${PORT} da ishga tushdi`);
});
