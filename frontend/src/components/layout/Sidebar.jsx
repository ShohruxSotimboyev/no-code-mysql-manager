import { motion } from 'framer-motion';
import { Database, LayoutDashboard, Table2, SearchCode, LogOut, GitBranch, TerminalSquare, Eye, Download, X } from 'lucide-react';
import useMediaQuery from '../../hooks/useMediaQuery';

const Item = ({ icon: Icon, label, active, onClick, indent }) => (
  <motion.button whileTap={{ scale: 0.96 }} onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors duration-500 ease-in-out ${indent ? 'pl-8 text-sm' : ''}`}
    style={active ? {
      boxShadow: 'inset 4px 4px 8px var(--inset-1), inset -4px -4px 8px var(--inset-2)',
      background: 'var(--gradient)', color: 'var(--accent)', fontWeight: 600,
    } : { color: 'var(--muted)' }}>
    <Icon size={indent ? 17 : 20} />
    <span className="truncate">{label}</span>
  </motion.button>
);

export default function Sidebar({ open, view, setView, selectedDb, selectedTable, onLogout, onClose }) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  return (
    <motion.aside
      initial={false}
      animate={{ x: isMobile ? (open ? 0 : '-100%') : 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className={`${isMobile ? 'fixed inset-y-0 left-0 z-40 w-72' : (open ? 'w-72' : 'w-0')} transition-[width,background-color,border-color,color] duration-500 ease-in-out overflow-hidden shrink-0 h-screen md:h-auto`}
      style={{ background: 'var(--bg)' }}
    >
      <div className="h-full w-72 p-5 flex flex-col" style={{ boxShadow: '6px 0 18px var(--shadow-1)' }}>
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center neo-flat gradient-panel">
            <Database style={{ color: 'var(--accent)' }} size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold leading-tight gradient-text">MySQL Studio</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>Professional boshqaruv</div>
          </div>
          {isMobile && (
            <motion.button whileTap={{ scale: 0.9 }} onClick={onClose} className="p-1 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Menyu yopish">
              <X size={20} />
            </motion.button>
          )}
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto scrollbar-thin">
          <div className="text-[11px] uppercase tracking-wider px-3 mb-2 font-semibold" style={{ color: 'var(--muted)' }}>Asosiy</div>
          <Item icon={LayoutDashboard} label="Boshqaruv paneli" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
          <Item icon={Database} label="Ma'lumotlar bazalari" active={view === 'databases'} onClick={() => setView('databases')} />

          {selectedDb && (
            <>
              <div className="text-[11px] uppercase tracking-wider px-3 mt-5 mb-2 font-semibold truncate" style={{ color: 'var(--muted)' }}>Baza: {selectedDb}</div>
              <Item icon={Table2} label="Jadvallar" active={view === 'tables'} onClick={() => setView('tables')} indent />
              <Item icon={TerminalSquare} label="SQL konsol" active={view === 'sql'} onClick={() => setView('sql')} indent />
              <Item icon={Eye} label="View'lar" active={view === 'views'} onClick={() => setView('views')} indent />
              <Item icon={Download} label="Eksport / Import" active={view === 'transfer'} onClick={() => setView('transfer')} indent />
              <Item icon={SearchCode} label="Vizual so'rov" active={view === 'query'} onClick={() => setView('query')} indent />
              <Item icon={GitBranch} label="ER-Diagramma" active={view === 'diagram'} onClick={() => setView('diagram')} indent />
            </>
          )}
          {selectedTable && (
            <div className="mx-3 mt-4 p-3 rounded-xl text-xs" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)', color: 'var(--muted)' }}>
              <span>Tanlangan jadval:</span>
              <div className="font-semibold mt-1 truncate" style={{ color: 'var(--accent)' }}>{selectedTable}</div>
            </div>
          )}
        </nav>

        <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          <button onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition hover:opacity-90"
            style={{ color: 'var(--danger)' }}>
            <LogOut size={20} />
            <span>Chiqish</span>
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
