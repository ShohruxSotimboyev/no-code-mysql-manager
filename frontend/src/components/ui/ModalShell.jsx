import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';

export default function ModalShell({ open, title, subtitle, onClose, children, wide = false, footer }) {
  useBodyScrollLock(open);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 backdrop-blur-md"
            style={{ background: 'var(--overlay)' }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className={`relative w-full mx-4 max-h-[85vh] flex flex-col overflow-hidden glass-panel ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}
          >
            <div className="sticky top-0 z-20 shrink-0 p-4 sm:p-5 border-b flex items-start justify-between gap-4 glass-header" style={{ borderColor: 'var(--border)' }}>
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-bold" style={{ color: 'var(--text)' }}>{title}</h3>
                {subtitle && <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--muted)' }}>{subtitle}</p>}
              </div>
              <motion.button whileTap={{ scale: 0.9 }} onClick={onClose} className="p-1.5 rounded-lg shrink-0" style={{ color: 'var(--muted)' }} aria-label="Yopish">
                <X size={20} />
              </motion.button>
            </div>
            <div className="flex-1 overflow-auto p-4 sm:p-5 scrollbar-thin">{children}</div>
            {footer && <div className="shrink-0 p-4 border-t glass-header" style={{ borderColor: 'var(--border)' }}>{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
