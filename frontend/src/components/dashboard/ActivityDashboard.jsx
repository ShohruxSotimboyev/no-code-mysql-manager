import { useEffect, useState, useMemo } from 'react';
import { Database, Table2, Activity, RefreshCw, ArrowRight, Clock, FunctionSquare, X, FolderOpen, BarChart3, Eye, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

function StatCard({ icon: Icon, label, value, color, onClick, hint }) {
  return (
    <motion.button whileHover={{ y: -4, scale: 1.01 }} whileTap={{ scale: 0.99 }} onClick={onClick}
      className="neo-card p-5 flex items-center gap-4 text-left w-full cursor-pointer group">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
        style={{ background: 'var(--panel)', boxShadow: 'inset 4px 4px 8px var(--inset-1), inset -4px -4px 8px var(--inset-2)' }}>
        <Icon size={26} style={{ color }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm" style={{ color: 'var(--muted)' }}>{label}</div>
        <div className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{value ?? '—'}</div>
        <div className="text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--accent)' }}>{hint || "Batafsil ko'rish →"}</div>
      </div>
    </motion.button>
  );
}

const actionLabels = {
  LOGIN: 'Tizimga kirish', CREATE_DB: "Baza yaratish", DROP_DB: "Baza o'chirish", CREATE_TABLE: "Jadval yaratish",
  DROP_TABLE: "Jadval o'chirish", RENAME_TABLE: "Jadval nomini o'zgartirish", ADD_COLUMN: "Ustun qo'shish",
  DROP_COLUMN: "Ustun o'chirish", INSERT_ROW: "Qator qo'shish", UPDATE_ROW: "Qatorni yangilash", DELETE_ROW: "Qatorni o'chirish",
  RUN_QUERY: "So'rov bajarish", CREATE_FUNCTION: "Funksiya yaratish", DROP_FUNCTION: "Funksiya o'chirish", TEST_FUNCTION: "Funksiya sinovi",
  CREATE_ADMIN: "Admin qo'shish", DELETE_ADMIN: "Admin o'chirish", CHANGE_PASSWORD: "Parol o'zgartirish",
};
const actionColors = {
  LOGIN: '#6c5ce7', CREATE_DB: '#27ae60', DROP_DB: '#e74c3c', CREATE_TABLE: '#27ae60', DROP_TABLE: '#e74c3c',
  RENAME_TABLE: '#f39c12', ADD_COLUMN: '#2ecc71', DROP_COLUMN: '#e67e22', INSERT_ROW: '#3498db', UPDATE_ROW: '#f39c12',
  DELETE_ROW: '#e74c3c', RUN_QUERY: '#4a7cf7', CREATE_FUNCTION: '#8b5cf6', DROP_FUNCTION: '#ef4444', TEST_FUNCTION: '#06b6d4',
  CREATE_ADMIN: '#10b981', DELETE_ADMIN: '#ef4444', CHANGE_PASSWORD: '#6366f1',
};

function ModalShell({ open, title, subtitle, onClose, children, wide }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#0f172a]/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className={`relative w-full ${wide ? 'max-w-6xl' : 'max-w-3xl'} max-h-[90vh] overflow-hidden neo-surface flex flex-col`}>
            <div className="p-5 border-b flex items-start justify-between gap-4" style={{ borderColor: 'var(--border)' }}>
              <div>
                <h3 className="text-xl font-bold" style={{ color: 'var(--text)' }}>{title}</h3>
                {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{subtitle}</p>}
              </div>
              <button onClick={onClose} className="p-1 hover:opacity-80" style={{ color: 'var(--muted)' }}><X size={22} /></button>
            </div>
            <div className="flex-1 overflow-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default function ActivityDashboard({ onOpenDatabases, selectedDb, onOpenDb, onOpenTable }) {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dbDetails, setDbDetails] = useState([]);
  const [showDbModal, setShowDbModal] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showFnModal, setShowFnModal] = useState(false);
  const [tablesOverview, setTablesOverview] = useState([]);
  const [tablesDb, setTablesDb] = useState('');
  const [loadingTables, setLoadingTables] = useState(false);

  const [routines, setRoutines] = useState([]);
  const [fnDb, setFnDb] = useState('');
  const [loadingFns, setLoadingFns] = useState(false);
  const [fnTest, setFnTest] = useState({ name: '', args: {}, result: null, running: false });
  const [newFn, setNewFn] = useState({ name: '', returnType: 'VARCHAR', params: [{ name: 'qiymat', type: 'INT' }], conditions: [{ param: 'qiymat', op: '>=', value: '0', result: 'Natija' }], defaultResult: 'Noma\'lum' });
  const [creatingFn, setCreatingFn] = useState(false);

  const [logFilter, setLogFilter] = useState('ALL');
  const [logSearch, setLogSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, l] = await Promise.all([api.get('/databases/stats'), api.get('/databases/logs')]);
      setStats(s.data);
      setLogs(l.data);
    } catch (e) {
      setError(e.response?.data?.message || "Ma'lumotlarni yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openDbDetails = async () => {
    setShowDbModal(true);
    try { const r = await api.get('/databases/stats/details'); setDbDetails(r.data); }
    catch (e) { showToast(e.response?.data?.message || 'Bazalar tafsilotini yuklab bo\'lmadi', 'error'); }
  };

  const openTablesModal = async () => {
    const db = selectedDb || dbDetails[0]?.name || tablesDb;
    if (!db) { showToast("Avval baza tanlang yoki bazalar kartasini oching", 'info'); onOpenDatabases(); return; }
    setTablesDb(db);
    setShowTableModal(true);
    await loadTablesForDb(db);
  };
  const loadTablesForDb = async (db) => {
    if (!db) return;
    setLoadingTables(true);
    try { const r = await api.get(`/databases/${encodeURIComponent(db)}/tables/overview`); setTablesOverview(r.data); setTablesDb(db); }
    catch (e) { showToast(e.response?.data?.message || 'Jadvallarni yuklab bo\'lmadi', 'error'); }
    finally { setLoadingTables(false); }
  };

  const openFnModal = async () => {
    const db = selectedDb || fnDb;
    setFnDb(db || '');
    setShowFnModal(true);
    if (db) loadFns(db);
  };
  const loadFns = async (db) => {
    if (!db) return;
    setLoadingFns(true);
    try { const r = await api.get(`/databases/${encodeURIComponent(db)}/query/routines`); setRoutines(r.data); }
    catch (e) { showToast(e.response?.data?.message || 'Funksiyalarni yuklab bo\'lmadi', 'error'); }
    finally { setLoadingFns(false); }
  };

  const runFnTest = async () => {
    const fn = routines.find(x => x.name === fnTest.name);
    if (!fn || !fnDb) return;
    setFnTest(s => ({ ...s, running: true, result: null }));
    try {
      const args = (fn.params || []).map(p => fnTest.args[p.name] ?? '');
      const r = await api.post(`/databases/${encodeURIComponent(fnDb)}/query/routines/test`, { name: fn.name, args });
      setFnTest(s => ({ ...s, result: r.data.result, running: false }));
      showToast("Funksiya muvaffaqiyatli bajarildi", 'success');
      load();
    } catch (e) {
      showToast(e.response?.data?.message || 'Funksiyani bajarishda xatolik', 'error');
      setFnTest(s => ({ ...s, running: false }));
    }
  };

  const createFn = async () => {
    if (!fnDb) return showToast('Avval bazani tanlang', 'error');
    if (!newFn.name.trim()) return showToast('Funksiya nomini kiriting', 'error');
    setCreatingFn(true);
    try {
      await api.post(`/databases/${encodeURIComponent(fnDb)}/query/routines/create-function`, newFn);
      showToast("Yangi funksiya yaratildi", 'success');
      setNewFn({ name: '', returnType: 'VARCHAR', params: [{ name: 'qiymat', type: 'INT' }], conditions: [{ param: 'qiymat', op: '>=', value: '0', result: 'Natija' }], defaultResult: "Noma'lum" });
      loadFns(fnDb); load();
    } catch (e) { showToast(e.response?.data?.message || 'Funksiya yaratishda xatolik', 'error'); }
    finally { setCreatingFn(false); }
  };

  const formatTime = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleString('uz-UZ', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit' });
  };

  const actionGroups = useMemo(() => {
    const g = { CREATE: 0, INSERT: 0, UPDATE: 0, DELETE: 0, QUERY: 0, OTHER: 0 };
    logs.forEach(l => {
      const t = l.actionType || '';
      if (t.startsWith('CREATE')) g.CREATE++; else if (t.includes('INSERT')) g.INSERT++; else if (t.includes('UPDATE') || t.includes('RENAME') || t.includes('CHANGE')) g.UPDATE++;
      else if (t.includes('DELETE') || t.includes('DROP')) g.DELETE++; else if (t.includes('QUERY') || t.includes('TEST')) g.QUERY++; else g.OTHER++;
    });
    return g;
  }, [logs]);

  const filteredLogs = useMemo(() => logs.filter(l => {
    const t = l.actionType || '';
    const matchGroup = logFilter === 'ALL' || (logFilter === 'CREATE' && t.startsWith('CREATE')) || (logFilter === 'INSERT' && t.includes('INSERT'))
      || (logFilter === 'UPDATE' && (t.includes('UPDATE') || t.includes('RENAME') || t.includes('CHANGE'))) || (logFilter === 'DELETE' && (t.includes('DELETE') || t.includes('DROP')))
      || (logFilter === 'QUERY' && (t.includes('QUERY') || t.includes('TEST')));
    const q = logSearch.toLowerCase();
    const matchSearch = !q || [l.user, l.actionType, l.targetDb, l.targetTable, l.details].some(v => String(v||'').toLowerCase().includes(q));
    return matchGroup && matchSearch;
  }), [logs, logFilter, logSearch]);

  const fnCount = routines.filter(r => r.type === 'FUNCTION').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Boshqaruv paneli</h2>
          <p className="mt-1" style={{ color: 'var(--muted)' }}>Tizim holati va so'nggi harakatlar tarixi</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="neo-btn px-4 py-2.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Yangilash
          </button>
          <button onClick={onOpenDatabases} className="neo-btn neo-btn-primary px-4 py-2.5 flex items-center gap-2">
            Bazalarga o'tish <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl" style={{ background: 'rgba(231,76,60,0.1)', color: '#e74c3c' }}>{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard icon={Database} label="Jami ma'lumotlar bazalari" value={stats?.totalDatabases} color="#4a7cf7" onClick={openDbDetails} />
        <StatCard icon={Table2} label="Jami jadvallar" value={stats?.totalTables} color="#27ae60" onClick={openTablesModal} hint="Tanlangan bazadagi jadvallar →" />
        <StatCard icon={Activity} label="Bugungi harakatlar" value={stats?.totalActionsToday} color="#f39c12" onClick={() => setShowLogsModal(true)} hint="Harakatlar tahlili →" />
        <StatCard icon={FunctionSquare} label="SQL funksiyalar" value={fnDb ? fnCount : '—'} color="#8b5cf6" onClick={openFnModal} hint="Funksiyalarni boshqarish →" />
      </div>

      <div className="neo-card p-5 md:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center neo-flat" style={{ color: 'var(--accent)' }}>
            <Clock size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Harakatlar tarixi</h3>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Tizim orqali bajarilgan barcha amallar</p>
          </div>
        </div>

        <div className="overflow-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="text-left border-b" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                <th className="px-4 py-3 font-semibold">Vaqt</th>
                <th className="px-4 py-3 font-semibold">Foydalanuvchi</th>
                <th className="px-4 py-3 font-semibold">Amal turi</th>
                <th className="px-4 py-3 font-semibold">Baza</th>
                <th className="px-4 py-3 font-semibold">Jadval</th>
                <th className="px-4 py-3 font-semibold">Tafsilot</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="px-4 py-10 text-center" style={{ color: 'var(--muted)' }}>Yuklanmoqda...</td></tr>}
              {!loading && logs.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center" style={{ color: 'var(--muted)' }}>Hozircha harakatlar yo'q</td></tr>}
              {!loading && logs.slice(0, 12).map((log) => (
                <tr key={log.id} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--muted)' }}>{formatTime(log.timestamp)}</td>
                  <td className="px-4 py-3 font-medium" style={{ color: 'var(--text)' }}>{log.user || 'admin'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold text-white" style={{ background: actionColors[log.actionType] || '#7b8aa0' }}>
                      {actionLabels[log.actionType] || log.actionType}
                    </span>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{log.targetDb || '-'}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{log.targetTable || '-'}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--muted)' }}>{log.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ModalShell open={showDbModal} onClose={() => setShowDbModal(false)} title="Ma'lumotlar bazalari tafsiloti" subtitle="Barcha bazalar, hajmi va jadvallar soni">
        <div className="overflow-auto rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[700px]">
            <thead><tr className="text-left border-b" style={{ color:'var(--muted)', borderColor:'var(--border)' }}>
              <th className="px-4 py-3">Nomi</th><th className="px-4 py-3">Jadvallar</th><th className="px-4 py-3">Hajmi (MB)</th><th className="px-4 py-3">Kodirovka</th><th className="px-4 py-3">Amal</th>
            </tr></thead>
            <tbody>
              {dbDetails.map(db => (
                <tr key={db.name} className="border-b last:border-0" style={{ borderColor:'var(--border)' }}>
                  <td className="px-4 py-3 font-semibold" style={{ color:'var(--text)' }}>{db.name}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{db.tablesCount}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{db.sizeMb}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{db.charset}</td>
                  <td className="px-4 py-3"><button className="neo-btn px-3 py-2 text-sm flex items-center gap-1.5" style={{ color:'var(--accent)' }} onClick={() => { onOpenDb(db.name); setShowDbModal(false); }}><FolderOpen size={14}/> Ochish</button></td>
                </tr>
              ))}
              {dbDetails.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color:'var(--muted)' }}>Ma'lumot topilmadi</td></tr>}
            </tbody>
          </table>
        </div>
      </ModalShell>

      <ModalShell open={showTableModal} onClose={() => setShowTableModal(false)} title="Jadvallar tafsiloti" subtitle={`Tanlangan baza: ${tablesDb || '—'}`}>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <label className="text-sm" style={{ color:'var(--muted)' }}>Baza:</label>
          <select className="neo-input max-w-xs" value={tablesDb} onChange={e => { setTablesDb(e.target.value); loadTablesForDb(e.target.value); }}>
            <option value="">Tanlang</option>
            {(dbDetails.length ? dbDetails : (stats ? [] : [])).map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
            {!dbDetails.length && selectedDb && <option value={selectedDb}>{selectedDb}</option>}
          </select>
          {!dbDetails.length && <button className="neo-btn px-3 py-2 text-sm" onClick={openDbDetails}>Bazalarni yuklash</button>}
        </div>
        <div className="overflow-auto rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[700px]">
            <thead><tr className="text-left border-b" style={{ color:'var(--muted)', borderColor:'var(--border)' }}>
              <th className="px-4 py-3">Jadval</th><th className="px-4 py-3">Qatorlar (aniq)</th><th className="px-4 py-3">Engine</th><th className="px-4 py-3">Hajmi (MB)</th><th className="px-4 py-3">Amal</th>
            </tr></thead>
            <tbody>
              {loadingTables && <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color:'var(--muted)' }}>Yuklanmoqda...</td></tr>}
              {!loadingTables && tablesOverview.map(t => (
                <tr key={t.name} className="border-b last:border-0" style={{ borderColor:'var(--border)' }}>
                  <td className="px-4 py-3 font-semibold" style={{ color:'var(--text)' }}>{t.name}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{t.rowCount}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{t.engine}</td>
                  <td className="px-4 py-3" style={{ color:'var(--muted)' }}>{t.sizeMb}</td>
                  <td className="px-4 py-3"><button className="neo-btn px-3 py-2 text-sm flex items-center gap-1.5" style={{ color:'var(--accent)' }} onClick={() => { onOpenTable(tablesDb, t.name); setShowTableModal(false); }}><Eye size={14}/> Ochish</button></td>
                </tr>
              ))}
              {!loadingTables && tablesOverview.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color:'var(--muted)' }}>Jadval topilmadi</td></tr>}
            </tbody>
          </table>
        </div>
      </ModalShell>

      <ModalShell open={showLogsModal} onClose={() => setShowLogsModal(false)} title="Harakatlar tahlili" subtitle="Amallar bo'yicha guruhlangan hisobot" wide>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          {[['CREATE','Yaratish','#27ae60'],['INSERT',"Qo'shish",'#3498db'],['UPDATE','Yangilash','#f39c12'],['DELETE',"O'chirish",'#e74c3c'],['QUERY',"So'rov",'#4a7cf7']].map(([k,label,c]) => (
            <button key={k} onClick={() => setLogFilter(k)} className="neo-card p-4 text-left">
              <div className="text-xs" style={{ color:'var(--muted)' }}>{label}</div>
              <div className="text-2xl font-bold" style={{ color:c }}>{actionGroups[k] || 0}</div>
            </button>
          ))}
        </div>
        <div className="flex gap-3 mb-4 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color:'var(--muted)' }} />
            <input className="neo-input pl-9" placeholder="Qidirish (user, baza, tafsilot)..." value={logSearch} onChange={e=>setLogSearch(e.target.value)} />
          </div>
          <select className="neo-input max-w-[200px]" value={logFilter} onChange={e=>setLogFilter(e.target.value)}>
            <option value="ALL">Barchasi</option>
            <option value="CREATE">CREATE</option>
            <option value="INSERT">INSERT</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="QUERY">QUERY</option>
          </select>
        </div>
        <div className="overflow-auto rounded-xl max-h-[50vh]" style={{ boxShadow: 'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
          <table className="w-full text-sm min-w-[800px]">
            <thead><tr className="text-left border-b" style={{ color:'var(--muted)', borderColor:'var(--border)' }}>
              <th className="px-4 py-3">Vaqt</th><th className="px-4 py-3">Foydalanuvchi</th><th className="px-4 py-3">Amal</th><th className="px-4 py-3">Baza</th><th className="px-4 py-3">Tafsilot</th>
            </tr></thead>
            <tbody>
              {filteredLogs.map(log => (
                <tr key={log.id} className="border-b last:border-0" style={{ borderColor:'var(--border)' }}>
                  <td className="px-4 py-2 whitespace-nowrap" style={{ color:'var(--muted)' }}>{formatTime(log.timestamp)}</td>
                  <td className="px-4 py-2" style={{ color:'var(--text)' }}>{log.user}</td>
                  <td className="px-4 py-2"><span className="px-2 py-1 rounded-full text-xs text-white" style={{ background: actionColors[log.actionType] || '#7b8aa0' }}>{actionLabels[log.actionType] || log.actionType}</span></td>
                  <td className="px-4 py-2" style={{ color:'var(--muted)' }}>{log.targetDb}</td>
                  <td className="px-4 py-2" style={{ color:'var(--muted)' }}>{log.details}</td>
                </tr>
              ))}
              {filteredLogs.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color:'var(--muted)' }}>Mos yozuv topilmadi</td></tr>}
            </tbody>
          </table>
        </div>
      </ModalShell>

      <ModalShell open={showFnModal} onClose={() => setShowFnModal(false)} title="SQL Funksiyalar va Protseduralar" subtitle="Mavjud funksiyalarni ko'rish, sinash va yangisini yaratish" wide>
        <div className="flex items-end gap-3 mb-5 flex-wrap">
          <div>
            <label className="block text-sm mb-1" style={{ color:'var(--muted)' }}>Baza</label>
            <select className="neo-input min-w-[220px]" value={fnDb} onChange={e => { setFnDb(e.target.value); loadFns(e.target.value); }}>
              <option value="">Bazani tanlang</option>
              {(dbDetails.length ? dbDetails.map(d=>d.name) : (selectedDb ? [selectedDb] : [])).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button className="neo-btn px-4 py-2.5" onClick={openDbDetails}>Bazalarni yuklash</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="neo-card p-4">
            <h4 className="font-semibold mb-3" style={{ color:'var(--text)' }}>Mavjud funksiyalar</h4>
            <div className="space-y-3 max-h-[360px] overflow-auto pr-1 scrollbar-thin">
              {loadingFns && <div style={{ color:'var(--muted)' }}>Yuklanmoqda...</div>}
              {!loadingFns && routines.length === 0 && <div style={{ color:'var(--muted)' }}>Funksiyalar topilmadi.</div>}
              {routines.map(fn => (
                <div key={fn.name} className="p-3 rounded-xl" style={{ boxShadow:'inset 3px 3px 6px var(--inset-1), inset -3px -3px 6px var(--inset-2)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold" style={{ color:'var(--text)' }}>{fn.name} <span className="text-xs font-normal" style={{ color:'var(--muted)' }}>({fn.type})</span></div>
                      <div className="text-xs" style={{ color:'var(--muted)' }}>Parametrlar: {(fn.params||[]).map(p=>`${p.name}:${p.dataType}`).join(', ') || 'yo\'q'} • Qaytaradi: {fn.returnType || '-'}</div>
                    </div>
                    <button className="neo-btn px-3 py-2 text-sm" style={{ color:'var(--accent)' }} onClick={() => setFnTest(s => ({ ...s, name: fn.name, result: null }))}>Sinash</button>
                  </div>
                </div>
              ))}
            </div>
            {fnTest.name && (
              <div className="mt-4 p-4 rounded-xl" style={{ background:'rgba(74,124,247,0.06)', border:'1px solid rgba(74,124,247,0.15)' }}>
                <div className="font-semibold mb-2" style={{ color:'var(--text)' }}>Sinov: {fnTest.name}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                  {(routines.find(x=>x.name===fnTest.name)?.params || []).map(p => (
                    <input key={p.name} className="neo-input" placeholder={`${p.name} (${p.dataType})`}
                      value={fnTest.args[p.name] ?? ''} onChange={e => setFnTest(s => ({ ...s, args: { ...s.args, [p.name]: e.target.value } }))} />
                  ))}
                  {(routines.find(x=>x.name===fnTest.name)?.params || []).length === 0 && <div className="text-sm" style={{ color:'var(--muted)' }}>Parametr talab qilinmaydi.</div>}
                </div>
                <button onClick={runFnTest} disabled={fnTest.running} className="neo-btn neo-btn-primary px-4 py-2 font-medium disabled:opacity-70">{fnTest.running ? 'Bajarilmoqda...' : 'Bajarish'}</button>
                {fnTest.result !== null && fnTest.result !== undefined && <div className="mt-3 text-sm" style={{ color:'var(--text)' }}>Natija: <span className="font-bold" style={{ color:'var(--accent)' }}>{String(fnTest.result)}</span></div>}
              </div>
            )}
          </div>

          <div className="neo-card p-4">
            <h4 className="font-semibold mb-3" style={{ color:'var(--text)' }}>Yangi oddiy funksiya yaratish</h4>
            <div className="space-y-3">
              <input className="neo-input" placeholder="Funksiya nomi (masalan: bonus_foizi)" value={newFn.name} onChange={e => setNewFn({ ...newFn, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs block mb-1" style={{ color:'var(--muted)' }}>Qaytish turi</label>
                  <select className="neo-input" value={newFn.returnType} onChange={e => setNewFn({ ...newFn, returnType: e.target.value })}>
                    {['INT','DECIMAL','VARCHAR','TEXT'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs block mb-1" style={{ color:'var(--muted)' }}>Parametr nomi (1-ta)</label>
                  <input className="neo-input" value={newFn.params[0]?.name || ''} onChange={e => setNewFn({ ...newFn, params: [{ ...newFn.params[0], name: e.target.value }] })} />
                </div>
              </div>
              <div className="text-sm font-medium" style={{ color:'var(--text)' }}>Shartlar (CASE WHEN)</div>
              {newFn.conditions.map((c, i) => (
                <div key={i} className="grid grid-cols-4 gap-2">
                  <select className="neo-input" value={c.op} onChange={e => { const cond=[...newFn.conditions]; cond[i]={...cond[i], op:e.target.value}; setNewFn({...newFn, conditions:cond}); }}>
                    {['>=','>','=','<','<=','!='].map(op => <option key={op} value={op}>{op}</option>)}
                  </select>
                  <input className="neo-input" placeholder="Qiymat" value={c.value} onChange={e => { const cond=[...newFn.conditions]; cond[i]={...cond[i], value:e.target.value}; setNewFn({...newFn, conditions:cond}); }} />
                  <input className="neo-input col-span-2" placeholder="Natija" value={c.result} onChange={e => { const cond=[...newFn.conditions]; cond[i]={...cond[i], result:e.target.value}; setNewFn({...newFn, conditions:cond}); }} />
                </div>
              ))}
              <div className="flex gap-2">
                <button className="neo-btn px-3 py-2 text-sm" onClick={() => setNewFn({ ...newFn, conditions: [...newFn.conditions, { param: newFn.params[0]?.name||'qiymat', op: '>=', value: '', result: '' }] })}>+ Shart</button>
                {newFn.conditions.length > 1 && <button className="neo-btn px-3 py-2 text-sm" onClick={() => setNewFn({ ...newFn, conditions: newFn.conditions.slice(0,-1) })}>- Olib tashlash</button>}
              </div>
              <input className="neo-input" placeholder="Aks holda (ELSE) natija" value={newFn.defaultResult} onChange={e => setNewFn({ ...newFn, defaultResult: e.target.value })} />
              <button onClick={createFn} disabled={creatingFn} className="neo-btn neo-btn-primary px-5 py-2.5 font-semibold w-full disabled:opacity-70">{creatingFn ? 'Yaratilmoqda...' : 'Funksiyani yaratish'}</button>
              <p className="text-xs" style={{ color:'var(--muted)' }}>Eslatma: bu oddiy CASE-WHEN funksiyalar uchun. Murakkab funksiyalarni MySQL Workbench orqali ham qo'shishingiz mumkin.</p>
            </div>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
