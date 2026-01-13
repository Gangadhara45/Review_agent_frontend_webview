import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Download, TrendingUp, HelpCircle } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SentimentTrendResponse } from '@/types';

interface OverviewMetricsSectionProps {
    appMetrics: any;
    metricsLoading: boolean;
    sentimentTrend: SentimentTrendResponse | undefined;
    sentimentLoading: boolean;
    sentimentError: string | null;
    storeType: 'play' | 'apple';
}

export function OverviewMetricsSection({
    appMetrics,
    metricsLoading,
    sentimentTrend,
    sentimentLoading,
    sentimentError,
    storeType
}: OverviewMetricsSectionProps) {
    const [activeIndex, setActiveIndex] = useState(0);

    // Build cards array based on storeType
    const cards = useMemo(() => {
        const result: { id: string; content: React.ReactNode }[] = [];

        // Score Card
        result.push({
            id: 'score',
            content: metricsLoading ? (
                <div className="skeleton-shimmer h-20 w-full rounded-xl" />
            ) : (
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Star className="w-6 h-6 text-primary fill-primary" />
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">App Score</p>
                        <p className="text-2xl font-bold text-foreground">{appMetrics?.score ? appMetrics.score.toFixed(2) : 'N/A'}</p>
                    </div>
                </div>
            )
        });

        // Downloads Card (Play Store only)
        if (storeType !== 'apple') {
            result.push({
                id: 'downloads',
                content: metricsLoading ? (
                    <div className="skeleton-shimmer h-20 w-full rounded-xl" />
                ) : (
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                            <Download className="w-6 h-6 text-success" />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Downloads</p>
                            <p className="text-2xl font-bold text-foreground">{appMetrics?.realInstalls ? appMetrics.realInstalls.toLocaleString() : 'N/A'}</p>
                        </div>
                    </div>
                )
            });

            // Trend Card (Play Store only)
            result.push({
                id: 'trend',
                content: sentimentLoading ? (
                    <div className="skeleton-shimmer h-20 w-full rounded-xl" />
                ) : sentimentError ? (
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-muted/20 flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm text-muted-foreground">Trend N/A</p>
                    </div>
                ) : (
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-orange-500" />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">7d Trend</p>
                                <Popover>
                                    <PopoverTrigger className="text-muted-foreground/40 hover:text-foreground">
                                        <HelpCircle className="w-3 h-3" />
                                    </PopoverTrigger>
                                    <PopoverContent className="w-64 p-3 text-[11px] leading-relaxed">
                                        Comparing reviews from the last 7 days with the previous 7-day period.
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="flex items-center gap-2">
                                <p className="text-2xl font-bold text-foreground">
                                    {sentimentTrend?.direction === 'up' && '+'}
                                    {sentimentTrend?.direction === 'down' && '-'}
                                    {sentimentTrend ? Math.abs(sentimentTrend.trend_percentage) : '0'}%
                                </p>
                                {sentimentTrend?.direction === 'up' && <span className="text-success font-bold">↑</span>}
                                {sentimentTrend?.direction === 'down' && <span className="text-destructive font-bold">↓</span>}
                                {sentimentTrend?.direction === 'flat' && <span className="text-muted-foreground">—</span>}
                            </div>
                        </div>
                    </div>
                )
            });
        }

        return result;
    }, [appMetrics, metricsLoading, sentimentTrend, sentimentLoading, sentimentError, storeType]);

    // Auto-rotate carousel
    useEffect(() => {
        if (cards.length <= 1) return;

        const interval = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % cards.length);
        }, 4000); // 4 seconds per card

        return () => clearInterval(interval);
    }, [cards.length]);

    if (cards.length === 0) return null;

    return (
        <section className="relative overflow-hidden">
            <div className="relative w-full">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={cards[activeIndex].id}
                        initial={{ opacity: 0, x: 100 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -100 }}
                        transition={{ duration: 0.5, ease: 'easeInOut' }}
                        className="w-full"
                    >
                        <div className="card-premium !p-5">
                            {cards[activeIndex].content}
                        </div>
                    </motion.div>
                </AnimatePresence>

                {/* Dot indicators */}
                {cards.length > 1 && (
                    <div className="flex justify-center gap-2 mt-3">
                        {cards.map((_, index) => (
                            <button
                                key={index}
                                onClick={() => setActiveIndex(index)}
                                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                    index === activeIndex 
                                        ? 'bg-primary w-6' 
                                        : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
