import { motion, AnimatePresence } from 'framer-motion';
import { tapScale } from '../ui/animations';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

export default function ConfirmActionModal({
  open,
  title = "Tasdiqlash",
  message,
  confirmText = "Ha",
  cancelText = "Yo'q, bekor qilish",
  danger = false,
  onConfirm,
  onCancel,
  loading = false,
}) {
  useBodyScrollLock(open);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 backdrop-blur-md"
            style={{ background: 'var(--overlay)' }}
            onClick={onCancel}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-lg mx-4 max-h-[85vh] flex flex-col overflow-hidden glass-panel p-5 sm:p-6"
          >
            <h3 className="text-lg sm:text-xl font-bold mb-3 pr-8" style={{ color: 'var(--text)' }}>{title}</h3>
            <p className="leading-relaxed mb-6 text-sm sm:text-base" style={{ color: 'var(--muted)' }}>{message}</p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 mt-auto">
              <motion.button whileTap={tapScale} onClick={onCancel} disabled={loading} className="neo-btn px-5 py-2.5 font-medium disabled:opacity-60">
                {cancelText}
              </motion.button>
              <motion.button whileTap={tapScale} onClick={onConfirm} disabled={loading}
                className={`neo-btn px-5 py-2.5 font-semibold disabled:opacity-60 ${danger ? 'neo-btn-danger' : 'neo-btn-primary'}`}>
                {loading ? 'Bajarilmoqda...' : confirmText}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
