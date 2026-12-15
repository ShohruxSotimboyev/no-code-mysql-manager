import { Database, LayoutDashboard, Table2, SearchCode, LogOut, HardDrive, GitBranch } from 'lucide-react';

const Item = ({ icon: Icon, label, active, onClick, indent }) => (
  <button onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${indent ? 'pl-8 text-sm' : ''}`}
    style={active ? { boxShadow: 'inset 4px 4px 8px var(--inset-1), inset -4px -4px 8px var(--inset-2)', background: 'var(--panel)', color: 'var(--accent)', fontWeight: 600 } : { color: 'var(--muted)' }}>
    <Icon size={indent ? 17 : 20} />
    <span className="truncate">{label}</span>
  </button>
);

export default function Sidebar({ open, view, setView, selectedDb, selectedTable, onLogout }) {
  return (
    <aside className={`${open ? 'w-72' : 'w-0 md:w-0'} transition-all duration-300 overflow-hidden shrink-0`}
      style={{ background: 'var(--bg)' }}>
      <div className="h-full w-72 p-5 flex flex-col" style={{ boxShadow: '6px 0 18px var(--shadow-1)' }}>
        <div className="flex items-center gap-3 px-2 py-4 mb-6">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center neo-flat">
            <Database style={{ color: 'var(--accent)' }} size={24} />
          </div>
          <div>
            <div className="font-bold leading-tight" style={{ color: 'var(--text)' }}>No-Code MySQL</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>Boshqaruv tizimi</div>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <div className="text-[11px] uppercase tracking-wider px-3 mb-2 font-semibold" style={{ color: 'var(--muted)' }}>Asosiy</div>
          <Item icon={LayoutDashboard} label="Boshqaruv paneli" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
          <Item icon={HardDrive} label="Ma'lumotlar bazalari" active={view === 'databases'} onClick={() => setView('databases')} />

          {selectedDb && (
            <>
              <div className="text-[11px] uppercase tracking-wider px-3 mt-5 mb-2 font-semibold truncate" style={{ color: 'var(--muted)' }}>Baza: {selectedDb}</div>
              <Item icon={Table2} label="Jadvallar" active={view === 'tables'} onClick={() => setView('tables')} indent />
              <Item icon={SearchCode} label="Vizual so'rov" active={view === 'query'} onClick={() => setView('query')} indent />
              <Item icon={GitBranch} label="ER-Diagramma" active={view === 'diagram'} onClick={() => setView('diagram')} indent />
            </>
          )}
          {selectedTable && (
            <div className="mx-3 mt-4 p-3 rounded-xl text-xs" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)', color: 'var(--muted)' }}>
              <span style={{ color: 'var(--muted)' }}>Tanlangan jadval:</span>
              <div className="font-semibold mt-1 truncate" style={{ color: 'var(--accent)' }}>{selectedTable}</div>
            </div>
          )}
        </nav>

        <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          <button onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition hover:opacity-90"
            style={{ color: '#e74c3c' }}>
            <LogOut size={20} />
            <span>Chiqish</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
