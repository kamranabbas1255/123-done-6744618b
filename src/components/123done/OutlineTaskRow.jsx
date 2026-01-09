import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
    Circle, CheckCircle2, ChevronRight, Calendar, Clock, 
    Flag, Repeat, MoreHorizontal, Sparkles, Edit2, Trash2 
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow, isPast, isThisWeek } from 'date-fns';

const priorityConfig = {
    low: { color: 'text-slate-400', flag: false },
    medium: { color: 'text-blue-500', flag: false },
    high: { color: 'text-orange-500', flag: true },
    critical: { color: 'text-red-500', flag: true },
};

export default function OutlineTaskRow({ 
    task, 
    onComplete, 
    onEdit, 
    onDelete, 
    onAI,
    onStatusChange,
    indent = 0,
    isSubtask = false,
    showProject = false 
}) {
    const isDone = task.status === 'done';
    const isOverdue = task.due_date && isPast(new Date(task.due_date)) && !isDone;
    const priority = priorityConfig[task.priority] || priorityConfig.medium;

    const formatDueDate = (date) => {
        if (!date) return null;
        const d = new Date(date);
        if (isToday(d)) return 'Today';
        if (isTomorrow(d)) return 'Tomorrow';
        if (isPast(d)) return format(d, 'MMM d');
        if (isThisWeek(d)) return format(d, 'EEEE');
        return format(d, 'MMM d');
    };

    return (
        <div 
            className={cn(
                "group flex items-center gap-3 py-2.5 px-3 border-b border-border/50 hover:bg-accent/50 transition-colors cursor-pointer",
                isDone && "opacity-60",
                isOverdue && "bg-red-50/50 dark:bg-red-950/10"
            )}
            style={{ paddingLeft: `${12 + indent * 24}px` }}
            onClick={() => onEdit?.(task)}
        >
            {/* Completion Circle - OmniFocus style */}
            <div 
                className="flex-shrink-0"
                onClick={(e) => {
                    e.stopPropagation();
                    if (!isDone) onComplete?.(task);
                }}
            >
                {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                ) : (
                    <div className={cn(
                        "w-5 h-5 rounded-full border-2 transition-colors hover:border-green-500 hover:bg-green-50",
                        priority.flag ? "border-orange-400" : "border-slate-300 dark:border-slate-600"
                    )} />
                )}
            </div>

            {/* Priority Flag */}
            {priority.flag && !isDone && (
                <Flag className={cn("w-3.5 h-3.5 flex-shrink-0", priority.color)} fill="currentColor" />
            )}

            {/* Task Title */}
            <span className={cn(
                "flex-1 text-sm font-medium truncate",
                isDone && "line-through text-muted-foreground"
            )}>
                {task.title}
            </span>

            {/* Metadata Pills - OmniFocus style */}
            <div className="flex items-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                {task.recurrence && (
                    <Repeat className="w-3.5 h-3.5 text-blue-500" />
                )}
                
                {task.ai_insights && (
                    <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                )}

                {task.time_estimate && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {task.time_estimate}m
                    </span>
                )}

                {task.due_date && (
                    <span className={cn(
                        "text-xs font-medium flex items-center gap-1 px-1.5 py-0.5 rounded",
                        isOverdue ? "text-red-600 bg-red-100 dark:bg-red-900/30" : 
                        isToday(new Date(task.due_date)) ? "text-orange-600 bg-orange-100 dark:bg-orange-900/30" :
                        "text-muted-foreground"
                    )}>
                        <Calendar className="w-3 h-3" />
                        {formatDueDate(task.due_date)}
                    </span>
                )}

                {showProject && task.project_id && (
                    <Badge variant="outline" className="text-[10px] h-5 px-1.5 font-normal">
                        Project
                    </Badge>
                )}
            </div>

            {/* Actions - Hidden until hover */}
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                {onAI && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 text-purple-500 hover:text-purple-600 hover:bg-purple-50"
                        onClick={(e) => { e.stopPropagation(); onAI(task); }}
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                    </Button>
                )}
                
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-7 w-7 p-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <MoreHorizontal className="w-4 h-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onEdit?.(task)}>
                            <Edit2 className="w-4 h-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onStatusChange?.(task, 'next_action')}>
                            Move to Ready
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onStatusChange?.(task, 'waiting')}>
                            Move to Waiting
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onStatusChange?.(task, 'someday')}>
                            Move to Someday
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                            onClick={() => onDelete?.(task)} 
                            className="text-red-600"
                        >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}