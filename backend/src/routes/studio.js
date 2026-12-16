const express = require('express');
const { getDbPool } = require('../db');
const { asyncHandler, assertIdentifier, quoteId } = require('../utils/sql');
const { addLog } = require('../utils/activityLog');
const {
  pickBaseTables,
  pickViews,
  quoteValue,
  csvCell,
  escapeHtml,
  splitStatements,
  cleanDumpStatement,
  isLikelySelect,
} = require('../utils/dump');

const router = express.Router({ mergeParams: true });
const MAX_ROWS = 1000;

async function withDb(req, fn) {
  const db = assertIdentifier(req.params.db, 'Baza nomi');
  const pool = await getDbPool(db);
  try {
    return await fn(pool, db);
  } finally {
    await pool.end();
  }
}

async function listTables(pool, withDetails = false) {
  const [raw] = await pool.query('SHOW FULL TABLES');
  const names = pickBaseTables(raw);
  if (!withDetails) return names;
  const result = [];
  for (const name of names) {
    try {
      const [meta] = await pool.query(
        `SELECT ENGINE, TABLE_COLLATION FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?`,
        [name]
      );
      result.push({ name, engine: meta[0]?.ENGINE || '-', collation: meta[0]?.TABLE_COLLATION || '-' });
    } catch {
      result.push({ name, engine: '-', collation: '-' });
    }
  }
  return result;
}

function download(res, filename, contentType, content) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
}

router.get('/tables', asyncHandler(async (req, res) => {
  await withDb(req, async (pool) => {
    res.json(await listTables(pool, true));
  });
}));

router.get('/views', asyncHandler(async (req, res) => {
  await withDb(req, async (pool, db) => {
    const [raw] = await pool.query('SHOW FULL TABLES');
    const names = pickViews(raw);
    const result = [];
    for (const name of names) {
      try {
        const [rows] = await pool.query(
          `SELECT TABLE_NAME as name, DEFINER as definer, VIEW_DEFINITION as definition,
                  CHECK_OPTION as checkOption, IS_UPDATABLE as updatable
           FROM information_schema.views WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
          [db, name]
        );
        result.push(rows[0] || { name, definer: '-', definition: '-' });
      } catch {
        result.push({ name, definer: '-', definition: '-' });
      }
    }
    res.json(result);
  });
}));

router.post('/views', asyncHandler(async (req, res) => {
  const name = assertIdentifier(req.body?.name, 'View nomi');
  const definition = String(req.body?.definition || '').trim();
  if (!definition) return res.status(400).json({ message: 'SELECT so\'rovini kiriting' });
  if (!/^(SELECT|WITH)\b/i.test(definition)) return res.status(400).json({ message: 'View faqat SELECT yoki WITH so\'rovi bilan yaratiladi' });
  if (/\bDEFINER\b/i.test(definition)) return res.status(400).json({ message: 'TiDB mosligi uchun DEFINER ishlatmaymiz' });
  const sql = `CREATE VIEW ${quoteId(name)} AS ${definition.replace(/;\s*$/, '')}`;
  await withDb(req, async (pool, db) => {
    await pool.query(sql);
    addLog({ user: req.user?.username || 'admin', actionType: 'CREATE_VIEW', targetDb: db, targetTable: name, details: 'Virtual jadval yaratildi' });
    res.json({ message: "View yaratildi", sql });
  });
}));

router.delete('/views/:name', asyncHandler(async (req, res) => {
  const name = assertIdentifier(req.params.name, 'View nomi');
  await withDb(req, async (pool, db) => {
    await pool.query(`DROP VIEW IF EXISTS ${quoteId(name)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'DROP_VIEW', targetDb: db, targetTable: name, details: "View o'chirildi" });
    res.json({ message: "View o'chirildi" });
  });
}));

router.get('/tables/:table/indexes', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, 'Jadval nomi');
  await withDb(req, async (pool) => {
    const [rows] = await pool.query(`SHOW INDEX FROM ${quoteId(table)}`);
    const grouped = new Map();
    for (const row of rows) {
      const key = row.Key_name;
      if (!grouped.has(key)) {
        grouped.set(key, {
          name: key,
          unique: Number(row.Non_unique) === 0,
          columns: [],
          method: row.Index_type || 'BTREE',
        });
      }
      const entry = grouped.get(key);
      if (row.Column_name) entry.columns.push({ name: row.Column_name, seq: Number(row.Seq_in_index || 0) });
    }
    res.json([...grouped.values()].map(idx => ({ ...idx, columns: idx.columns.sort((a, b) => a.seq - b.seq).map(c => c.name) })));
  });
}));

