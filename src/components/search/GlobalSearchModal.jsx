import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  X, 
  FileText, 
  FolderKanban, 
  Tag, 
  ArrowRight,
  Clock,
  Inbox,
  Zap,
  CalendarDays,
  Settings,
  RotateCcw,
  PlusCircle,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

const pages = [
  { name: 'Capture', icon: PlusCircle, description: 'Quick capture tasks', color: 'text-orange-500' },
  { name: 'Inbox', icon: Inbox, description: 'Process your inbox', color: 'text-blue-500' },
  { name: 'Tasks', icon: FolderKanban, description: 'View all projects', color: 'text-violet-500' },
  { name: 'Sprint', icon: Zap, description: 'Focus timer', color: 'text-amber-500' },
  { name: 'Review', icon: RotateCcw, description: 'Weekly review', color: 'text-teal-500' },
  { name: 'Calendar', icon: CalendarDays, description: 'Calendar view', color: 'text-rose-500' },
  { name: 'Search', icon: Search, description: 'Advanced search', color: 'text-emerald-500' },
  { name: 'Settings', icon: Settings, description: 'App settings', color: 'text-slate-500' },
];

const priorityColors = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-yellow-500',
  low: 'bg-blue-500',
};

export default function GlobalSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Fetch data
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Task.filter({ created_by: user.email });
    },
    enabled: isOpen,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Project.filter({ created_by: user.email });
    },
    enabled: isOpen,
  });

  // Filter results
  const results = useMemo(() => {
    const lowerQuery = query.toLowerCase().trim();
    
    if (!lowerQuery) {
      // Show recent/suggested when no query
      return {
        pages: pages.slice(0, 4),
        tasks: tasks.filter(t => !t.deleted_at && t.status !== 'done').slice(0, 3),
        projects: projects.filter(p => p.status === 'active').slice(0, 2),
      };
    }

    return {
      pages: pages.filter(p => 
        p.name.toLowerCase().includes(lowerQuery) || 
        p.description.toLowerCase().includes(lowerQuery)
      ),
      tasks: tasks.filter(t => 
        !t.deleted_at && 
        (t.title?.toLowerCase().includes(lowerQuery) || 
         t.description?.toLowerCase().includes(lowerQuery))
      ).slice(0, 5),
      projects: projects.filter(p => 
        p.name?.toLowerCase().includes(lowerQuery) || 
        p.description?.toLowerCase().includes(lowerQuery)
      ).slice(0, 3),
    };
  }, [query, tasks, projects]);

  // Flatten results for keyboard navigation
  const allResults = useMemo(() => {
    const items = [];
    results.pages.forEach(p => items.push({ type: 'page', data: p }));
    results.tasks.forEach(t => items.push({ type: 'task', data: t }));
    results.projects.forEach(p => items.push({ type: 'project', data: p }));
    return items;
  }, [results]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation - only handle arrow keys and enter within the modal
  const handleModalKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, allResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && allResults[selectedIndex]) {
      e.preventDefault();
      handleSelect(allResults[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const handleSelect = (item) => {
    if (item.type === 'page') {
      navigate(createPageUrl(item.data.name));
    } else if (item.type === 'task') {
      navigate(createPageUrl('Search') + `?task=${item.data.id}`);
    } else if (item.type === 'project') {
      navigate(createPageUrl('Tasks') + `?project=${item.data.id}`);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="fixed top-[10%] left-1/2 -translate-x-1/2 w-full max-w-xl z-[101]"
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            onKeyDown={handleModalKeyDown}
          >
            <div className="mx-4 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <Search className="w-5 h-5 text-slate-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  placeholder="Search tasks, projects, pages..."
                  className="flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 text-[10px] font-medium text-slate-500">
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <ScrollArea className="max-h-[60vh]">
                <div className="p-2">
                  {/* Pages */}
                  {results.pages.length > 0 && (
                    <div className="mb-2">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        {query ? 'Pages' : 'Quick Access'}
                      </div>
                      {results.pages.map((page, idx) => {
                        const globalIdx = idx;
                        return (
                          <button
                            key={page.name}
                            onClick={() => handleSelect({ type: 'page', data: page })}
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors",
                              selectedIndex === globalIdx 
                                ? "bg-blue-50 dark:bg-blue-900/20" 
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            )}
                          >
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center",
                              "bg-slate-100 dark:bg-slate-800"
                            )}>
                              <page.icon className={cn("w-4 h-4", page.color)} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                                {page.name}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {page.description}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-300" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Tasks */}
                  {results.tasks.length > 0 && (
                    <div className="mb-2">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Tasks
                      </div>
                      {results.tasks.map((task, idx) => {
                        const globalIdx = results.pages.length + idx;
                        return (
                          <button
                            key={task.id}
                            onClick={() => handleSelect({ type: 'task', data: task })}
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors",
                              selectedIndex === globalIdx 
                                ? "bg-blue-50 dark:bg-blue-900/20" 
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            )}
                          >
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                              {task.status === 'done' ? (
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={cn(
                                  "font-medium text-sm",
                                  task.status === 'done' 
                                    ? "text-slate-400 line-through" 
                                    : "text-slate-900 dark:text-slate-100"
                                )}>
                                  {task.title}
                                </span>
                                {task.priority && task.priority !== 'medium' && (
                                  <span className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    priorityColors[task.priority]
                                  )} />
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {task.status?.replace('_', ' ')}
                                {task.due_date && ` • Due ${task.due_date}`}
                              </div>
                            </div>
                            <FileText className="w-4 h-4 text-slate-300" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Projects */}
                  {results.projects.length > 0 && (
                    <div className="mb-2">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Projects
                      </div>
                      {results.projects.map((project, idx) => {
                        const globalIdx = results.pages.length + results.tasks.length + idx;
                        return (
                          <button
                            key={project.id}
                            onClick={() => handleSelect({ type: 'project', data: project })}
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors",
                              selectedIndex === globalIdx 
                                ? "bg-blue-50 dark:bg-blue-900/20" 
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            )}
                          >
                            <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                              <FolderKanban className="w-4 h-4 text-violet-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                                {project.name}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {project.status} • {project.description || 'No description'}
                              </div>
                            </div>
                            <FolderKanban className="w-4 h-4 text-slate-300" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Empty State */}
                  {query && allResults.length === 0 && (
                    <div className="py-12 text-center">
                      <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">No results found for "{query}"</p>
                      <p className="text-xs text-slate-400 mt-1">Try searching for tasks, projects, or pages</p>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">↑</kbd>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">↓</kbd>
                      <span className="ml-1">Navigate</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">↵</kbd>
                      <span className="ml-1">Select</span>
                    </span>
                  </div>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">⌘</kbd>
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">K</kbd>
                    <span className="ml-1">to search</span>
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}