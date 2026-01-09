import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { X, Calendar as CalendarIcon, ArrowRight, Sparkles, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const destinations = [
  { value: 'next_action', label: 'Next', color: 'bg-emerald-500' },
  { value: 'scheduled', label: 'Scheduled', color: 'bg-blue-500' },
  { value: 'waiting', label: 'Waiting', color: 'bg-amber-500' },
  { value: 'someday', label: 'Someday', color: 'bg-slate-400' },
];

export default function QuickProcessPanel({ 
  task, 
  projects = [],
  onProcess,
  onDelete,
  onAI,
  onClose 
}) {
  const [status, setStatus] = useState('next_action');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (task) {
      setStatus(task.status === 'inbox' ? 'next_action' : task.status);
      setProjectId(task.project_id || '');
      setDueDate(task.due_date ? new Date(task.due_date) : null);
    }
  }, [task?.id]);

  if (!task) return null;

  const handleProcess = async () => {
    setIsProcessing(true);
    await onProcess(task.id, { status, project_id: projectId || null, due_date: dueDate });
    setIsProcessing(false);
  };

  const handleDone = async () => {
    setIsProcessing(true);
    await onProcess(task.id, { status: 'done' });
    setIsProcessing(false);
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
        <span className="text-[13px] font-medium text-slate-500">Process</span>
        <button onClick={onClose} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
          <X className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-5">
          {/* Task title */}
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <p className="text-[14px] font-medium text-slate-900 dark:text-white leading-relaxed">
              {task.title}
            </p>
            {task.description && (
              <p className="text-[12px] text-slate-400 mt-1.5 line-clamp-2">{task.description}</p>
            )}
          </div>

          {/* AI button */}
          <button 
            onClick={() => onAI(task)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-violet-50 dark:bg-violet-900/20 text-violet-600 text-[13px] font-medium hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI suggestions
          </button>

          {/* Destination */}
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2">Move to</p>
            <div className="grid grid-cols-2 gap-2">
              {destinations.map((dest) => (
                <button
                  key={dest.value}
                  onClick={() => setStatus(dest.value)}
                  className={cn(
                    "flex items-center gap-2 py-2 px-3 rounded-lg text-[13px] font-medium transition-all",
                    status === dest.value 
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" 
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  )}
                >
                  <div className={cn("w-2 h-2 rounded-full", dest.color)} />
                  {dest.label}
                </button>
              ))}
            </div>
          </div>

          {/* Project */}
          {projects.length > 0 && (
            <div>
              <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2">Project</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setProjectId('')}
                  className={cn(
                    "py-1.5 px-2.5 rounded-md text-[12px] transition-all",
                    !projectId 
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" 
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                  )}
                >
                  None
                </button>
                {projects.slice(0, 5).map(p => (
                  <button
                    key={p.id}
                    onClick={() => setProjectId(p.id)}
                    className={cn(
                      "py-1.5 px-2.5 rounded-md text-[12px] transition-all",
                      projectId === p.id 
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" 
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                    )}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date */}
          {(status === 'scheduled' || status === 'next_action') && (
            <div>
              <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2">When</p>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="w-full flex items-center gap-2 py-2 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-[13px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                    <CalendarIcon className="w-4 h-4 text-slate-400" />
                    {dueDate ? format(dueDate, 'EEE, MMM d') : 'Add date'}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Actions */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <div className="flex gap-2">
          <Button 
            onClick={handleProcess}
            disabled={isProcessing}
            className="flex-1 h-9 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg text-[13px]"
          >
            <ArrowRight className="w-4 h-4 mr-1.5" />
            Process
          </Button>
          <Button 
            variant="outline"
            onClick={handleDone}
            disabled={isProcessing}
            className="h-9 px-3 rounded-lg text-[13px] text-emerald-600 border-emerald-200 hover:bg-emerald-50"
          >
            <Check className="w-4 h-4" />
          </Button>
        </div>
        <button 
          onClick={() => onDelete(task)}
          className="w-full py-2 text-[12px] text-slate-400 hover:text-red-500 transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  );
}