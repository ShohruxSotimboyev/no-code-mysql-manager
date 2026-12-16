import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, RefreshCw, Search, Pencil, Trash2, Save, X, ChevronLeft, ChevronRight, Database, Table2, KeyRound } from 'lucide-react';
import api from '../../services/api';
import ConfirmActionModal from './ConfirmActionModal';
import InsertRowModal from './InsertRowModal';
import { useToast } from '../../context/ToastContext';
import { item, stagger, tapScale } from '../ui/animations';
import { SkeletonRows } from '../ui/Skeleton';

export default function DataGrid({ db, table, onBack }) {
  const { showToast } = useToast();
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [primaryKey, setPrimaryKey] = useState(null);

  const [editing, setEditing] = useState(null); // { pkValue, values }
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  const [showInsert, setShowInsert] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/${encodeURIComponent(table)}/rows`, {
        params: { page, limit, search, sortBy, sortDir }
      });
      setColumns(res.data.columns || []);
      setRows(res.data.rows || []);
      setTotal(res.data.total || 0);
      setPrimaryKey(res.data.primaryKey || null);
    } catch (e) {
      setError(e.response?.data?.message || "Ma'lumotlarni yuklab bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [db, table, page, search, sortBy, sortDir]);
  useEffect(() => { setPage(1); setSearch(''); setSearchInput(''); setSortBy(''); setSortDir('asc'); setEditing(null); }, [db, table]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const startEdit = (row) => {
    if (!primaryKey) {
      const msg="Tahrirlash uchun jadvalda PRIMARY KEY bo'lishi kerak"; setError(msg); showToast(msg,'error');
      return;
    }
    setError('');
    setEditing({ pkValue: row[primaryKey], original: { ...row }, values: { ...row } });
  };

  const cancelEdit = () => { setEditing(null); setConfirmSave(false); };

  const requestSave = () => {
    if (!editing) return;
    // compute changes
    const changes = {};
    for (const col of columns) {
      const f = col.Field;
      if (String(editing.values[f] ?? '') !== String(editing.original[f] ?? '')) {
        changes[f] = editing.values[f];
      }
    }
    if (Object.keys(changes).length === 0) {
      showToast("Hech qanday o'zgarish kiritilmadi", 'info');
      setEditing(null);
      return;
    }
    setConfirmSave(true);
  };

  const doSave = async () => {
    if (!editing) return;
    const changes = {};
    for (const col of columns) {
      const f = col.Field;
      if (String(editing.values[f] ?? '') !== String(editing.original[f] ?? '')) {
        changes[f] = editing.values[f];
      }
    }
    setSavingEdit(true);
    try {
      await api.put(`/databases/${encodeURIComponent(db)}/${encodeURIComponent(table)}/rows`, {
        pkColumn: primaryKey,
        pkValue: editing.pkValue,
        changes,
      });
      setConfirmSave(false);
      setEditing(null);
      showToast("O'zgarishlar muvaffaqiyatli saqlandi", 'success');
      load();
    } catch (e) {
      const msg=e.response?.data?.message || "Saqlashda xatolik"; setError(msg); showToast(msg,'error');
      setConfirmSave(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const doDelete = async () => {
    if (!deleteRow || !primaryKey) return;
    setDeleting(true);
    try {
      await api.delete(`/databases/${encodeURIComponent(db)}/${encodeURIComponent(table)}/rows`, {
        data: { pkColumn: primaryKey, pkValue: deleteRow[primaryKey] }
      });
      setDeleteRow(null);
      showToast("Qator o'chirildi", 'success');
      load();
    } catch (e) {
      const msg=e.response?.data?.message || "O'chirishda xatolik"; setError(msg); showToast(msg,'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSort = (field) => {
    if (sortBy === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortDir('asc'); }
  };

  const onSearch = (e) => { e.preventDefault(); setPage(1); setSearch(searchInput.trim()); };

  const displayValue = (v) => {
    if (v === null || v === undefined) return <span className=" italic">NULL</span>;
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    return String(v);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button onClick={onBack} className="neo-btn p-2.5 mt-1 "><ArrowLeft size={18} /></button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1 flex-wrap" style={{color:'var(--muted)'}}>
              <span className="flex items-center gap-1"><Database size={13} /> {db}</span>
              <span>/</span>
              <span className="flex items-center gap-1  font-medium"><Table2 size={13} /> {table}</span>
            </div>
            <h2 className="text-2xl font-bold" style={{color:'var(--text)'}}>Ma'lumotlar</h2>
            <p className="mt-1" style={{color:'var(--muted)'}}>Qatorlarni ko'ring, tahrirlang, qo'shing yoki o'chiring</p>
          </div>
        </div>
        <div className="flex gap-3 flex-wrap">
          <motion.button whileTap={tapScale} onClick={load} className="neo-btn px-4 py-2.5 flex items-center gap-2" style={{color:'var(--muted)'}}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Yangilash
          </motion.button>
          <motion.button whileTap={tapScale} onClick={() => setShowInsert(true)} className="neo-btn neo-btn-primary px-4 py-2.5 flex items-center gap-2">
            <Plus size={18} /> Yangi qator qo'shish
          </motion.button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl text-sm" style={{color:'var(--danger)', background:'rgba(231,76,60,0.1)'}}>{error}</div>}
      {!primaryKey && !loading && columns.length > 0 && (
        <div className="p-4 rounded-xl text-sm glass-panel" style={{ color: '#f39c12' }}>
          Diqqat: bu jadvalda PRIMARY KEY topilmadi. Tahrirlash va o'chirish uchun PRIMARY KEY kerak.
        </div>
      )}

      <div className="neo-card p-4 md:p-5">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <form onSubmit={onSearch} className="flex gap-2 flex-1 min-w-[260px] max-w-xl">
            <div className="relative flex items-center flex-1">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 z-10" />
              <input className="neo-input pl-11 pr-4" placeholder="Barcha ustunlar bo'yicha qidirish..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
            </div>
            <button type="submit" className="neo-btn px-4 py-2.5  font-medium">Qidirish</button>
            {search && <button type="button" onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }} className="neo-btn px-3 py-2.5 ">Tozalash</button>}
          </form>
          <div className="text-sm ml-auto" style={{color:'var(--muted)'}}>Jami: <span className="font-semibold" style={{color:'var(--text)'}}>{total}</span> ta qator</div>
        </div>

        <div className="overflow-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[700px] lg:min-w-0 table-grid">
            <thead>
              <tr className="text-left border-b" style={{color:'var(--muted)', borderColor:'var(--border)'}}>
                <th className="px-4 py-3 font-semibold w-28 sticky-first-col">Amallar</th>
                {columns.map(col => (
                  <th key={col.Field} className="px-4 py-3 font-semibold cursor-pointer select-none hover:" onClick={() => toggleSort(col.Field)}>
                    <div className="flex items-center gap-1.5">
                      {col.Key === 'PRI' && <KeyRound size={13} style={{ color: '#f39c12' }} />}
                      <span>{col.Field}</span>
                      {sortBy === col.Field && <span className="">{sortDir === 'asc' ? '▲' : '▼'}</span>}
                    </div>
                    <div className="text-[10px] font-normal ">{col.Type}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <motion.tbody variants={stagger} initial="hidden" animate="show">
              {loading && <tr><td colSpan={Math.max(columns.length + 1, 2)}><SkeletonRows rows={6} columns={Math.max(columns.length + 1, 2)} /></td></tr>}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={columns.length + 1} className="px-4 py-12 text-center ">Ma'lumot topilmadi</td></tr>
              )}
              {!loading && rows.map((row, idx) => {
                const pkVal = primaryKey ? row[primaryKey] : idx;
                const isEditing = editing && primaryKey && editing.pkValue === row[primaryKey];
                return (
                  <motion.tr key={String(pkVal) + '-' + idx} variants={item}
                    className="border-b last:border-0 hover:glow-accent" style={{ borderColor: 'var(--border)', background: isEditing ? 'var(--gradient)' : 'transparent' }}>
                    <td className="px-3 py-2 sticky-first-col">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <button onClick={requestSave} className="neo-btn p-2 text-[#27ae60]" title="Saqlash"><Save size={15} /></button>
                          <button onClick={cancelEdit} className="neo-btn p-2 " title="Bekor qilish"><X size={15} /></button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button onClick={() => startEdit(row)} className="neo-btn p-2 " title="Tahrirlash" disabled={!primaryKey}><Pencil size={15} /></button>
                          <button onClick={() => setDeleteRow(row)} className="neo-btn p-2 text-[#e74c3c]" title="O'chirish" disabled={!primaryKey}><Trash2 size={15} /></button>
                        </div>
                      )}
                    </td>
                    {columns.map(col => {
                      const f = col.Field;
                      const isPk = col.Key === 'PRI';
                      return (
                        <td key={f} className="px-4 py-2 ">
                          {isEditing ? (
                            isPk && (col.Extra || '').includes('auto_increment') ? (
                              <span className="">{displayValue(editing.values[f])}</span>
                            ) : (
                              <input
                                className="neo-input py-1.5 px-2 min-w-[120px]"
                                value={editing.values[f] ?? ''}
                                onChange={e => setEditing(ed => ({ ...ed, values: { ...ed.values, [f]: e.target.value } }))}
                              />
                            )
                          ) : (
                            <span className={isPk ? 'font-semibold ' : ''}>{displayValue(row[f])}</span>
                          )}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
            </motion.tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-4 mt-4 flex-wrap">
          <div className="text-sm ">Sahifa {page} / {totalPages}</div>
          <div className="flex items-center gap-2">
            <button className="neo-btn px-3 py-2  disabled:opacity-50" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
              <ChevronLeft size={18} />
            </button>
            <span className="px-3 text-sm font-medium ">{page}</span>
            <button className="neo-btn px-3 py-2  disabled:opacity-50" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <ConfirmActionModal
        open={confirmSave}
        title="O'zgarishlarni saqlash"
        message="Haqiqatdan ham o'zgarishlarni saqlamoqchimisiz?"
        confirmText="Ha, saqlash"
        cancelText="Yo'q, bekor qilish"
        onConfirm={doSave}
        onCancel={() => { setConfirmSave(false); cancelEdit(); }}
        loading={savingEdit}
      />

      <ConfirmActionModal
        open={!!deleteRow}
        title="Qatorni o'chirish"
        message="Ushbu ma'lumotni o'chirishga ishonchingiz komilmi?"
        confirmText="Ha, o'chirish"
        cancelText="Yo'q, bekor qilish"
        danger
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setDeleteRow(null)}
      />

      <InsertRowModal
        open={showInsert}
        db={db}
        table={table}
        columns={columns}
        onClose={() => setShowInsert(false)}
        onInserted={() => { setShowInsert(false); showToast("Yangi qator qo'shildi", 'success'); load(); }}
      />
    </div>
  );
}


