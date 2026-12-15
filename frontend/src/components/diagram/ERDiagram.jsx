import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RefreshCw, KeyRound, Link2, GripVertical, Database } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

function hashPos(name, i) {
  // deterministic initial position
  let h = 0;
  for (let j = 0; j < name.length; j++) h = (h * 31 + name.charCodeAt(j)) >>> 0;
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { x: 40 + col * 360 + (h % 40), y: 40 + row * 280 + ((h >> 4) % 40) };
}

export default function ERDiagram({ db, onBack }) {
  const { showToast } = useToast();
  const [data, setData] = useState({ tables: [], relations: [] });
  const [loading, setLoading] = useState(true);
  const [positions, setPositions] = useState({});
  const [drag, setDrag] = useState(null); // {name, offsetX, offsetY}
  const canvasRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/databases/${encodeURIComponent(db)}/query/erd`);
      setData(res.data);
      const pos = {};
      (res.data.tables || []).forEach((t, i) => { pos[t.name] = hashPos(t.name, i); });
      setPositions(p => ({ ...pos, ...p })); // keep existing if any
    } catch (e) {
      showToast(e.response?.data?.message || "ER diagrammani yuklab bo'lmadi", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { setPositions({}); load(); }, [db]);

  const onMouseDown = (e, name) => {
    if (e.button !== 0) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    const pos = positions[name] || { x: 0, y: 0 };
    setDrag({ name, offsetX: e.clientX - rect.left - pos.x, offsetY: e.clientY - rect.top - pos.y });
  };
  const onMouseMove = (e) => {
    if (!drag) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left - drag.offsetX);
    const y = Math.max(0, e.clientY - rect.top - drag.offsetY);
    setPositions(p => ({ ...p, [drag.name]: { x, y } }));
  };
  const onMouseUp = () => setDrag(null);

  const tableMap = useMemo(() => {
    const m = {};
    data.tables.forEach(t => { m[t.name] = t; });
    return m;
  }, [data.tables]);

  const cardWidth = 280;
  const headerH = 44;
  const rowH = 28;

  const getAnchor = (tableName, colName, side = 'right') => {
    const pos = positions[tableName] || { x: 0, y: 0 };
    const t = tableMap[tableName];
    const idx = t ? t.columns.findIndex(c => c.name === colName) : -1;
    const y = pos.y + headerH + (idx >= 0 ? idx * rowH + rowH / 2 : 20);
    const x = side === 'right' ? pos.x + cardWidth : pos.x;
    return { x, y };
  };

  const lines = useMemo(() => {
    return (data.relations || []).map((r, i) => {
      const fromPos = positions[r.tableName];
      const toPos = positions[r.refTable];
      if (!fromPos || !toPos) return null;
      // choose sides based on relative position
      const fromSide = fromPos.x + cardWidth / 2 <= toPos.x + cardWidth / 2 ? 'right' : 'left';
      const toSide = fromSide === 'right' ? 'left' : 'right';
      const a = getAnchor(r.tableName, r.columnName, fromSide);
      const b = getAnchor(r.refTable, r.refColumn, toSide);
      const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
      const path = `M ${a.x} ${a.y} C ${a.x + (fromSide === 'right' ? dx : -dx)} ${a.y}, ${b.x + (toSide === 'left' ? -dx : dx)} ${b.y}, ${b.x} ${b.y}`;
      return { ...r, path, ax: a.x, ay: a.y, bx: b.x, by: b.y, id: i };
    }).filter(Boolean);
  }, [data.relations, positions, tableMap]);

  const canvasHeight = useMemo(() => {
    let maxY = 500;
    Object.entries(positions).forEach(([name, pos]) => {
      const t = tableMap[name];
      const h = headerH + (t ? t.columns.length * rowH : 0) + 20;
      maxY = Math.max(maxY, pos.y + h + 80);
    });
    return maxY;
  }, [positions, tableMap]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <button onClick={onBack} className="neo-btn p-2.5 mt-1" style={{ color: 'var(--muted)' }}><ArrowLeft size={18} /></button>
          <div>
            <div className="flex items-center gap-2 text-sm mb-1" style={{ color: 'var(--muted)' }}><Database size={13} /> {db}</div>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>ER-Diagramma</h2>
            <p className="mt-1" style={{ color: 'var(--muted)' }}>Jadvallar tuzilmasi va bog'liqliklarni vizual ko'rish</p>
          </div>
        </div>
        <button onClick={load} className="neo-btn px-4 py-2.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Yangilash
        </button>
      </div>

      <div className="neo-card p-4">
        <div className="flex items-center gap-4 text-xs mb-3 flex-wrap" style={{ color: 'var(--muted)' }}>
          <span className="flex items-center gap-1"><KeyRound size={13} className="text-[#f59e0b]" /> PK — Birlamchi kalit</span>
          <span className="flex items-center gap-1"><Link2 size={13} style={{ color: 'var(--accent)' }} /> FK — Tashqi kalit</span>
          <span className="flex items-center gap-1"><GripVertical size={13} /> Jadvallarni sichqoncha bilan sudrab joylashtiring</span>
        </div>
        <div ref={canvasRef} className="relative rounded-xl overflow-auto scrollbar-thin"
          style={{ minHeight: 520, height: Math.min(720, Math.max(520, canvasHeight)), background: 'var(--panel)', boxShadow: 'inset 4px 4px 10px var(--inset-1), inset -4px -4px 10px var(--inset-2)' }}
          onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
          <div style={{ position: 'relative', width: '100%', minWidth: 1100, height: canvasHeight }}>
            <svg className="absolute inset-0 pointer-events-none" width="100%" height={canvasHeight} style={{ overflow: 'visible' }}>
              <defs>
                <marker id="erd-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
                  <path d="M0,0 L8,4 L0,8 z" fill="rgba(74,124,247,0.8)" />
                </marker>
              </defs>
              {lines.map(l => (
                <g key={l.id}>
                  <path d={l.path} fill="none" stroke={l.heuristic ? 'rgba(139,92,246,0.7)' : 'rgba(74,124,247,0.85)'} strokeWidth="2" strokeDasharray={l.heuristic ? '6 4' : 'none'} markerEnd="url(#erd-arrow)" />
                  <circle cx={l.ax} cy={l.ay} r="3" fill="#4a7cf7" />
                  <circle cx={l.bx} cy={l.by} r="3" fill="#8b5cf6" />
                </g>
              ))}
            </svg>

            {(data.tables || []).map((t) => {
              const pos = positions[t.name] || { x: 40, y: 40 };
              const pkCols = new Set(t.columns.filter(c => c.key === 'PRI').map(c => c.name));
              const fkCols = new Set((data.relations || []).filter(r => r.tableName === t.name).map(r => r.columnName));
              return (
                <motion.div key={t.name}
                  className="absolute rounded-xl overflow-hidden"
                  style={{ left: pos.x, top: pos.y, width: cardWidth, background: 'var(--panel-2)', boxShadow: '8px 8px 18px var(--shadow-1), -6px -6px 14px var(--shadow-2)', border: '1px solid var(--border)' }}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}>
                  <div onMouseDown={(e) => onMouseDown(e, t.name)}
                    className="px-3 py-2.5 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none"
                    style={{ background: 'linear-gradient(135deg, rgba(74,124,247,0.25), rgba(108,92,231,0.18))', borderBottom: '1px solid var(--border)' }}>
                    <GripVertical size={14} style={{ color: 'var(--muted)' }} />
                    <span className="font-bold text-sm truncate" style={{ color: 'var(--text)' }}>{t.name}</span>
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(74,124,247,0.15)', color: 'var(--accent)' }}>{t.columns.length}</span>
                  </div>
                  <div>
                    {t.columns.map((c) => {
                      const isPk = pkCols.has(c.name) || c.key === 'PRI';
                      const isFk = fkCols.has(c.name);
                      return (
                        <div key={c.name} className="px-3 flex items-center gap-2 text-xs" style={{ height: rowH, borderBottom: '1px solid rgba(128,128,128,0.08)', background: isPk ? 'rgba(245,158,11,0.06)' : 'transparent' }}>
                          <span className="w-4 flex justify-center shrink-0">
                            {isPk ? <KeyRound size={12} className="text-[#f59e0b]" /> : isFk ? <Link2 size={12} style={{ color: 'var(--accent)' }} /> : <span style={{ color: 'var(--muted)' }}>•</span>}
                          </span>
                          <span className={`truncate ${isPk ? 'font-semibold' : ''}`} style={{ color: 'var(--text)' }}>{c.name}</span>
                          <span className="ml-auto text-[10px] truncate max-w-[90px]" style={{ color: 'var(--muted)' }}>{c.type}</span>
                        </div>
                      );
                    })}
                    {t.columns.length === 0 && <div className="px-3 py-3 text-xs" style={{ color: 'var(--muted)' }}>Ustunlar yo'q</div>}
                  </div>
                </motion.div>
              );
            })}

            {!loading && data.tables.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-sm" style={{ color: 'var(--muted)' }}>
                Bu bazada jadvallar topilmadi.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="neo-card p-4">
        <h3 className="font-semibold mb-3" style={{ color: 'var(--text)' }}>Aniqlangan bog'liqliklar</h3>
        {data.relations.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Bog'liqliklar topilmadi (FK yoki *_id ustunlari asosida).</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.relations.map((r, i) => (
              <span key={i} className="text-xs px-3 py-2 rounded-full" style={{ background: 'rgba(74,124,247,0.1)', color: 'var(--text)', border: '1px solid rgba(74,124,247,0.2)' }}>
                <span style={{ color: 'var(--accent)' }}>{r.tableName}</span>.{r.columnName} → <span style={{ color: '#8b5cf6' }}>{r.refTable}</span>.{r.refColumn}
                {r.heuristic ? <span style={{ color: 'var(--muted)' }}> (taxminiy)</span> : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