router.post('/tables/:table/indexes', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, 'Jadval nomi');
  const name = assertIdentifier(req.body?.name, 'Indeks nomi');
  const columns = Array.isArray(req.body?.columns) ? req.body.columns : [];
  if (!columns.length) return res.status(400).json({ message: 'Kamida bitta ustun tanlang' });
  const cols = columns.map(c => quoteId(assertIdentifier(c, 'Ustun nomi'))).join(', ');
  const unique = !!req.body?.unique;
  const sql = `CREATE ${unique ? 'UNIQUE ' : ''}INDEX ${quoteId(name)} ON ${quoteId(table)} (${cols})`;
  await withDb(req, async (pool, db) => {
    await pool.query(sql);
    addLog({ user: req.user?.username || 'admin', actionType: 'CREATE_INDEX', targetDb: db, targetTable: table, details: `${unique ? 'UNIQUE ' : ''}indeks: ${name}` });
    res.json({ message: 'Indeks yaratildi', sql });
  });
}));

router.delete('/tables/:table/indexes/:name', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, 'Jadval nomi');
  const name = assertIdentifier(req.params.name, 'Indeks nomi');
  await withDb(req, async (pool, db) => {
    await pool.query(`DROP INDEX ${quoteId(name)} ON ${quoteId(table)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'DROP_INDEX', targetDb: db, targetTable: table, details: `Indeks o'chirildi: ${name}` });
    res.json({ message: "Indeks o'chirildi" });
  });
}));

router.post('/sql/execute', asyncHandler(async (req, res) => {
  const sql = String(req.body?.sql || '').trim();
  if (!sql) return res.status(400).json({ message: 'SQL so\'rovi bo\'sh' });
  if (/(^\s*|\s)(DROP|TRUNCATE)\s+DATABASE\b/i.test(sql)) return res.status(400).json({ message: 'Butun bazani o\'chirish ushbu konsolda taqiqlangan' });
  await withDb(req, async (pool, db) => {
    const started = Date.now();
    let limitedSql = sql.replace(/;\s*$/, '');
    if (/^SELECT\b/i.test(limitedSql) && !/\bLIMIT\b/i.test(limitedSql)) limitedSql += ` LIMIT ${MAX_ROWS}`;
    const [result, fields] = await pool.query(limitedSql);
    const elapsedMs = Date.now() - started;
    addLog({ user: req.user?.username || 'admin', actionType: 'RUN_SQL', targetDb: db, targetTable: '-', details: `SQL konsolda so'rov bajarildi (${elapsedMs} ms)` });
    const isSelect = Array.isArray(result);
    const rows = isSelect ? result.slice(0, MAX_ROWS) : [];
    res.json({
      kind: isSelect ? 'rows' : 'result',
      rows,
      columns: isSelect && fields ? fields.map(f => f.name) : [],
      affectedRows: isSelect ? 0 : Number(result?.affectedRows || 0),
      insertId: isSelect ? null : (result?.insertId || null),
      elapsedMs,
      truncated: isSelect && result.length > MAX_ROWS,
      message: isSelect ? `${rows.length} ta qator qaytarildi` : `Bajarildi. TASIRLAGAN QATORLAR: ${Number(result?.affectedRows || 0)}`,
      sql: limitedSql,
    });
  });
}));

