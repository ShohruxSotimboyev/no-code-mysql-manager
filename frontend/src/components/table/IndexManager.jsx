import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ListOrdered, Plus, Trash2, RefreshCw, KeyRound } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ConfirmActionModal from '../data/ConfirmActionModal';
import { MotionGroup, MotionItem, tapScale } from '../ui/animations';

export default function IndexManager({ db, table, columns = [] }) {
  const { showToast } = useToast();
  const [indexes, setIndexes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', columns: [], unique: false });
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!db || !table) return;
    setLoading(true);
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/studio/tables/${encodeURIComponent(table)}/indexes`);
      setIndexes(res.data);
    } catch (e) {
      showToast(e.response?.data?.message || "Indekslar yuklanmadi", 'error');
    } finally {
      setLoading(false);
    }
  }, [db, table, showToast]);

  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/databases/${encodeURIComponent(db)}/studio/tables/${encodeURIComponent(table)}/indexes`, form);
      showToast('Indeks yaratildi', 'success');
      setForm({ name: '', columns: [], unique: false });
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Indeks yaratishda xatolik', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/databases/${encodeURIComponent(db)}/studio/tables/${encodeURIComponent(table)}/indexes/${encodeURIComponent(toDelete.name)}`);
      showToast("Indeks o'chirildi", 'success');
      setToDelete(null);
      load();
    } catch (e) {
      showToast(e.response?.data?.message || "Indeks o'chirishda xatolik", 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleColumn = (name) => {
    setForm((f) => ({ ...f, columns: f.columns.includes(name) ? f.columns.filter(c => c !== name) : [...f.columns, name] }));
  };

  return (
    <div className="neo-card p-4 space-y-4">
      <div className="flex items-center gap-2">
        <ListOrdered size={17} style={{ color: 'var(--accent)' }} />
        <h4 className="font-semibold" style={{ color: 'var(--text)' }}>Indekslar (INDEX / UNIQUE)</h4>
        <motion.button whileTap={tapScale} onClick={load} className="neo-btn p-2 ml-auto" title="Yangilash"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></motion.button>
      </div>

      <div className="overflow-x-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
        <table className="w-full text-sm min-w-[520px] lg:min-w-0">
          <thead>
            <tr className="text-left border-b" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
              <th className="px-4 py-2 sticky-first-col">Nomi</th><th className="px-4 py-2">Turi</th><th className="px-4 py-2">Ustunlar</th><th className="px-4 py-2 text-right">Amal</th>
            </tr>
          </thead>
          <tbody>
            {indexes.map((idx) => (
              <tr key={idx.name} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                <td className="px-4 py-2 font-medium flex items-center gap-2 sticky-first-col" style={{ color: 'var(--text)' }}>
                  {idx.name === 'PRIMARY' ? <KeyRound size={14} style={{ color: '#f39c12' }} /> : null} {idx.name}
                </td>
                <td className="px-4 py-2" style={{ color: 'var(--muted)' }}>{idx.unique ? 'UNIQUE' : 'INDEX'} • {idx.method}</td>
                <td className="px-4 py-2" style={{ color: 'var(--muted)' }}>{idx.columns.join(', ')}</td>
                <td className="px-4 py-2 text-right">
                  <motion.button whileTap={tapScale} onClick={() => setToDelete(idx)} disabled={idx.name === 'PRIMARY'} className="neo-btn p-2 disabled:opacity-40" style={{ color: 'var(--danger)' }} title="O'chirish">
                    <Trash2 size={15} />
                  </motion.button>
                </td>
              </tr>
            ))}
            {indexes.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center" style={{ color: 'var(--muted)' }}>Indeks topilmadi</td></tr>}
          </tbody>
        </table>
      </div>

      <form onSubmit={create} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className="neo-input" placeholder="Indeks nomi (masalan: idx_email)" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <label className="flex items-center gap-2 px-3 text-sm" style={{ color: 'var(--muted)' }}>
            <input type="checkbox" checked={form.unique} onChange={(e) => setForm({ ...form, unique: e.target.checked })} className="accent-[#4a7cf7]" />
            UNIQUE indeks
          </label>
        </div>
        <div>
          <div className="text-xs mb-2" style={{ color: 'var(--muted)' }}>Ustunlarni tanlang (ko'p ustunli indeks uchun bir nechtasi)</div>
          <MotionGroup className="flex flex-wrap gap-2">
            {columns.map((c) => (
              <MotionItem key={c.Field} as="button" type="button" whileHover={{ y: -1 }} onClick={() => toggleColumn(c.Field)}
                className="neo-btn px-3 py-1.5 text-xs"
                style={form.columns.includes(c.Field) ? { color: 'var(--accent)', background: 'var(--gradient)' } : { color: 'var(--muted)' }}>
                {c.Field}
              </MotionItem>
            ))}
          </MotionGroup>
        </div>
        <motion.button whileTap={tapScale} type="submit" disabled={saving || !form.name.trim() || !form.columns.length}
          className="neo-btn neo-btn-primary px-4 py-2.5 text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
          <Plus size={16} /> {saving ? 'Yaratilmoqda...' : 'Indeks yaratish'}
        </motion.button>
      </form>

      <ConfirmActionModal open={!!toDelete} title="Indeksni o'chirish"
        message={toDelete ? `"${toDelete.name}" indeksini o'chirishga ishonchingiz komilmi?` : ''}
        confirmText="Ha, o'chirish" cancelText="Yo'q, bekor qilish" danger loading={deleting}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </div>
  );
}
