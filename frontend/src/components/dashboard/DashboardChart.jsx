import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Database, Info } from 'lucide-react';
import api from '../../services/api';
import { SkeletonChart } from '../ui/Skeleton';

const COLORS = { rows: '#4a7cf7', size: '#8b5cf6' };

export default function DashboardChart({ selectedDb }) {
  const [databases, setDatabases] = useState([]);
  const [chartDb, setChartDb] = useState(selectedDb || '');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState(null);

  useEffect(() => {
    api.get('/databases/stats/details').then((r) => {
      setDatabases(r.data);
      setChartDb((prev) => prev || selectedDb || r.data[0]?.name || '');
    }).catch(() => setDatabases([]));
  }, [selectedDb]);

  const load = useCallback(async () => {
    if (!chartDb) { setData([]); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/databases/${encodeURIComponent(chartDb)}/tables/overview`);
      setData(res.data.slice(0, 8));
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [chartDb]);

  useEffect(() => { load(); }, [load]);

  const maxRows = Math.max(1, ...data.map(d => Number(d.rowCount || 0)));
  const maxSize = Math.max(0.01, ...data.map(d => Number(d.sizeMb || 0)));
  const chartWidth = 720;
  const chartHeight = 220;
  const slot = chartWidth / Math.max(data.length, 1);
  const barWidth = Math.min(26, slot / 3.2);

  return (
    <div className="glass-panel p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center neo-flat" style={{ color: 'var(--accent)' }}><BarChart3 size={20} /></div>
        <div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Baza tahlili</h3>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--muted)' }}>Jadvallar hajmi va qatorlar soni</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Database size={15} style={{ color: 'var(--muted)' }} />
          <select className="neo-input py-2 max-w-[190px] text-sm" value={chartDb} onChange={(e) => { setChartDb(e.target.value); setHovered(null); }}>
            {databases.length === 0 && <option value={chartDb}>{chartDb || 'Baza yo\'q'}</option>}
            {databases.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? <SkeletonChart /> : data.length === 0 ? (
        <div className="py-14 text-center text-sm" style={{ color: 'var(--muted)' }}>Bu bazada ko'rsatish uchun jadval topilmadi</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 mb-3 text-xs" style={{ color: 'var(--muted)' }}>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ background: COLORS.rows }} /> Qatorlar soni</span>
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ background: COLORS.size }} /> Hajm (MB)</span>
            {hovered && <span className="ml-auto flex items-center gap-1"><Info size={13} /> {hovered.name}: {hovered.rowCount} qator • {hovered.sizeMb} MB</span>}
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight + 34}`} className="w-full min-w-[620px] lg:min-w-0" role="img" aria-label="Jadval statistikasi">
              {[0.25, 0.5, 0.75, 1].map((p) => (
                <line key={p} x1="0" x2={chartWidth} y1={chartHeight - chartHeight * p} y2={chartHeight - chartHeight * p}
                  stroke="var(--border)" strokeDasharray="5 5" strokeWidth="1" />
              ))}
              {data.map((d, i) => {
                const x = i * slot + slot / 2;
                const rowH = Math.max(3, (Number(d.rowCount || 0) / maxRows) * (chartHeight - 20));
                const sizeH = Math.max(2, (Number(d.sizeMb || 0) / maxSize) * (chartHeight - 20));
                return (
                  <g key={d.name} onMouseEnter={() => setHovered(d)} onMouseLeave={() => setHovered(null)}>
                    <rect x={x - slot / 2} y="0" width={slot} height={chartHeight + 30} fill="transparent" />
                    <motion.rect x={x - barWidth - 2} width={barWidth} rx="6" fill={COLORS.rows}
                      initial={{ height: 0, y: chartHeight }} animate={{ height: rowH, y: chartHeight - rowH }}
                      transition={{ duration: 0.5, delay: i * 0.05 }} />
                    <motion.rect x={x + 2} width={barWidth} rx="6" fill={COLORS.size}
                      initial={{ height: 0, y: chartHeight }} animate={{ height: sizeH, y: chartHeight - sizeH }}
                      transition={{ duration: 0.5, delay: i * 0.05 + 0.05 }} />
                    <text x={x} y={chartHeight + 20} textAnchor="middle" fontSize="10" fill="var(--muted)">
                      {d.name.length > 12 ? `${d.name.slice(0, 11)}…` : d.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}
    </div>
  );
}
