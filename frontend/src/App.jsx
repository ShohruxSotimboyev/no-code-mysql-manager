import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Login3D from './components/auth/Login3D';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import ActivityDashboard from './components/dashboard/ActivityDashboard';
import DatabaseList from './components/database/DatabaseList';
import TableList from './components/table/TableList';
import DataGrid from './components/data/DataGrid';
import VisualQueryBuilder from './components/query/VisualQueryBuilder';
import ERDiagram from './components/diagram/ERDiagram';
import ProfileModal from './components/profile/ProfileModal';
import SqlConsole from './components/studio/SqlConsole';
import ViewsPanel from './components/studio/ViewsPanel';
import TransferPanel from './components/studio/TransferPanel';
import api from './services/api';
import useMediaQuery from './hooks/useMediaQuery';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
  });
  const [view, setView] = useState('dashboard');
  const [selectedDb, setSelectedDb] = useState(null);
  const [selectedTable, setSelectedTable] = useState(null);
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => { setSidebarOpen(!isMobile); }, [isMobile]);

  useEffect(() => {
    if (token) {
      api.get('/auth/me').then(r => {
        setUser(r.data.user);
        localStorage.setItem('user', JSON.stringify(r.data.user));
      }).catch(() => {
        handleLogout();
      });
    }
  }, []);

  const handleLogin = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    setView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setSelectedDb(null);
    setSelectedTable(null);
    setView('dashboard');
  };

  const openDatabase = (dbName) => {
    setSelectedDb(dbName);
    setSelectedTable(null);
    setView('tables');
  };

  const openTable = (tableName) => {
    setSelectedTable(tableName);
    setView('data');
  };

  const navigate = (nextView) => {
    setView(nextView);
    if (isMobile) setSidebarOpen(false);
  };

  if (!token) {
    return <Login3D onLogin={handleLogin} />;
  }

  const pageKey = `${view}-${selectedDb || ''}-${selectedTable || ''}`;

  return (
    <div className="min-h-screen flex transition-colors duration-500 ease-in-out" style={{ background: 'var(--bg)' }}>
      <AnimatePresence>
        {isMobile && sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-[#0f172a]/55 backdrop-blur-md md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>
      <Sidebar
        open={sidebarOpen}
        view={view}
        setView={(v) => { navigate(v); if (v === 'databases') setSelectedTable(null); }}
        selectedDb={selectedDb}
        selectedTable={selectedTable}
        onLogout={handleLogout}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          user={user}
          onToggleSidebar={() => setSidebarOpen(v => !v)}
          selectedDb={selectedDb}
          selectedTable={selectedTable}
          view={view}
          onNavigate={navigate}
          onGoDb={() => { setSelectedTable(null); navigate('tables'); }}
          onOpenProfile={() => setShowProfile(true)}
        />
        <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-auto transition-colors duration-500 ease-in-out">
          <AnimatePresence mode="wait">
            <motion.div key={pageKey}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
              {view === 'dashboard' && <ActivityDashboard onOpenDatabases={() => setView('databases')} selectedDb={selectedDb} onOpenDb={openDatabase} onOpenTable={(db, t) => { setSelectedDb(db); setSelectedTable(t); setView('data'); }} />}
              {view === 'databases' && <DatabaseList onOpen={openDatabase} />}
              {view === 'tables' && selectedDb && (
                <TableList db={selectedDb} onOpenTable={openTable} onBack={() => setView('databases')} />
              )}
              {view === 'data' && selectedDb && selectedTable && (
                <DataGrid db={selectedDb} table={selectedTable} onBack={() => setView('tables')} />
              )}
              {view === 'query' && selectedDb && (
                <VisualQueryBuilder db={selectedDb} onBack={() => navigate('tables')} />
              )}
              {view === 'diagram' && selectedDb && (
                <ERDiagram db={selectedDb} onBack={() => navigate('tables')} />
              )}
              {view === 'sql' && selectedDb && (
                <SqlConsole db={selectedDb} onBack={() => navigate('tables')} />
              )}
              {view === 'views' && selectedDb && (
                <ViewsPanel db={selectedDb} onBack={() => navigate('tables')} />
              )}
              {view === 'transfer' && selectedDb && (
                <TransferPanel db={selectedDb} onBack={() => navigate('tables')} />
              )}
              {['query', 'sql', 'views', 'diagram', 'transfer'].includes(view) && !selectedDb && (
                <div className="neo-card p-8 text-center max-w-xl mx-auto mt-10">
                  <h2 className="text-xl font-semibold mb-2" style={{color:'var(--text)'}}>Avval ma'lumotlar bazasini tanlang</h2>
                  <p className="mb-4" style={{color:'var(--muted)'}}>Ushbu bo'limda ishlash uchun bazalardan birini oching.</p>
                  <motion.button whileTap={{ scale: 0.96 }} className="neo-btn neo-btn-primary px-5 py-2" onClick={() => navigate('databases')}>Bazalarga o'tish</motion.button>
                </div>
              )}
              {view === 'tables' && !selectedDb && (
                <div className="neo-card p-8 text-center max-w-xl mx-auto mt-10">
                  <h2 className="text-xl font-semibold mb-2" style={{color:'var(--text)'}}>Baza tanlanmagan</h2>
                  <p className="mb-4" style={{color:'var(--muted)'}}>Davom etish uchun avval bazani tanlang.</p>
                  <motion.button whileTap={{ scale: 0.96 }} className="neo-btn neo-btn-primary px-5 py-2 mt-2" onClick={() => navigate('databases')}>Bazalarga o'tish</motion.button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ProfileModal open={showProfile} onClose={() => setShowProfile(false)} user={user} onUserUpdate={(u) => { setUser(u); localStorage.setItem('user', JSON.stringify(u)); }} />
    </div>
  );
}
