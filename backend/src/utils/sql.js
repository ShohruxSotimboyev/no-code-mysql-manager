const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

function assertIdentifier(name, label = 'Nomi') {
  if (typeof name !== 'string' || !IDENT_RE.test(name)) {
    const err = new Error(`${label} noto'g'ri. Faqat harf, raqam va pastki chiziq ruxsat etiladi (raqam bilan boshlanmaydi).`);
    err.status = 400;
    throw err;
  }
  return name;
}

function quoteId(name) {
  return '`' + name.replace(/`/g, '``') + '`';
}

function validateType(type) {
  const allowed = ['INT','VARCHAR','TEXT','DECIMAL','DATE','DATETIME','BOOLEAN'];
  const t = String(type || '').toUpperCase();
  if (!allowed.includes(t)) {
    const err = new Error("Ma'lumot turi noto'g'ri");
    err.status = 400;
    throw err;
  }
  return t;
}

function buildColumnDef(col) {
  const name = assertIdentifier(col.name, "Ustun nomi");
  const type = validateType(col.type);
  let def = quoteId(name) + ' ' + type;
  if (type === 'VARCHAR') {
    const len = Number(col.length || 255);
    if (!Number.isFinite(len) || len <= 0 || len > 65535) throw Object.assign(new Error('VARCHAR uzunligi noto\'g\'ri'), {status:400});
    def += `(${Math.floor(len)})`;
  } else if (type === 'DECIMAL') {
    const p = Math.floor(Number(col.precision || 10));
    const s = Math.floor(Number(col.scale || 2));
    if (p <= 0 || p > 65 || s < 0 || s > 30 || s > p) throw Object.assign(new Error('DECIMAL parametrlari noto\'g\'ri'), {status:400});
    def += `(${p},${s})`;
  } else if (type === 'INT' && col.length) {
    const len = Math.floor(Number(col.length));
    if (len > 0 && len <= 255) def += `(${len})`;
  }
  if (col.unsigned && type === 'INT') def += ' UNSIGNED';
  if (col.notNull) def += ' NOT NULL';
  if (col.autoIncrement && type === 'INT') def += ' AUTO_INCREMENT';
  if (col.unique && !col.primaryKey) def += ' UNIQUE';
  if (col.defaultValue !== undefined && col.defaultValue !== '' && col.defaultValue !== null) {
    if (type === 'BOOLEAN' || type === 'INT' || type === 'DECIMAL') {
      const num = Number(col.defaultValue);
      if (!Number.isFinite(num)) throw Object.assign(new Error('Standart qiymat noto\'g\'ri'), {status:400});
      def += ` DEFAULT ${num}`;
    } else if (String(col.defaultValue).toUpperCase() === 'CURRENT_TIMESTAMP' && (type === 'DATETIME' || type === 'DATE')) {
      def += ' DEFAULT CURRENT_TIMESTAMP';
    } else {
      def += ` DEFAULT ${JSON.stringify(String(col.defaultValue))}`;
    }
  }
  return { def, name, type, primaryKey: !!col.primaryKey };
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { IDENT_RE, assertIdentifier, quoteId, validateType, buildColumnDef, asyncHandler };
