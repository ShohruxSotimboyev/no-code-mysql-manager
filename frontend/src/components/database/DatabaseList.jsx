import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Database, Trash2, FolderOpen, RefreshCw, Search } from 'lucide-react';
import api from '../../services/api';
import CreateDatabaseModal from './CreateDatabaseModal';
import ConfirmActionModal from '../data/ConfirmActionModal';
import { useToast } from '../../context/ToastContext';
import { MotionGroup, tapScale } from '../ui/animations';
import { SkeletonCards } from '../ui/Skeleton';

export default function DatabaseList({ onOpen }) {
  const { showToast } = useToast();
  const [dbs, setDbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/databases');
      setDbs(res.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Bazalarni yuklab bo\'lmadi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/databases/${encodeURIComponent(toDelete.name)}`);
      showToast(`"${toDelete.name}" bazasi o'chirildi`, 'success');
      setToDelete(null);
      load();
    } catch (e) {
      const msg = e.response?.data?.message || "O'chirishda xatolik";
      setError(msg);
      showToast(msg,'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = dbs.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold" style={{color:'var(--text)'}}>Ma'lumotlar bazalari</h2>
          <p className="mt-1" style={{color:'var(--muted)'}}>Barcha bazalarni ko'ring, yarating yoki o'chiring</p>
        </div>
        <div className="flex gap-3">
          <motion.button whileTap={tapScale} onClick={load} className="neo-btn px-4 py-2.5 flex items-center gap-2" style={{color:'var(--muted)'}}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Yangilash
          </motion.button>
          <motion.button whileTap={tapScale} onClick={() => setShowCreate(true)} className="neo-btn neo-btn-primary px-4 py-2.5 flex items-center gap-2">
            <Plus size={18} /> Yangi baza yaratish
          </motion.button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl text-[#e74c3c]" style={{background:'rgba(231,76,60,0.1)'}}>{error}</div>}

      <div className="neo-card p-4 md:p-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex items-center flex-1 max-w-md">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 z-10" />
            <input className="neo-input pl-11 pr-4" placeholder="Baza nomini qidirish..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="text-sm ml-auto" style={{color:'var(--muted)'}}>{filtered.length} ta baza</div>
        </div>

        {loading ? (
          <SkeletonCards count={3} />
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Database size={48} className="mx-auto mb-4" style={{color:'var(--muted)'}} />
            <p className="text-lg" style={{color:'var(--text)'}}>Hozircha bazalar topilmadi</p>
            <p className="text-sm mt-1" style={{color:'var(--muted)'}}>Yangi baza yaratish uchun yuqoridagi tugmani bosing</p>
          </div>
        ) : (
          <MotionGroup className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((db) => (
              <motion.div key={db.name} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                whileHover={{ y: -5, scale: 1.01 }} whileTap={tapScale}
                className="neo-card p-5 group hover:glow-accent">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: 'var(--panel)', boxShadow: 'inset 4px 4px 8px var(--shadow-1), inset -4px -4px 8px var(--shadow-2)' }}>
                      <Database style={{color:'var(--accent)'}} size={22} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold truncate" style={{color:'var(--text)'}} title={db.name}>{db.name}</h3>
                      <p className="text-sm" style={{color:'var(--muted)'}}>{db.tablesCount} ta jadval</p>
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-2">
                  <button onClick={() => onOpen(db.name)}
                    className="neo-btn neo-btn-primary flex-1 py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
                    <FolderOpen size={16} /> Ochish
                  </button>
                  <motion.button whileTap={tapScale} onClick={() => setToDelete(db)} title="O'chirish"
                    className="neo-btn p-2.5" style={{ color: 'var(--danger)' }}>
                    <Trash2 size={18} />
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </MotionGroup>
        )}
      </div>

      <CreateDatabaseModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); showToast("Yangi baza muvaffaqiyatli yaratildi", 'success'); }} />

      <ConfirmActionModal
        open={!!toDelete}
        title="Bazani o'chirish"
        message={toDelete ? `"${toDelete.name}" ma'lumotlar bazasini o'chirishga ishonchingiz komilmi? Bu amal barcha jadvallar va ma'lumotlarni butunlay o'chiradi!` : ''}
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



