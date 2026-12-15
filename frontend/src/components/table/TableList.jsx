import { useEffect, useState } from 'react';
import { Plus, Table2, Trash2, Eye, Pencil, RefreshCw, Search, ArrowLeft, Settings2, Database } from 'lucide-react';
import api from '../../services/api';
import CreateTableModal from './CreateTableModal';
import TableStructureModal from './TableStructureModal';
import ConfirmActionModal from '../data/ConfirmActionModal';
import { useToast } from '../../context/ToastContext';

export default function TableList({ db, onOpenTable, onBack }) {
  const { showToast } = useToast();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [structureTable, setStructureTable] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/tables`);
      setTables(res.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Jadvallarni yuklab bo\'lmadi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [db]);

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(toDelete.name)}`);
      showToast(`"${toDelete.name}" jadvali o'chirildi`, 'success');
      setToDelete(null);
      load();
    } catch (e) {
      const msg = e.response?.data?.message || "O'chirishda xatolik";
      setError(msg); showToast(msg,'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = tables.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button onClick={onBack} className="neo-btn p-2.5 mt-1 "><ArrowLeft size={18} /></button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1" style={{color:'var(--muted)'}}><Database size={14} /> {db}</div>
            <h2 className="text-2xl font-bold" style={{color:'var(--text)'}}>Jadvallar</h2>
            <p className="mt-1" style={{color:'var(--muted)'}}>Tanlangan bazadagi jadvallar ro'yxati</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="neo-btn px-4 py-2.5 flex items-center gap-2" style={{color:'var(--muted)'}}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Yangilash
          </button>
          <button onClick={() => setShowCreate(true)} className="neo-btn neo-btn-primary px-4 py-2.5 flex items-center gap-2">
            <Plus size={18} /> Yangi jadval
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl text-[#e74c3c]" style={{background:'rgba(231,76,60,0.1)'}}>{error}</div>}

      <div className="neo-card p-4 md:p-5">
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{color:'var(--muted)'}} />
            <input className="neo-input pl-11" placeholder="Jadval nomini qidirish..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="text-sm ml-auto" style={{color:'var(--muted)'}}>{filtered.length} ta jadval</div>
        </div>

        <div className="overflow-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left border-b" style={{color:'var(--muted)', borderColor:'var(--border)'}}>
                <th className="px-4 py-3 font-semibold">Jadval nomi</th>
                <th className="px-4 py-3 font-semibold">Qatorlar soni</th>
                <th className="px-4 py-3 font-semibold">Dvijok (Engine)</th>
                <th className="px-4 py-3 font-semibold">Collation</th>
                <th className="px-4 py-3 font-semibold text-right">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="px-4 py-10 text-center" style={{color:'var(--muted)'}}>Yuklanmoqda...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-12 text-center">
                  <Table2 size={44} className="mx-auto mb-3" style={{color:'var(--muted)'}} />
                  <div style={{color:'var(--text)'}}>Jadvallar topilmadi</div>
                  <div className="text-xs mt-1" style={{color:'var(--muted)'}}>Yangi jadval yaratib boshlang</div>
                </td></tr>
              )}
              {!loading && filtered.map(t => (
                <tr key={t.name} className="border-b last:border-0 hover:opacity-90" style={{borderColor:'var(--border)'}}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg neo-flat flex items-center justify-center "><Table2 size={17} /></div>
                      <span className="font-semibold" style={{color:'var(--text)'}}>{t.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3" style={{color:'var(--muted)'}}>{t.rowCount}</td>
                  <td className="px-4 py-3" style={{color:'var(--muted)'}}>{t.engine}</td>
                  <td className="px-4 py-3" style={{color:'var(--muted)'}}>{t.collation}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => onOpenTable(t.name)} className="neo-btn px-3 py-2 text-sm font-medium flex items-center gap-1.5" style={{color:'var(--accent)'}}>
                        <Eye size={15} /> Ko'rish
                      </button>
                      <button onClick={() => setStructureTable(t.name)} className="neo-btn px-3 py-2 text-sm flex items-center gap-1.5" style={{color:'var(--muted)'}}>
                        <Settings2 size={15} /> Tuzilma
                      </button>
                      <button onClick={() => setToDelete(t)} className="neo-btn p-2 text-[#e74c3c]" title="O'chirish">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CreateTableModal open={showCreate} db={db} onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); load(); showToast('Jadval muvaffaqiyatli yaratildi','success'); }} />

      <TableStructureModal open={!!structureTable} db={db} table={structureTable} onClose={() => setStructureTable(null)} onChanged={load} />

      <ConfirmActionModal
        open={!!toDelete}
        title="Jadvalni o'chirish"
        message={toDelete ? `"${toDelete.name}" jadvalini o'chirishga ishonchingiz komilmi? Jadvaldagi barcha ma'lumotlar yo'qoladi.` : ''}
        confirmText="Ha, o'chirish"
        cancelText="Yo'q, bekor qilish"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}


