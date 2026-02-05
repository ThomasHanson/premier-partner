/**
 * Usage Statistics Component
 *
 * Shows detailed usage metrics and efficiency tracking with charts and insights
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/preferences/PageHeader';
import {
  TrendingUp,
  Clock,
  Zap,
  Download,
  BarChart3,
  Calendar,
  Activity
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  calculateTimeSaved,
  getEfficiencyTrends,
  getAnalyticsSummary,
  exportAnalyticsData,
  type TimeSavingsData,
  type EfficiencyTrend
} from '@/lib/analytics';
import { ThemeClasses } from '@/lib/designSystem';
import { cn } from '@/lib/cn-utils';

const UsageStats = () => {
  const [loading, setLoading] = useState(true);
  const [timeSavings, setTimeSavings] = useState<TimeSavingsData | null>(null);
  const [trends, setTrends] = useState<EfficiencyTrend[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    loadData();
  }, [selectedPeriod]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [savingsData, trendsData, summaryData] = await Promise.all([
        calculateTimeSaved(),
        getEfficiencyTrends(selectedPeriod),
        getAnalyticsSummary()
      ]);

      setTimeSavings(savingsData);
      setTrends(trendsData);
      setSummary(summaryData);
    } catch (error) {
      console.error('[UsageStats] Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    const data = await exportAnalyticsData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usage-stats-${new Date().toISOString().split('T')[0]}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const CHART_COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          icon={TrendingUp}
          iconColor="text-amber-600"
          title="Usage Statistics"
          description="Track your efficiency metrics and time saved with the extension"
        />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-24"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-32"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={TrendingUp}
        iconColor="text-amber-600"
        title="Usage Statistics"
        description="Track your efficiency metrics and time saved with the extension"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport('json')}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        }
      />

      {/* Hero Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className={ThemeClasses.card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Total Time Saved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatTime(timeSavings?.totalSecondsSaved || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {timeSavings?.totalHoursSaved || 0} hours
            </p>
          </CardContent>
        </Card>

        <Card className={ThemeClasses.card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Total Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary?.totalEvents || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.sessionCount || 0} sessions
            </p>
          </CardContent>
        </Card>

        <Card className={ThemeClasses.card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Avg per Action
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {summary?.totalEvents > 0
                ? formatTime(Math.floor((timeSavings?.totalSecondsSaved || 0) / summary.totalEvents))
                : '0m'}
            </div>
            <p className="text-xs text-success mt-1">+100% efficiency</p>
          </CardContent>
        </Card>

        <Card className={ThemeClasses.card}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              This Period
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{selectedPeriod}d</div>
            <p className="text-xs text-muted-foreground mt-1">
              {trends.length} days tracked
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Period Selector */}
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Period:</span>
        <div className="flex gap-1">
          {[7, 30, 90].map(days => (
            <Button
              key={days}
              variant={selectedPeriod === days ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedPeriod(days as 7 | 30 | 90)}
            >
              {days}d
            </Button>
          ))}
        </div>
      </div>

      {/* Charts & Insights */}
      <Tabs defaultValue="trends" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="breakdown">Breakdown</TabsTrigger>
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-4">
          <Card className={ThemeClasses.card}>
            <CardHeader>
              <CardTitle>Time Saved Over Time</CardTitle>
              <CardDescription>Daily time savings in minutes</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                    labelFormatter={(date) => new Date(date).toLocaleDateString()}
                    formatter={(value: number) => [formatTime(value), 'Time Saved']}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="timeSaved"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    name="Time Saved (seconds)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className={ThemeClasses.card}>
            <CardHeader>
              <CardTitle>Daily Activity</CardTitle>
              <CardDescription>Number of actions per day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                    labelFormatter={(date) => new Date(date).toLocaleDateString()}
                  />
                  <Legend />
                  <Bar dataKey="eventCount" fill="#3b82f6" name="Actions" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Breakdown Tab */}
        <TabsContent value="breakdown" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className={ThemeClasses.card}>
              <CardHeader>
                <CardTitle>Time Savings by Category</CardTitle>
                <CardDescription>Distribution of time saved</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={Object.entries(timeSavings?.breakdownByCategory || {}).map(([name, value]) => ({ name, value }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {Object.keys(timeSavings?.breakdownByCategory || {}).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatTime(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className={ThemeClasses.card}>
              <CardHeader>
                <CardTitle>Time Savings Summary</CardTitle>
                <CardDescription>Breakdown by action type</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Template Usage</span>
                  <span className="text-sm font-bold">{formatTime(timeSavings?.templateSavings || 0)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-violet-500 h-2 rounded-full"
                    style={{
                      width: `${((timeSavings?.templateSavings || 0) / (timeSavings?.totalSecondsSaved || 1)) * 100}%`
                    }}
                  ></div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm font-medium">Button Clicks</span>
                  <span className="text-sm font-bold">{formatTime(timeSavings?.buttonSavings || 0)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{
                      width: `${((timeSavings?.buttonSavings || 0) / (timeSavings?.totalSecondsSaved || 1)) * 100}%`
                    }}
                  ></div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm font-medium">Email Copy</span>
                  <span className="text-sm font-bold">{formatTime(timeSavings?.emailSavings || 0)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{
                      width: `${((timeSavings?.emailSavings || 0) / (timeSavings?.totalSecondsSaved || 1)) * 100}%`
                    }}
                  ></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Rankings Tab */}
        <TabsContent value="rankings" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className={ThemeClasses.card}>
              <CardHeader>
                <CardTitle>Most Used Buttons</CardTitle>
                <CardDescription>Top 10 buttons by usage</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {summary?.mostUsedButtons?.slice(0, 10).map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 rounded hover:bg-accent">
                      <span className="text-sm truncate flex-1">{item.name}</span>
                      <span className="text-sm font-bold text-muted-foreground ml-2">{item.count}</span>
                    </div>
                  )) || <p className="text-sm text-muted-foreground text-center py-8">No data available</p>}
                </div>
              </CardContent>
            </Card>

            <Card className={ThemeClasses.card}>
              <CardHeader>
                <CardTitle>Most Used Templates</CardTitle>
                <CardDescription>Top 10 templates by usage</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {summary?.mostUsedTemplates?.slice(0, 10).map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 rounded hover:bg-accent">
                      <span className="text-sm truncate flex-1">{item.name}</span>
                      <span className="text-sm font-bold text-muted-foreground ml-2">{item.count}</span>
                    </div>
                  )) || <p className="text-sm text-muted-foreground text-center py-8">No data available</p>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="space-y-4">
          <Card className={cn(ThemeClasses.card, ThemeClasses.info)}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Key Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500 mt-2"></div>
                <p className="text-sm">
                  You've saved <strong>{formatTime(timeSavings?.totalSecondsSaved || 0)}</strong> using this extension.
                  That's equivalent to <strong>{((timeSavings?.totalHoursSaved || 0) / 8).toFixed(1)}</strong> work days!
                </p>
              </div>
              {summary?.mostUsedButtons?.[0] && (
                <div className="flex items-start gap-2">
                  <div className="h-2 w-2 rounded-full bg-violet-500 mt-2"></div>
                  <p className="text-sm">
                    Your most used button is <strong>{summary.mostUsedButtons[0].name}</strong> with{' '}
                    <strong>{summary.mostUsedButtons[0].count}</strong> clicks.
                  </p>
                </div>
              )}
              {summary?.totalEvents > 0 && (
                <div className="flex items-start gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500 mt-2"></div>
                  <p className="text-sm">
                    You've performed <strong>{summary.totalEvents}</strong> actions across{' '}
                    <strong>{summary.sessionCount}</strong> sessions. Keep up the great work!
                  </p>
                </div>
              )}
              <div className="flex items-start gap-2">
                <div className="h-2 w-2 rounded-full bg-amber-500 mt-2"></div>
                <p className="text-sm">
                  On average, each action saves you <strong>
                    {summary?.totalEvents > 0
                      ? formatTime(Math.floor((timeSavings?.totalSecondsSaved || 0) / summary.totalEvents))
                      : '0m'}
                  </strong>. You're working smarter, not harder!
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UsageStats;
