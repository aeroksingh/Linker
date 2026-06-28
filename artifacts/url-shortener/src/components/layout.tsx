import { ReactNode, useEffect } from "react";
import { useAuth } from "./auth-provider";
import { useLocation, Link } from "wouter";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "./ui/button";
import { ChartLine, Link as LinkIcon, LogOut, Settings, Users, Home } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-card text-card-foreground">
        <Link href="/" className="font-bold text-xl flex items-center gap-2 text-primary">
          <LinkIcon className="h-6 w-6" />
          Snip
        </Link>
        <div className="flex items-center gap-4">
          {user ? (
            <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium hover:text-primary transition-colors">
                Login
              </Link>
              <Link href="/register" className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}

export function AppLayout({ children, adminOnly = false }: { children: ReactNode, adminOnly?: boolean }) {
  const { token, logout, user, login } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: me, isLoading, error } = useGetMe({
    query: {
      enabled: !!token,
      queryKey: getGetMeQueryKey(),
      retry: false
    }
  });

  useEffect(() => {
    if (!token || error) {
      logout();
      setLocation("/login");
    } else if (me && !user) {
      login(token, me);
    }
  }, [token, error, me, user, logout, setLocation, login]);

  useEffect(() => {
    if (me && adminOnly && me.role !== "admin") {
      setLocation("/dashboard");
    }
  }, [me, adminOnly, setLocation]);

  if (isLoading || !me) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: Home },
    { href: "/urls", label: "Links", icon: LinkIcon },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  if (me.role === "admin") {
    navItems.splice(2, 0, { href: "/admin", label: "Admin", icon: Users });
  }

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      <aside className="w-full md:w-64 border-r border-border bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Link href="/dashboard" className="font-bold text-xl flex items-center gap-2 text-primary">
            <LinkIcon className="h-6 w-6" />
            Snip
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link 
              key={item.href} 
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground text-muted-foreground transition-colors"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase">
              {me.name.charAt(0)}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">{me.name}</span>
              <span className="text-xs text-muted-foreground truncate">{me.email}</span>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-foreground" 
            onClick={() => {
              logout();
              queryClient.clear();
              setLocation("/login");
            }}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
