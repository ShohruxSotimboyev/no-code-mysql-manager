import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Play, TerminalSquare, Sparkles, AlertCircle, CheckCircle2, Clock3, Database, RotateCcw } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { MotionGroup, MotionItem, tapScale } from '../ui/animations';
import { SkeletonRows } from '../ui/Skeleton';

const TEMPLATES = [
  { label: 'Barcha jadvallar', sql: 'SHOW FULL TABLES;' },
  { label: 'SELECT', sql: 'SELECT *\nFROM jadval_nomi\nLIMIT 50;' },
  { label: 'JOIN', sql: 'SELECT a.*, b.nom\nFROM buyurtmalar a\nLEFT JOIN mijozlar b ON a.mijoz_id = b.id\nLIMIT 50;' },
  { label: 'GROUP BY', sql: 'SELECT mijoz_id, COUNT(*) AS soni, SUM(summa) AS jami\nFROM buyurtmalar\nGROUP BY mijoz_id\nORDER BY soni DESC\nLIMIT 50;' },
  { label: 'INSERT', sql: "INSERT INTO jadval_nomi (nom, holat)\nVALUES ('Namuna', 1);" },
  { label: 'UPDATE', sql: "UPDATE jadval_nomi\nSET holat = 0\nWHERE id = 1;" },
  { label: 'DELETE', sql: 'DELETE FROM jadval_nomi\nWHERE id = 1;' },
  { label: 'ALTER', sql: 'ALTER TABLE jadval_nomi\nADD COLUMN izoh VARCHAR(255) NULL;' },
  { label: 'CREATE VIEW', sql: 'CREATE VIEW faol_mijozlar AS\nSELECT id, nom FROM mijozlar WHERE holat = 1;' },
];

