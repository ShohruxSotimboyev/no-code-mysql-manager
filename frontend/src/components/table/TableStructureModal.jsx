import { useEffect, useState } from 'react';
import { X, Plus, Trash2, Pencil, Save, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import ConfirmActionModal from '../data/ConfirmActionModal';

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
        length: addCol.type === 'VARCHAR' || addCol.type === 'INT' ? Number(addCol.length) : undefined,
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
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden neo-surface flex flex-col">
            <div className="p-6 border-b  flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold ">Jadval tuzilmasi</h3>
                <p className="text-sm  mt-1"><span className="font-medium ">{table}</span> — ustunlarni ko'rish va tahrirlash</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={load} className="neo-btn p-2.5 "><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
                <button onClick={onClose} className=" hover: p-1"><X size={22} /></button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 space-y-6">
              {notice && <div className="p-3 rounded-xl  text-[#27ae60] text-sm">{notice}</div>}
              {error && <div className="p-3 rounded-xl  text-[#e74c3c] text-sm">{error}</div>}

              <div className="neo-card p-4">
                <h4 className="font-semibold  mb-3 flex items-center gap-2"><Pencil size={16} /> Jadval nomini o'zgartirish</h4>
                <div className="flex gap-3 flex-wrap">
                  <input className="neo-input max-w-sm" value={newName} onChange={e => setNewName(e.target.value)} />
                  <button onClick={handleRename} disabled={renaming || !newName.trim() || newName === table} className="neo-btn neo-btn-primary px-4 py-2.5 font-medium disabled:opacity-60">
                    {renaming ? 'Saqlanmoqda...' : "Nomni saqlash"}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold  mb-3">Mavjud ustunlar</h4>
                <div className="overflow-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
                  <table className="w-full text-sm min-w-[700px]">
                    <thead>
                      <tr className="text-left  border-b ">
                        <th className="px-4 py-3">Nomi</th>
                        <th className="px-4 py-3">Turi</th>
                        <th className="px-4 py-3">Null</th>
                        <th className="px-4 py-3">Kalit</th>
                        <th className="px-4 py-3">Standart</th>
                        <th className="px-4 py-3">Qo'shimcha</th>
                        <th className="px-4 py-3 text-right">Amal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && <tr><td colSpan={7} className="px-4 py-8 text-center ">Yuklanmoqda...</td></tr>}
                      {!loading && columns.map(c => (
                        <tr key={c.Field} className="border-b  last:border-0">
                          <td className="px-4 py-3 font-medium ">{c.Field}</td>
                          <td className="px-4 py-3 ">{c.Type}</td>
                          <td className="px-4 py-3">{c.Null === 'YES' ? 'Ha' : "Yo'q"}</td>
                          <td className="px-4 py-3">{c.Key || '-'}</td>
                          <td className="px-4 py-3 ">{c.Default ?? <span className="">NULL</span>}</td>
                          <td className="px-4 py-3 ">{c.Extra || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => setDropCol(c.Field)} className="neo-btn p-2 text-[#e74c3c] inline-flex" title="Ustunni o'chirish">
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="neo-card p-4">
                <h4 className="font-semibold  mb-3 flex items-center gap-2"><Plus size={16} /> Yangi ustun qo'shish</h4>
                <form onSubmit={handleAddColumn} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-xs  mb-1">Nomi</label>
                    <input className="neo-input py-2.5" value={addCol.name} onChange={e => setAddCol({ ...addCol, name: e.target.value })} placeholder="ustun_nomi" />
                  </div>
                  <div>
                    <label className="block text-xs  mb-1">Turi</label>
                    <select className="neo-input py-2.5" value={addCol.type} onChange={e => setAddCol({ ...addCol, type: e.target.value })}>
                      {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs  mb-1">Uzunlik</label>
                    <input className="neo-input py-2.5" type="number" value={addCol.length} onChange={e => setAddCol({ ...addCol, length: e.target.value })}
                      disabled={!(addCol.type === 'VARCHAR' || addCol.type === 'INT')} />
                  </div>
                  <div>
                    <label className="block text-xs  mb-1">Standart</label>
                    <input className="neo-input py-2.5" value={addCol.defaultValue} onChange={e => setAddCol({ ...addCol, defaultValue: e.target.value })} placeholder="ixtiyoriy" />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm  pb-2">
                      <input type="checkbox" checked={addCol.notNull} onChange={e => setAddCol({ ...addCol, notNull: e.target.checked })} className="accent-[#4a7cf7]" />
                      NOT NULL
                    </label>
                    <button type="submit" disabled={adding} className="neo-btn neo-btn-primary px-4 py-2.5 font-medium ml-auto">
                      {adding ? "Qo'shilmoqda..." : "Qo'shish"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>

          <ConfirmActionModal
            open={!!dropCol}
            title="Ustunni o'chirish"
            message={dropCol ? `"${dropCol}" ustunini o'chirishga ishonchingiz komilmi? Undagi barcha ma'lumotlar yo'qoladi.` : ''}
            confirmText="Ha, o'chirish"
            cancelText="Yo'q, bekor qilish"
            danger
            loading={dropping}
            onConfirm={handleDropColumn}
            onCancel={() => setDropCol(null)}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

