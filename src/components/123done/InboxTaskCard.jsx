import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { 
    Edit2, Trash2, MoreHorizontal, Sparkles, 
    ArrowRight, Folder, ChevronDown, CheckSquare, 
    Brain, Zap, Target, RefreshCw
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const priorityColors = {
  low: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800',
  high: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800',
  critical: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
};

export default function InboxTaskCard({ task, projects, onUpdate, onDelete, onAIAction }) {
    const [isHovered, setIsHovered] = useState(false);

    const handleMoveToSection = (status) => {
        onUpdate(task.id, { status });
        toast.success(`Moved to ${status.replace('_', ' ')}`);
    };

    const handleMoveToProject = (projectId) => {
        onUpdate(task.id, { project_id: projectId, status: 'next_action' }); 
        toast.success("Moved to Project");
    };

    return (
        <Card 
            className="border-orange-200 dark:border-orange-900/50 shadow-sm hover:shadow-md transition-all bg-card group"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <CardContent className="p-6 space-y-4">
                {/* Top Row: Priority & Actions */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("capitalize px-2 py-0.5 text-[10px] font-medium border", priorityColors[task.priority] || priorityColors.medium)}>
                            <div className="w-2 h-2 rounded-full bg-current mr-1.5 opacity-50" />
                            {task.priority}
                        </Badge>
                        
                        {/* Revenue Tag */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Badge variant="outline" className={cn("px-1.5 py-0.5 text-[10px] font-bold cursor-pointer hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors", task.revenue ? "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800" : "text-gray-400 border-dashed border-gray-300 dark:border-gray-700")}>
                                    {task.revenue || '$?'}
                                </Badge>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onClick={() => onUpdate(task.id, { revenue: '$' })}>$ (Low)</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onUpdate(task.id, { revenue: '$$' })}>$$ (Medium)</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onUpdate(task.id, { revenue: '$$$' })}>$$$ (High)</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onUpdate(task.id, { revenue: null })}>Clear</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-blue-600" onClick={() => onUpdate(task.id, { isEditing: true })}>
                            <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-red-600" onClick={() => onDelete(task.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                    </div>
                </div>

                {/* Task Title Row - Fixed alignment */}
                <div className="flex items-start gap-3">
                    <Checkbox 
                        className="mt-[3px] w-5 h-5 border-2 border-gray-300 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500 rounded-md shrink-0"
                        onCheckedChange={(checked) => {
                            if (checked) onUpdate(task.id, { status: 'done' });
                        }}
                    />
                    <div className="pt-0">
                        <h3 className="text-lg font-bold text-foreground leading-tight mb-1">{task.title}</h3>
                        {task.description && <p className="text-sm text-muted-foreground line-clamp-2">{task.description}</p>}
                    </div>
                </div>

                {/* Action Buttons Row - Optimized placement */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-8 text-xs font-medium text-purple-600 border-purple-200 hover:bg-purple-50 hover:text-purple-700 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-900/30 dark:hover:text-purple-200"
                            >
                                <Sparkles className="w-3 h-3 mr-1.5" /> AI Assist <ChevronDown className="w-3 h-3 ml-1.5 opacity-50" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                            <DropdownMenuItem onClick={() => onAIAction(task, 'optimize')}>
                                <Sparkles className="w-4 h-4 mr-2 text-red-500" /> Optimize
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAIAction(task, 'subtasks')}>
                                <Zap className="w-4 h-4 mr-2 text-orange-500" /> Sub-Tasks
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAIAction(task, 'research')}>
                                <Brain className="w-4 h-4 mr-2 text-yellow-500" /> Research
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAIAction(task, 'complete')}>
                                <CheckSquare className="w-4 h-4 mr-2 text-blue-500" /> Complete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <div className="flex-1" />

                    {/* Consolidated Move Actions */}
                    <div className="flex gap-1">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="h-8 text-xs font-medium border-orange-200 text-orange-700 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-400">
                                    Move to Folder <ChevronDown className="w-3 h-3 ml-1" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleMoveToSection('next_action')}>
                                    <ArrowRight className="w-3.5 h-3.5 mr-2" /> Ready
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleMoveToSection('waiting')}>
                                    <ArrowRight className="w-3.5 h-3.5 mr-2" /> Hold
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleMoveToSection('reference')}>
                                    <ArrowRight className="w-3.5 h-3.5 mr-2" /> Reference
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleMoveToSection('done')}>
                                    <ArrowRight className="w-3.5 h-3.5 mr-2" /> Completed
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="h-8 text-xs font-medium border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400">
                                    Move to Project <ChevronDown className="w-3 h-3 ml-1" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-[200px]">
                                {projects?.length > 0 ? (
                                    <div className="max-h-[200px] overflow-y-auto">
                                        {projects.map(p => (
                                            <DropdownMenuItem key={p.id} onClick={() => handleMoveToProject(p.id)}>
                                                <Folder className="w-3.5 h-3.5 mr-2" /> {p.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </div>
                                ) : (
                                    <DropdownMenuItem disabled className="text-xs text-muted-foreground">No active projects</DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}