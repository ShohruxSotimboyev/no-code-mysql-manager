import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Play, Plus, Trash2, SearchCode, Eye, EyeOff, Database, Table2, Filter, GitMerge } from 'lucide-react';
import api from '../../services/api';

const OPERATORS = ['=', '!=', '>', '<', '>=', '<=', 'LIKE', 'IN'];

export default function VisualQueryBuilder({ db, onBack }) {
  const [schema, setSchema] = useState({ tables: [], schema: {} });
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [table, setTable] = useState('');
  const [selectedCols, setSelectedCols] = useState([]);
  const [filters, setFilters] = useState([{ column: '', op: '=', value: '' }]);
  const [joins, setJoins] = useState([]);
  const [orderBy, setOrderBy] = useState('');
  const [orderDir, setOrderDir] = useState('ASC');
  const [groupBy, setGroupBy] = useState('');
  const [limit, setLimit] = useState(50);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [showSql, setShowSql] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoadingSchema(true);
      setError('');
      try {
        const res = await api.get(`/databases/${encodeURIComponent(db)}/query/schema`);
        setSchema(res.data);
      } catch (e) {
        setError(e.response?.data?.message || 'Sxemani yuklab bo\'lmadi');
      } finally {
        setLoadingSchema(false);
      }
    };
    load();
  }, [db]);

  useEffect(() => {
    // reset when table changes
    setSelectedCols([]);
    setFilters([{ column: '', op: '=', value: '' }]);
    setJoins([]);
    setOrderBy('');
    setGroupBy('');
    setResult(null);
  }, [table]);

  const availableTablesForJoin = useMemo(() => schema.tables.filter(t => t !== table), [schema.tables, table]);

  const allColumnOptions = useMemo(() => {
    const opts = [];
    if (table && schema.schema[table]) {
      schema.schema[table].forEach(c => opts.push({ value: `${table}.${c.name}`, label: `${table}.${c.name}`, table, name: c.name }));
    }
    joins.forEach(j => {
      if (j.table && schema.schema[j.table]) {
        schema.schema[j.table].forEach(c => opts.push({ value: `${j.table}.${c.name}`, label: `${j.table}.${c.name}`, table: j.table, name: c.name }));
      }
    });
    return opts;
  }, [table, joins, schema]);

  // when no joins, also allow simple column names
  const baseColumns = useMemo(() => (table && schema.schema[table]) ? schema.schema[table] : [], [table, schema]);

  const toggleCol = (colValue) => {
    setSelectedCols(prev => prev.includes(colValue) ? prev.filter(c => c !== colValue) : [...prev, colValue]);
  };

  const addFilter = () => setFilters(f => [...f, { column: '', op: '=', value: '' }]);
  const removeFilter = (i) => setFilters(f => f.length === 1 ? [{ column: '', op: '=', value: '' }] : f.filter((_, idx) => idx !== i));
  const setFilter = (i, patch) => setFilters(f => f.map((x, idx) => idx === i ? { ...x, ...patch } : x));

  const addJoin = () => setJoins(j => [...j, { type: 'INNER', table: '', left: '', right: '' }]);
  const removeJoin = (i) => setJoins(j => j.filter((_, idx) => idx !== i));
  const setJoin = (i, patch) => setJoins(j => j.map((x, idx) => idx === i ? { ...x, ...patch } : x));

  const runQuery = async () => {
    if (!table) return setError('Avval jadvalni tanlang');
    setError('');
    setRunning(true);
    try {
      const colsToSend = selectedCols.length > 0 ? selectedCols : ['*'];
      const payload = {
        table,
        columns: colsToSend,
        filters: filters.filter(f => f.column && f.op),
        joins: joins.filter(j => j.table && j.left && j.right),
        orderBy: orderBy || null,
        orderDir,
        groupBy: groupBy || null,
        limit: Number(limit) || 50,
      };
      const res = await api.post(`/databases/${encodeURIComponent(db)}/query/run`, payload);
      setResult(res.data);
      setShowSql(true);
    } catch (e) {
      setError(e.response?.data?.message || "So'rovni bajarishda xatolik");
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  const resultColumns = useMemo(() => {
    if (!result || !result.rows || result.rows.length === 0) return [];
    return Object.keys(result.rows[0]);
  }, [result]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button onClick={onBack} className="neo-btn p-2.5 mt-1 text-[#4a5568]"><ArrowLeft size={18} /></button>
          <div>
            <div className="flex items-center gap-2 text-sm text-[#7b8aa0] mb-1"><Database size={13} /> {db}</div>
            <h2 className="text-2xl font-bold text-[#2d3748]">Vizual so'rov yaratuvchi</h2>
            <p className="text-[#7b8aa0] mt-1">SQL yozmasdan turib so'rov tuzing, filtrlang va jadvallarni ulang</p>
          </div>
        </div>
        <button onClick={runQuery} disabled={running || !table} className="neo-btn neo-btn-primary px-5 py-2.5 flex items-center gap-2 font-semibold disabled:opacity-60">
          <Play size={18} /> {running ? 'Bajarilmoqda...' : 'So\'rovni bajarish'}
        </button>
      </div>

      {error && <div className="p-4 rounded-xl bg-[#fdecea] text-[#c0392b]">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-1 space-y-5">
          <div className="neo-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Table2 size={18} className="text-[#4a7cf7]" />
              <h3 className="font-semibold text-[#2d3748]">1. Jadval tanlash</h3>
            </div>
            <label className="block text-sm text-[#6b7a90] mb-2">Asosiy jadval</label>
            <select className="neo-input" value={table} onChange={e => setTable(e.target.value)} disabled={loadingSchema}>
              <option value="">{loadingSchema ? 'Yuklanmoqda...' : 'Jadvalni tanlang'}</option>
              {schema.tables.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            {table && baseColumns.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-[#6b7a90]">Ustunlar (tanlanmasa hammasi)</label>
                  <div className="flex gap-2 text-xs">
                    <button type="button" className="text-[#4a7cf7]" onClick={() => setSelectedCols(baseColumns.map(c => c.name))}>Hammasi</button>
                    <button type="button" className="text-[#7b8aa0]" onClick={() => setSelectedCols([])}>Tozalash</button>
                  </div>
                </div>
                <div className="max-h-52 overflow-auto pr-1 space-y-2 scrollbar-thin">
                  {baseColumns.map(c => (
                    <label key={c.name} className="flex items-center gap-2 text-sm text-[#4a5568] cursor-pointer">
                      <input type="checkbox" className="accent-[#4a7cf7]" checked={selectedCols.includes(c.name)} onChange={() => toggleCol(c.name)} />
                      <span className="truncate">{c.name}</span>
                      <span className="text-[10px] text-[#9aa6b5] ml-auto">{c.type}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="neo-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <SearchCode size={18} className="text-[#4a7cf7]" />
              <h3 className="font-semibold text-[#2d3748]">3. Saralash va guruhlash</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-[#6b7a90] mb-1.5">Saralash (ORDER BY)</label>
                <select className="neo-input" value={orderBy} onChange={e => setOrderBy(e.target.value)}>
                  <option value="">Tanlanmagan</option>
                  {(allColumnOptions.length > 0 ? allColumnOptions : baseColumns.map(c => ({ value: c.name, label: c.name }))).map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#6b7a90] mb-1.5">Yo'nalish</label>
                <select className="neo-input" value={orderDir} onChange={e => setOrderDir(e.target.value)}>
                  <option value="ASC">O'sish bo'yicha (ASC)</option>
                  <option value="DESC">Kamayish bo'yicha (DESC)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#6b7a90] mb-1.5">Guruhlash (GROUP BY)</label>
                <select className="neo-input" value={groupBy} onChange={e => setGroupBy(e.target.value)}>
                  <option value="">Tanlanmagan</option>
                  {(allColumnOptions.length > 0 ? allColumnOptions : baseColumns.map(c => ({ value: c.name, label: c.name }))).map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#6b7a90] mb-1.5">Limit</label>
                <input className="neo-input" type="number" min="1" max="200" value={limit} onChange={e => setLimit(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 space-y-5">
          <div className="neo-card p-5">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter size={18} className="text-[#4a7cf7]" />
                <h3 className="font-semibold text-[#2d3748]">2. Filtrlar (WHERE)</h3>
              </div>
              <button onClick={addFilter} className="neo-btn px-3 py-2 text-sm text-[#4a7cf7] flex items-center gap-1.5"><Plus size={15} /> Filtr qo'shish</button>
            </div>
            <div className="space-y-3">
              {filters.map((f, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <div className="md:col-span-5">
                    <select className="neo-input" value={f.column} onChange={e => setFilter(i, { column: e.target.value })}>
                      <option value="">Ustun tanlang</option>
                      {(allColumnOptions.length > 0 ? allColumnOptions : baseColumns.map(c => ({ value: c.name, label: c.name }))).map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <select className="neo-input" value={f.op} onChange={e => setFilter(i, { op: e.target.value })}>
                      {OPERATORS.map(op => <option key={op} value={op}>{op}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-4">
                    <input className="neo-input" placeholder={f.op === 'IN' ? "qiymat1,qiymat2" : "Qiymat"} value={f.value} onChange={e => setFilter(i, { value: e.target.value })} />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button onClick={() => removeFilter(i)} className="neo-btn p-2.5 text-[#e74c3c]"><Trash2 size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#8a96a8] mt-3">Maslahat: IN operatorida qiymatlarni vergul bilan yozing (masalan: 1,2,3).</p>
          </div>

          <div className="neo-card p-5">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div className="flex items-center gap-2">
                <GitMerge size={18} className="text-[#4a7cf7]" />
                <h3 className="font-semibold text-[#2d3748]">4. Jadvallarni ulash (JOIN)</h3>
              </div>
              <button onClick={addJoin} disabled={!table} className="neo-btn px-3 py-2 text-sm text-[#4a7cf7] flex items-center gap-1.5 disabled:opacity-50"><Plus size={15} /> JOIN qo'shish</button>
            </div>
            {joins.length === 0 && <p className="text-sm text-[#7b8aa0]">JOIN kerak bo'lmasa, bu qismni bo'sh qoldiring.</p>}
            <div className="space-y-4">
              {joins.map((j, i) => {
                const joinCols = j.table && schema.schema[j.table] ? schema.schema[j.table] : [];
                return (
                  <div key={i} className="p-4 rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px #bec3c9, inset -3px -3px 6px #ffffff' }}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      <div className="md:col-span-2">
                        <label className="block text-xs text-[#6b7a90] mb-1">Turi</label>
                        <select className="neo-input" value={j.type} onChange={e => setJoin(i, { type: e.target.value })}>
                          <option value="INNER">INNER</option>
                          <option value="LEFT">LEFT</option>
                          <option value="RIGHT">RIGHT</option>
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs text-[#6b7a90] mb-1">Jadval</label>
                        <select className="neo-input" value={j.table} onChange={e => setJoin(i, { table: e.target.value, right: '' })}>
                          <option value="">Tanlang</option>
                          {availableTablesForJoin.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs text-[#6b7a90] mb-1">Chap ustun</label>
                        <select className="neo-input" value={j.left} onChange={e => setJoin(i, { left: e.target.value })}>
                          <option value="">Tanlang</option>
                          {baseColumns.map(c => <option key={c.name} value={`${table}.${c.name}`}>{table}.{c.name}</option>)}
                          {joins.filter((_, idx) => idx !== i).flatMap(j2 => (schema.schema[j2.table] || []).map(c => (
                            <option key={`${j2.table}.${c.name}`} value={`${j2.table}.${c.name}`}>{j2.table}.{c.name}</option>
                          )))}
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs text-[#6b7a90] mb-1">O'ng ustun</label>
                        <select className="neo-input" value={j.right} onChange={e => setJoin(i, { right: e.target.value })}>
                          <option value="">Tanlang</option>
                          {joinCols.map(c => <option key={c.name} value={`${j.table}.${c.name}`}>{j.table}.{c.name}</option>)}
                        </select>
                      </div>
                      <div className="md:col-span-1 flex justify-end items-end">
                        <button onClick={() => removeJoin(i)} className="neo-btn p-2.5 text-[#e74c3c] mt-5"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {result && (
        <div className="neo-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="font-semibold text-[#2d3748] text-lg">Natija</h3>
              <p className="text-sm text-[#7b8aa0]">{result.count} ta qator topildi</p>
            </div>
            <button onClick={() => setShowSql(s => !s)} className="neo-btn px-4 py-2.5 flex items-center gap-2 text-[#4a5568]">
              {showSql ? <EyeOff size={16} /> : <Eye size={16} />} {showSql ? 'SQLni yashirish' : "SQLni ko'rish"}
            </button>
          </div>

          {showSql && (
            <div className="rounded-xl p-4 bg-[#2d3748] text-[#e2e8f0] overflow-auto">
              <div className="text-xs uppercase tracking-wider text-[#a0aec0] mb-2">Yaratilgan SQL (Generated SQL Preview)</div>
              <pre className="text-sm whitespace-pre-wrap break-words m-0"><code>{result.sql}</code></pre>
              {result.params && result.params.length > 0 && (
                <div className="mt-3 text-xs text-[#a0aec0]">Parametrlar: {JSON.stringify(result.params)}</div>
              )}
            </div>
          )}

          <div className="overflow-auto scrollbar-thin rounded-xl" style={{ boxShadow: 'inset 3px 3px 6px #bec3c9, inset -3px -3px 6px #ffffff' }}>
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="text-left text-[#5a6a80] border-b border-[#cfd5de]">
                  {resultColumns.map(c => <th key={c} className="px-4 py-3 font-semibold">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.rows.length === 0 && (
                  <tr><td colSpan={Math.max(1, resultColumns.length)} className="px-4 py-10 text-center text-[#7b8aa0]">Natija topilmadi</td></tr>
                )}
                {result.rows.map((row, i) => (
                  <tr key={i} className="border-b border-[#d7dce4] last:border-0 hover:bg-[#dce1e8]/50">
                    {resultColumns.map(c => (
                      <td key={c} className="px-4 py-3 text-[#2d3748]">
                        {row[c] === null || row[c] === undefined ? <span className="text-[#a0aec0] italic">NULL</span> : String(row[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
