import { useState } from 'react';
import { Plus, Trash2, Table2 } from 'lucide-react';
import api from '../../services/api';
import ModalShell from '../ui/ModalShell';

const TYPES = ['INT', 'VARCHAR', 'TEXT', 'DECIMAL', 'DATE', 'DATETIME', 'BOOLEAN'];

const emptyColumn = () => ({
  name: '',
  type: 'VARCHAR',
  length: 255,
  precision: 10,
  scale: 2,
  primaryKey: false,
  autoIncrement: false,
  notNull: false,
  unique: false,
  defaultValue: '',
});

export default function CreateTableModal({ open, db, onClose, onCreated }) {
  const [tableName, setTableName] = useState('');
  const [columns, setColumns] = useState([
    { name: 'id', type: 'INT', length: 11, precision: 10, scale: 2, primaryKey: true, autoIncrement: true, notNull: true, unique: false, defaultValue: '' },
    { name: 'nomi', type: 'VARCHAR', length: 255, precision: 10, scale: 2, primaryKey: false, autoIncrement: false, notNull: false, unique: false, defaultValue: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setCol = (i, patch) => setColumns(cols => cols.map((c, idx) => idx === i ? { ...c, ...patch } : c));
  const addCol = () => setColumns(cols => [...cols, emptyColumn()]);
  const removeCol = (i) => setColumns(cols => cols.length === 1 ? cols : cols.filter((_, idx) => idx !== i));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!tableName.trim()) return setError("Jadval nomini kiriting");
    if (columns.some(c => !c.name.trim())) return setError("Barcha ustun nomlarini kiriting");
    setLoading(true);
    try {
      const payload = {
        name: tableName.trim(),
        columns: columns.map(c => ({
          name: c.name.trim(),
          type: c.type,
          length: c.type === 'VARCHAR' || c.type === 'INT' ? Number(c.length) : undefined,
          precision: c.type === 'DECIMAL' ? Number(c.precision) : undefined,
          scale: c.type === 'DECIMAL' ? Number(c.scale) : undefined,
          primaryKey: !!c.primaryKey,
          autoIncrement: !!c.autoIncrement,
          notNull: !!c.notNull,
          unique: !!c.unique,
          defaultValue: c.defaultValue,
        })),
      };
      await api.post(`/databases/${encodeURIComponent(db)}/tables`, payload);
      setTableName('');
      setColumns([emptyColumn()]);
      onCreated();
    } catch (e) {
      setError(e.response?.data?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const close = () => { setError(''); onClose(); };

  return (
    <ModalShell
      open={open}
      wide
      onClose={close}
      title="Yangi jadval yaratish"
      subtitle={`"${db}" bazasida jadval va ustunlarni sozlang`}
      footer={
        <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button type="button" onClick={close} className="neo-btn px-5 py-2.5">Bekor qilish</button>
          <button type="submit" form="create-table-form" disabled={loading} className="neo-btn neo-btn-primary px-6 py-2.5 font-semibold">
            {loading ? 'Yaratilmoqda...' : 'Jadvalni yaratish'}
          </button>
        </div>
      }
    >
      <form id="create-table-form" onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center shrink-0" style={{ color: 'var(--accent)' }}><Table2 size={22} /></div>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>"{db}" bazasida jadval va ustunlarni sozlang</p>
        </div>

        <div className="max-w-md">
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>Jadval nomi</label>
          <input className="neo-input" placeholder="masalan: talabalar" value={tableName} onChange={e => setTableName(e.target.value)} />
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h4 className="font-semibold" style={{ color: 'var(--text)' }}>Ustunlar</h4>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Har bir ustun uchun tur va xususiyatlarni belgilang</p>
          </div>
          <button type="button" onClick={addCol} className="neo-btn px-4 py-2.5 flex items-center gap-2 font-medium" style={{ color: 'var(--accent)' }}>
            <Plus size={16} /> Ustun qo'shish
          </button>
        </div>

        <div className="overflow-x-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[1100px] lg:min-w-0">
            <thead>
              <tr className="text-left border-b" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                <th className="px-3 py-3 font-semibold sticky-first-col">Nomi</th>
                <th className="px-3 py-3 font-semibold">Turi</th>
                <th className="px-3 py-3 font-semibold">Uzunlik</th>
                <th className="px-3 py-3 font-semibold text-center">PK</th>
                <th className="px-3 py-3 font-semibold text-center">AI</th>
                <th className="px-3 py-3 font-semibold text-center">NOT NULL</th>
                <th className="px-3 py-3 font-semibold text-center">UNIQUE</th>
                <th className="px-3 py-3 font-semibold">Standart qiymat</th>
                <th className="px-3 py-3 font-semibold text-center">Amal</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((col, i) => (
                <tr key={i} className="border-b last:border-0 align-middle" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-3 py-2 sticky-first-col">
                    <input className="neo-input py-2" placeholder="ustun_nomi" value={col.name} onChange={e => setCol(i, { name: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <select className="neo-input py-2" value={col.type} onChange={e => setCol(i, { type: e.target.value })}>
                      {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    {col.type === 'VARCHAR' || col.type === 'INT' ? (
                      <input className="neo-input py-2 w-28" type="number" min="1" value={col.length}
                        onChange={e => setCol(i, { length: e.target.value })} />
                    ) : col.type === 'DECIMAL' ? (
                      <div className="flex items-center gap-1">
                        <input className="neo-input py-2 w-20" type="number" min="1" value={col.precision}
                          onChange={e => setCol(i, { precision: e.target.value })} title="Aniqlik" />
                        <span style={{ color: 'var(--muted)' }}>,</span>
                        <input className="neo-input py-2 w-16" type="number" min="0" value={col.scale}
                          onChange={e => setCol(i, { scale: e.target.value })} title="O'nlik" />
                      </div>
                    ) : (
                      <span className="text-xs px-2" style={{ color: 'var(--muted)' }}>—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={col.primaryKey} onChange={e => setCol(i, { primaryKey: e.target.checked, notNull: e.target.checked ? true : col.notNull })} className="w-4 h-4 accent-[var(--accent)]" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={col.autoIncrement} disabled={col.type !== 'INT'}
                      onChange={e => setCol(i, { autoIncrement: e.target.checked, primaryKey: e.target.checked ? true : col.primaryKey, notNull: e.target.checked ? true : col.notNull })}
                      className="w-4 h-4 accent-[var(--accent)]" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={col.notNull} onChange={e => setCol(i, { notNull: e.target.checked })} className="w-4 h-4 accent-[var(--accent)]" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="checkbox" checked={col.unique} onChange={e => setCol(i, { unique: e.target.checked })} className="w-4 h-4 accent-[var(--accent)]" />
                  </td>
                  <td className="px-3 py-2">
                    <input className="neo-input py-2" placeholder="ixtiyoriy" value={col.defaultValue} onChange={e => setCol(i, { defaultValue: e.target.value })} />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button type="button" onClick={() => removeCol(i)} className="neo-btn p-2 inline-flex" style={{ color: 'var(--danger)' }} title="O'chirish">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <div className="text-sm rounded-xl px-4 py-3" style={{ color: 'var(--danger)', background: 'rgba(220,38,38,0.08)' }}>{error}</div>}
      </form>
    </ModalShell>
  );
}
