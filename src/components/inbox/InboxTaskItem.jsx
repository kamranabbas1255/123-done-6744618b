import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Calendar, Clock, Sparkles, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow, isPast } from 'date-fns';

export default function InboxTaskItem({ 
  task, 
  isSelected,
  onSelect,
  onComplete, 
  onQuickMove,
  onAI,
  onDelete,
  projects = []
}) {
  const isOverdue = task.due_date && isPast(new Date(task.due_date)) && task.status !== 'done';
  const project = projects.find(p => p.id === task.project_id);

  const formatDueDate = (date) => {
    if (!date) return null;
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    if (isPast(d)) return format(d, 'MMM d');
    return format(d, 'MMM d');
  };

  return (
    <div 
      className={cn(
        "group flex items-center gap-4 px-5 py-3.5 cursor-pointer",
        "border-b border-slate-100 dark:border-slate-800/60",
        "hover:bg-slate-50/80 dark:hover:bg-slate-800/30",
        isSelected && "bg-blue-50/60 dark:bg-blue-950/20"
      )}
      onClick={() => onSelect(task)}
    >
      {/* Custom checkbox circle */}
      <button 
        className={cn(
          "w-[18px] h-[18px] rounded-full border-[1.5px] flex-shrink-0 transition-all",
          "hover:border-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700",
          task.status === 'done' 
            ? "bg-emerald-500 border-emerald-500" 
            : task.priority === 'critical' 
              ? "border-red-400" 
              : task.priority === 'high'
                ? "border-amber-400"
                : "border-slate-300 dark:border-slate-600"
        )}
        onClick={(e) => { e.stopPropagation(); onComplete(task); }}
      >
        {task.status === 'done' && (
          <svg className="w-full h-full text-white p-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-[14px] text-slate-800 dark:text-slate-200 leading-relaxed",
          task.status === 'done' && "line-through text-slate-400 dark:text-slate-500"
        )}>
          {task.title}
        </p>
        
        {/* Meta line */}
        {(task.due_date || task.time_estimate || project) && (
          <div className="flex items-center gap-3 mt-1">
            {task.due_date && (
              <span className={cn(
                "text-[12px] flex items-center gap-1",
                isOverdue ? "text-red-500" : isToday(new Date(task.due_date)) ? "text-amber-600" : "text-slate-400"
              )}>
                <Calendar className="w-3 h-3" />
                {formatDueDate(task.due_date)}
              </span>
            )}
            {task.time_estimate && (
              <span className="text-[12px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {task.time_estimate}m
              </span>
            )}
            {project && (
              <span className="text-[12px] text-slate-400">
                {project.name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hover actions */}
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-violet-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/30"
          onClick={() => onAI(task)}
        >
          <Sparkles className="w-3.5 h-3.5" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-slate-600">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 rounded-lg shadow-lg">
            <DropdownMenuItem onClick={() => onQuickMove(task, 'next_action')} className="text-[13px]">
              <ArrowRight className="w-3.5 h-3.5 mr-2 text-slate-400" />
              Next Actions
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickMove(task, 'scheduled')} className="text-[13px]">
              <Calendar className="w-3.5 h-3.5 mr-2 text-slate-400" />
              Schedule
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickMove(task, 'someday')} className="text-[13px]">
              Someday
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onDelete(task)} className="text-[13px] text-red-600">
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}