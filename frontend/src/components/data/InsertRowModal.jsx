import { useState, useEffect } from 'react';
import { X, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function InsertRowModal({ open, db, table, columns, onClose, onInserted }) {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      const init = {};
      columns.forEach(c => { init[c.Field] = ''; });
      setForm(init);
      setError('');
    }
  }, [open, columns]);

  const handleChange = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Omit empty auto-increment fields
      const data = {};
      columns.forEach(c => {
        const v = form[c.Field];
        const isAi = (c.Extra || '').includes('auto_increment');
        if (isAi && (v === '' || v === null || v === undefined)) return;
        if (v === '' && c.Null === 'YES') { data[c.Field] = null; return; }
        if (v === '' && c.Key === 'PRI' && isAi) return;
        if (v !== undefined) data[c.Field] = v;
      });
      await api.post(`/databases/${encodeURIComponent(db)}/${encodeURIComponent(table)}/rows`, { data });
      onInserted();
    } catch (e) {
      setError(e.response?.data?.message || "Qo'shishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  const inputFor = (col) => {
    const f = col.Field;
    const val = form[f] ?? '';
    const type = (col.Type || '').toLowerCase();
    const common = {
      className: "neo-input py-2.5",
      value: val,
      onChange: (e) => handleChange(f, e.target.value),
      placeholder: col.Null === 'YES' ? "Bo'sh qoldirish mumkin (NULL)" : "Qiymat kiriting",
    };
    if (type.includes('text')) {
      return <textarea {...common} rows={3} className="neo-input py-2.5 min-h-[90px]" />;
    }
    if (type.startsWith('int') || type.startsWith('decimal') || type.startsWith('float') || type.startsWith('double')) {
      return <input {...common} type="number" step={type.startsWith('int') ? '1' : 'any'} />;
    }
    if (type.startsWith('date') && !type.startsWith('datetime') && !type.startsWith('timestamp')) {
      return <input {...common} type="date" />;
    }
    if (type.startsWith('datetime') || type.startsWith('timestamp')) {
      return <input {...common} type="datetime-local" />;
    }
    if (type === 'tinyint(1)' || type === 'boolean') {
      return (
        <select className="neo-input py-2.5" value={val} onChange={(e) => handleChange(f, e.target.value)}>
          <option value="">Tanlang...</option>
          <option value="1">Ha (1)</option>
          <option value="0">Yo'q (0)</option>
        </select>
      );
    }
    return <input {...common} type="text" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden neo-surface flex flex-col">
            <div className="p-6 border-b  flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center "><PlusCircle size={22} /></div>
                <div>
                  <h3 className="text-xl font-bold ">Yangi qator qo'shish</h3>
                  <p className="text-sm ">"{table}" jadvaliga yangi ma'lumot kiriting</p>
                </div>
              </div>
              <button onClick={onClose} className=" hover: p-1"><X size={22} /></button>
            </div>

            <form onSubmit={submit} className="flex-1 overflow-auto p-6 space-y-4">
              {columns.length === 0 && <div className="">Ustunlar topilmadi.</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {columns.map(col => {
                  const isAi = (col.Extra || '').includes('auto_increment');
                  return (
                    <div key={col.Field} className={ (col.Type || '').toLowerCase().includes('text') ? 'md:col-span-2' : ''}>
                      <label className="block text-sm font-medium  mb-1.5">
                        {col.Field}
                        {col.Key === 'PRI' && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#fff3cd] text-[#8a6d1d]">PK</span>}
                        {isAi && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-[#e8f4fd] text-[#2c6fb0]">AUTO</span>}
                        {col.Null === 'NO' && !isAi && <span className="ml-1 text-[#e74c3c]">*</span>}
                      </label>
                      {inputFor(col)}
                      <p className="text-[11px]  mt-1">{col.Type}{isAi ? " — avtomatik to'ldiriladi" : ''}</p>
                    </div>
                  );
                })}
              </div>

              {error && <div className="text-sm text-[#e74c3c]  rounded-xl px-4 py-3">{error}</div>}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={onClose} className="neo-btn px-5 py-2.5 ">Bekor qilish</button>
                <button type="submit" disabled={loading} className="neo-btn neo-btn-primary px-6 py-2.5 font-semibold">
                  {loading ? "Qo'shilmoqda..." : "Qo'shish"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

