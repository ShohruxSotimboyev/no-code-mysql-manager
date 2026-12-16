import { useState } from 'react';
import { Database } from 'lucide-react';
import api from '../../services/api';
import ModalShell from '../ui/ModalShell';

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
    <ModalShell
      open={open}
      onClose={close}
      title="Yangi baza yaratish"
      subtitle="Ma'lumotlar bazasi nomi va kodirovkasini kiriting"
      footer={
        <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button type="button" onClick={close} className="neo-btn px-5 py-2.5">Bekor qilish</button>
          <button type="submit" form="create-database-form" disabled={loading} className="neo-btn neo-btn-primary px-5 py-2.5 font-semibold">
            {loading ? 'Yaratilmoqda...' : 'Yaratish'}
          </button>
        </div>
      }
    >
      <form id="create-database-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl neo-flat flex items-center justify-center" style={{ color: 'var(--accent)' }}><Database size={22} /></div>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Baza nomi va kodirovkasini kiriting</p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>Baza nomi</label>
          <input className="neo-input" placeholder="masalan: maktab_db" value={name} onChange={e => setName(e.target.value)} />
          <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Faqat harf, raqam va pastki chiziq (_) ruxsat etiladi.</p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>Kodirovka (charset)</label>
          <select className="neo-input" value={charset} onChange={e => setCharset(e.target.value)}>
            <option value="utf8mb4">utf8mb4 (tavsiya etiladi)</option>
            <option value="utf8">utf8</option>
            <option value="latin1">latin1</option>
          </select>
        </div>
        {error && <div className="text-sm rounded-xl px-4 py-3" style={{ color: 'var(--danger)', background: 'rgba(220,38,38,0.08)' }}>{error}</div>}
      </form>
    </ModalShell>
  );
}
