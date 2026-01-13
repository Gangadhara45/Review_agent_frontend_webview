import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { SummaryData } from '@/types';

interface AggregatedPerformanceCardProps {
  data: SummaryData[];
  loading?: boolean;
  error?: string | null;
}

export default function AggregatedPerformanceCard({ data, loading, error }: AggregatedPerformanceCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="chart-container"
    >
      <h3 className="text-lg font-semibold text-foreground mb-6">Daily Performance</h3>

      {loading ? (
        <div className="h-64 w-full skeleton-shimmer !bg-transparent rounded-[20px] flex items-end justify-around pb-8 px-4">
          {[32, 24, 40, 16, 36, 20, 44, 28].map((h, i) => (
            <div key={i} className="flex gap-1 items-end">
              <div className="w-2.5 bg-primary/20 rounded-t-sm" style={{ height: `${h * 4}px` }} />
              <div className="w-2.5 bg-primary/10 rounded-t-sm" style={{ height: `${(h - 8) * 4}px` }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="h-64 w-full bg-card/50 rounded-[20px] flex items-center justify-center text-red-400">
          {error}
        </div>
      ) : data.length === 0 ? (
        <div className="h-64 w-full bg-card/50 rounded-[20px] flex items-center justify-center text-muted-foreground">
          No data available for selected date range
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="h-64" style={{ minWidth: '100%', width: `${Math.max(data.length * 60, 600)}px` }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barGap={4} margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#B3B3C6', fontSize: 12 }}
                  interval={0}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#B3B3C6', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.08)' }}
                  contentStyle={{
                    backgroundColor: 'hsl(0, 0%, 10%)',
                    border: '1px solid hsl(0, 0%, 18%)',
                    borderRadius: '12px',
                    color: 'white'
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: 20 }}
                  formatter={(value) => <span className="text-sm text-muted-foreground">{value}</span>}
                />
                <Bar
                  dataKey="good"
                  name="Good"
                  fill="#6FE3A1"
                  radius={[4, 4, 0, 0]}
                  animationDuration={1000}
                  barSize={12}
                />
                <Bar
                  dataKey="bad"
                  name="Bad"
                  fill="#F28B82"
                  radius={[4, 4, 0, 0]}
                  animationDuration={1000}
                  barSize={12}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </motion.div>
  );
}
