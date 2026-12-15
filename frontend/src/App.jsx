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
import api from './services/api';
import { useTheme } from './context/ThemeContext';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
  });
  const [view, setView] = useState('dashboard');
  const [selectedDb, setSelectedDb] = useState(null);
  const [selectedTable, setSelectedTable] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const { theme } = useTheme();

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

  if (!token) {
    return <Login3D onLogin={handleLogin} />;
  }

  const pageKey = `${view}-${selectedDb || ''}-${selectedTable || ''}`;

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg)' }}>
      <Sidebar
        open={sidebarOpen}
        view={view}
        setView={(v) => { setView(v); if (v === 'databases') { setSelectedTable(null); } }}
        selectedDb={selectedDb}
        selectedTable={selectedTable}
        onLogout={handleLogout}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          user={user}
          onToggleSidebar={() => setSidebarOpen(v => !v)}
          selectedDb={selectedDb}
          selectedTable={selectedTable}
          view={view}
          onNavigate={(v) => setView(v)}
          onGoDb={() => { setSelectedTable(null); setView('tables'); }}
          onOpenProfile={() => setShowProfile(true)}
        />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div key={pageKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}>
              {view === 'dashboard' && <ActivityDashboard onOpenDatabases={() => setView('databases')} selectedDb={selectedDb} onOpenDb={openDatabase} onOpenTable={(db, t) => { setSelectedDb(db); setSelectedTable(t); setView('data'); }} />}
              {view === 'databases' && <DatabaseList onOpen={openDatabase} />}
              {view === 'tables' && selectedDb && (
                <TableList db={selectedDb} onOpenTable={openTable} onBack={() => setView('databases')} />
              )}
              {view === 'data' && selectedDb && selectedTable && (
                <DataGrid db={selectedDb} table={selectedTable} onBack={() => setView('tables')} />
              )}
              {view === 'query' && selectedDb && (
                <VisualQueryBuilder db={selectedDb} onBack={() => setView('tables')} />
              )}
              {view === 'diagram' && selectedDb && (
                <ERDiagram db={selectedDb} onBack={() => setView('tables')} />
              )}
              {view === 'query' && !selectedDb && (
                <div className="neo-card p-8 text-center max-w-xl mx-auto mt-10">
                  <h2 className="text-xl font-semibold mb-2" style={{color:'var(--text)'}}>Avval ma'lumotlar bazasini tanlang</h2>
                  <p className="mb-4" style={{color:'var(--muted)'}}>Vizual so'rovlar yaratish uchun bazalardan birini oching.</p>
                  <button className="neo-btn neo-btn-primary px-5 py-2" onClick={() => setView('databases')}>Bazalarga o'tish</button>
                </div>
              )}
              {(view === 'tables' || view === 'diagram') && !selectedDb && (
                <div className="neo-card p-8 text-center max-w-xl mx-auto mt-10">
                  <h2 className="text-xl font-semibold mb-2" style={{color:'var(--text)'}}>Baza tanlanmagan</h2>
                  <p className="mb-4" style={{color:'var(--muted)'}}>Davom etish uchun avval bazani tanlang.</p>
                  <button className="neo-btn neo-btn-primary px-5 py-2 mt-2" onClick={() => setView('databases')}>Bazalarga o'tish</button>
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
