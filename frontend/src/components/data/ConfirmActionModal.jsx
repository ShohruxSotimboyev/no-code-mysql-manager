import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={onCancel} />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="relative w-full max-w-md neo-surface p-6 md:p-7"
          >
            <button onClick={onCancel} className="absolute top-4 right-4  hover: p-1">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold  mb-3 pr-8">{title}</h3>
            <p className=" leading-relaxed mb-6">{message}</p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={onCancel} disabled={loading} className="neo-btn px-5 py-2.5  font-medium">
                {cancelText}
              </button>
              <button onClick={onConfirm} disabled={loading}
                className={`neo-btn px-5 py-2.5 font-semibold text-white ${danger ? 'neo-btn-danger' : 'neo-btn-primary'}`}>
                {loading ? 'Bajarilmoqda...' : confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

