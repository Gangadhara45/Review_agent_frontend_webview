import React, { useMemo, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { Bot } from 'lucide-react';

// Dynamic color palette for apps
const APP_COLORS = [
  { good: '#8B5CF6', bad: '#5B2DBE', label: 'purple' },   // Purple (user's app)
  { good: '#22D3EE', bad: '#0E7490', label: 'cyan' },     // Cyan
  { good: '#F97316', bad: '#C2410C', label: 'orange' },   // Orange
  { good: '#10B981', bad: '#047857', label: 'green' },    // Green
  { good: '#EC4899', bad: '#BE185D', label: 'pink' },     // Pink
];

function getAppData(result: any, tag: string, appId: string) {
  // result is data.result, which is { [appId]: { data: [...] } } or flat
  let appResult = result[appId];
  if (!appResult) return { good_count: 0, bad_count: 0, total_reviews: 0 };

  // Handle cases where appResult might be the array directly or contains a data array
  const arr = Array.isArray(appResult) ? appResult : (appResult.data || []);
  const found = arr.find((t: any) => t.tag === tag);
  return found ? {
    good_count: Number(found.good_count) || 0,
    bad_count: Number(found.bad_count) || 0,
    total_reviews: Number(found.total_reviews) || 0
  } : { good_count: 0, bad_count: 0, total_reviews: 0 };
}

interface MayaSentimentComparisonProps {
  data: any;
  mute: boolean;
  setMute: (m: boolean) => void;
  userAppId?: string;
  userAppName?: string;
  competitors?: { appId: string; appname: string }[];
}

export default function MayaSentimentComparison({
  data,
  mute,
  setMute,
  userAppId,
  userAppName,
  competitors = []
}: MayaSentimentComparisonProps) {
  const [expandedTag, setExpandedTag] = useState<string | null>(null);
  const [hoveredTag, setHoveredTag] = useState<string | null>(null);
  const [narrating, setNarrating] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Dynamically extract app IDs and tags from the data
  const { appIds, tags, appNames } = useMemo(() => {
    if (!data?.result) return { appIds: [], tags: [], appNames: {} };

    // IDs are derived from object keys, ignoring metadata like total_count or status
    const ids = Object.keys(data.result).filter(k =>
      k !== 'total_count' && k !== 'status' && k !== 'summary'
    );
    const allTags = new Set<string>();

    ids.forEach(appId => {
      const appResult = data.result[appId];
      // Handle both { data: [...] } and direct array structure
      const appDataArr = appResult?.data || (Array.isArray(appResult) ? appResult : []);
      appDataArr.forEach((item: any) => {
        if (item.tag && item.tag !== 'Unknown') allTags.add(item.tag);
      });
    });

    // Build app name mapping
    const names: Record<string, string> = {};
    ids.forEach(id => {
      if (id === userAppId || id === 'input_app' || id.toLowerCase().includes('bumble')) {
        names[id] = userAppName || 'Your App';
      } else {
        const comp = competitors.find(c => c.appId === id);
        names[id] = comp?.appname || id.split('.').pop() || id;
      }
    });

    return {
      appIds: ids,
      tags: Array.from(allTags).sort(),
      appNames: names
    };
  }, [data, userAppId, userAppName, competitors]);

  // Build chart data dynamically
  const chartData = useMemo(() => {
    return tags.map(tag => {
      const row: any = { tag };
      appIds.forEach((appId, idx) => {
        const appData = getAppData(data.result, tag, appId);
        const safeKey = `app${idx}`;
        row[`${safeKey}_good`] = appData.good_count;
        row[`${safeKey}_bad`] = appData.bad_count;
        row[`${safeKey}_total`] = appData.total_reviews;
        row[`${safeKey}_sentiment`] = appData.good_count - appData.bad_count;
        row[`${safeKey}_name`] = appNames[appId];
      });
      return row;
    });
  }, [data, tags, appIds, appNames]);

  // Narration logic
  useEffect(() => {
    if (mute || narrating || chartData.length === 0) return;
    setNarrating(true);
    let idx = 0;
    function narrateNext() {
      if (idx >= chartData.length) {
        setNarrating(false);
        return;
      }
      const row = chartData[idx];
      setHoveredTag(row.tag);
      if (scrollRef.current) {
        const el = scrollRef.current.querySelector(`[data-tag="${row.tag}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setTimeout(() => {
        idx++;
        narrateNext();
      }, 1200);
    }
    narrateNext();
    // eslint-disable-next-line
  }, [mute]);

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    return (
      <div className="backdrop-blur bg-black/90 border border-white/20 rounded-xl p-4 shadow-xl text-xs text-white min-w-[180px]">
        <div className="font-bold mb-2 text-sm">{d.tag}</div>
        {appIds.map((appId, idx) => {
          const safeKey = `app${idx}`;
          const colors = APP_COLORS[idx % APP_COLORS.length];
          return (
            <div key={appId} className="mb-1">
              <span className="font-bold" style={{ color: colors.good }}>{appNames[appId]}</span>:
              Good <b>{d[`${safeKey}_good`]}</b>,
              Bad <b>{d[`${safeKey}_bad`]}</b>,
              Total <b>{d[`${safeKey}_total`]}</b>
            </div>
          );
        })}
      </div>
    );
  };

  if (appIds.length === 0 || tags.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <p>No comparison data available</p>
      </div>
    );
  }

  // Generate title
  const title = appIds.length <= 2
    ? appIds.map(id => appNames[id]).join(' vs ')
    : `${appNames[appIds[0]]} vs ${appIds.length - 1} Competitors`;

  return (
    <div className="relative w-full max-w-5xl mx-auto bg-gradient-to-br from-zinc-900/80 to-zinc-800/60 rounded-3xl p-4 border border-white/10 shadow-2xl overflow-visible">
      <div className="absolute top-4 right-4 z-10">
        <Bot className="w-10 h-10 text-cyan-300 drop-shadow-lg" />
      </div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-black text-white tracking-tight">{title}</h2>
      </div>
      <div ref={scrollRef} className="w-full overflow-x-auto pb-1">
        <div style={{ minWidth: `${Math.max(tags.length * 120, 600)}px`, width: '100%' }}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 30, left: 30, bottom: 30 }}
              barCategoryGap={40}
            >
              <CartesianGrid stroke="#fff" strokeOpacity={0.1} vertical={false} />
              <XAxis
                dataKey="tag"
                tick={{ fill: '#b3b3c6', fontSize: 12, fontWeight: 700 }}
                axisLine={false}
                tickLine={false}
                angle={-15}
                textAnchor="end"
                height={50}
              />
              <YAxis tick={{ fill: '#b3b3c6', fontSize: 12 }} axisLine={false} tickLine={false} />
              <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />

              {/* Render bars for each app */}
              {appIds.reduce((acc: any[], appId, idx) => {
                const safeKey = `app${idx}`;
                const colors = APP_COLORS[idx % APP_COLORS.length];
                acc.push(
                  <Bar
                    key={`${appId}_good`}
                    dataKey={`${safeKey}_good`}
                    fill={colors.good}
                    barSize={18}
                    radius={[4, 4, 0, 0]}
                    name={`${appNames[appId]} Good`}
                  />
                );
                acc.push(
                  <Bar
                    key={`${appId}_bad`}
                    dataKey={`${safeKey}_bad`}
                    fill={colors.bad}
                    barSize={18}
                    radius={[4, 4, 0, 0]}
                    name={`${appNames[appId]} Bad`}
                  />
                );
                return acc;
              }, [])}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Dynamic Legend */}
        <div className="mt-6 px-4 overflow-x-auto pb-4 custom-scrollbar">
          <div className="flex flex-col flex-wrap h-[52px] gap-x-8 gap-y-3 min-w-max">
            {appIds.map((appId, idx) => {
              const colors = APP_COLORS[idx % APP_COLORS.length];
              return (
                <React.Fragment key={appId}>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span style={{ background: colors.good, borderRadius: 6, width: 14, height: 7, display: 'inline-block' }}></span>
                    <span className="text-[10px] text-white/70 font-black uppercase tracking-wider">{appNames[appId]} Good</span>
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span style={{ background: colors.bad, borderRadius: 6, width: 14, height: 7, display: 'inline-block' }}></span>
                    <span className="text-[10px] text-white/50 font-black uppercase tracking-wider">{appNames[appId]} Bad</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tag breakdown expansion */}
      <AnimatePresence>
        {expandedTag && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mt-2 p-2 rounded-xl bg-zinc-900/80 border border-white/10 text-white shadow-lg"
          >
            <div className="font-bold mb-1">{expandedTag} — Breakdown</div>
            <div className="flex flex-col gap-1 text-xs">
              {appIds.map((appId, idx) => {
                const safeKey = `app${idx}`;
                const row = chartData.find(r => r.tag === expandedTag);
                const colors = APP_COLORS[idx % APP_COLORS.length];
                return (
                  <div key={appId}>
                    <span className="font-bold" style={{ color: colors.good }}>{appNames[appId]}</span>:
                    Good <b>{row?.[`${safeKey}_good`]}</b>,
                    Bad <b>{row?.[`${safeKey}_bad`]}</b>,
                    Net <b>{row?.[`${safeKey}_sentiment`]}</b>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>
        {`.recharts-bar-rectangle:hover { filter: drop-shadow(0 0 12px #fff8); }`}
      </style>
    </div>
  );
}
