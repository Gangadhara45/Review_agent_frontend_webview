import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    ResponsiveContainer,
    ScatterChart,
    Scatter,
    XAxis,
    YAxis,
    ZAxis,
    Tooltip,
    Bar,
    ComposedChart,
    Cell,
    CartesianGrid
} from 'recharts';
import { format, parseISO, eachDayOfInterval } from 'date-fns';

interface TimelineData {
    date: string;
    good_count: number;
    bad_count: number;
    total_reviews: number;
    tag: string;
}

interface TimelineScatterPlotProps {
    data: TimelineData[];
    startDate: string;
    endDate: string;
}

export default function TimelineScatterPlot({ data, startDate, endDate }: TimelineScatterPlotProps) {
    const normalizedData = useMemo(() => {
        try {
            if (!data || !startDate || !endDate) return null;

            const start = parseISO(startDate);
            const end = parseISO(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                console.error("Invalid dates provided to TimelineScatterPlot", { startDate, endDate });
                return null;
            }

            const allDays = eachDayOfInterval({ start, end });
            const dataMap = new Map(data.map(d => [d.date, d]));

            const scatterPoints: any[] = [];
            const bars: any[] = [];

            allDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const timestamp = day.getTime();
                const dayData = dataMap.get(dateStr);

                if (dayData) {
                    const goodCount = Number(dayData.good_count) || 0;
                    const badCount = Number(dayData.bad_count) || 0;
                    const totalReviews = Number(dayData.total_reviews) || (goodCount + badCount);

                    // Background bar for total volume
                    bars.push({
                        date: timestamp,
                        total: totalReviews,
                        isBar: true
                    });

                    // Points for good reviews - only if reasonable count to prevent infinite rendering
                    const safeGood = Math.min(goodCount, 50);
                    for (let i = 0; i < safeGood; i++) {
                        scatterPoints.push({
                            date: timestamp,
                            type: 'good',
                            y: i + 0.5 + (Math.random() * 0.4 - 0.2),
                            tag: dayData.tag,
                            good_count: goodCount,
                            bad_count: badCount,
                            total_reviews: totalReviews
                        });
                    }

                    // Points for bad reviews (stacked above good)
                    const safeBad = Math.min(badCount, 50);
                    for (let i = 0; i < safeBad; i++) {
                        scatterPoints.push({
                            date: timestamp,
                            type: 'bad',
                            y: safeGood + i + 0.5 + (Math.random() * 0.4 - 0.2),
                            tag: dayData.tag,
                            good_count: goodCount,
                            bad_count: badCount,
                            total_reviews: totalReviews
                        });
                    }
                } else {
                    bars.push({
                        date: timestamp,
                        total: 0,
                        isBar: true
                    });
                }
            });

            return {
                scatterPoints,
                bars,
                domain: [start.getTime(), end.getTime()]
            };
        } catch (error) {
            console.error("Error processing graph data:", error);
            return null;
        }
    }, [data, startDate, endDate]);

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const d = payload[0].payload;
            const dateStr = format(new Date(d.date), 'MMM dd, yyyy');
            return (
                <div className="bg-[#1A1A2E]/95 backdrop-blur-xl border border-primary/30 p-3 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] z-[100] min-w-[160px]">
                    <p className="text-[10px] text-primary-light/60 uppercase font-black tracking-widest mb-2 border-b border-primary/10 pb-1">{dateStr}</p>
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground font-bold">Good</span>
                            <span className="text-[10px] font-black text-[#6FE3A1]">{d.good_count || 0}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground font-bold">Bad</span>
                            <span className="text-[10px] font-black text-[#F28B82]">{d.bad_count || 0}</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t border-white/5">
                            <span className="text-[10px] text-white/40 font-bold uppercase">Total</span>
                            <span className="text-xs font-black text-white">{d.total_reviews || 0}</span>
                        </div>
                    </div>
                </div>
            );
        }
        return null;
    };

    if (!normalizedData) {
        return (
            <div className="h-full w-full flex items-center justify-center bg-white/5 rounded-2xl border border-dashed border-white/10">
                <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">Awaiting Analysis...</span>
            </div>
        );
    }

    const { scatterPoints, bars, domain } = normalizedData;

    return (
        <div className="h-full w-full relative group/chart">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart margin={{ top: 5, right: 10, left: 10, bottom: 30 }}>
                    <CartesianGrid vertical={true} horizontal={false} stroke="rgba(255,255,255,0.08)" />
                    <XAxis
                        dataKey="date"
                        type="number"
                        domain={domain}
                        scale="time"
                        tickFormatter={(unixTime) => format(new Date(unixTime), 'MMM dd')}
                        axisLine={{ stroke: 'rgba(255,255,255,0.4)' }}
                        tickLine={false}
                        tick={{ fill: '#FFFFFF', fontSize: 10, fontWeight: 700 }}
                        minTickGap={30}
                    />
                    <YAxis hide domain={[0, 'auto']} />
                    <ZAxis range={[80, 80]} />

                    {/* Volume Background */}
                    <Bar
                        data={bars}
                        dataKey="total"
                        fill="#8b5cf6"
                        opacity={0.15}
                        className="group-hover/chart:opacity-25 transition-all"
                        barSize={8}
                        radius={[2, 2, 0, 0]}
                        isAnimationActive={false}
                    />

                    {/* Events - Explicitly set xKey and yKey */}
                    <Scatter
                        name="Good"
                        data={scatterPoints.filter(p => p.type === 'good')}
                        dataKey="y"
                        fill="#6FE3A1"
                        isAnimationActive={false}
                    />
                    <Scatter
                        name="Bad"
                        data={scatterPoints.filter(p => p.type === 'bad')}
                        dataKey="y"
                        fill="#F28B82"
                        isAnimationActive={false}
                    />

                    <Tooltip
                        content={<CustomTooltip />}
                        cursor={{ stroke: 'rgba(255, 255, 255, 0.05)', strokeWidth: 10 }}
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}
