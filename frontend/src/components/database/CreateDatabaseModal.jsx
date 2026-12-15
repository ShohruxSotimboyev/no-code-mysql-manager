import { useState } from 'react';
import { X, Database } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function CreateDatabaseModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [charset, setCharset] = useState('utf8mb4');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError("Baza nomini kiriting");
    setLoading(true);
    try {
      await api.post('/databases', { name: name.trim(), charset });
      setName('');
      setCharset('utf8mb4');
      onCreated();
    } catch (e) {
      setError(e.response?.data?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const close = () => { setName(''); setError(''); onClose(); };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={close} />
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="relative w-full max-w-lg neo-surface p-6 md:p-7">
            <button onClick={close} className="absolute top-4 right-4  hover:"><X size={20} /></button>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center "><Database size={22} /></div>
              <div>
                <h3 className="text-xl font-bold ">Yangi baza yaratish</h3>
                <p className="text-sm ">Ma'lumotlar bazasi nomi va kodirovkasini kiriting</p>
              </div>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium  mb-2">Baza nomi</label>
                <input className="neo-input" placeholder="masalan: maktab_db" value={name} onChange={e => setName(e.target.value)} />
                <p className="text-xs  mt-2">Faqat harf, raqam va pastki chiziq (_) ruxsat etiladi.</p>
              </div>
              <div>
                <label className="block text-sm font-medium  mb-2">Kodirovka (charset)</label>
                <select className="neo-input" value={charset} onChange={e => setCharset(e.target.value)}>
                  <option value="utf8mb4">utf8mb4 (tavsiya etiladi)</option>
                  <option value="utf8">utf8</option>
                  <option value="latin1">latin1</option>
                </select>
              </div>
              {error && <div className="text-sm text-[#e74c3c]  rounded-xl px-4 py-3">{error}</div>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={close} className="neo-btn px-5 py-2.5 ">Bekor qilish</button>
                <button type="submit" disabled={loading} className="neo-btn neo-btn-primary px-5 py-2.5 font-semibold">
                  {loading ? 'Yaratilmoqda...' : 'Yaratish'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

