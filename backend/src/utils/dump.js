const { IDENT_RE } = require('./sql');

function firstColumnValue(row) {
  if (!row) return '';
  return row[Object.keys(row)[0]];
}

function isViewRow(row) {
  const values = Object.values(row || {}).map(v => String(v || '').toLowerCase());
  return values.includes('view');
}

function pickBaseTables(rows) {
  return rows
    .filter(row => !isViewRow(row))
    .map(firstColumnValue)
    .filter(name => name && IDENT_RE.test(String(name)));
}

function pickViews(rows) {
  return rows
    .filter(row => isViewRow(row))
    .map(firstColumnValue)
    .filter(name => name && IDENT_RE.test(String(name)));
}

function quoteValue(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (value instanceof Date) return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = Buffer.isBuffer(value) ? value.toString('base64') : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function splitStatements(sql) {
  const statements = [];
  let current = '';
  let quote = null;
  let backtick = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (lineComment) {
      current += ch;
      if (ch === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      current += ch;
      if (ch === '*' && next === '/') { current += next; i += 1; blockComment = false; }
      continue;
    }
    if (quote) {
      current += ch;
      if (ch === '\\') { current += next || ''; i += 1; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (backtick) {
      current += ch;
      if (ch === '`') backtick = false;
      continue;
    }
    if (ch === '-' && next === '-' && sql[i + 2] === ' ') { lineComment = true; current += ch; continue; }
    if (ch === '#') { lineComment = true; current += ch; continue; }
    if (ch === '/' && next === '*') { blockComment = true; current += ch; continue; }
    if (ch === '\'') { quote = ch; current += ch; continue; }
    if (ch === '"') { quote = ch; current += ch; continue; }
    if (ch === '`') { backtick = true; current += ch; continue; }
    if (ch === ';') {
      if (current.trim()) statements.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

function cleanDumpStatement(statement, warnings) {
  let cleaned = statement.trim().replace(/^\s*(?:--[^\n]*\n\s*|#[^\n]*\n\s*)*/, '');
  if (!cleaned) return '';
  const before = cleaned;
  cleaned = cleaned.replace(/\/\*![^\n]*\*\//g, '');
  cleaned = cleaned.replace(/\bDEFINER\s*=\s*`[^`]*`@`[^`]*`\s*/gi, '');
  cleaned = cleaned.replace(/\bDEFINER\s*=\s*(?:CURRENT_USER\s*\(\s*\)|[^\s]+)\s*/gi, '');
  cleaned = cleaned.replace(/\bSQL SECURITY\s+(?:DEFINER|INVOKER)\s*/gi, '');
  cleaned = cleaned.replace(/\bAUTO_INCREMENT\s*=\s*\d+/gi, '');
  cleaned = cleaned.replace(/\bAUTO_INCREMENT\s*=\d+/gi, '');
  cleaned = cleaned.replace(/\s+ENGINE\s*=/gi, ' ENGINE=');
  if (cleaned !== before) warnings.push('DEFINER / AUTO_INCREMENT kabi cloud uchun ziddiyatli qatorlar olib tashlandi.');
  return cleaned.trim();
}

function isLikelySelect(statement) {
  return /^(SELECT|WITH|SHOW|DESCRIBE|DESC|EXPLAIN)\b/i.test(statement.trim().replace(/^\(/, ''));
}

module.exports = {
  firstColumnValue,
  pickBaseTables,
  pickViews,
  quoteValue,
  csvCell,
  escapeHtml,
  splitStatements,
  cleanDumpStatement,
  isLikelySelect,
};
