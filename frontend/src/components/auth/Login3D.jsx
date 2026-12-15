import { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Database, Lock, User, LogIn, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';

export default function Login3D({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cardRef = useRef(null);
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useTransform(my, [-200, 200], [10, -10]);
  const rotateY = useTransform(mx, [-200, 200], [-10, 10]);

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set(e.clientX - (rect.left + rect.width / 2));
    my.set(e.clientY - (rect.top + rect.height / 2));
  };
  const handleMouseLeave = () => { mx.set(0); my.set(0); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { username, password });
      showToast('Tizimga muvaffaqiyatli kirildi', 'success');
      onLogin(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Tizimga kirishda xatolik yuz berdi';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'var(--bg)' }}>
      <div className="absolute top-5 right-5 z-20">
        <motion.button whileTap={{ scale: 0.9, rotate: 20 }} onClick={toggleTheme} className="neo-btn p-3" style={{ color: isDark ? '#fbbf24' : '#4a7cf7' }} title="Mavzuni almashtirish">
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </motion.button>
      </div>
      <div className="absolute inset-0 pointer-events-none">
        <motion.div className="absolute top-16 left-16 w-40 h-40 rounded-full"
          style={{ background: 'var(--panel)', boxShadow: '12px 12px 24px var(--shadow-1), -12px -12px 24px var(--shadow-2)' }}
          animate={{ y: [0, -18, 0], x: [0, 8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div className="absolute bottom-20 right-20 w-56 h-56 rounded-full"
          style={{ background: 'var(--panel)', boxShadow: '14px 14px 28px var(--shadow-1), -14px -14px 28px var(--shadow-2)' }}
          animate={{ y: [0, 20, 0], x: [0, -10, 0] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div className="absolute top-1/2 right-1/4 w-24 h-24 rounded-2xl rotate-12"
          style={{ background: 'var(--panel)', boxShadow: '8px 8px 18px var(--shadow-1), -8px -8px 18px var(--shadow-2)' }}
          animate={{ y: [0, -14, 0], rotate: [12, 20, 12] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div className="absolute bottom-1/3 left-1/4 w-16 h-16 rounded-xl -rotate-12"
          style={{ background: 'var(--panel)', boxShadow: '6px 6px 14px var(--shadow-1), -6px -6px 14px var(--shadow-2)' }}
          animate={{ y: [0, 12, 0], rotate: [-12, -4, -12] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }} />
      </div>

      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: 1000 }}
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative z-10 w-[92%] max-w-[440px] p-8 md:p-10"
      >
        <div className="neo-surface p-8 md:p-10" style={{ transform: 'translateZ(20px)' }}>
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 neo-flat">
              <Database size={36} style={{ color: 'var(--accent)' }} />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-center leading-tight" style={{ color: 'var(--text)' }}>MySQL Boshqaruv</h1>
            <p className="mt-2 text-center text-sm" style={{ color: 'var(--muted)' }}>Vizual (No-Code) ma'lumotlar bazasi tizimi</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>Login</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}><User size={18} /></span>
                <input className="neo-input pl-11" placeholder="Loginni kiriting" value={username}
                  onChange={e => setUsername(e.target.value)} autoComplete="username" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--muted)' }}>Parol</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}><Lock size={18} /></span>
                <input className="neo-input pl-11 pr-11" type={showPass ? 'text' : 'password'} placeholder="Parolni kiriting"
                  value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
                <button type="button" onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: 'var(--muted)' }}>
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-sm rounded-xl px-4 py-3" style={{ color: '#e74c3c', background: 'rgba(231,76,60,0.08)', boxShadow: 'inset 2px 2px 5px rgba(0,0,0,0.08)' }}>
                {error}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="neo-btn neo-btn-primary w-full py-3.5 font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <LogIn size={18} />
              {loading ? 'Kirilmoqda...' : 'Tizimga kirish'}
            </motion.button>
          </form>

          <p className="text-center text-xs mt-6" style={{ color: 'var(--muted)' }}>
            Xavfsiz ulanish • JWT himoyalangan
          </p>
        </div>
      </motion.div>
    </div>
  );
}