router.get('/tables/:table/export', asyncHandler(async (req, res) => {
  const table = assertIdentifier(req.params.table, 'Jadval nomi');
  const format = String(req.query.format || 'sql').toLowerCase() === 'csv' ? 'csv' : 'sql';
  await withDb(req, async (pool) => {
    const [rows] = await pool.query(`SELECT * FROM ${quoteId(table)}`);
    const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(table)}`);
    const fields = cols.map(c => c.Field);
    if (format === 'csv') {
      const lines = [fields.map(csvCell).join(',')];
      for (const row of rows) lines.push(fields.map(f => csvCell(row[f])).join(','));
      download(res, `${table}.csv`, 'text/csv; charset=utf-8', '\uFEFF' + lines.join('\r\n'));
      return;
    }
    const [createRows] = await pool.query(`SHOW CREATE TABLE ${quoteId(table)}`);
    const warnings = [];
    const createSql = cleanDumpStatement(String(Object.values(createRows[0] || {})[1] || '').replace(/;$/, ''), warnings);
    const lines = [
      `-- MySQL Studio eksporti: ${table}`,
      ...(warnings.length ? warnings.map(w => `-- OGOHLANTIRISH: ${w.replace(/\n/g, ' ')}`) : []),
      `DROP TABLE IF EXISTS ${quoteId(table)};`,
      `${createSql};`,
    ];
    for (const row of rows) {
      const values = fields.map(f => quoteValue(row[f])).join(', ');
      lines.push(`INSERT INTO ${quoteId(table)} (${fields.map(f => quoteId(f)).join(', ')}) VALUES (${values});`);
    }
    download(res, `${table}.sql`, 'application/sql; charset=utf-8', lines.join('\n'));
  });
}));

router.get('/export/sql', asyncHandler(async (req, res) => {
  await withDb(req, async (pool, db) => {
    const tables = await listTables(pool);
    const views = pickViews((await pool.query('SHOW FULL TABLES'))[0]);
    const warnings = [];
    const lines = [
      `-- MySQL Studio to'liq baza eksporti: ${db}`,
      `-- Yaratilgan sana: ${new Date().toISOString()}`,
      'SET NAMES utf8mb4;',
      'SET FOREIGN_KEY_CHECKS = 0;',
      '',
    ];
    for (const table of tables) {
      try {
        const [createRows] = await pool.query(`SHOW CREATE TABLE ${quoteId(table)}`);
        const createSql = Object.values(createRows[0] || {})[1];
        const cleaned = cleanDumpStatement(String(createSql || '').replace(/;$/, ''), warnings);
        lines.push(`DROP TABLE IF EXISTS ${quoteId(table)};`, `${cleaned};`, '');
        const [rows] = await pool.query(`SELECT * FROM ${quoteId(table)}`);
        if (rows.length) {
          const [cols] = await pool.query(`SHOW COLUMNS FROM ${quoteId(table)}`);
          const fields = cols.map(c => c.Field);
          lines.push(`INSERT INTO ${quoteId(table)} (${fields.map(f => quoteId(f)).join(', ')}) VALUES`);
          const valueRows = rows.map(row => `  (${fields.map(f => quoteValue(row[f])).join(', ')})`);
          lines.push(valueRows.join(',\n') + ';', '');
        }
      } catch (err) {
        warnings.push(`${table}: eksport qilinmadi (${err.code || err.message})`);
      }
    }
    for (const view of views) {
      try {
        const [rows] = await pool.query(
          `SELECT VIEW_DEFINITION as definition FROM information_schema.views WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
          [db, view]
        );
        const definition = cleanDumpStatement(String(rows[0]?.definition || '').replace(/;\s*$/, ''), warnings);
        if (definition) lines.push(`DROP VIEW IF EXISTS ${quoteId(view)};`, `CREATE VIEW ${quoteId(view)} AS ${definition};`, '');
      } catch (err) {
        warnings.push(`${view} view eksporti o'tkazib yuborildi (${err.code || err.message})`);
      }
    }
    lines.push('SET FOREIGN_KEY_CHECKS = 1;');
    if (warnings.length) lines.unshift(...warnings.map(w => `-- OGOHLANTIRISH: ${w.replace(/\n/g, ' ')}`));
    addLog({ user: req.user?.username || 'admin', actionType: 'EXPORT_SQL', targetDb: db, targetTable: '-', details: `${tables.length} jadval, ${views.length} view eksport qilindi` });
    download(res, `${db}_dump.sql`, 'application/sql; charset=utf-8', lines.join('\n'));
  });
}));

router.post('/import/sql', asyncHandler(async (req, res) => {
  const sql = String(req.body?.sql || '').trim();
  const mode = req.body?.mode === 'replace' ? 'replace' : 'continue';
  if (!sql) return res.status(400).json({ message: 'SQL fayl tarkibi bo\'sh' });
  await withDb(req, async (pool, db) => {
    const warnings = [];
    const statements = splitStatements(sql)
      .map(s => cleanDumpStatement(s, warnings))
      .filter(Boolean);
    if (!statements.length) return res.status(400).json({ message: 'Bajarish uchun SQL so\'rov topilmadi' });
    if (mode === 'replace') {
      for (const table of await listTables(pool)) {
        await pool.query(`DROP TABLE IF EXISTS ${quoteId(table)}`);
      }
      for (const view of pickViews((await pool.query('SHOW FULL TABLES'))[0])) {
        await pool.query(`DROP VIEW IF EXISTS ${quoteId(view)}`);
      }
      warnings.push('Mavjud jadvallar va view\'lar o\'chirilib, qayta yaratildi.');
    }
    let executed = 0;
    const errors = [];
    for (const statement of statements) {
      try {
        await pool.query(statement);
        executed += 1;
      } catch (err) {
        errors.push({ sql: statement.slice(0, 200), message: err.sqlMessage || err.message });
        if (/^CREATE (TABLE|VIEW)\b/i.test(statement)) break;
      }
    }
    addLog({ user: req.user?.username || 'admin', actionType: 'IMPORT_SQL', targetDb: db, targetTable: '-', details: `${executed}/${statements.length} so'rov bajarildi (${mode})` });
    res.json({
      message: `Import tugallandi: ${executed}/${statements.length} so'rov bajarildi`,
      executed,
      total: statements.length,
      errors,
      warnings: [...new Set(warnings)],
    });
  });
}));

module.exports = router;
