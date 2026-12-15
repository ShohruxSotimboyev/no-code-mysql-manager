const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const ADMINS_PATH = path.join(__dirname, '..', '..', 'data', 'admins.json');

function ensureAdminsFile() {
  const dir = path.dirname(ADMINS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(ADMINS_PATH)) {
    const seedUser = process.env.ADMIN_USER || 'admin';
    const seedPass = process.env.ADMIN_PASS || 'admin123';
    const hash = bcrypt.hashSync(seedPass, 10);
    const seed = [
      {
        id: 'admin-default',
        fullName: 'Tizim administratori',
        username: seedUser,
        passwordHash: hash,
        role: 'superadmin',
        createdAt: new Date().toISOString(),
        isPrimary: true,
      },
    ];
    fs.writeFileSync(ADMINS_PATH, JSON.stringify(seed, null, 2), 'utf8');
  }
}

function readAdmins() {
  ensureAdminsFile();
  try {
    const data = JSON.parse(fs.readFileSync(ADMINS_PATH, 'utf8') || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeAdmins(admins) {
  ensureAdminsFile();
  fs.writeFileSync(ADMINS_PATH, JSON.stringify(admins, null, 2), 'utf8');
}

function sanitizeAdmin(a) {
  const { passwordHash, ...rest } = a;
  return rest;
}

function findByUsername(username) {
  return readAdmins().find(a => a.username.toLowerCase() === String(username || '').toLowerCase());
}

function verifyPassword(admin, password) {
  if (!admin) return false;
  if (admin.passwordHash) return bcrypt.compareSync(String(password || ''), admin.passwordHash);
  return false;
}

function createAdmin({ fullName, username, password, role }) {
  const admins = readAdmins();
  if (admins.find(a => a.username.toLowerCase() === String(username).toLowerCase())) {
    const err = new Error('Bu login allaqachon mavjud');
    err.status = 400;
    throw err;
  }
  const admin = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    fullName: String(fullName || '').trim() || username,
    username: String(username).trim(),
    passwordHash: bcrypt.hashSync(String(password), 10),
    role: role === 'operator' ? 'operator' : 'superadmin',
    createdAt: new Date().toISOString(),
    isPrimary: false,
  };
  admins.push(admin);
  writeAdmins(admins);
  return sanitizeAdmin(admin);
}

function deleteAdmin(id) {
  const admins = readAdmins();
  const target = admins.find(a => a.id === id);
  if (!target) { const e = new Error('Admin topilmadi'); e.status = 404; throw e; }
  if (target.isPrimary) { const e = new Error("Asosiy adminni o'chirib bo'lmaydi"); e.status = 400; throw e; }
  const next = admins.filter(a => a.id !== id);
  writeAdmins(next);
  return sanitizeAdmin(target);
}

function changePassword(id, oldPassword, newPassword) {
  const admins = readAdmins();
  const idx = admins.findIndex(a => a.id === id);
  if (idx === -1) { const e = new Error('Admin topilmadi'); e.status = 404; throw e; }
  if (!verifyPassword(admins[idx], oldPassword)) { const e = new Error("Eski parol noto'g'ri"); e.status = 400; throw e; }
  admins[idx].passwordHash = bcrypt.hashSync(String(newPassword), 10);
  writeAdmins(admins);
  return sanitizeAdmin(admins[idx]);
}

module.exports = { readAdmins, sanitizeAdmin, findByUsername, verifyPassword, createAdmin, deleteAdmin, changePassword, ensureAdminsFile };
