import { useState } from "react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useListUrls, getListUrlsQueryKey, useCreateUrl, useUpdateUrl, useDeleteUrl, useGetQrCode } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { format } from "date-fns";
import { Copy, MoreHorizontal, Link as LinkIcon, Trash2, QrCode, ExternalLink, BarChart2, Plus, Search } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function Urls() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [qrCodeOpen, setQrCodeOpen] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: listData, isLoading } = useListUrls({ page, limit: 10, search: search || undefined }, { query: { queryKey: getListUrlsQueryKey({ page, limit: 10, search: search || undefined }) } });
  
  const createUrl = useCreateUrl();
  const updateUrl = useUpdateUrl();
  const deleteUrl = useDeleteUrl();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const originalUrl = formData.get("originalUrl") as string;
    const customAlias = formData.get("customAlias") as string;
    const title = formData.get("title") as string;
    const expiresAt = formData.get("expiresAt") as string;

    try {
      await createUrl.mutateAsync({ 
        data: { 
          originalUrl, 
          customAlias: customAlias || undefined, 
          title: title || undefined, 
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined 
        } 
      });
      queryClient.invalidateQueries({ queryKey: getListUrlsQueryKey() });
      setIsCreateOpen(false);
      toast({ title: "URL created successfully" });
    } catch (err: any) {
      toast({ title: "Failed to create URL", description: err?.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (id: number, isActive: boolean) => {
    try {
      await updateUrl.mutateAsync({ id, data: { isActive: !isActive } });
      queryClient.invalidateQueries({ queryKey: getListUrlsQueryKey() });
      toast({ title: `URL ${!isActive ? 'enabled' : 'disabled'}` });
    } catch (err: any) {
      toast({ title: "Failed to update URL", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this URL?")) return;
    try {
      await deleteUrl.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListUrlsQueryKey() });
      toast({ title: "URL deleted" });
    } catch (err: any) {
      toast({ title: "Failed to delete URL", variant: "destructive" });
    }
  };

  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({ title: "Copied to clipboard!" });
  };

  const QrCodeDialog = ({ id, open, onOpenChange }: { id: number | null, open: boolean, onOpenChange: (open: boolean) => void }) => {
    const { data: qrData } = useGetQrCode(id as number, { query: { enabled: !!id, queryKey: ["qr", id] } });
    
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md flex flex-col items-center justify-center p-8">
          <DialogHeader>
            <DialogTitle>QR Code</DialogTitle>
            <DialogDescription>Scan to visit the short URL</DialogDescription>
          </DialogHeader>
          {qrData ? (
            <div className="bg-white p-4 rounded-xl shadow-sm border mt-4">
              <img src={qrData.dataUrl} alt="QR Code" className="w-48 h-48" />
            </div>
          ) : (
            <div className="w-48 h-48 bg-muted animate-pulse rounded-xl mt-4" />
          )}
          <DialogFooter className="sm:justify-center w-full mt-6">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Links</h1>
            <p className="text-muted-foreground mt-1">Manage, track, and share your shortened URLs.</p>
          </div>
          
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> Create Link</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create new link</DialogTitle>
                <DialogDescription>
                  Shorten a long URL. Customize the alias and add an optional expiration date.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="originalUrl">Destination URL</Label>
                    <Input id="originalUrl" name="originalUrl" type="url" placeholder="https://example.com/very/long/path" required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="title">Title (Optional)</Label>
                    <Input id="title" name="title" placeholder="My Campaign Link" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="customAlias">Custom Alias (Optional)</Label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                        snip.co/
                      </span>
                      <Input id="customAlias" name="customAlias" placeholder="my-alias" className="rounded-l-none" />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="expiresAt">Expiration Date (Optional)</Label>
                    <Input id="expiresAt" name="expiresAt" type="datetime-local" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createUrl.isPending}>
                    {createUrl.isPending ? "Creating..." : "Create Link"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center">
              <form onSubmit={handleSearch} className="relative w-full max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search links..." 
                  className="pl-8" 
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </form>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-muted rounded-md animate-pulse" />)}
              </div>
            ) : listData?.urls.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <LinkIcon className="h-12 w-12 mx-auto mb-4 text-muted" />
                <p className="text-lg font-medium">No links found</p>
                <p className="text-sm">Create your first shortened link to get started.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[300px]">Short Link</TableHead>
                      <TableHead>Original URL</TableHead>
                      <TableHead className="w-[100px] text-right">Clicks</TableHead>
                      <TableHead className="w-[100px] text-center">Status</TableHead>
                      <TableHead className="w-[150px]">Date</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listData?.urls.map((url) => (
                      <TableRow key={url.id} className={!url.isActive ? "opacity-60" : ""}>
                        <TableCell>
                          <div className="font-medium text-primary flex items-center gap-2 group">
                            <a href={url.shortUrl} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-[200px]">
                              {url.shortCode}
                            </a>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" 
                              onClick={() => copyToClipboard(url.shortUrl)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                          {url.title && <div className="text-xs text-muted-foreground truncate max-w-[250px] mt-1">{url.title}</div>}
                        </TableCell>
                        <TableCell>
                          <div className="truncate max-w-[300px] text-sm text-muted-foreground" title={url.originalUrl}>
                            {url.originalUrl}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">{url.clicks}</TableCell>
                        <TableCell className="text-center">
                          <Switch 
                            checked={url.isActive} 
                            onCheckedChange={() => handleToggleActive(url.id, url.isActive)} 
                            aria-label="Toggle link active status"
                          />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(url.createdAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => copyToClipboard(url.shortUrl)}>
                                <Copy className="mr-2 h-4 w-4" />
                                Copy Link
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/urls/${url.id}`} className="cursor-pointer w-full flex items-center">
                                  <BarChart2 className="mr-2 h-4 w-4" />
                                  Analytics
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setQrCodeOpen(url.id)}>
                                <QrCode className="mr-2 h-4 w-4" />
                                QR Code
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDelete(url.id)} className="text-destructive focus:text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {/* Pagination */}
            {listData && listData.total > 0 && (
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-muted-foreground">
                  Showing {((page - 1) * listData.limit) + 1} to {Math.min(page * listData.limit, listData.total)} of {listData.total} results
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page * listData.limit >= listData.total}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <QrCodeDialog id={qrCodeOpen} open={qrCodeOpen !== null} onOpenChange={(open) => !open && setQrCodeOpen(null)} />
    </AppLayout>
  );
}
