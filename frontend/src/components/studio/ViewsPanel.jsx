import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Database, Eye, Plus, RefreshCw, Trash2, AlertTriangle, Code2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ModalShell from '../ui/ModalShell';
import ConfirmActionModal from '../data/ConfirmActionModal';
import { MotionGroup, MotionItem, tapScale } from '../ui/animations';
import { SkeletonRows } from '../ui/Skeleton';

export default function ViewsPanel({ db, onBack }) {
  const { showToast } = useToast();
  const [views, setViews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', definition: 'SELECT *\nFROM jadval_nomi\nWHERE 1 = 1' });
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/studio/views`);
      setViews(res.data);
    } catch (e) {
      const msg = e.response?.data?.message || "View'lar yuklanmadi";
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [db, showToast]);

  useEffect(() => { load(); }, [load]);

  const createView = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post(`/databases/${encodeURIComponent(db)}/studio/views`, form);
      showToast("View muvaffaqiyatli yaratildi", 'success');
      setShowCreate(false);
      setForm({ name: '', definition: 'SELECT *\nFROM jadval_nomi\nWHERE 1 = 1' });
      load();
    } catch (err) {
      showToast(err.response?.data?.message || "View yaratishda xatolik", 'error');
    } finally {
      setCreating(false);
    }
  };

  const deleteView = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/databases/${encodeURIComponent(db)}/studio/views/${encodeURIComponent(toDelete.name)}`);
      showToast("View o'chirildi", 'success');
      setToDelete(null);
      load();
    } catch (e) {
      showToast(e.response?.data?.message || "View o'chirishda xatolik", 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <motion.button whileTap={tapScale} onClick={onBack} className="neo-btn p-2.5 mt-1" aria-label="Orqaga"><ArrowLeft size={18} /></motion.button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1" style={{ color: 'var(--muted)' }}><Database size={14} /> {db}</div>
            <h2 className="text-2xl font-bold gradient-text">Virtual jadvallar (View)</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>TiDB Cloud bilan mos: DEFINER'siz yaratish, ko'rish va o'chirish</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <motion.button whileTap={tapScale} onClick={load} className="neo-btn px-3 py-2.5 flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Yangilash
          </motion.button>
          <motion.button whileTap={tapScale} onClick={() => setShowCreate(true)} className="neo-btn neo-btn-primary px-4 py-2.5 flex items-center gap-2 font-semibold text-sm">
            <Plus size={17} /> Yangi View
          </motion.button>
        </div>
      </div>

      <div className="glass-panel p-4 flex items-start gap-3">
        <AlertTriangle size={18} className="shrink-0 mt-0.5" style={{ color: '#f39c12' }} />
        <p className="text-xs sm:text-sm" style={{ color: 'var(--muted)' }}>
          Buzilgan yoki <b>DEFINER</b> muammoli view'lar umumiy jadvallar ro'yxatini buzmaydi: ular faqat ushbu bo'limda ko'rsatiladi.
        </p>
      </div>

      {error && <div className="p-4 rounded-xl text-sm" style={{ color: 'var(--danger)', background: 'rgba(231,76,60,0.1)' }}>{error}</div>}

      <div className="neo-card p-4 md:p-5">
        {loading ? <SkeletonRows rows={4} columns={4} /> : (
          <MotionGroup className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {views.map((v) => (
              <MotionItem key={v.name} className="glass-panel p-4 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--text)' }}>
                      <Eye size={17} style={{ color: 'var(--accent)' }} />
                      <span className="truncate">{v.name}</span>
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                      DEFINER: {v.definer || '-'} • {v.updatable === 'YES' ? 'Yangilash mumkin' : 'Faqat o\'qish'}
                    </div>
                  </div>
                  <motion.button whileTap={tapScale} onClick={() => setToDelete(v)} className="neo-btn p-2" style={{ color: 'var(--danger)' }} title="O'chirish">
                    <Trash2 size={16} />
                  </motion.button>
                </div>
                <pre className="neo-inset mt-3 p-3 text-[11px] leading-5 overflow-x-auto scrollbar-thin whitespace-pre-wrap break-words" style={{ color: 'var(--text)' }}>
                  {v.definition || 'Ta\'rif mavjud emas'}
                </pre>
              </MotionItem>
            ))}
            {views.length === 0 && (
              <div className="lg:col-span-2 py-12 text-center" style={{ color: 'var(--muted)' }}>
                <Eye size={42} className="mx-auto mb-3" />
                <div>Hozircha view'lar yo'q</div>
                <div className="text-xs mt-1">Yangi virtual jadval yaratib boshlang</div>
              </div>
            )}
          </MotionGroup>
        )}
      </div>

      <ModalShell open={showCreate} onClose={() => setShowCreate(false)} title="Yangi View yaratish" subtitle={`${db} bazasi • DEFINER ishlatilmaydi`}>
        <form onSubmit={createView} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>View nomi</label>
            <input className="neo-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="masalan: faol_mijozlar" required />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 flex items-center gap-2" style={{ color: 'var(--muted)' }}><Code2 size={14} /> SELECT so'rovi</label>
            <textarea className="neo-input font-mono text-xs leading-6" rows={8} value={form.definition}
              onChange={(e) => setForm({ ...form, definition: e.target.value })} spellCheck={false} required />
          </div>
          <div className="text-xs" style={{ color: 'var(--muted)' }}>Faqat <b>SELECT</b> yoki <b>WITH</b> bilan boshlangan so'rovlar qabul qilinadi.</div>
          <motion.button whileTap={tapScale} type="submit" disabled={creating} className="neo-btn neo-btn-primary w-full py-3 font-semibold disabled:opacity-60">
            {creating ? 'Yaratilmoqda...' : 'View yaratish'}
          </motion.button>
        </form>
      </ModalShell>

      <ConfirmActionModal open={!!toDelete} title="View o'chirish"
        message={toDelete ? `"${toDelete.name}" virtual jadvalini o'chirishga ishonchingiz komilmi?` : ''}
        confirmText="Ha, o'chirish" cancelText="Yo'q, bekor qilish" danger loading={deleting}
        onConfirm={deleteView} onCancel={() => setToDelete(null)} />
    </div>
  );
}
