const express = require('express');
const { getDbPool, getPool } = require('../db');
const { asyncHandler, assertIdentifier, quoteId } = require('../utils/sql');
const { addLog } = require('../utils/activityLog');
const { pickBaseTables } = require('../utils/dump');

const router = express.Router({ mergeParams: true });

const OPS = { '=': '=', '!=': '!=', '>': '>', '<': '<', '>=': '>=', '<=': '<=', 'LIKE': 'LIKE', 'IN': 'IN', 'NOT IN': 'NOT IN' };
const AGG = new Set(['COUNT','SUM','AVG','MAX','MIN']);

async function withDb(req, res, fn) {
  const db = assertIdentifier(req.params.db, "Baza nomi");
  const pool = await getDbPool(db);
  try { return await fn(pool, db); } finally { await pool.end(); }
}

function colRef(col, fallbackTable) {
  const s = String(col || '').trim();
  if (s.includes('.')) {
    const [t, c] = s.split('.');
    assertIdentifier(t,'Jadval'); assertIdentifier(c,'Ustun');
    return `${quoteId(t)}.${quoteId(c)}`;
  }
  assertIdentifier(s,'Ustun');
  return fallbackTable ? `${quoteId(fallbackTable)}.${quoteId(s)}` : quoteId(s);
}

function buildAggExpr(expr) {
  if (!expr || typeof expr === 'string') return colRef(expr);
  const fn = String(expr.fn || '').toUpperCase();
  if (!AGG.has(fn)) throw Object.assign(new Error("Agregat funksiya noto'g'ri"), {status:400});
  if (expr.column === '*' || !expr.column) return `${fn}(*)`;
  return `${fn}(${colRef(expr.column)})`;
}

function buildWhere(filters, params) {
  const parts = [];
  for (const f of (filters || [])) {
    if (!f || !f.column) continue;
    const op = String(f.op || '=').toUpperCase();
    const colSql = colRef(f.column);
    if (op === 'IS NULL' || op === 'IS NOT NULL') { parts.push(`${colSql} ${op}`); continue; }
    if (op === 'IN' || op === 'NOT IN') {
      if (f.subquery && f.subquery.table && f.subquery.column) {
        const st = assertIdentifier(f.subquery.table, 'Subquery jadval');
        const sc = assertIdentifier(f.subquery.column, 'Subquery ustun');
        let sub = `SELECT ${quoteId(sc)} FROM ${quoteId(st)}`;
        const subWhere = [];
        for (const sf of (f.subquery.filters || [])) {
          if (!sf.column) continue;
          const sop = OPS[String(sf.op||'=').toUpperCase()] || '=';
          assertIdentifier(sf.column,'Ustun');
          if (String(sf.op||'').toUpperCase() === 'IS NULL' || String(sf.op||'').toUpperCase() === 'IS NOT NULL') {
            subWhere.push(`${quoteId(sf.column)} ${String(sf.op).toUpperCase()}`);
          } else {
            subWhere.push(`${quoteId(sf.column)} ${sop} ?`);
            params.push(sf.value ?? '');
          }
        }
        if (subWhere.length) sub += ` WHERE ${subWhere.join(' AND ')}`;
        parts.push(`${colSql} ${op} (${sub})`);
        continue;
      }
      const list = String(f.value ?? '').split(',').map(s => s.trim()).filter(Boolean);
      if (!list.length) continue;
      parts.push(`${colSql} ${op} (${list.map(()=>'?').join(', ')})`);
      params.push(...list);
      continue;
    }
    if (op === 'BETWEEN') {
      parts.push(`${colSql} BETWEEN ? AND ?`);
      params.push(f.value ?? '', f.value2 ?? '');
      continue;
    }
    const sqlOp = OPS[op];
    if (!sqlOp) throw Object.assign(new Error("Operator noto'g'ri"), {status:400});
    if (f.subquery && f.subquery.table && f.subquery.column) {
      const st = assertIdentifier(f.subquery.table, 'Subquery jadval');
      const sfn = String(f.subquery.fn || '').toUpperCase();
      const sc = f.subquery.column === '*' ? '*' : quoteId(assertIdentifier(f.subquery.column, 'Subquery ustun'));
      const agg = AGG.has(sfn) ? `${sfn}(${sc})` : sc;
      let sub = `SELECT ${agg} FROM ${quoteId(st)}`;
      const subWhere = [];
      for (const sf of (f.subquery.filters || [])) {
        if (!sf.column) continue;
        const sop = OPS[String(sf.op||'=').toUpperCase()] || '=';
        assertIdentifier(sf.column,'Ustun');
        subWhere.push(`${quoteId(sf.column)} ${sop} ?`);
        params.push(sf.value ?? '');
      }
      if (subWhere.length) sub += ` WHERE ${subWhere.join(' AND ')}`;
      parts.push(`${colSql} ${sqlOp} (${sub})`);
      continue;
    }
    parts.push(`${colSql} ${sqlOp} ?`);
    params.push(f.value ?? '');
  }
  return parts;
}

