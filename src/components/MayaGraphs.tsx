import { useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import { motion } from 'framer-motion';

interface TagData {
    tag: string;
    [key: string]: any; // Dynamic keys for different apps
}

interface MayaGraphsProps {
    data: any;
    selectedAppId: string;
    resolveAppName: (appId: string) => string;
    userAppId: string;
}

const APP_COLORS = {
    user: {
        good: '#8b5cf6', // Purple
        bad: '#fb7185',  // Rose
        line: '#a78bfa'  // Purple neon
    },
    competitor: {
        good: '#06b6d4', // Cyan
        bad: '#fb923c',  // Orange
        line: '#22d3ee'  // Cyan neon
    }
};

export function MayaGraphs({ data, selectedAppId, resolveAppName, userAppId }: MayaGraphsProps) {
    const normalizedData = useMemo(() => {
        if (!data || !data.result) return [];

        // Extract all app IDs from the result
        const appIds = Object.keys(data.result);

        // Collect all unique tags across all apps
        const tagMap = new Map<string, any>();

        appIds.forEach(appId => {
            const appData = data.result[appId]?.data || [];
            appData.forEach((item: any) => {
                const tag = item.tag || 'Unknown';
                if (!tagMap.has(tag)) {
                    tagMap.set(tag, { tag, total: 0 });
                }

                const existing = tagMap.get(tag)!;
                const goodCount = item.good_count || 0;
                const badCount = item.bad_count || 0;
                const totalReviews = item.total_reviews || 0;

                // Add app-specific data
                existing[`${appId}_good`] = goodCount;
                existing[`${appId}_bad`] = badCount;
                existing[`${appId}_total`] = totalReviews;
                existing.total += totalReviews;
            });
        });

        // Convert to array and sort by total reviews descending
        return Array.from(tagMap.values())
            .sort((a, b) => b.total - a.total);
    }, [data]);

    const appIdsToShow = useMemo(() => {
        if (!data || !data.result) return [];
        const allAppIds = Object.keys(data.result);

        if (selectedAppId === 'combined') {
            return allAppIds;
        } else {
            return allAppIds.filter(id => id === selectedAppId);
        }
    }, [data, selectedAppId]);

    if (!data || normalizedData.length === 0) {
        return (
            <div className="flex items-center justify-center h-96 text-muted-foreground">
                <p>No data available for the selected criteria</p>
            </div>
        );
    }

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (!active || !payload || payload.length === 0) return null;

        return (
            <div className="bg-black/90 backdrop-blur-md border border-white/20 rounded-lg p-4 shadow-2xl">
                <p className="font-bold text-white mb-2">{label}</p>
                {payload.map((entry: any, index: number) => {
                    const appId = entry.dataKey.split('_')[0];
                    const type = entry.dataKey.split('_')[1];

                    if (type === 'total') {
                        return (
                            <p key={index} className="text-sm" style={{ color: entry.color }}>
                                {resolveAppName(appId)} Total: {entry.value}
                            </p>
                        );
                    } else {
                        return (
                            <p key={index} className="text-sm" style={{ color: entry.color }}>
                                {resolveAppName(appId)} {type === 'good' ? 'Good' : 'Bad'}: {entry.value}
                            </p>
                        );
                    }
                })}
            </div>
        );
    };

    return (
        <div className="w-full space-y-8">
            {normalizedData.map((tagData, index) => (
                <motion.div
                    key={tagData.tag}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-gradient-to-br from-zinc-900/50 to-zinc-800/30 rounded-2xl p-6 border border-white/10"
                >
                    <h3 className="text-lg font-black uppercase tracking-wider text-white mb-4">
                        {tagData.tag}
                    </h3>

                    <ResponsiveContainer width="100%" height={300}>
                        <ComposedChart data={[tagData]} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                            <XAxis
                                dataKey="tag"
                                stroke="#9ca3af"
                                tick={{ fill: '#9ca3af', fontSize: 12 }}
                            />
                            <YAxis
                                stroke="#9ca3af"
                                tick={{ fill: '#9ca3af', fontSize: 12 }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                wrapperStyle={{ paddingTop: '20px' }}
                                formatter={(value) => {
                                    const parts = value.split('_');
                                    const appId = parts[0];
                                    const type = parts[1];
                                    return `${resolveAppName(appId)} - ${type.charAt(0).toUpperCase() + type.slice(1)}`;
                                }}
                            />

                            {appIdsToShow.map((appId, idx) => {
                                const isUserApp = appId === userAppId;
                                const colors = isUserApp ? APP_COLORS.user : APP_COLORS.competitor;

                                return (
                                    <g key={appId}>
                                        <Bar
                                            dataKey={`${appId}_good`}
                                            fill={colors.good}
                                            name={`${appId}_good`}
                                            radius={[8, 8, 0, 0]}
                                        />
                                        <Bar
                                            dataKey={`${appId}_bad`}
                                            fill={colors.bad}
                                            name={`${appId}_bad`}
                                            radius={[8, 8, 0, 0]}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey={`${appId}_total`}
                                            stroke={colors.line}
                                            strokeWidth={3}
                                            name={`${appId}_total`}
                                            dot={{ fill: colors.line, r: 6 }}
                                        />
                                    </g>
                                );
                            })}
                        </ComposedChart>
                    </ResponsiveContainer>
                </motion.div>
            ))}
        </div>
    );
}
