
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Loader2 } from 'lucide-react';
import ErrorBoundary from '@/components/ErrorBoundary.jsx';
import { STALE_TIMES } from '@/components/lib/constants';
import { queryKeys } from '@/components/lib/queries';
import { 
      Search, 
      Inbox,
      FolderKanban,
      Menu,
      Sparkles,
      CalendarDays,
      Zap,
      RotateCcw,
      Settings,
      PlusCircle,
      Plus,
      Command
      } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/ThemeToggle';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Toaster } from 'sonner';
import { ThemeProvider } from "next-themes";
import NotificationBell from '@/components/team/NotificationBell';
import AppleVoiceAssistant from '@/components/123done/AppleVoiceAssistant';
import GlobalSearchModal from '@/components/search/GlobalSearchModal';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// OmniFocus-style icon sidebar item
const SidebarIcon = ({ href, icon: Icon, label, active, onClick, count, color }) => (
  <Tooltip delayDuration={0}>
    <TooltipTrigger asChild>
      <Link 
        to={createPageUrl(href)} 
        onClick={onClick}
        className={cn(
          "relative flex flex-col items-center justify-center w-full py-2.5 transition-all group",
          active 
            ? "text-foreground" 
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <div className={cn(
          "flex items-center justify-center w-9 h-9 rounded-xl transition-all",
          active ? "bg-muted shadow-sm" : "group-hover:bg-muted/50"
        )}>
          <Icon className={cn("w-5 h-5", color)} />
        </div>
        <span className="text-[10px] mt-1 font-medium">{label}</span>
        {count > 0 && (
          <span className="absolute top-1.5 right-2 min-w-[16px] h-4 flex items-center justify-center text-[9px] bg-red-500 text-white rounded-full px-1 font-semibold">
            {count}
          </span>
        )}
      </Link>
    </TooltipTrigger>
    <TooltipContent side="right" className="text-xs">
      {label}
    </TooltipContent>
  </Tooltip>
);

const navItems = [
  { href: 'Capture', icon: PlusCircle, label: 'Capture', color: 'text-orange-500' },
  { href: 'Inbox', icon: Inbox, label: 'Inbox', color: 'text-blue-500', countKey: 'inbox' },
  { href: 'Tasks', icon: FolderKanban, label: 'Projects', color: 'text-violet-500' },
  { href: 'Sprint', icon: Zap, label: 'Sprint', color: 'text-amber-500' },
  { href: 'Review', icon: RotateCcw, label: 'Review', color: 'text-teal-500', countKey: 'review' },
];

export default function Layout({ children, currentPageName }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Global keyboard shortcut for search (Cmd/Ctrl + K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch counts for sidebar badges
  const { data: counts } = useQuery({
    queryKey: queryKeys.sidebar.counts,
    queryFn: async () => {
      const user = await base44.auth.me();
      const [tasks, projects] = await Promise.all([
        base44.entities.Task.filter({ created_by: user.email }),
        base44.entities.Project.filter({ created_by: user.email }),
      ]);

      const activeTasks = tasks.filter(t => !t.deleted_at);

      return {
        inbox: activeTasks.filter(t => t.status === 'inbox').length,
        projects: projects.length,
        review: 1, // Weekly review indicator
      };
    },
    staleTime: STALE_TIMES.TASKS,
    enabled: !!isAuthenticated,
    retry: 2
  });

  React.useEffect(() => {
    base44.auth.isAuthenticated().then(auth => {
      setIsAuthenticated(auth);
      if (!auth) {
        base44.auth.redirectToLogin();
      }
    });
  }, []);

  if (isAuthenticated === null) {
    return <div className="h-screen w-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin text-primary h-8 w-8" /></div>;
  }

  if (!isAuthenticated) return null;

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
    <TooltipProvider>
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-background flex">
      {/* OmniFocus-style Icon Sidebar */}
      <aside className="hidden md:flex flex-col w-16 bg-[#f0f0f2] dark:bg-muted/30 border-r border-border/30 h-screen sticky top-0">
        <ScrollArea className="flex-1 py-2">
          <div className="flex flex-col items-center gap-0.5">
            {navItems.map((item) => (
              <SidebarIcon 
                key={item.href}
                {...item}
                active={currentPageName === item.href}
                count={counts?.[item.countKey]}
              />
            ))}
          </div>
        </ScrollArea>
        
        {/* Bottom actions */}
        <div className="border-t border-border/30 py-3 flex flex-col items-center gap-2">
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <button 
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center justify-center w-9 h-9 rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              >
                <Search className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Search (⌘K)</TooltipContent>
          </Tooltip>
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <Link to={createPageUrl('Calendar')} className="flex items-center justify-center w-9 h-9 rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                <CalendarDays className="w-4 h-4" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">Calendar</TooltipContent>
          </Tooltip>
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <Link to={createPageUrl('Settings')} className="flex items-center justify-center w-9 h-9 rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                <Settings className="w-4 h-4" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">Settings</TooltipContent>
          </Tooltip>
        </div>
      </aside>

      {/* Mobile Nav */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 border-b bg-background/95 backdrop-blur-md flex items-center px-4 z-50">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
             <div className="p-4 border-b flex items-center gap-3">
                <div className="bg-gradient-to-br from-violet-500 to-purple-600 p-2 rounded-xl">
                    <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h1 className="font-bold text-base">123Done</h1>
                  <p className="text-xs text-muted-foreground">GTD + AI</p>
                </div>
                <ThemeToggle />
            </div>
            <ScrollArea className="h-[calc(100vh-80px)]">
              <nav className="p-2">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    to={createPageUrl(item.href)}
                    onClick={() => setIsMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors mb-0.5",
                      currentPageName === item.href 
                        ? "bg-muted text-foreground" 
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    <item.icon className={cn("w-5 h-5", item.color)} />
                    <span className="text-sm font-medium">{item.label}</span>
                    {counts?.[item.countKey] > 0 && (
                      <span className="ml-auto text-xs bg-muted-foreground/20 px-2 py-0.5 rounded-full">
                        {counts[item.countKey]}
                      </span>
                    )}
                  </Link>
                ))}
                <div className="border-t border-border/50 my-2" />
                  <Link
                  to={createPageUrl('Settings')}
                  onClick={() => setIsMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                >
                  <Settings className="w-5 h-5" />
                  <span className="text-sm font-medium">Settings</span>
                </Link>
              </nav>
            </ScrollArea>
          </SheetContent>
        </Sheet>
        <span className="ml-3 font-semibold text-sm flex-1">{currentPageName}</span>
        <button 
          onClick={() => setIsSearchOpen(true)}
          className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
        >
          <Search className="w-5 h-5" />
        </button>
        <NotificationBell />
        <ThemeToggle />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 md:h-screen md:overflow-y-auto pt-14 md:pt-0 bg-[#f5f5f7] dark:bg-background">
        {/* Top Toolbar - OmniFocus style */}
        <div className="hidden md:flex items-center justify-between px-4 py-2 bg-[#f5f5f7] dark:bg-background border-b border-border/30 sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
            </div>
            
            <div className="flex items-center gap-3">
              <Link to={createPageUrl('Capture')}>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Plus className="w-5 h-5" />
                </Button>
              </Link>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsSearchOpen(true)}
                className="flex items-center gap-2 w-56 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200/60 dark:border-slate-700/60 rounded-xl py-2 pl-3 pr-2 text-sm hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all shadow-sm"
              >
                <Search className="h-4 w-4 text-slate-400" />
                <span className="flex-1 text-left text-slate-400">Search...</span>
                <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 px-1.5 text-[10px] font-medium text-slate-400">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </button>
            </div>
        </div>

        <div className="p-4 md:p-6 animate-in fade-in duration-200">
                      <ErrorBoundary>
                        {children}
                      </ErrorBoundary>
                    </div>
      </main>
      <AppleVoiceAssistant />
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <Toaster position="top-right" />
      </div>
      </TooltipProvider>
      </ThemeProvider>
      );
      }
