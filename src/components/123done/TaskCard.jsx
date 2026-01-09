import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, Calendar, Archive, Trash2, Edit2, PlayCircle, MoreHorizontal, Sparkles, MessageSquare, Repeat, GitCommit, RotateCcw, FileText, CheckSquare, Folder, ArrowRight, Brain, Zap, Target, LayoutTemplate } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const priorityColors = {
  low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export default function TaskCard({ task, onStatusChange, onEdit, onDelete, onRestore, onOrganize, onAI, compact = false, isRecycleBin = false, onUpdate }) {
  const isInbox = task.status === 'inbox';
  
  // Assignee Avatar
  const getInitials = (email) => (email ? email.substring(0, 2).toUpperCase() : '??');

  const handleAIAction = (action) => {
      if (onAI) {
          if (action === 'organize' && onOrganize) {
              onOrganize(task);
          } else {
              // Pass the action type if onAI supports it, or just task
              // onAI expected signature: (task) or (task, mode)
              // Let's assume onAI handles the modal opening, we might need to pass mode
              // If onAI only takes task, the modal will open to default. 
              // If we want specific mode, we need to ensure parent handles it.
              // For now, consistent with InboxTaskCard logic, we might need a wrapper.
              // But here we'll just call onAI(task) and let user choose tab, or if onAI accepts mode:
              if (onAI.length > 1) {
                   onAI(task, action);
              } else {
                   onAI(task);
              }
          }
      }
  };

  // Helper for onUpdate if provided (preferred), else fallback to onEdit/StatusChange
  const handleUpdate = (updates) => {
      if (onUpdate) {
          onUpdate(task.id, updates);
      } else if (updates.status && onStatusChange) {
          onStatusChange(task, updates.status);
      } else if (updates.revenue && onEdit) {
          // If no direct update support, might need to trigger edit dialog or custom mutation
          // Assuming parent provides onUpdate for inplace edits like revenue
          console.warn("onUpdate not provided for revenue change");
      }
  };

  return (
    <Card className={cn("transition-all hover:shadow-md border-l-4 group", 
        priorityColors[task.priority]?.split(' ')[0].replace('bg-', 'border-l-') || 'border-l-transparent',
        compact ? "py-2" : ""
    )}>
      <CardContent className={cn("flex flex-col sm:flex-row items-start justify-between p-4 gap-4 sm:gap-0", compact ? "py-3" : "p-4")}>
        <div className="space-y-1.5 flex-1 min-w-0 w-full sm:mr-4">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
                <h4 
                    onClick={() => onEdit && onEdit(task)}
                    className={cn("font-medium leading-none truncate cursor-pointer hover:underline decoration-dashed underline-offset-4", task.status === 'done' && 'line-through text-muted-foreground')}
                >
                    {task.title}
                </h4>
                
                {/* Revenue Tag Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Badge variant="secondary" className={cn(
                          "px-1.5 py-0 h-5 text-[9px] font-bold cursor-pointer hover:bg-green-200 transition-colors",
                          task.revenue ? "bg-green-100 text-green-800 border-green-200" : "text-gray-400 border-dashed border-gray-300 bg-transparent"
                      )}>
                          {task.revenue || '$?'}
                      </Badge>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => handleUpdate({ revenue: '$' })}>$ (Low)</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleUpdate({ revenue: '$$' })}>$$ (Medium)</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleUpdate({ revenue: '$$$' })}>$$$ (High)</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleUpdate({ revenue: null })}>Clear</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
            {task.ai_insights && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 flex items-center gap-1">
                  <Sparkles className="w-2 h-2" /> AI
              </Badge>
            )}
            {task.parent_id && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-slate-200 text-slate-700 bg-slate-50 dark:bg-slate-900/10 dark:text-slate-300 dark:border-slate-800 flex items-center gap-1">
                  <GitCommit className="w-2 h-2 rotate-90" /> Subtask
              </Badge>
            )}
            {task.recurrence && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-blue-200 text-blue-700 bg-blue-50 dark:bg-blue-900/10 dark:text-blue-300 dark:border-blue-800 flex items-center gap-1">
                  <Repeat className="w-2 h-2" /> {task.recurrence}
              </Badge>
            )}
            {task.tags?.map((tag, idx) => (
                <Badge key={idx} variant="outline" className="text-[10px] px-1.5 py-0 h-5">
                    #{tag}
                </Badge>
            ))}
            </div>

            {(task.project_id || task.context_id) && !compact && (
            <div className="flex gap-2 mt-1 mb-1">
               {task.project_id && (
                   <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-blue-200 text-blue-700 bg-blue-50 dark:bg-blue-900/10 dark:text-blue-300 dark:border-blue-800">
                       Project
                   </Badge>
               )}
               {task.context_id && (
                   <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-orange-200 text-orange-700 bg-orange-50 dark:bg-orange-900/10 dark:text-orange-300 dark:border-orange-800">
                       Context
                   </Badge>
               )}
            </div>
            )}

            {!compact && (
              <div className="text-sm text-muted-foreground line-clamp-2">
                {task.description || "No description"}
              </div>
          )}

          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
             {task.due_date && (
                <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(task.due_date), 'MMM d')}
                </span>
             )}
             {task.time_estimate && (
                 <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {task.time_estimate}m
                 </span>
             )}
          </div>
          {task.assigned_to && (
             <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full w-fit">
                 <div className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold">
                     {getInitials(task.assigned_to)}
                 </div>
                 <span className="max-w-[100px] truncate">{task.assigned_to}</span>
             </div>
          )}
        </div>

        <div className="flex items-center gap-1 self-end sm:self-auto">
            {/* Quick Actions */}
            {onRestore && (
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                    onClick={() => onRestore(task)}
                    title="Restore Task"
                >
                    <RotateCcw className="w-4 h-4" />
                </Button>
            )}

            {onAI && !isRecycleBin && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-xs font-medium text-purple-600 border-purple-200 hover:bg-purple-50 hover:text-purple-700 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-900/30 dark:hover:text-purple-200"
                        >
                            <Sparkles className="w-4 h-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>AI Assist</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleAIAction('optimize')}>
                            <Sparkles className="w-4 h-4 mr-2 text-red-500" /> Optimize
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAIAction('subtasks')}>
                            <Zap className="w-4 h-4 mr-2 text-orange-500" /> Sub-Tasks
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAIAction('research')}>
                            <Brain className="w-4 h-4 mr-2 text-yellow-500" /> Research
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAIAction('complete')}>
                            <CheckSquare className="w-4 h-4 mr-2 text-blue-500" /> Complete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}

            {onEdit && (
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    onClick={() => onEdit(task)}
                    title="Edit Task"
                >
                    <Edit2 className="w-4 h-4" />
                </Button>
            )}

            {onDelete && (
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-red-600"
                    onClick={() => {
                        if (confirm(isRecycleBin ? 'Permanently delete this task?' : 'Move this task to recycle bin?')) {
                            onDelete(task);
                        }
                    }}
                    title={isRecycleBin ? "Delete Permanently" : "Move to Recycle Bin"}
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
            )}

            {/* Completion Button if not in Inbox/RecycleBin */}
            {!isInbox && !isRecycleBin && task.status !== 'done' && onStatusChange && (
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                    onClick={() => onStatusChange(task, 'done')}
                    title="Complete"
                >
                    <CheckCircle2 className="w-4 h-4" />
                </Button>
            )}

            {!isRecycleBin && (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit && onEdit(task)}>
                        <Edit2 className="w-4 h-4 mr-2" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Move to Folder</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleUpdate({ status: 'next_action' })}>
                        <ArrowRight className="w-4 h-4 mr-2" /> Ready
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleUpdate({ status: 'waiting' })}>
                        <ArrowRight className="w-4 h-4 mr-2" /> Hold
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleUpdate({ status: 'reference' })}>
                        <ArrowRight className="w-4 h-4 mr-2" /> Reference
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleUpdate({ status: 'done' })}>
                        <ArrowRight className="w-4 h-4 mr-2" /> Completed
                    </DropdownMenuItem>
                     <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onDelete && onDelete(task)} className="text-red-600 focus:text-red-600">
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            )}
        </div>
      </CardContent>
    </Card>
  );
}