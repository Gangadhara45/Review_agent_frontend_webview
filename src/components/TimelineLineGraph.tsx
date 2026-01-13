import { useMemo } from 'react';
import {
    ResponsiveContainer,
    ComposedChart,
    XAxis,
    YAxis,
    Tooltip,
    Bar,
    Line,
    CartesianGrid,
    Area
} from 'recharts';
import { format, parseISO, eachDayOfInterval } from 'date-fns';

interface TimelineData {
    date: string;
    good_count: number;
    bad_count: number;
    total_reviews: number;
    tag: string;
}

interface TimelineLineGraphProps {
    data: TimelineData[];
    startDate: string;
    endDate: string;
}

export default function TimelineLineGraph({ data, startDate, endDate }: TimelineLineGraphProps) {
    const normalizedData = useMemo(() => {
        try {
            if (!data || !startDate || !endDate) return null;

            const start = parseISO(startDate);
            const end = parseISO(endDate);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;

            const allDays = eachDayOfInterval({ start, end });
            const dataMap = new Map(data.map(d => [d.date, d]));

            const chartData = allDays.map(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const timestamp = day.getTime();
                const dayData = dataMap.get(dateStr);

                return {
                    date: timestamp,
                    displayDate: dateStr,
                    good: dayData ? Number(dayData.good_count) || 0 : 0,
                    bad: dayData ? Number(dayData.bad_count) || 0 : 0,
                    total: dayData ? Number(dayData.total_reviews) || (Number(dayData.good_count) + Number(dayData.bad_count)) : 0,
                    tag: dayData?.tag || ''
                };
            });

            return {
                chartData,
                domain: [start.getTime(), end.getTime()]
            };
        } catch (error) {
            console.error("Error processing line graph data:", error);
            return null;
        }
    }, [data, startDate, endDate]);

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const d = payload[0].payload;
            return (
                <div className="bg-[#1A1A2E]/95 backdrop-blur-xl border border-primary/30 p-3 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] z-[100] min-w-[160px]">
                    <p className="text-[10px] text-primary-light/60 uppercase font-black tracking-widest mb-2 border-b border-primary/10 pb-1">
                        {format(new Date(d.date), 'MMM dd, yyyy')}
                    </p>
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground font-bold">Good</span>
                            <span className="text-[10px] font-black text-[#6FE3A1]">{d.good}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] text-muted-foreground font-bold">Bad</span>
                            <span className="text-[10px] font-black text-[#F28B82]">{d.bad}</span>
                        </div>
                        <div className="flex justify-between items-center pt-1 border-t border-white/5">
                            <span className="text-[10px] text-white/40 font-bold uppercase">Total</span>
                            <span className="text-xs font-black text-white">{d.total}</span>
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

    const { chartData, domain } = normalizedData;

    return (
        <div className="h-full w-full relative group/chart">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 30 }}>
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

                    {/* Volume Area (Background) */}
                    <Area
                        type="monotone"
                        dataKey="total"
                        fill="#8b5cf6"
                        stroke="none"
                        fillOpacity={0.05}
                        isAnimationActive={false}
                    />

                    {/* Volume Bar */}
                    <Bar
                        dataKey="total"
                        fill="#8b5cf6"
                        opacity={0.1}
                        barSize={8}
                        radius={[2, 2, 0, 0]}
                        isAnimationActive={false}
                    />

                    {/* Trend Lines */}
                    <Line
                        type="monotone"
                        dataKey="good"
                        stroke="#6FE3A1"
                        strokeWidth={2.5}
                        dot={{ r: 0 }}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={true}
                    />
                    <Line
                        type="monotone"
                        dataKey="bad"
                        stroke="#F28B82"
                        strokeWidth={2.5}
                        dot={{ r: 0 }}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={true}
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