router.get('/schema', asyncHandler(async (req, res) => {
  await withDb(req, res, async (pool, db) => {
    const [tableRows] = await pool.query('SHOW FULL TABLES');
    const names = pickBaseTables(tableRows);
    const schema = {};
    for (const t of names) {
      try {
        const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(t)}`);
        schema[t] = cols.map(c => ({ name: c.Field, type: c.Type, key: c.Key, nullable: c.Null === 'YES', extra: c.Extra }));
      } catch {
        schema[t] = [];
      }
    }
    res.json({ tables: names, schema });
  });
}));

router.get('/routines', asyncHandler(async (req, res) => {
  await withDb(req, res, async (pool, db) => {
    const [funcs] = await pool.query(
      `SELECT ROUTINE_NAME as name, ROUTINE_TYPE as type, DTD_IDENTIFIER as returnType, ROUTINE_DEFINITION as definition, CREATED as created
       FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = ? ORDER BY ROUTINE_TYPE, ROUTINE_NAME`, [db]
    );
    const result = [];
    for (const fn of funcs) {
      const [params] = await pool.query(
        `SELECT PARAMETER_NAME as name, DATA_TYPE as dataType, PARAMETER_MODE as mode, ORDINAL_POSITION as pos
         FROM information_schema.PARAMETERS WHERE SPECIFIC_SCHEMA = ? AND SPECIFIC_NAME = ? AND PARAMETER_NAME IS NOT NULL ORDER BY ORDINAL_POSITION`,
        [db, fn.name]
      );
      result.push({ ...fn, params });
    }
    res.json(result);
  });
}));

router.post('/routines/create-function', asyncHandler(async (req, res) => {
  const body = req.body || {};
  const fnName = assertIdentifier(body.name, 'Funksiya nomi');
  const returnType = String(body.returnType || 'VARCHAR').toUpperCase();
  const allowedRet = ['INT','DECIMAL','VARCHAR','TEXT','BOOLEAN','DATE','DATETIME'];
  if (!allowedRet.includes(returnType)) throw Object.assign(new Error("Qaytish turi noto'g'ri"), {status:400});
  const params = Array.isArray(body.params) ? body.params : [];
  const paramSql = params.map(p => {
    const pn = assertIdentifier(p.name, 'Parametr nomi');
    const pt = String(p.type || 'INT').toUpperCase();
    if (!allowedRet.includes(pt)) throw Object.assign(new Error("Parametr turi noto'g'ri"), {status:400});
    const len = pt === 'VARCHAR' ? `(${Math.max(1, Math.min(255, Number(p.length||100)))})` : (pt === 'DECIMAL' ? '(10,2)' : '');
    return `${quoteId(pn)} ${pt}${len}`;
  }).join(', ');

  const conditions = Array.isArray(body.conditions) ? body.conditions : [];
  const defaultResult = body.defaultResult ?? '';
  const retIsNum = ['INT','DECIMAL','BOOLEAN'].includes(returnType);
  const lit = (v) => retIsNum ? (Number(v) || 0) : `'${String(v ?? '').replace(/'/g, "''")}'`;
  let bodySql = '';
  if (conditions.length === 0) {
    bodySql = `RETURN ${lit(defaultResult)};`;
  } else {
    let sql = 'RETURN CASE';
    for (const c of conditions) {
      const p = assertIdentifier(c.param || params[0]?.name || 'p', 'Parametr');
      const op = ['=','!=','>','<','>=','<='].includes(String(c.op)) ? c.op : '=';
      const val = Number(c.value);
      const cmpVal = Number.isFinite(val) && String(c.value).trim() !== '' ? val : `'${String(c.value ?? '').replace(/'/g, "''")}'`;
      sql += ` WHEN ${quoteId(p)} ${op} ${cmpVal} THEN ${lit(c.result)}`;
    }
    sql += ` ELSE ${lit(defaultResult)} END;`;
    bodySql = sql;
  }

  const retLen = returnType === 'VARCHAR' ? '(255)' : (returnType === 'DECIMAL' ? '(10,2)' : '');
  const createSql = `CREATE FUNCTION ${quoteId(fnName)} (${paramSql}) RETURNS ${returnType}${retLen} DETERMINISTIC ${bodySql}`;

  await withDb(req, res, async (pool, db) => {
    await pool.query(createSql);
    addLog({ user: req.user?.username || 'admin', actionType: 'CREATE_FUNCTION', targetDb: db, targetTable: '-', details: `Funksiya yaratildi: ${fnName}` });
    res.json({ message: 'Funksiya yaratildi', sql: createSql });
  });
}));

router.post('/routines/drop', asyncHandler(async (req, res) => {
  const { name, type } = req.body || {};
  const fnName = assertIdentifier(name, 'Funksiya nomi');
  const kind = String(type || 'FUNCTION').toUpperCase() === 'PROCEDURE' ? 'PROCEDURE' : 'FUNCTION';
  await withDb(req, res, async (pool, db) => {
    await pool.query(`DROP ${kind} IF EXISTS ${quoteId(fnName)}`);
    addLog({ user: req.user?.username || 'admin', actionType: 'DROP_FUNCTION', targetDb: db, targetTable: '-', details: `${kind} o'chirildi: ${fnName}` });
    res.json({ message: `${kind === 'FUNCTION' ? 'Funksiya' : 'Protsedura'} o'chirildi` });
  });
}));

router.post('/routines/test', asyncHandler(async (req, res) => {
  const { name, args } = req.body || {};
  const fnName = assertIdentifier(name, 'Funksiya nomi');
  const safeArgs = Array.isArray(args) ? args : [];
  await withDb(req, res, async (pool, db) => {
    const placeholders = safeArgs.map(() => '?').join(', ');
    const sql = `SELECT ${quoteId(fnName)}(${placeholders}) AS natija`;
    const [rows] = await pool.query(sql, safeArgs);
    addLog({ user: req.user?.username || 'admin', actionType: 'TEST_FUNCTION', targetDb: db, targetTable: '-', details: `Funksiya sinovdan o'tkazildi: ${fnName}` });
    res.json({ result: rows[0]?.natija, rows, sql });
  });
}));

router.get('/erd', asyncHandler(async (req, res) => {
  await withDb(req, res, async (pool, db) => {
    const [tableRows] = await pool.query('SHOW FULL TABLES');
    const names = pickBaseTables(tableRows);
    const tableData = [];
    for (const t of names) {
      try {
        const [cols] = await pool.query(`SHOW FULL COLUMNS FROM ${quoteId(t)}`);
        tableData.push({ name: t, columns: cols.map(c => ({ name: c.Field, type: c.Type, key: c.Key, nullable: c.Null === 'YES', extra: c.Extra })) });
      } catch {
        tableData.push({ name: t, columns: [] });
      }
    }
    const [rels] = await pool.query(
      `SELECT TABLE_NAME as tableName, COLUMN_NAME as columnName, REFERENCED_TABLE_NAME as refTable, REFERENCED_COLUMN_NAME as refColumn
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`, [db]
    );
    const heuristics = [];
    const tableSet = new Set(names);
    for (const t of tableData) {
      for (const c of t.columns) {
        if (!c.name.endsWith('_id')) continue;
        if (rels.find(r => r.tableName === t.name && r.columnName === c.name)) continue;
        const base = c.name.replace(/_id$/, '');
        const candidates = names.filter(n => n !== t.name && (n === base || n === base + 's' || n === base + 'lar' || n + 's' === base || n + 'lar' === base || base.startsWith(n) || n.startsWith(base)));
        for (const cand of candidates) {
          const refTable = tableData.find(x => x.name === cand);
          if (!refTable) continue;
          const refCol = refTable.columns.find(rc => rc.name === c.name) || refTable.columns.find(rc => rc.key === 'PRI') || refTable.columns.find(rc => rc.name === 'id');
          if (refCol) { heuristics.push({ tableName: t.name, columnName: c.name, refTable: cand, refColumn: refCol.name, heuristic: true }); break; }
        }
      }
    }
    res.json({ tables: tableData, relations: [...rels.map(r => ({...r, heuristic:false})), ...heuristics] });
  });
}));

router.post('/run', asyncHandler(async (req, res) => {
  const body = req.body || {};
  const table = assertIdentifier(body.table, "Jadval nomi");
  const columns = Array.isArray(body.columns) && body.columns.length ? body.columns : ['*'];
  const filters = Array.isArray(body.filters) ? body.filters : [];
  const joins = Array.isArray(body.joins) ? body.joins : [];
  const orderBy = body.orderBy || null;
  const orderDir = String(body.orderDir || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  const groupBy = body.groupBy || null;
  const having = Array.isArray(body.having) ? body.having : [];
  const limit = Math.min(500, Math.max(1, parseInt(body.limit || 50, 10)));

  await withDb(req, res, async (pool, db) => {
    const params = [];
    const selectParts = columns.map(c => {
      if (c === '*') return '*';
      if (typeof c === 'object' && c.fn && String(c.fn).toUpperCase() === 'FUNC') {
        const fnName = assertIdentifier(c.funcName, 'Funksiya');
        const args = (c.args || []).map(a => {
          if (a && a.type === 'column') return colRef(a.value);
          return 'NULL';
        });
        const alias = c.alias ? ` AS ${quoteId(assertIdentifier(c.alias,'Alias'))}` : '';
        return `${quoteId(fnName)}(${args.join(', ')})${alias}`;
      }
      if (typeof c === 'object' && c.fn) {
        const expr = buildAggExpr(c);
        const alias = c.alias ? ` AS ${quoteId(assertIdentifier(c.alias,'Alias'))}` : '';
        return expr + alias;
      }
      if (typeof c === 'object' && c.column) {
        const expr = colRef(c.column);
        const alias = c.alias ? ` AS ${quoteId(assertIdentifier(c.alias,'Alias'))}` : '';
        return expr + alias;
      }
      if (String(c).includes('.')) return colRef(c);
      assertIdentifier(String(c), 'Ustun');
      return quoteId(String(c));
    });

    let sql = `SELECT ${selectParts.join(', ')} FROM ${quoteId(table)}`;

    for (const j of joins) {
      const type = String(j.type || 'INNER').toUpperCase();
      const joinType = ['INNER', 'LEFT', 'RIGHT'].includes(type) ? type : 'INNER';
      const jt = assertIdentifier(j.table, 'Join jadval');
      if (!j.left || !j.right) continue;
      sql += ` ${joinType} JOIN ${quoteId(jt)} ON ${colRef(j.left)} = ${colRef(j.right)}`;
    }

    const whereParts = buildWhere(filters, params);
    if (whereParts.length) sql += ` WHERE ${whereParts.join(' AND ')}`;

    if (groupBy) {
      const g = Array.isArray(groupBy) ? groupBy : [groupBy];
      const gParts = g.filter(Boolean).map(x => colRef(x));
      if (gParts.length) sql += ` GROUP BY ${gParts.join(', ')}`;
    }

    if (having.length) {
      const hParts = [];
      for (const h of having) {
        if (!h || !h.fn || !h.column) continue;
        const expr = buildAggExpr({ fn: h.fn, column: h.column });
        const op = OPS[String(h.op || '>').toUpperCase()] || '>';
        hParts.push(`${expr} ${op} ?`);
        params.push(h.value ?? 0);
      }
      if (hParts.length) sql += ` HAVING ${hParts.join(' AND ')}`;
    }

    if (orderBy) {
      if (typeof orderBy === 'object' && orderBy.fn) sql += ` ORDER BY ${buildAggExpr(orderBy)} ${orderDir}`;
      else sql += ` ORDER BY ${colRef(orderBy)} ${orderDir}`;
    }
    sql += ` LIMIT ${limit}`;

    const [rows] = await pool.query(sql, params);
    addLog({ user: req.user?.username || 'admin', actionType: 'RUN_QUERY', targetDb: db, targetTable: table, details: `Visual so'rov bajarildi (${rows.length} qator)` });
    res.json({ rows, sql, params, count: rows.length });
  });
}));

module.exports = router;
