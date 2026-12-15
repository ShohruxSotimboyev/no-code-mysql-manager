const express = require('express');
const { getDbPool } = require('../db');
const { asyncHandler, assertIdentifier, quoteId } = require('../utils/sql');
const { addLog } = require('../utils/activityLog');
const { requireSuperAdmin } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

async function withDb(req, res, fn) {
  const db = assertIdentifier(req.params.db, "Baza nomi");
  const pool = await getDbPool(db);
  try { return await fn(pool, db); } finally { await pool.end(); }
}

function getPkColumn(columns) {
  const pk = columns.find(c => c.Key === 'PRI');
  return pk ? pk.Field : null;
}

router.get('/:table/rows', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  const offset = (page - 1) * limit;
  const search = (req.query.search || '').toString().trim();
  const sortBy = (req.query.sortBy || '').toString();
  const sortDir = String(req.query.sortDir || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  await withDb(req, res, async (pool) => {
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    const colNames = cols.map(c => c.Field);
    let where = '';
    const params = [];
    if (search && colNames.length) {
      const parts = colNames.map(c => `${quoteId(c)} LIKE ?`);
      where = `WHERE ${parts.join(' OR ')}`;
      for (let i = 0; i < colNames.length; i++) params.push(`%${search}%`);
    }
    let order = '';
    if (sortBy && colNames.includes(sortBy)) {
      order = `ORDER BY ${quoteId(sortBy)} ${sortDir}`;
    }
    const [countRows] = await pool.query(`SELECT COUNT(*) AS cnt FROM ${quoteId(table)} ${where}`, params);
    const total = Number(countRows[0].cnt || 0);
    const [rows] = await pool.query(
      `SELECT * FROM ${quoteId(table)} ${where} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    res.json({ columns: cols, rows, total, page, limit, primaryKey: getPkColumn(cols) });
  });
}));

router.post('/:table/rows', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const data = (req.body && req.body.data) || {};
  await withDb(req, res, async (pool, db) => {
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    const colNames = cols.map(c => c.Field);
    const entries = Object.entries(data).filter(([k]) => colNames.includes(k));
    if (entries.length === 0) return res.status(400).json({ message: "Ma'lumot topilmadi" });
    const fields = entries.map(([k]) => quoteId(k));
    const placeholders = entries.map(() => '?');
    const values = entries.map(([, v]) => (v === '' ? null : v));
    const [result] = await pool.query(
      `INSERT INTO ${quoteId(table)} (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`,
      values
    );
    addLog({ user: req.user?.username || 'admin', actionType: 'INSERT_ROW', targetDb: db, targetTable: table, details: `Yangi qator qo'shildi (ID: ${result.insertId || '-'})` });
    res.json({ message: "Qator qo'shildi", insertId: result.insertId });
  });
}));

router.put('/:table/rows', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const { pkColumn, pkValue, changes } = req.body || {};
  if (!pkColumn || pkValue === undefined) return res.status(400).json({ message: 'Primary key talab qilinadi' });
  if (!changes || typeof changes !== 'object' || Object.keys(changes).length === 0) {
    return res.status(400).json({ message: "O'zgarishlar topilmadi" });
  }
  await withDb(req, res, async (pool, db) => {
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    const colNames = cols.map(c => c.Field);
    const pk = assertIdentifier(pkColumn, 'PK ustun');
    if (!colNames.includes(pk)) return res.status(400).json({ message: 'PK ustun topilmadi' });
    const entries = Object.entries(changes).filter(([k]) => colNames.includes(k) && k !== pk);
    if (entries.length === 0) return res.status(400).json({ message: "O'zgarishlar topilmadi" });
    const setClause = entries.map(([k]) => `${quoteId(k)} = ?`).join(', ');
    const values = entries.map(([, v]) => (v === '' ? null : v));
    const [result] = await pool.query(
      `UPDATE ${quoteId(table)} SET ${setClause} WHERE ${quoteId(pk)} = ?`,
      [...values, pkValue]
    );
    addLog({ user: req.user?.username || 'admin', actionType: 'UPDATE_ROW', targetDb: db, targetTable: table, details: `${pk}=${pkValue} yangilandi (${entries.length} ta ustun)` });
    res.json({ message: "O'zgarishlar saqlandi", affectedRows: result.affectedRows });
  });
}));

router.delete('/:table/rows', requireSuperAdmin, asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const { pkColumn, pkValue } = req.body || {};
  if (!pkColumn || pkValue === undefined) return res.status(400).json({ message: 'Primary key talab qilinadi' });
  await withDb(req, res, async (pool, db) => {
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    const colNames = cols.map(c => c.Field);
    const pk = assertIdentifier(pkColumn, 'PK ustun');
    if (!colNames.includes(pk)) return res.status(400).json({ message: 'PK ustun topilmadi' });
    await pool.query(`DELETE FROM ${quoteId(table)} WHERE ${quoteId(pk)} = ?`, [pkValue]);
    addLog({ user: req.user?.username || 'admin', actionType: 'DELETE_ROW', targetDb: db, targetTable: table, details: `${pk}=${pkValue} o'chirildi` });
    res.json({ message: "Qator o'chirildi" });
  });
}));

module.exports = router;
