import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useGetDashboardStats, getGetDashboardStatsQueryKey, useGetClicksOverTime, getGetClicksOverTimeQueryKey, useGetTopUrls, getGetTopUrlsQueryKey, useListUrls, getListUrlsQueryKey } from "@workspace/api-client-react";
import { LinkIcon, MousePointerClick, Activity, ArrowRight, ExternalLink, CalendarDays } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Link } from "wouter";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const { data: clicksData, isLoading: clicksLoading } = useGetClicksOverTime({ days: 30 }, { query: { queryKey: getGetClicksOverTimeQueryKey({ days: 30 }) } });
  const { data: topUrls, isLoading: topUrlsLoading } = useGetTopUrls({ limit: 5 }, { query: { queryKey: getGetTopUrlsQueryKey({ limit: 5 }) } });
  const { data: recentUrls, isLoading: recentUrlsLoading } = useListUrls({ page: 1, limit: 5 }, { query: { queryKey: getListUrlsQueryKey({ page: 1, limit: 5 }) } });

  const isLoading = statsLoading || clicksLoading || topUrlsLoading || recentUrlsLoading;

  if (isLoading || !stats) {
    return (
      <AppLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 w-48 bg-muted rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => <div key={i} className="h-32 bg-muted rounded-xl"></div>)}
          </div>
          <div className="h-64 bg-muted rounded-xl"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-muted rounded-xl"></div>
            <div className="h-64 bg-muted rounded-xl"></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your links today.</p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total URLs</CardTitle>
              <LinkIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUrls}</div>
              <p className="text-xs text-muted-foreground mt-1">{stats.activeUrls} active</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Clicks</CardTitle>
              <MousePointerClick className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalClicks}</div>
              <p className="text-xs text-muted-foreground mt-1">{stats.clicksToday} today</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Clicks / URL</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgClicksPerUrl?.toFixed(1) || "0.0"}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.clicksThisMonth || 0}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Clicks Over Time</CardTitle>
            <CardDescription>Last 30 days of activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {clicksData && clicksData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={clicksData}>
                    <defs>
                      <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), "MMM d")} 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `${val}`}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "0.5rem" }}
                      labelFormatter={(val) => format(new Date(val), "MMM d, yyyy")}
                    />
                    <Area type="monotone" dataKey="clicks" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorClicks)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                  No data available yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent URLs</CardTitle>
                <CardDescription>Your most recently created links</CardDescription>
              </div>
              <Link href="/urls" className="text-sm font-medium text-primary hover:underline flex items-center">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </CardHeader>
            <CardContent>
              {recentUrls?.urls && recentUrls.urls.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Short Link</TableHead>
                        <TableHead>Original URL</TableHead>
                        <TableHead className="text-right">Clicks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentUrls.urls.map((url) => (
                        <TableRow key={url.id}>
                          <TableCell className="font-medium">
                            <Link href={`/urls/${url.id}`} className="text-primary hover:underline">
                              {url.shortCode}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-muted-foreground">
                            {url.originalUrl}
                          </TableCell>
                          <TableCell className="text-right">{url.clicks}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No URLs created yet. <Link href="/urls" className="text-primary hover:underline">Create one now.</Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top Performing</CardTitle>
              <CardDescription>Links with the most clicks</CardDescription>
            </CardHeader>
            <CardContent>
              {topUrls && topUrls.length > 0 ? (
                <div className="space-y-4">
                  {topUrls.map((url) => (
                    <div key={url.id} className="flex items-center justify-between">
                      <div className="flex flex-col overflow-hidden mr-4">
                        <Link href={`/urls/${url.id}`} className="font-medium text-sm truncate hover:text-primary">
                          {url.title || url.shortCode}
                        </Link>
                        <a href={url.shortUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground truncate hover:underline flex items-center">
                          {url.shortUrl} <ExternalLink className="ml-1 h-3 w-3 inline" />
                        </a>
                      </div>
                      <div className="font-bold text-sm bg-primary/10 text-primary px-2 py-1 rounded">
                        {url.clicks}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No data available yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
