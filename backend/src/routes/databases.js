const express = require('express');
const { getPool, getDbPool } = require('../db');
const { asyncHandler, assertIdentifier, quoteId } = require('../utils/sql');
const { addLog, readLogs } = require('../utils/activityLog');
const { requireSuperAdmin } = require('../middleware/auth');

const router = express.Router();
const SYSTEM_DBS = new Set(['information_schema', 'mysql', 'performance_schema', 'sys']);

router.get('/stats', asyncHandler(async (req, res) => {
  const pool = getPool();
  const [dbRows] = await pool.query('SHOW DATABASES');
  const dbs = dbRows.map(r => r.Database || Object.values(r)[0]).filter(n => !SYSTEM_DBS.has(n));
  let totalTables = 0;
  for (const db of dbs) {
    try {
      const [t] = await pool.query('SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?', [db]);
      totalTables += Number(t[0].cnt || 0);
    } catch { /* skip */ }
  }
  const logs = readLogs();
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = logs.filter(l => (l.timestamp || '').slice(0,10) === today).length;
  res.json({ totalDatabases: dbs.length, totalTables, totalActionsToday: todayCount });
}));

router.get('/stats/details', asyncHandler(async (req, res) => {
  const pool = getPool();
  const [dbRows] = await pool.query('SHOW DATABASES');
  const dbs = dbRows.map(r => r.Database || Object.values(r)[0]).filter(n => !SYSTEM_DBS.has(n));
  const databases = [];
  for (const name of dbs) {
    try {
      const [t] = await pool.query('SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?', [name]);
      const [sizeRows] = await pool.query(
        `SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS sizeMb FROM information_schema.tables WHERE table_schema = ?`, [name]
      );
      const [charsetRows] = await pool.query(
        `SELECT DEFAULT_CHARACTER_SET_NAME as charset, DEFAULT_COLLATION_NAME as collation FROM information_schema.schemata WHERE schema_name = ?`, [name]
      );
      databases.push({
        name,
        tablesCount: Number(t[0].cnt || 0),
        sizeMb: Number(sizeRows[0]?.sizeMb || 0),
        charset: charsetRows[0]?.charset || '-',
        collation: charsetRows[0]?.collation || '-',
      });
    } catch {
      databases.push({ name, tablesCount: 0, sizeMb: 0, charset: '-', collation: '-' });
    }
  }
  res.json(databases);
}));

router.get('/logs', asyncHandler(async (req, res) => {
  const logs = readLogs();
  res.json(logs.slice(0, 500));
}));

router.get('/', asyncHandler(async (req, res) => {
  const pool = getPool();
  const [rows] = await pool.query('SHOW DATABASES');
  const names = rows.map(r => r.Database || Object.values(r)[0]).filter(n => !SYSTEM_DBS.has(n));
  const result = [];
  for (const name of names) {
    try {
      const [t] = await pool.query('SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?', [name]);
      result.push({ name, tablesCount: Number(t[0].cnt || 0) });
    } catch {
      result.push({ name, tablesCount: 0 });
    }
  }
  res.json(result);
}));

router.post('/', asyncHandler(async (req, res) => {
  const { name, charset } = req.body || {};
  assertIdentifier(name, "Ma'lumotlar bazasi nomi");
  const cs = ['utf8mb4', 'utf8', 'latin1'].includes(String(charset)) ? charset : 'utf8mb4';
  const pool = getPool();
  await pool.query(`CREATE DATABASE ${quoteId(name)} CHARACTER SET ${cs}`);
  addLog({ user: req.user?.username || 'admin', actionType: 'CREATE_DB', targetDb: name, targetTable: '-', details: `Baza yaratildi (charset: ${cs})` });
  res.json({ message: "Ma'lumotlar bazasi yaratildi", name });
}));

router.delete('/:name', requireSuperAdmin, asyncHandler(async (req, res) => {
  const name = assertIdentifier(req.params.name, "Ma'lumotlar bazasi nomi");
  if (SYSTEM_DBS.has(name)) return res.status(400).json({ message: "Tizim bazasini o'chirish mumkin emas" });
  const pool = getPool();
  await pool.query(`DROP DATABASE ${quoteId(name)}`);
  addLog({ user: req.user?.username || 'admin', actionType: 'DROP_DB', targetDb: name, targetTable: '-', details: "Baza o'chirildi" });
  res.json({ message: "Ma'lumotlar bazasi o'chirildi" });
}));

module.exports = router;
