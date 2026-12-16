const express = require('express');
const { getDbPool, getPool } = require('../db');
const { asyncHandler, assertIdentifier, quoteId, buildColumnDef } = require('../utils/sql');
const { addLog } = require('../utils/activityLog');
const { requireSuperAdmin } = require('../middleware/auth');
const { pickBaseTables } = require('../utils/dump');

const router = express.Router({ mergeParams: true });

async function withDb(req, res, fn) {
  const db = assertIdentifier(req.params.db, "Baza nomi");
  const pool = await getDbPool(db);
  try {
    return await fn(pool, db);
  } finally {
    await pool.end();
  }
}

router.get('/', asyncHandler(async (req, res) => {
  await withDb(req, res, async (pool, db) => {
    const [tableRows] = await pool.query('SHOW FULL TABLES');
    const names = pickBaseTables(tableRows);
    const result = [];
    for (const name of names) {
      try {
        const [countRows] = await pool.query(`SELECT COUNT(*) AS cnt FROM ${quoteId(name)}`);
        const [meta] = await pool.query(
          `SELECT ENGINE, TABLE_ROWS, TABLE_COLLATION FROM information_schema.tables WHERE table_schema=? AND table_name=?`,
          [db, name]
        );
        result.push({
          name,
          rowCount: Number(countRows[0].cnt || 0),
          engine: meta[0]?.ENGINE || '-',
          collation: meta[0]?.TABLE_COLLATION || '-',
        });
      } catch {
        result.push({ name, rowCount: 0, engine: '-', collation: '-' });
      }
    }
    res.json(result);
  });
}));

router.get('/overview', asyncHandler(async (req, res) => {
  await withDb(req, res, async (pool, db) => {
    const [tableRows] = await pool.query('SHOW FULL TABLES');
    const names = pickBaseTables(tableRows);
    const result = [];
    for (const name of names) {
      try {
        const [countRows] = await pool.query(`SELECT COUNT(*) AS cnt FROM ${quoteId(name)}`);
        const [meta] = await pool.query(
          `SELECT ENGINE, TABLE_ROWS, TABLE_COLLATION, ROUND((DATA_LENGTH + INDEX_LENGTH)/1024/1024, 2) as sizeMb FROM information_schema.tables WHERE table_schema=? AND table_name=?`,
          [db, name]
        );
        result.push({
          name,
          rowCount: Number(countRows[0].cnt || 0),
          engine: meta[0]?.ENGINE || '-',
          collation: meta[0]?.TABLE_COLLATION || '-',
          sizeMb: Number(meta[0]?.sizeMb || 0),
        });
      } catch {
        result.push({ name, rowCount: 0, engine: '-', collation: '-', sizeMb: 0 });
      }
    }
    res.json(result);
  });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { name, columns } = req.body || {};
  const table = assertIdentifier(name, "Jadval nomi");
  if (!Array.isArray(columns) || columns.length === 0) return res.status(400).json({ message: "Kamida bitta ustun kiriting" });
  const built = columns.map(buildColumnDef);
  const names = new Set();
  for (const c of built) {
    if (names.has(c.name)) return res.status(400).json({ message: `Ustun nomi takrorlandi: ${c.name}` });
    names.add(c.name);
  }
  const pkCols = built.filter(c => c.primaryKey).map(c => quoteId(c.name));
  const defs = built.map(c => c.def);
  if (pkCols.length > 0) defs.push(`PRIMARY KEY (${pkCols.join(', ')})`);
  const sql = `CREATE TABLE ${quoteId(table)} (\n  ${defs.join(',\n  ')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;
  await withDb(req, res, async (pool, db) => {
    await pool.query(sql);
    addLog({ user: req.user?.username || 'admin', actionType: 'CREATE_TABLE', targetDb: db, targetTable: table, details: `${columns.length} ta ustun bilan jadval yaratildi` });
    res.json({ message: 'Jadval yaratildi' });
  });
}));

router.get('/:table/structure', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  await withDb(req, res, async (pool) => {
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    res.json(cols);
  });
}));

router.put('/:table/rename', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const newName = assertIdentifier((req.body || {}).newName, "Yangi nom");
  await withDb(req, res, async (pool, db) => {
    await pool.query(`RENAME TABLE ${quoteId(table)} TO ${quoteId(newName)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'RENAME_TABLE', targetDb: db, targetTable: newName, details: `${table} -> ${newName}` });
    res.json({ message: "Jadval nomi o'zgartirildi" });
  });
}));

router.post('/:table/columns', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const built = buildColumnDef(req.body || {});
  await withDb(req, res, async (pool, db) => {
    await pool.query(`ALTER TABLE ${quoteId(table)} ADD COLUMN ${built.def}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'ADD_COLUMN', targetDb: db, targetTable: table, details: `Ustun qo'shildi: ${built.name}` });
    res.json({ message: "Ustun qo'shildi" });
  });
}));

router.delete('/:table/columns/:column', requireSuperAdmin, asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  const column = assertIdentifier(req.params.column, "Ustun nomi");
  await withDb(req, res, async (pool, db) => {
    await pool.query(`ALTER TABLE ${quoteId(table)} DROP COLUMN ${quoteId(column)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'DROP_COLUMN', targetDb: db, targetTable: table, details: `Ustun o'chirildi: ${column}` });
    res.json({ message: "Ustun o'chirildi" });
  });
}));

router.delete('/:table', requireSuperAdmin, asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, "Jadval nomi");
  await withDb(req, res, async (pool, db) => {
    await pool.query(`DROP TABLE ${quoteId(table)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'DROP_TABLE', targetDb: db, targetTable: table, details: "Jadval o'chirildi" });
    res.json({ message: "Jadval o'chirildi" });
  });
}));

module.exports = router;
