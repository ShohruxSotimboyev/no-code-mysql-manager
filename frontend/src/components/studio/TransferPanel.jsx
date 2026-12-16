import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Database, Download, FileCode2, FileSpreadsheet, UploadCloud, RefreshCw, Table2, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MotionGroup, MotionItem, tapScale } from '../ui/animations';
import { SkeletonRows } from '../ui/Skeleton';

function saveBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default function TransferPanel({ db, onBack }) {
  const { showToast } = useToast();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('continue');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/studio/tables`);
      setTables(res.data);
      setSelectedTable((prev) => prev || res.data[0]?.name || '');
    } catch (e) {
      const msg = e.response?.data?.message || "Jadvallar yuklanmadi";
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [db, showToast]);

  useEffect(() => { load(); }, [load]);

  const exportTable = async (format) => {
    if (!selectedTable) return showToast('Avval jadval tanlang', 'error');
    setBusy(`${selectedTable}-${format}`);
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/studio/tables/${encodeURIComponent(selectedTable)}/export`, {
        params: { format }, responseType: 'blob',
      });
      saveBlob(new Blob([res.data]), `${selectedTable}.${format}`);
      showToast(`${selectedTable} ${format.toUpperCase()} ko'rinishida yuklab olindi`, 'success');
    } catch (e) {
      showToast(e.response?.data?.message || 'Eksport qilishda xatolik', 'error');
    } finally {
      setBusy('');
    }
  };

  const exportDatabase = async () => {
    setBusy('database');
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/studio/export/sql`, { responseType: 'blob' });
      saveBlob(new Blob([res.data]), `${db}_dump.sql`);
      showToast("Butun baza SQL fayl ko'rinishida yuklab olindi", 'success');
    } catch (e) {
      showToast(e.response?.data?.message || 'Bazani eksport qilishda xatolik', 'error');
    } finally {
      setBusy('');
    }
  };

  const importSql = async () => {
    if (!file) return showToast('Avval .sql faylni tanlang', 'error');
    setBusy('import');
    setReport(null);
    setError('');
    try {
      const text = await file.text();
      const res = await api.post(`/databases/${encodeURIComponent(db)}/studio/import/sql`, { sql: text, mode });
      setReport(res.data);
      showToast(res.data.message, res.data.errors?.length ? 'info' : 'success');
      load();
    } catch (e) {
      const msg = e.response?.data?.message || 'Import qilishda xatolik';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setBusy('');
      if (fileRef.current) fileRef.current.value = '';
      setFile(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <motion.button whileTap={tapScale} onClick={onBack} className="neo-btn p-2.5 mt-1" aria-label="Orqaga"><ArrowLeft size={18} /></motion.button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1" style={{ color: 'var(--muted)' }}><Database size={14} /> {db}</div>
            <h2 className="text-2xl font-bold gradient-text">SQL va CSV Eksport / Import</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Jadval yoki butun bazani yuklab oling, SQL fayl bilan qayta tiklang</p>
          </div>
        </div>
        <motion.button whileTap={tapScale} onClick={load} className="neo-btn px-3 py-2.5 flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Yangilash
        </motion.button>
      </div>

      {error && <div className="p-4 rounded-xl text-sm flex items-start gap-2" style={{ color: 'var(--danger)', background: 'rgba(231,76,60,0.1)' }}><AlertCircle size={17} className="shrink-0" /> {error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <Download size={19} style={{ color: 'var(--accent)' }} />
            <h3 className="font-bold" style={{ color: 'var(--text)' }}>Eksport</h3>
          </div>
          {loading ? <SkeletonRows rows={4} columns={3} /> : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Jadval</label>
                <select className="neo-input" value={selectedTable} onChange={(e) => setSelectedTable(e.target.value)}>
                  {tables.length === 0 && <option value="">Jadval topilmadi</option>}
                  {tables.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
                </select>
              </div>
              <MotionGroup className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MotionItem as="button" whileHover={{ y: -3 }} onClick={() => exportTable('sql')} disabled={!!busy || !selectedTable}
                  className="neo-btn p-4 flex flex-col items-center gap-2 disabled:opacity-60">
                  <FileCode2 size={26} style={{ color: 'var(--accent)' }} />
                  <span className="font-semibold text-sm">Jadvalni .sql qilib yuklash</span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>{busy === `${selectedTable}-sql` ? 'Tayyorlanmoqda...' : 'INSERT bayonotlari bilan'}</span>
                </MotionItem>
                <MotionItem as="button" whileHover={{ y: -3 }} onClick={() => exportTable('csv')} disabled={!!busy || !selectedTable}
                  className="neo-btn p-4 flex flex-col items-center gap-2 disabled:opacity-60">
                  <FileSpreadsheet size={26} style={{ color: 'var(--success)' }} />
                  <span className="font-semibold text-sm">Jadvalni .csv qilib yuklash</span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>{busy === `${selectedTable}-csv` ? 'Tayyorlanmoqda...' : 'Excel / Sheets uchun'}</span>
                </MotionItem>
              </MotionGroup>
              <motion.button whileTap={tapScale} onClick={exportDatabase} disabled={!!busy}
                className="neo-btn neo-btn-primary w-full py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
                <Database size={17} /> {busy === 'database' ? 'Baza tayyorlanmoqda...' : `Butun bazani eksport qilish (${tables.length} jadval)`}
              </motion.button>
            </div>
          )}
        </div>

        <div className="glass-panel p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4">
            <UploadCloud size={19} style={{ color: 'var(--accent2)' }} />
            <h3 className="font-bold" style={{ color: 'var(--text)' }}>Import</h3>
          </div>
          <div className="space-y-4">
            <div
              className="neo-inset p-6 text-center cursor-pointer"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files?.[0] || null); }}
            >
              <UploadCloud size={36} className="mx-auto mb-2" style={{ color: 'var(--accent)' }} />
              <div className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{file ? file.name : '.sql faylni tanlang yoki bu yerga tashlang'}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>TiDB mosligi uchun DEFINER va AUTO_INCREMENT avtomatik tozalanadi</div>
              <input ref={fileRef} type="file" accept=".sql,text/plain" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted)' }}>Import rejimi</label>
              <select className="neo-input" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="continue">Mavjud ma'lumotlarga qo'shish</option>
                <option value="replace">Avval tozalab, qayta yaratish</option>
              </select>
            </div>
            <motion.button whileTap={tapScale} onClick={importSql} disabled={!!busy || !file}
              className="neo-btn neo-btn-primary w-full py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
              <UploadCloud size={17} /> {busy === 'import' ? 'Import qilinmoqda...' : 'SQL faylni import qilish'}
            </motion.button>
          </div>
        </div>
      </div>

      {report && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold" style={{ color: report.errors?.length ? '#f39c12' : 'var(--success)' }}>
            {report.errors?.length ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />} {report.message}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="neo-inset p-3"><div className="text-xs" style={{ color: 'var(--muted)' }}>Bajarildi</div><div className="font-bold text-lg">{report.executed} / {report.total}</div></div>
            <div className="neo-inset p-3"><div className="text-xs" style={{ color: 'var(--muted)' }}>Xatoliklar</div><div className="font-bold text-lg">{report.errors?.length || 0}</div></div>
            <div className="neo-inset p-3"><div className="text-xs" style={{ color: 'var(--muted)' }}>Ogohlantirishlar</div><div className="font-bold text-lg">{report.warnings?.length || 0}</div></div>
          </div>
          {[...(report.warnings || []), ...(report.errors || []).map(e => `${e.message}: ${e.sql}`)].map((msg, i) => (
            <div key={i} className="text-xs p-3 rounded-lg" style={{ background: 'rgba(243,156,18,0.1)', color: 'var(--text)' }}>{msg}</div>
          ))}
        </motion.div>
      )}

      <div className="text-xs flex items-center gap-2" style={{ color: 'var(--muted)' }}>
        <Table2 size={14} /> <span>Jami {tables.length} ta jadval mavjud. Katta fayllarda 20 MB gacha hajm qo'llab-quvvatlanadi.</span>
      </div>
    </div>
  );
}
