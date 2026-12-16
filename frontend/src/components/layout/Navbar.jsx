import { Menu, ChevronRight, Database, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';

export default function Navbar({ user, onToggleSidebar, selectedDb, selectedTable, view, onNavigate, onGoDb, onOpenProfile }) {
  const { isDark, toggleTheme } = useTheme();
  const titles = {
    dashboard: "Boshqaruv paneli",
    databases: "Ma'lumotlar bazalari",
    tables: "Jadvallar",
    data: "Ma'lumotlar",
    query: "Kodsiz MySQL konstruktor",
    diagram: "ER-Diagramma",
    sql: "SQL Konsol",
    views: "Virtual jadvallar (View)",
    transfer: "Eksport / Import",
  };
  const roleLabel = user?.role === 'operator' ? 'Operator' : 'Super Admin';
  return (
    <header className="px-4 md:px-6 py-4 flex items-center justify-between gap-4 sticky top-0 z-20 transition-colors duration-500 ease-in-out"
      style={{ background: 'var(--bg)', boxShadow: '0 4px 14px var(--shadow-1)', borderBottom: '1px solid var(--border)' }}>
      <div className="flex items-center gap-3 min-w-0">
        <motion.button whileTap={{ scale: 0.92 }} onClick={onToggleSidebar} className="neo-btn p-2.5 shrink-0" style={{ color: 'var(--muted)' }} aria-label="Menyu">
          <Menu size={20} />
        </motion.button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm flex-wrap" style={{ color: 'var(--muted)' }}>
            <button onClick={() => onNavigate('dashboard')} className="hover:opacity-80" style={{ color: 'var(--muted)' }}>Bosh sahifa</button>
            {selectedDb && (
              <>
                <ChevronRight size={14} />
                <button onClick={onGoDb} className="hover:opacity-80 flex items-center gap-1 truncate max-w-[160px]" style={{ color: 'var(--muted)' }}>
                  <Database size={13} /> {selectedDb}
                </button>
              </>
            )}
            {selectedTable && (
              <>
                <ChevronRight size={14} />
                <span className="font-medium truncate max-w-[160px]" style={{ color: 'var(--accent)' }}>{selectedTable}</span>
              </>
            )}
          </div>
          <h1 className="text-lg md:text-xl font-bold truncate" style={{ color: 'var(--text)' }}>{titles[view] || "Boshqaruv"}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-xl glass-panel text-xs" style={{ color: 'var(--muted)' }}>
          <span className="status-dot" /> Tizim faol
        </div>
        <motion.button
          whileTap={{ scale: 0.9, rotate: 20 }}
          onClick={toggleTheme}
          className="neo-btn p-2.5 relative overflow-hidden"
          title={isDark ? "Yorug' rejimga o'tish" : "Qorong'u rejimga o'tish"}
          style={{ color: isDark ? '#fbbf24' : 'var(--accent)' }}
        >
          <motion.div initial={false} animate={{ rotate: isDark ? 180 : 0, scale: isDark ? 1.12 : 1 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}>
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </motion.div>
        </motion.button>

        <button onClick={onOpenProfile} className="flex items-center gap-3 neo-btn px-3 py-2 rounded-xl hover:translate-y-[-1px] transition">
          <div className="hidden sm:block text-right">
            <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{user?.fullName || user?.username || 'admin'}</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>{roleLabel}</div>
          </div>
          <div className="w-10 h-10 rounded-full flex items-center justify-center neo-flat font-bold" style={{ color: 'var(--accent)' }}>
            {(user?.username || 'A').slice(0, 1).toUpperCase()}
          </div>
        </button>
      </div>
    </header>
  );
}
