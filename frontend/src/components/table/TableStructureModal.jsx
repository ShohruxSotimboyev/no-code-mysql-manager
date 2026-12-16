import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Pencil } from 'lucide-react';
import api from '../../services/api';
import ModalShell from '../ui/ModalShell';
import ConfirmActionModal from '../data/ConfirmActionModal';
import IndexManager from './IndexManager';
import { item, stagger, tapScale } from '../ui/animations';
import { SkeletonRows } from '../ui/Skeleton';

const TYPES = ['INT', 'VARCHAR', 'TEXT', 'DECIMAL', 'DATE', 'DATETIME', 'BOOLEAN'];

export default function TableStructureModal({ open, db, table, onClose, onChanged }) {
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [addCol, setAddCol] = useState({ name: '', type: 'VARCHAR', length: 255, notNull: false, defaultValue: '' });
  const [adding, setAdding] = useState(false);
  const [dropCol, setDropCol] = useState(null);
  const [dropping, setDropping] = useState(false);

  const load = async () => {
    if (!db || !table) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/structure`);
      setColumns(res.data);
      setNewName(table);
    } catch (e) {
      setError(e.response?.data?.message || 'Tuzilmani yuklab bo\'lmadi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (open) { load(); setNotice(''); } }, [open, db, table]);

  const handleRename = async () => {
    if (!newName.trim() || newName.trim() === table) return;
    setRenaming(true);
    setError('');
    try {
      await api.put(`/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/rename`, { newName: newName.trim() });
      setNotice("Jadval nomi o'zgartirildi");
      onChanged?.();
      onClose();
    } catch (e) {
      setError(e.response?.data?.message || "Nomni o'zgartirishda xatolik");
    } finally {
      setRenaming(false);
    }
  };

  const handleAddColumn = async (e) => {
    e.preventDefault();
    if (!addCol.name.trim()) return setError("Ustun nomini kiriting");
    setAdding(true);
    setError('');
    try {
      await api.post(`/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/columns`, {
        name: addCol.name.trim(),
        type: addCol.type,
        length: addCol.type === 'VARCHAR' ? Number(addCol.length) : undefined,
        notNull: addCol.notNull,
        defaultValue: addCol.defaultValue,
      });
      setAddCol({ name: '', type: 'VARCHAR', length: 255, notNull: false, defaultValue: '' });
      setNotice("Ustun qo'shildi");
      load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.message || "Ustun qo'shishda xatolik");
    } finally {
      setAdding(false);
    }
  };

  const handleDropColumn = async () => {
    if (!dropCol) return;
    setDropping(true);
    setError('');
    try {
      await api.delete(`/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/columns/${encodeURIComponent(dropCol)}`);
      setNotice("Ustun o'chirildi");
      setDropCol(null);
      load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.message || "Ustunni o'chirishda xatolik");
    } finally {
      setDropping(false);
    }
  };

  return (
    <>
      <ModalShell open={open} onClose={onClose} title="Jadval tuzilmasi" subtitle={`${table} — ustunlar va indekslarni boshqarish`}>
        {notice && <div className="p-3 rounded-xl text-sm mb-4" style={{ color: 'var(--success)', background: 'rgba(46,204,113,0.1)' }}>{notice}</div>}
        {error && <div className="p-3 rounded-xl text-sm mb-4" style={{ color: 'var(--danger)', background: 'rgba(231,76,60,0.1)' }}>{error}</div>}

        <div className="neo-card p-4 mb-5">
          <h4 className="font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text)' }}><Pencil size={16} style={{ color: 'var(--accent)' }} /> Jadval nomini o'zgartirish</h4>
          <div className="flex gap-3 flex-wrap">
            <input className="neo-input max-w-sm" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <motion.button whileTap={tapScale} onClick={handleRename} disabled={renaming || !newName.trim() || newName === table}
              className="neo-btn neo-btn-primary px-4 py-2.5 font-medium disabled:opacity-60">
              {renaming ? 'Saqlanmoqda...' : "Nomni saqlash"}
            </motion.button>
          </div>
        </div>

        <div className="mb-5">
          <h4 className="font-semibold mb-3" style={{ color: 'var(--text)' }}>Mavjud ustunlar</h4>
          <div className="overflow-x-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
            <table className="w-full text-sm min-w-[640px] lg:min-w-0">
              <thead>
                <tr className="text-left border-b" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                  <th className="px-4 py-3 sticky-first-col">Nomi</th><th className="px-4 py-3">Turi</th><th className="px-4 py-3">Null</th>
                  <th className="px-4 py-3">Kalit</th><th className="px-4 py-3">Standart</th><th className="px-4 py-3">Qo'shimcha</th><th className="px-4 py-3 text-right">Amal</th>
                </tr>
              </thead>
              <motion.tbody variants={stagger} initial="hidden" animate="show">
                {loading && <tr><td colSpan={7}><SkeletonRows rows={4} columns={7} /></td></tr>}
                {!loading && columns.map((c) => (
                  <motion.tr key={c.Field} variants={item} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-3 font-medium sticky-first-col" style={{ color: 'var(--text)' }}>{c.Field}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{c.Type}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{c.Null === 'YES' ? 'Ha' : "Yo'q"}</td>
                    <td className="px-4 py-3" style={{ color: c.Key === 'PRI' ? '#f39c12' : 'var(--muted)' }}>{c.Key || '-'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{c.Default ?? 'NULL'}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{c.Extra || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <motion.button whileTap={tapScale} onClick={() => setDropCol(c.Field)} className="neo-btn p-2 inline-flex" style={{ color: 'var(--danger)' }} title="Ustunni o'chirish">
                        <Trash2 size={15} />
                      </motion.button>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        </div>

        <IndexManager db={db} table={table} columns={columns} />

        <div className="neo-card p-4 mt-5">
          <h4 className="font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text)' }}><Plus size={16} style={{ color: 'var(--success)' }} /> Yangi ustun qo'shish</h4>
          <form onSubmit={handleAddColumn} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div><label className="block text-xs mb-1" style={{ color: 'var(--muted)' }}>Nomi</label><input className="neo-input py-2.5" value={addCol.name} onChange={(e) => setAddCol({ ...addCol, name: e.target.value })} placeholder="ustun_nomi" /></div>
            <div><label className="block text-xs mb-1" style={{ color: 'var(--muted)' }}>Turi</label><select className="neo-input py-2.5" value={addCol.type} onChange={(e) => setAddCol({ ...addCol, type: e.target.value })}>{TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label className="block text-xs mb-1" style={{ color: 'var(--muted)' }}>Uzunlik</label><input className="neo-input py-2.5" type="number" value={addCol.length} onChange={(e) => setAddCol({ ...addCol, length: e.target.value })} disabled={addCol.type !== 'VARCHAR'} /></div>
            <div><label className="block text-xs mb-1" style={{ color: 'var(--muted)' }}>Standart</label><input className="neo-input py-2.5" value={addCol.defaultValue} onChange={(e) => setAddCol({ ...addCol, defaultValue: e.target.value })} placeholder="ixtiyoriy" /></div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm pb-2" style={{ color: 'var(--muted)' }}>
                <input type="checkbox" checked={addCol.notNull} onChange={(e) => setAddCol({ ...addCol, notNull: e.target.checked })} className="accent-[#4a7cf7]" /> NOT NULL
              </label>
              <motion.button whileTap={tapScale} type="submit" disabled={adding} className="neo-btn neo-btn-primary px-4 py-2.5 font-medium ml-auto">
                {adding ? "Qo'shilmoqda..." : "Qo'shish"}
              </motion.button>
            </div>
          </form>
        </div>
      </ModalShell>

      <ConfirmActionModal open={!!dropCol} title="Ustunni o'chirish"
        message={dropCol ? `"${dropCol}" ustunini o'chirishga ishonchingiz komilmi? Undagi barcha ma'lumotlar yo'qoladi.` : ''}
        confirmText="Ha, o'chirish" cancelText="Yo'q, bekor qilish" danger loading={dropping}
        onConfirm={handleDropColumn} onCancel={() => setDropCol(null)} />
    </>
  );
}
