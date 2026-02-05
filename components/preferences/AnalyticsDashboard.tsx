/**
 * Analytics Dashboard Component
 *
 * Displays usage statistics and analytics data for the extension.
 * Helps users understand feature usage patterns.
 */

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getAnalyticsSummary, getUsageStats, exportAnalyticsData, clearAnalyticsData, type AnalyticsEvent } from '@/lib/analytics';
import { Download, Trash2, BarChart3, Activity, MousePointerClick, FileText } from 'lucide-react';
import { toast } from 'sonner';

const AnalyticsDashboard = () => {
  const [summary, setSummary] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, statsData] = await Promise.all([
        getAnalyticsSummary(),
        getUsageStats()
      ]);
      setSummary(summaryData);
      setStats(statsData);
    } catch (error) {
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExport = async () => {
    try {
      const data = await exportAnalyticsData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `extension-analytics-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Analytics data exported successfully');
    } catch (error) {
      toast.error('Failed to export analytics data');
    }
  };

  const handleClear = async () => {
    if (confirm('Are you sure you want to clear all analytics data? This cannot be undone.')) {
      try {
        await clearAnalyticsData();
        await loadData();
        toast.success('Analytics data cleared');
      } catch (error) {
        toast.error('Failed to clear analytics data');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Activity className="h-8 w-8 animate-pulse text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Professional Page Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-600/10 rounded-lg">
              <BarChart3 className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Analytics</h2>
              <p className="text-sm text-muted-foreground">
                Track feature usage and understand how you use the extension
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export Data
            </Button>
            <Button variant="destructive" onClick={handleClear}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear Data
            </Button>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Events</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.totalEvents || 0}</div>
            <p className="text-xs text-muted-foreground">
              All tracked interactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sessions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.sessionCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              Extension usage sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Button Clicks</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Object.values(stats?.buttonClicks || {}).reduce((a: number, b: number) => a + b, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total button interactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Templates Used</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Object.values(stats?.templateUsage || {}).reduce((a: number, b: number) => a + b, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total template applications
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Statistics */}
      <Tabs defaultValue="buttons" className="space-y-4">
        <TabsList>
          <TabsTrigger value="buttons">Most Used Buttons</TabsTrigger>
          <TabsTrigger value="templates">Template Usage</TabsTrigger>
          <TabsTrigger value="tabs">Tab Views</TabsTrigger>
          <TabsTrigger value="features">Top Features</TabsTrigger>
        </TabsList>

        <TabsContent value="buttons" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Most Clicked Buttons</CardTitle>
              <CardDescription>
                See which buttons you use most frequently
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary?.mostUsedButtons?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Button Name</TableHead>
                      <TableHead className="text-right">Click Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.mostUsedButtons.map((button: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{button.name}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">{button.count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No button clicks recorded yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Template Usage Statistics</CardTitle>
              <CardDescription>
                Track which templates you use most often
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary?.mostUsedTemplates?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Template Name</TableHead>
                      <TableHead className="text-right">Usage Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.mostUsedTemplates.map((template: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{template.name}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">{template.count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No template usage recorded yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tabs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tab View Statistics</CardTitle>
              <CardDescription>
                See which tabs you navigate to most frequently
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary?.mostViewedTabs?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tab Name</TableHead>
                      <TableHead className="text-right">View Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.mostViewedTabs.map((tab: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{tab.name}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">{tab.count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No tab views recorded yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Features</CardTitle>
              <CardDescription>
                Most frequently used extension features
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary?.topFeatures?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Feature</TableHead>
                      <TableHead className="text-right">Usage Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.topFeatures.map((feature: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">
                          <code className="text-xs">{feature.feature}</code>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">{feature.count}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No feature usage recorded yet
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsDashboard;
