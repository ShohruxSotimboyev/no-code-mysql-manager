import { useState, useEffect } from 'react';
import { PlusCircle } from 'lucide-react';
import api from '../../services/api';
import ModalShell from '../ui/ModalShell';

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
    <ModalShell
      open={open}
      onClose={onClose}
      title="Yangi qator qo'shish"
      subtitle={`"${table}" jadvaliga yangi ma'lumot kiriting`}
      footer={
        <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button type="button" onClick={onClose} className="neo-btn px-5 py-2.5">Bekor qilish</button>
          <button type="submit" form="insert-row-form" disabled={loading} className="neo-btn neo-btn-primary px-6 py-2.5 font-semibold">
            {loading ? "Qo'shilmoqda..." : "Qo'shish"}
          </button>
        </div>
      }
    >
      <form id="insert-row-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center shrink-0" style={{ color: 'var(--success)' }}><PlusCircle size={22} /></div>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>"{table}" jadvaliga yangi ma'lumot kiriting</p>
        </div>
        {columns.length === 0 && <div style={{ color: 'var(--muted)' }}>Ustunlar topilmadi.</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {columns.map(col => {
            const isAi = (col.Extra || '').includes('auto_increment');
            return (
              <div key={col.Field} className={(col.Type || '').toLowerCase().includes('text') ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
                  {col.Field}
                  {col.Key === 'PRI' && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.14)' }}>PK</span>}
                  {isAi && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded" style={{ color: '#0ea5e9', background: 'rgba(14,165,233,0.14)' }}>AUTO</span>}
                  {col.Null === 'NO' && !isAi && <span className="ml-1" style={{ color: 'var(--danger)' }}>*</span>}
                </label>
                {inputFor(col)}
                <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>{col.Type}{isAi ? " — avtomatik to'ldiriladi" : ''}</p>
              </div>
            );
          })}
        </div>
        {error && <div className="text-sm rounded-xl px-4 py-3" style={{ color: 'var(--danger)', background: 'rgba(220,38,38,0.08)' }}>{error}</div>}
      </form>
    </ModalShell>
  );
}
