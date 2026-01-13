import { motion } from 'framer-motion';
import { TagData } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { API_ENDPOINTS } from '@/config/api';
import TimelineScatterPlot from './TimelineScatterPlot';

interface TagCardProps {
  tag: TagData;
  index: number;
  onClick: (tagName: string) => void;
  appId: string;
  startDate: string;
  endDate: string;
  explanationEndpoint?: string;
}

export default function TagCard({ tag, index, onClick, appId, startDate, endDate, explanationEndpoint }: TagCardProps) {
  const { data: explanation, isLoading: isExplaining } = useQuery({
    queryKey: ['graph-explain', appId, tag.tag, startDate, endDate, explanationEndpoint],
    queryFn: async () => {
      const params = new URLSearchParams({
        appId,
        from_date: startDate,
        to_date: endDate,
        tag: tag.tag
      });
      const url = explanationEndpoint || API_ENDPOINTS.PLAYSTORE.FETCH_GRAPH_EXPLAIN;
      const response = await fetch(`${url}?${params}`, {
        method: 'POST',
        headers: { 'accept': 'application/json' }
      });
      if (!response.ok) return null;
      const result = await response.json();
      return typeof result === 'object' && result?.insight ? result.insight : result;
    },
    enabled: !!appId && !!startDate && !!endDate,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      onClick={() => onClick(tag.tag)}
      className="card-premium cursor-pointer group flex flex-col h-full"
    >
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
          {tag.tag}
        </h4>
        <div className="flex gap-3 text-xs">
          <span className="text-primary-light">Good: {tag.totalGood}</span>
          <span className="text-primary-dark">Bad: {tag.totalBad}</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mb-3">Last {tag.daily.length} days activity</p>

      <div className="h-24">
        <TimelineScatterPlot
          data={tag.daily.map(d => ({
            date: d.date,
            good_count: d.good,
            bad_count: d.bad,
            total_reviews: (d as any).total || (d.good + d.bad),
            tag: tag.tag
          }))}
          startDate={startDate}
          endDate={endDate}
        />
      </div>

      <div className="flex gap-4 mt-1 mb-4">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#6FE3A1]" />
          <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Good</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#F28B82]" />
          <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Bad</span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="w-2 h-2 rounded bg-primary/10" />
          <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Volume</span>
        </div>
      </div>

      {/* Single dotted line divider */}
      <div className="border-t border-dotted border-border/60 mb-4" />

      <div className="flex-1">
        {isExplaining ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-3 bg-muted/40 rounded w-full" />
            <div className="h-3 bg-muted/40 rounded w-4/5" />
          </div>
        ) : explanation ? (
          <p className="text-xs leading-relaxed text-muted-foreground/90 italic line-clamp-3">
            {typeof explanation === 'object' ? (explanation as any).insight : explanation}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/40 italic">
            No analysis available for this trend.
          </p>
        )}
      </div>
    </motion.div>
  );
}