export default function SqlConsole({ db, onBack }) {
  const { showToast } = useToast();
  const [sql, setSql] = useState(`-- ${db} bazasi uchun SQL konsol\nSELECT * FROM information_schema.tables\nWHERE table_schema = '${db}'\nLIMIT 20;`);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    setResult(null);
    setError('');
  }, [db]);

  const canRun = useMemo(() => sql.trim().length > 0 && !running, [sql, running]);

  const run = async () => {
    if (!canRun) return;
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post(`/databases/${encodeURIComponent(db)}/studio/sql/execute`, { sql });
      setResult(res.data);
      showToast('SQL so\'rovi muvaffaqiyatli bajarildi', 'success');
    } catch (e) {
      const msg = e.response?.data?.message || e.response?.data?.error || 'So\'rovni bajarishda xatolik';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      run();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <motion.button whileTap={tapScale} onClick={onBack} className="neo-btn p-2.5 mt-1" aria-label="Orqaga"><ArrowLeft size={18} /></motion.button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1" style={{ color: 'var(--muted)' }}><Database size={14} /> {db}</div>
            <h2 className="text-2xl font-bold gradient-text">Live SQL Konsol</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Istalgan SQL so'rovni yozing va <b>Ctrl + Enter</b> bilan bajaring</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <motion.button whileTap={tapScale} onClick={() => { setSql(''); setResult(null); textareaRef.current?.focus(); }} className="neo-btn px-3 py-2.5 flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
            <RotateCcw size={15} /> Tozalash
          </motion.button>
          <motion.button whileTap={tapScale} onClick={run} disabled={!canRun} className="neo-btn neo-btn-primary px-5 py-2.5 flex items-center gap-2 font-semibold disabled:opacity-60">
            <Play size={16} fill="currentColor" /> {running ? 'Bajarilmoqda...' : 'Run'}
          </motion.button>
        </div>
      </div>

      <div className="glass-panel p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <TerminalSquare size={18} style={{ color: 'var(--accent)' }} />
          <h3 className="font-semibold" style={{ color: 'var(--text)' }}>So'rov muharriri</h3>
          <span className="ml-auto text-xs px-2 py-1 rounded-lg glass-panel" style={{ color: 'var(--muted)' }}>{db}</span>
        </div>
        <textarea
          ref={textareaRef}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          rows={9}
          className="neo-input font-mono text-[13px] leading-6"
          placeholder="SQL so'rovingizni kiriting..."
        />
        <div className="mt-4">
          <div className="flex items-center gap-2 mb-2 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            <Sparkles size={14} /> Tezkor shablonlar
          </div>
          <MotionGroup className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <MotionItem key={t.label} as="button" onClick={() => setSql(t.sql)}
                className="neo-btn px-3 py-2 text-xs font-medium">
                {t.label}
              </MotionItem>
            ))}
          </MotionGroup>
        </div>
      </div>

      {error && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-4 flex items-start gap-3" style={{ borderColor: 'var(--danger)' }}>
          <AlertCircle size={20} style={{ color: 'var(--danger)' }} className="shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold" style={{ color: 'var(--danger)' }}>Xatolik yuz berdi</div>
            <div className="text-sm mt-1 break-words" style={{ color: 'var(--text)' }}>{error}</div>
          </div>
        </motion.div>
      )}

      {running && <div className="neo-card p-4"><SkeletonRows rows={4} columns={5} /></div>}

      {result && !running && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-panel overflow-hidden">
          <div className="p-4 flex flex-wrap items-center gap-3 border-b" style={{ borderColor: 'var(--border)' }}>
            <CheckCircle2 size={20} style={{ color: 'var(--success)' }} />
            <span className="font-semibold" style={{ color: 'var(--text)' }}>Natija</span>
            <span className="text-xs px-2.5 py-1 rounded-full glass-panel flex items-center gap-1" style={{ color: 'var(--muted)' }}>
              <Clock3 size={13} /> {result.elapsedMs} ms
            </span>
            <span className="text-xs ml-auto" style={{ color: 'var(--muted)' }}>{result.message}</span>
          </div>
          {result.kind === 'rows' ? (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm min-w-[640px] lg:min-w-0">
                <thead>
                  <tr className="text-left border-b" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                    <th className="px-4 py-3 font-semibold sticky-first-col">#</th>
                    {result.columns.map((c) => <th key={c} className="px-4 py-3 font-semibold">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, i) => (
                    <motion.tr key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}
                      className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-2 sticky-first-col" style={{ color: 'var(--muted)' }}>{i + 1}</td>
                      {result.columns.map((c) => (
                        <td key={c} className="px-4 py-2 whitespace-nowrap" style={{ color: row[c] === null ? 'var(--muted)' : 'var(--text)' }}>
                          {row[c] === null ? 'NULL' : typeof row[c] === 'object' ? JSON.stringify(row[c]) : String(row[c])}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                  {result.rows.length === 0 && (
                    <tr><td colSpan={result.columns.length + 1} className="px-4 py-8 text-center" style={{ color: 'var(--muted)' }}>Qator qaytarilmadi</td></tr>
                  )}
                </tbody>
              </table>
              {result.truncated && <div className="p-3 text-xs" style={{ color: 'var(--muted)' }}>Faqat dastlabki 1000 ta qator ko'rsatildi.</div>}
            </div>
          ) : (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="neo-inset p-4"><div className="text-xs" style={{ color: 'var(--muted)' }}>Bajarilgan so'rov</div><div className="font-semibold mt-1" style={{ color: 'var(--text)' }}>{result.kind === 'result' ? 'DDL / DML' : 'SELECT'}</div></div>
              <div className="neo-inset p-4"><div className="text-xs" style={{ color: 'var(--muted)' }}>Ta'sirlangan qatorlar</div><div className="font-bold text-xl mt-1 gradient-text">{result.affectedRows}</div></div>
              <div className="neo-inset p-4"><div className="text-xs" style={{ color: 'var(--muted)' }}>Oxirgi ID</div><div className="font-semibold mt-1" style={{ color: 'var(--text)' }}>{result.insertId ?? '-'}</div></div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
