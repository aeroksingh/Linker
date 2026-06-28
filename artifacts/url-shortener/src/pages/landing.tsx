import { useState } from "react";
import { PublicLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useCreateUrl } from "@workspace/api-client-react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ArrowRight, Link as LinkIcon, Zap, BarChart2, Shield } from "lucide-react";

export default function Landing() {
  const [url, setUrl] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const { user } = useAuth();
  const createUrl = useCreateUrl();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    try {
      const res = await createUrl.mutateAsync({ data: { originalUrl: url } });
      setShortUrl(res.shortUrl);
      toast({ title: "URL shortened successfully!" });
    } catch (err) {
      toast({ title: "Failed to shorten URL", variant: "destructive" });
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shortUrl);
    toast({ title: "Copied to clipboard!" });
  };

  return (
    <PublicLayout>
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-16">
        <div className="w-full max-w-4xl text-center space-y-8">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground">
            Shorten URLs. <span className="text-primary">Expand Reach.</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Snip is the premium URL shortener for modern teams. Fast, reliable, and packed with deep analytics to help you understand your audience.
          </p>

          <Card className="max-w-2xl mx-auto border-primary/20 shadow-lg shadow-primary/5">
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4">
                <Input 
                  type="url" 
                  placeholder="Paste your long link here..." 
                  className="h-12 text-lg"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                />
                <Button type="submit" className="h-12 px-8 text-lg font-medium" disabled={createUrl.isPending}>
                  {createUrl.isPending ? "Snipping..." : "Shorten"}
                </Button>
              </form>

              {shortUrl && (
                <div className="mt-6 p-4 bg-muted rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <LinkIcon className="h-5 w-5 text-primary shrink-0" />
                    <a href={shortUrl} target="_blank" rel="noopener noreferrer" className="text-lg font-medium text-primary hover:underline truncate">
                      {shortUrl}
                    </a>
                  </div>
                  <Button variant="outline" onClick={copyToClipboard}>Copy</Button>
                </div>
              )}

              {!user && shortUrl && (
                <div className="mt-4 p-4 bg-primary/10 text-primary rounded-lg flex items-center justify-between">
                  <p className="text-sm font-medium">Want to track clicks and customize this link?</p>
                  <Link href="/register" className="text-sm font-bold flex items-center hover:underline">
                    Sign up free <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-3 gap-8 w-full max-w-5xl mt-24">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold">Lightning Fast</h3>
            <p className="text-muted-foreground">Global edge network ensures your links redirect in milliseconds.</p>
          </div>
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <BarChart2 className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold">Deep Analytics</h3>
            <p className="text-muted-foreground">Track devices, referrers, and locations with real-time reporting.</p>
          </div>
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Shield className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold">Secure & Reliable</h3>
            <p className="text-muted-foreground">Enterprise-grade infrastructure keeping your links active 24/7.</p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
