import { useEffect, useState } from 'react';
import { X, User, Shield, KeyRound, UserPlus, Trash2, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ConfirmActionModal from '../data/ConfirmActionModal';

export default function ProfileModal({ open, onClose, user, onUserUpdate }) {
  const { showToast } = useToast();
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [form, setForm] = useState({ fullName: '', username: '', password: '', role: 'operator' });
  const [passForm, setPassForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isSuper = user?.role !== 'operator';

  const loadAdmins = async () => {
    setLoadingAdmins(true);
    try {
      const res = await api.get('/auth/admins');
      setAdmins(res.data);
    } catch (e) {
      showToast(e.response?.data?.message || 'Adminlarni yuklab bo\'lmadi', 'error');
    } finally {
      setLoadingAdmins(false);
    }
  };

  useEffect(() => { if (open) { loadAdmins(); setPassForm({ oldPassword:'', newPassword:'', confirm:'' }); } }, [open]);

  const submitAdmin = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password.trim()) return showToast("Login va parolni kiriting", 'error');
    setSaving(true);
    try {
      await api.post('/auth/admins', form);
      showToast("Yangi admin qo'shildi", 'success');
      setForm({ fullName: '', username: '', password: '', role: 'operator' });
      loadAdmins();
    } catch (e) {
      showToast(e.response?.data?.message || "Admin qo'shishda xatolik", 'error');
    } finally { setSaving(false); }
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    if (!passForm.oldPassword || !passForm.newPassword) return showToast("Barcha maydonlarni to'ldiring", 'error');
    if (passForm.newPassword !== passForm.confirm) return showToast("Yangi parollar mos emas", 'error');
    setSavingPass(true);
    try {
      await api.post('/auth/change-password', { oldPassword: passForm.oldPassword, newPassword: passForm.newPassword });
      showToast("Parol muvaffaqiyatli o'zgartirildi", 'success');
      setPassForm({ oldPassword: '', newPassword: '', confirm: '' });
    } catch (e) {
      showToast(e.response?.data?.message || "Parolni o'zgartirishda xatolik", 'error');
    } finally { setSavingPass(false); }
  };

  const doDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/auth/admins/${deleteId}`);
      showToast("Admin o'chirildi", 'success');
      setDeleteId(null);
      loadAdmins();
    } catch (e) {
      showToast(e.response?.data?.message || "O'chirishda xatolik", 'error');
    } finally { setDeleting(false); }
  };

  const roleLabel = (r) => r === 'operator' ? 'Operator' : 'Super Admin';
  const roleBadge = (r) => (
    <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold"
      style={{ background: r === 'operator' ? 'rgba(243,156,18,0.15)' : 'rgba(74,124,247,0.15)', color: r === 'operator' ? '#f39c12' : 'var(--accent)' }}>
      {roleLabel(r)}
    </span>
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="relative w-full max-w-5xl max-h-[92vh] overflow-hidden neo-surface flex flex-col">
            <div className="p-6 border-b flex items-start justify-between gap-4" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center" style={{ color: 'var(--accent)' }}><User size={22} /></div>
                <div>
                  <h3 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Profil va Adminlar Boshqaruvi</h3>
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>Hisobingizni boshqaring va yangi adminlar qo'shing</p>
                </div>
              </div>
              <button onClick={onClose} style={{ color: 'var(--muted)' }} className="p-1 hover:opacity-80"><X size={22} /></button>
            </div>

            <div className="flex-1 overflow-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="neo-card p-5">
                  <h4 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}><Shield size={18} style={{ color: 'var(--accent)' }} /> Joriy profil</h4>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl neo-flat flex items-center justify-center text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                      {(user?.username || 'A').slice(0,1).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-lg" style={{ color: 'var(--text)' }}>{user?.fullName || user?.username}</div>
                      <div className="text-sm" style={{ color: 'var(--muted)' }}>@{user?.username}</div>
                      <div className="mt-2">{roleBadge(user?.role)}</div>
                    </div>
                  </div>
                  <p className="text-xs mt-4" style={{ color: 'var(--muted)' }}>
                    {user?.role === 'operator' ? "Operator: ma'lumotlarni ko'rish, qo'shish va tahrirlash mumkin. O'chirish/o'chirib tashlash cheklangan." : "Super Admin: barcha amallar, jumladan o'chirish va adminlarni boshqarish ruxsat etilgan."}
                  </p>
                </div>

                <div className="neo-card p-5">
                  <h4 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}><KeyRound size={18} style={{ color: 'var(--accent)' }} /> Parolni o'zgartirish</h4>
                  <form onSubmit={submitPassword} className="space-y-3">
                    <input className="neo-input" type="password" placeholder="Eski parol" value={passForm.oldPassword} onChange={e => setPassForm({ ...passForm, oldPassword: e.target.value })} />
                    <input className="neo-input" type="password" placeholder="Yangi parol" value={passForm.newPassword} onChange={e => setPassForm({ ...passForm, newPassword: e.target.value })} />
                    <input className="neo-input" type="password" placeholder="Yangi parolni tasdiqlang" value={passForm.confirm} onChange={e => setPassForm({ ...passForm, confirm: e.target.value })} />
                    <button type="submit" disabled={savingPass} className="neo-btn neo-btn-primary px-5 py-2.5 font-semibold w-full disabled:opacity-70">
                      {savingPass ? 'Saqlanmoqda...' : 'Parolni yangilash'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="space-y-6">
                <div className="neo-card p-5">
                  <h4 className="font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}><UserPlus size={18} style={{ color: 'var(--accent)' }} /> Yangi admin qo'shish</h4>
                  {!isSuper && <p className="text-sm mb-3" style={{ color: 'var(--muted)' }}>Faqat Super Admin yangi admin qo'sha oladi.</p>}
                  <form onSubmit={submitAdmin} className="space-y-3">
                    <input className="neo-input" placeholder="F.I.SH (to'liq ism)" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} disabled={!isSuper} />
                    <input className="neo-input" placeholder="Login" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} disabled={!isSuper} />
                    <input className="neo-input" type="password" placeholder="Parol" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} disabled={!isSuper} />
                    <div>
                      <label className="block text-sm mb-1.5" style={{ color: 'var(--muted)' }}>Rol</label>
                      <select className="neo-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} disabled={!isSuper}>
                        <option value="superadmin">Super Admin — to'liq ruxsat</option>
                        <option value="operator">Operator — faqat ko'rish/qo'shish/tahrirlash</option>
                      </select>
                    </div>
                    <button type="submit" disabled={saving || !isSuper} className="neo-btn neo-btn-primary px-5 py-2.5 font-semibold w-full disabled:opacity-60">
                      {saving ? "Qo'shilmoqda..." : "Admin qo'shish"}
                    </button>
                  </form>
                </div>

                <div className="neo-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold flex items-center gap-2" style={{ color: 'var(--text)' }}><Users size={18} style={{ color: 'var(--accent)' }} /> Adminlar ro'yxati</h4>
                    <span className="text-xs" style={{ color: 'var(--muted)' }}>{admins.length} ta</span>
                  </div>
                  <div className="space-y-3 max-h-[280px] overflow-auto pr-1 scrollbar-thin">
                    {loadingAdmins && <div className="text-sm" style={{ color: 'var(--muted)' }}>Yuklanmoqda...</div>}
                    {!loadingAdmins && admins.map(a => (
                      <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
                        <div className="min-w-0">
                          <div className="font-medium truncate" style={{ color: 'var(--text)' }}>{a.fullName || a.username} {a.username === user?.username && <span className="text-xs" style={{ color: 'var(--accent)' }}>(siz)</span>}</div>
                          <div className="text-xs truncate" style={{ color: 'var(--muted)' }}>@{a.username}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {roleBadge(a.role)}
                          {isSuper && !a.isPrimary && a.username !== user?.username && (
                            <button onClick={() => setDeleteId(a.id)} className="neo-btn p-2 text-[#e74c3c]" title="O'chirish"><Trash2 size={15} /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <ConfirmActionModal
            open={!!deleteId}
            title="Adminni o'chirish"
            message="Ushbu adminni o'chirishga ishonchingiz komilmi?"
            confirmText="Ha, o'chirish"
            cancelText="Yo'q, bekor qilish"
            danger
            loading={deleting}
            onConfirm={doDelete}
            onCancel={() => setDeleteId(null)}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
