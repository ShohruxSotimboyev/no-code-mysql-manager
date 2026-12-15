const express = require('express');
const jwt = require('jsonwebtoken');
const { asyncHandler } = require('../utils/sql');
const { addLog } = require('../utils/activityLog');
const { ensureAdminsFile, findByUsername, verifyPassword, readAdmins, sanitizeAdmin, createAdmin, deleteAdmin, changePassword } = require('../utils/admins');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
ensureAdminsFile();

function sign(admin) {
  return jwt.sign(
    { id: admin.id, username: admin.username, role: admin.role, fullName: admin.fullName },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '8h' }
  );
}

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  // First check admins store
  let admin = findByUsername(username);
  if (admin && verifyPassword(admin, password)) {
    const token = sign(admin);
    addLog({ user: admin.username, actionType: 'LOGIN', targetDb: '-', targetTable: '-', details: 'Tizimga kirildi' });
    return res.json({ token, user: { id: admin.id, username: admin.username, role: admin.role, fullName: admin.fullName } });
  }
  // fallback to env admin
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASS || 'admin123';
  if (username === adminUser && password === adminPass) {
    // ensure exists in store; if not, create-like response
    const envAdmin = findByUsername(adminUser) || { id: 'admin-default', username: adminUser, role: 'superadmin', fullName: 'Tizim administratori' };
    const token = sign(envAdmin);
    addLog({ user: adminUser, actionType: 'LOGIN', targetDb: '-', targetTable: '-', details: 'Tizimga kirildi (.env fallback)' });
    return res.json({ token, user: { id: envAdmin.id, username: envAdmin.username, role: envAdmin.role, fullName: envAdmin.fullName } });
  }
  return res.status(401).json({ message: "Login yoki parol noto'g'ri" });
}));

router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const admin = findByUsername(req.user.username);
  if (admin) return res.json({ user: sanitizeAdmin(admin) });
  // fallback
  res.json({ user: { id: req.user.id || 'admin-default', username: req.user.username, role: req.user.role || 'superadmin', fullName: req.user.fullName || 'Tizim administratori' } });
}));

router.get('/admins', authMiddleware, asyncHandler(async (req, res) => {
  const admins = readAdmins().map(sanitizeAdmin);
  res.json(admins);
}));

router.post('/admins', authMiddleware, asyncHandler(async (req, res) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ message: "Bu amal faqat Super Admin uchun ruxsat etilgan" });
  const { fullName, username, password, role } = req.body || {};
  if (!username || !password) return res.status(400).json({ message: "Login va parol majburiy" });
  if (String(password).length < 4) return res.status(400).json({ message: "Parol kamida 4 ta belgidan iborat bo'lishi kerak" });
  const created = createAdmin({ fullName, username, password, role });
  addLog({ user: req.user.username, actionType: 'CREATE_ADMIN', targetDb: '-', targetTable: '-', details: `Yangi admin qo'shildi: ${username} (${role === 'operator' ? 'Operator' : 'Super Admin'})` });
  res.json({ message: "Yangi admin qo'shildi", admin: created });
}));

router.delete('/admins/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ message: "Bu amal faqat Super Admin uchun ruxsat etilgan" });
  const removed = deleteAdmin(req.params.id);
  addLog({ user: req.user.username, actionType: 'DELETE_ADMIN', targetDb: '-', targetTable: '-', details: `Admin o'chirildi: ${removed.username}` });
  res.json({ message: "Admin o'chirildi" });
}));

router.post('/change-password', authMiddleware, asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword) return res.status(400).json({ message: "Eski va yangi parolni kiriting" });
  if (String(newPassword).length < 4) return res.status(400).json({ message: "Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak" });
  const admin = findByUsername(req.user.username);
  if (!admin) return res.status(404).json({ message: "Admin topilmadi" });
  changePassword(admin.id, oldPassword, newPassword);
  addLog({ user: req.user.username, actionType: 'CHANGE_PASSWORD', targetDb: '-', targetTable: '-', details: 'Parol o\'zgartirildi' });
  res.json({ message: "Parol muvaffaqiyatli o'zgartirildi" });
}));

module.exports = router;
