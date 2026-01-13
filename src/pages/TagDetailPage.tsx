import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Star, Lightbulb } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import AppShell from '@/components/AppShell';
import { mockCategories } from '@/data/mockData';

export default function TagDetailPage() {
  const { tagName } = useParams();
  const navigate = useNavigate();

  const tagData = mockCategories.find((t) => t.tag === tagName);

  if (!tagData) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-[60vh]">
          <p className="text-muted-foreground">Tag not found</p>
        </div>
      </AppShell>
    );
  }

  const chartData = tagData.daily.map((d) => ({
    day: d.date.split('-').slice(1).join('/'),
    good: d.good,
    bad: d.bad,
  }));

  const starCounts: Record<number, number> = { 5: 450, 4: 230, 3: 120, 2: 45, 1: 25 };
  const totalReviews = Object.values(starCounts).reduce((a, b) => a + b, 0);
  const avgRating = (5 * starCounts[5] + 4 * starCounts[4] + 3 * starCounts[3] + 2 * starCounts[2] + 1 * starCounts[1]) / totalReviews;

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-card hover:bg-muted flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{tagName}</h1>
            <p className="text-muted-foreground">Detailed analytics and insights</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Rating Overview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card-premium"
          >
            <h3 className="section-label">Rating Distribution</h3>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                <span className="text-3xl font-bold text-primary">{avgRating.toFixed(1)}</span>
              </div>
              <div>
                <div className="flex items-center gap-1 mb-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-5 h-5 ${star <= Math.round(avgRating) ? 'text-primary fill-primary' : 'text-muted'}`}
                    />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">{totalReviews} reviews</p>
              </div>
            </div>

            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((star) => (
                <div key={star} className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground w-4">{star}</span>
                  <Star className="w-4 h-4 text-primary fill-primary" />
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(starCounts[star as keyof typeof starCounts] / totalReviews) * 100}%` }}
                      transition={{ delay: 0.3 + star * 0.1, duration: 0.5 }}
                      className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full"
                    />
                  </div>
                  <span className="text-sm text-muted-foreground w-12 text-right">
                    {starCounts[star as keyof typeof starCounts]}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Main Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 chart-container"
          >
            <h3 className="section-label">Sentiment Trend</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4}>
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(0, 0%, 60%)', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(0, 0%, 60%)', fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(0, 0%, 10%)',
                      border: '1px solid hsl(0, 0%, 18%)',
                      borderRadius: '12px',
                      color: 'white',
                    }}
                  />
                  <Bar
                    dataKey="good"
                    name="Positive"
                    fill="hsl(263, 45%, 69%)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="bad"
                    name="Negative"
                    fill="hsl(263, 35%, 47%)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* AI Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 card-premium"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-primary" />
            </div>
            <h3 className="section-label !mb-0 !pb-0 !border-b-0">AI Summary</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Based on recent feedback analysis for <span className="text-primary font-medium">{tagName}</span>,
            users are generally satisfied with this aspect of your app. The positive sentiment has increased
            by 15% over the past week. Key areas mentioned include responsiveness, ease of use, and reliability.
            Consider addressing the minor concerns around loading times mentioned in 3-star reviews to further
            improve user satisfaction.
          </p>
        </motion.div>

        {/* Recommendations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-6 card-premium"
        >
          <h3 className="section-label">Recommendations</h3>
          <div className="space-y-3">
            {[
              'Optimize loading performance for better user experience',
              'Add more intuitive navigation patterns',
              'Consider implementing user-requested features from recent reviews',
            ].map((rec, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-muted/50">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs text-primary font-medium">{i + 1}</span>
                </div>
                <p className="text-sm text-foreground">{rec}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </AppShell>
  );
}
