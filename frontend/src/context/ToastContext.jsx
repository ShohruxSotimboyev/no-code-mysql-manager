import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
const colors = { success: '#22c55e', error: '#ef4444', info: '#4a7cf7' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);

  const remove = (id) => setToasts(t => t.filter(x => x.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-3 w-[min(360px,calc(100vw-2rem))] pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => {
            const Icon = icons[t.type] || Info;
            return (
              <motion.div key={t.id}
                initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="pointer-events-auto neo-card p-4 flex items-start gap-3 border border-white/10"
                style={{ background: 'var(--panel)' }}>
                <Icon size={20} style={{ color: colors[t.type] || colors.info }} className="shrink-0 mt-0.5" />
                <div className="text-sm flex-1" style={{ color: 'var(--text)' }}>{t.message}</div>
                <button onClick={() => remove(t.id)} style={{ color: 'var(--muted)' }} className="hover:opacity-80"><X size={16} /></button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
