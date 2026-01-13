import { motion } from 'framer-motion';
import { Star, TrendingUp, Download, HelpCircle } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SentimentTrendResponse } from '@/types';

interface KpiStarCardProps {
  score: number;
  starCounts: Record<number, number>;
  downloads: number;
  downloadsTrend: number;
  weeklyTrend: number;
  sentimentTrend?: SentimentTrendResponse | null;
  sentimentLoading?: boolean;
  sentimentError?: string | null;
}

export default function KpiStarCard({
  score,
  starCounts,
  downloads,
  downloadsTrend,
  weeklyTrend,
  sentimentTrend,
  sentimentLoading = false,
  sentimentError = null
}: KpiStarCardProps) {
  const trendData = [
    { value: 40 }, { value: 45 }, { value: 42 }, { value: 50 },
    { value: 48 }, { value: 55 }, { value: 52 }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Score Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-premium"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Star className="w-6 h-6 text-primary fill-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">App Score</p>
            <p className="text-3xl font-bold text-foreground">{score.toFixed(2)}</p>
          </div>
        </div>
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((star) => (
            <div key={star} className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-4">{star}★</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(starCounts[star] / Object.values(starCounts).reduce((a, b) => a + b, 0)) * 100}%` }}
                  transition={{ delay: 0.3 + star * 0.1, duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full"
                />
              </div>
              <span className="text-xs text-muted-foreground w-12 text-right">{starCounts[star].toLocaleString()}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Downloads Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-premium"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
            <Download className="w-6 h-6 text-success" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Downloads</p>
            <p className="text-3xl font-bold text-foreground">{downloads.toLocaleString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${downloadsTrend >= 0 ? 'text-success' : 'text-destructive'}`}>
            {downloadsTrend >= 0 ? '+' : ''}{downloadsTrend}%
          </span>
          <span className="text-xs text-muted-foreground">vs last week</span>
        </div>
        <div className="h-12 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(155, 73%, 60%)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Weekly Trend Card (Sentiment Trend) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card-premium relative"
      >
        {sentimentLoading ? (
          <div className="skeleton-shimmer !bg-transparent space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-muted/60" />
              <div className="space-y-2">
                <div className="h-4 w-20 bg-muted/60 rounded" />
                <div className="h-8 w-16 bg-muted/60 rounded" />
              </div>
            </div>
            <div className="h-4 w-full bg-muted/40 rounded" />
            <div className="h-12 w-full bg-muted/20 rounded mt-4" />
          </div>
        ) : sentimentError ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-4">
            <p>Trend data unavailable</p>
          </div>
        ) : sentimentTrend ? (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <p className="text-sm text-muted-foreground">7d Trend</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="inline-flex items-center justify-center text-muted-foreground/50 hover:text-foreground transition-colors">
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-3 text-sm text-muted-foreground bg-popover border-border shadow-lg" align="start">
                      Sentiment Trend compares user feedback from the last 7 days with the previous 7-day period. It is calculated using the ratio of positive to total reviews and helps identify early changes in user perception.
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-3xl font-bold text-foreground">
                    {sentimentTrend.direction === 'up' && '+'}
                    {sentimentTrend.direction === 'down' && '-'}
                    {Math.abs(sentimentTrend.trend_percentage)}%
                  </p>
                  {sentimentTrend.direction === 'up' && <span className="text-success text-2xl">↑</span>}
                  {sentimentTrend.direction === 'down' && <span className="text-destructive text-2xl">↓</span>}
                  {sentimentTrend.direction === 'flat' && <span className="text-muted-foreground text-2xl">—</span>}
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              {sentimentTrend.direction === 'up' && "Sentiment is improving across categories"}
              {sentimentTrend.direction === 'down' && "Sentiment has declined compared to last period"}
              {sentimentTrend.direction === 'flat' && "Sentiment remains stable"}
            </p>
            <div className="h-12 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(263, 38%, 55%)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          // Fallback to original mock logic if no sentiment prop is passed (legacy behavior safekeeping)
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">7d Trend</p>
                <p className="text-3xl font-bold text-foreground">+{weeklyTrend}%</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Sentiment is improving across all categories
            </p>
            <div className="h-12 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(263, 38%, 55%)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
