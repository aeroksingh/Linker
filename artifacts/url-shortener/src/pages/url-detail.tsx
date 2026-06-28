import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGetUrl, getGetUrlQueryKey, useGetUrlAnalytics, getGetUrlAnalyticsQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Copy, ExternalLink, MousePointerClick, Calendar, Globe, Monitor, Link as LinkIcon } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Link, useParams } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function UrlDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { toast } = useToast();

  const { data: url, isLoading: urlLoading } = useGetUrl(id, { query: { enabled: !!id, queryKey: getGetUrlQueryKey(id) } });
  const { data: analytics, isLoading: analyticsLoading } = useGetUrlAnalytics(id, { query: { enabled: !!id, queryKey: getGetUrlAnalyticsQueryKey(id) } });

  const isLoading = urlLoading || analyticsLoading;

  const copyToClipboard = () => {
    if (url) {
      navigator.clipboard.writeText(url.shortUrl);
      toast({ title: "Copied to clipboard!" });
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 w-48 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded-xl"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-muted rounded-xl"></div>
            <div className="h-64 bg-muted rounded-xl"></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!url || !analytics) {
    return (
      <AppLayout>
        <div className="py-12 text-center">
          <h2 className="text-2xl font-bold">Link not found</h2>
          <p className="text-muted-foreground mt-2">The link you're looking for doesn't exist or you don't have access.</p>
          <Button asChild className="mt-4">
            <Link href="/urls">Back to Links</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2 text-muted-foreground">
            <Link href="/urls"><ArrowLeft className="mr-2 h-4 w-4" /> Back to links</Link>
          </Button>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{url.title || url.shortCode}</h1>
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Created {format(new Date(url.createdAt), "MMMM d, yyyy")}
                {url.expiresAt && ` • Expires ${format(new Date(url.expiresAt), "MMM d, yyyy")}`}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={copyToClipboard}>
                <Copy className="mr-2 h-4 w-4" /> Copy Link
              </Button>
              <Button asChild>
                <a href={url.shortUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" /> Visit
                </a>
              </Button>
            </div>
          </div>
        </div>

        <Card className="border-primary/20 shadow-md">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-6">
              <div className="space-y-1 overflow-hidden flex-1">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Short Link</div>
                <div className="text-xl md:text-2xl font-bold text-primary truncate">
                  {url.shortUrl}
                </div>
              </div>
              <div className="hidden md:block w-px h-12 bg-border"></div>
              <div className="space-y-1 overflow-hidden flex-1">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Destination</div>
                <div className="text-lg truncate max-w-full" title={url.originalUrl}>
                  {url.originalUrl}
                </div>
              </div>
              <div className="hidden md:block w-px h-12 bg-border"></div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <MousePointerClick className="h-4 w-4" /> Total Clicks
                </div>
                <div className="text-3xl font-bold">
                  {analytics.totalClicks}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Click History</CardTitle>
            <CardDescription>Clicks over the life of this link</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {analytics.clicksOverTime && analytics.clicksOverTime.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.clicksOverTime}>
                    <defs>
                      <linearGradient id="colorLinkClicks" x1="0" y1="0" x2="0" y2="1">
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
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "0.5rem" }}
                      labelFormatter={(val) => format(new Date(val), "MMM d, yyyy")}
                    />
                    <Area type="monotone" dataKey="clicks" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorLinkClicks)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                  Not enough data for timeline
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Monitor className="h-5 w-5" /> Devices</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.devices && analytics.devices.length > 0 ? (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.devices}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="count"
                        nameKey="device"
                      >
                        {analytics.devices.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "0.5rem" }}
                        formatter={(value, name) => [`${value} clicks`, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-col gap-2 mt-4">
                    {analytics.devices.map((d, i) => (
                      <div key={d.device} className="flex justify-between text-sm items-center">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                          <span>{d.device || 'Unknown'}</span>
                        </div>
                        <span className="font-medium">{d.count} ({Math.round(d.percentage)}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">No device data</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><LinkIcon className="h-5 w-5" /> Referrers</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.referrers && analytics.referrers.length > 0 ? (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.referrers} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="referrer" type="category" axisLine={false} tickLine={false} fontSize={12} width={80} 
                        tickFormatter={(val) => val === 'direct' ? 'Direct' : val} />
                      <RechartsTooltip 
                        cursor={{fill: 'hsl(var(--muted))'}}
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "0.5rem" }}
                      />
                      <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">No referrer data</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" /> Locations</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.locations && analytics.locations.length > 0 ? (
                <div className="space-y-4">
                  {analytics.locations.map((loc) => (
                    <div key={loc.country} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{loc.country || 'Unknown'}</span>
                        <span className="text-muted-foreground">{loc.count} ({Math.round(loc.percentage)}%)</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-chart-3 h-2 rounded-full" style={{ width: `${loc.percentage}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">No location data</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
