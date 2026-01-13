import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TagAnalytics } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { API_ENDPOINTS } from '@/config/api';
import TimelineScatterPlot from './TimelineScatterPlot';
import TimelineLineGraph from './TimelineLineGraph';
import { Info, TrendingUp, AlertCircle, LayoutGrid, Activity } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ActivityTimelineCardProps {
    tag: TagAnalytics;
    index: number;
    onClick: (tagName: string) => void;
    appId: string;
    startDate: string;
    endDate: string;
    explanationEndpoint?: string;
}

export default function ActivityTimelineCard({
    tag,
    index,
    onClick,
    appId,
    startDate,
    endDate,
    explanationEndpoint
}: ActivityTimelineCardProps) {
    const [chartStyle, setChartStyle] = useState<'dots' | 'line'>('dots');

    // Fetch AI Insight for this tag's activity
    const { data: insight, isLoading: isExplaining } = useQuery({
        queryKey: ['activity-insight', appId, tag.tag, startDate, endDate, explanationEndpoint],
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

    const totalReviews = tag.totalGood + tag.totalBad;
    const sentimentScore = totalReviews > 0 ? (tag.totalGood / totalReviews) * 100 : 0;

    const chartData = tag.daily.map(d => ({
        date: d.date,
        good_count: d.good,
        bad_count: d.bad,
        total_reviews: (d as any).total || (d.good + d.bad),
        tag: tag.tag
    }));

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
            onClick={() => onClick(tag.tag)}
            className="relative group p-5 rounded-[24px] bg-card/40 border border-white/5 hover:border-primary/30 hover:bg-card/60 transition-all cursor-pointer flex flex-col h-full overflow-hidden"
        >
            {/* Background Accent Glow */}
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-primary/10 blur-[40px] rounded-full group-hover:bg-primary/20 transition-all" />

            {/* Header */}
            <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                    <h4 className="text-base font-black text-foreground group-hover:text-primary transition-colors tracking-tight">
                        {tag.tag}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{totalReviews} Reviews</span>
                        <div className={`h-1 w-1 rounded-full ${sentimentScore > 70 ? 'bg-success' : sentimentScore > 40 ? 'bg-orange-500' : 'bg-destructive'}`} />
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${sentimentScore > 70 ? 'text-success' : sentimentScore > 40 ? 'text-orange-400' : 'text-destructive'}`}>
                            {sentimentScore.toFixed(0)}% Positive
                        </span>
                    </div>
                </div>

                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                            <div className="p-2 rounded-xl bg-white/5 text-muted-foreground/60">
                                <Info className="w-4 h-4" />
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-xs">Click to see granular review breakdown</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>

            {/* Stats Mini Row */}
            <div className="flex gap-4 mb-6 relative z-10">
                <div className="flex flex-col">
                    <span className="text-[9px] font-black text-muted-foreground/50 uppercase tracking-[0.15em] mb-0.5">Good</span>
                    <span className="text-sm font-bold text-[#6FE3A1]">{tag.totalGood}</span>
                </div>
                <div className="h-8 w-px bg-white/5" />
                <div className="flex flex-col">
                    <span className="text-[9px] font-black text-muted-foreground/50 uppercase tracking-[0.15em] mb-0.5">Bad</span>
                    <span className="text-sm font-bold text-[#F28B82]">{tag.totalBad}</span>
                </div>
            </div>

            {/* Main Graph Area */}
            <div className="h-32 mb-4 relative z-10">
                <AnimatePresence mode="wait">
                    {chartStyle === 'dots' ? (
                        <motion.div
                            key="scatter"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="h-full"
                        >
                            <TimelineScatterPlot
                                data={chartData}
                                startDate={startDate}
                                endDate={endDate}
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="line"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="h-full"
                        >
                            <TimelineLineGraph
                                data={chartData}
                                startDate={startDate}
                                endDate={endDate}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Legend & Summary Footer */}
            <div className="flex items-center gap-4 py-2 px-3 rounded-xl bg-white/5 border border-white/5 mb-4 relative z-10">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 grayscale opacity-60">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#6FE3A1]" />
                        <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-tighter">
                            {chartStyle === 'dots' ? 'Event' : 'Good'}
                        </span>
                    </div>
                    {chartStyle === 'line' && (
                        <div className="flex items-center gap-1.5 grayscale opacity-60">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#F28B82]" />
                            <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-tighter">Bad</span>
                        </div>
                    )}
                    <div className="h-3 w-px bg-white/10" />
                    <div className="flex items-center gap-1.5 grayscale opacity-60">
                        <div className="w-2 h-3 rounded-[2px] bg-primary/20" />
                        <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-tighter">Volume</span>
                    </div>
                </div>

                <div className="ml-auto flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                    <button
                        onClick={(e) => { e.stopPropagation(); setChartStyle('dots'); }}
                        className={`p-1 rounded-md transition-all ${chartStyle === 'dots' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:bg-white/5'}`}
                    >
                        <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); setChartStyle('line'); }}
                        className={`p-1 rounded-md transition-all ${chartStyle === 'line' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:bg-white/5'}`}
                    >
                        <Activity className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* AI Insight Section */}
            <div className="flex-1 mt-auto relative z-10">
                {isExplaining ? (
                    <div className="space-y-2 animate-pulse">
                        <div className="h-3 bg-white/5 rounded-full w-full" />
                        <div className="h-3 bg-white/5 rounded-full w-4/5" />
                    </div>
                ) : insight ? (
                    <div className="flex gap-2">
                        <div className="mt-0.5 p-1 rounded-md bg-primary/10 text-primary h-fit">
                            <AlertCircle className="w-3 h-3" />
                        </div>
                        <p className="text-[11px] leading-relaxed text-muted-foreground italic line-clamp-3">
                            "{typeof insight === 'object' ? (insight as any).insight : insight}"
                        </p>
                    </div>
                ) : (
                    <p className="text-[10px] text-muted-foreground/30 italic text-center py-2">
                        Insight generation pending...
                    </p>
                )}
            </div>

            {/* Hover Background Accent */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        </motion.div>
    );
}
