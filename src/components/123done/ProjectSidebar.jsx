import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
    Folder, ChevronRight, Plus, Circle, CheckCircle2, 
    MoreHorizontal, Archive, Trash2, Edit2 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';

export default function ProjectSidebar({ 
    projects, 
    tasks,
    activeProjectId, 
    onProjectSelect,
    onProjectEdit,
    onProjectDelete,
    onProjectComplete,
    onCreateNew 
}) {
    const getProjectStats = (projectId) => {
        if (!tasks) return { total: 0, done: 0, progress: 0 };
        const projectTasks = tasks.filter(t => t.project_id === projectId && !t.deleted_at);
        const done = projectTasks.filter(t => t.status === 'done').length;
        return {
            total: projectTasks.length,
            done,
            progress: projectTasks.length > 0 ? Math.round((done / projectTasks.length) * 100) : 0
        };
    };

    return (
        <div className="w-64 border-r border-border/50 bg-muted/20 flex flex-col h-full">
            {/* Header */}
            <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Folder className="w-4 h-4 text-purple-500" />
                    <span className="font-semibold text-sm">Projects</span>
                </div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 w-7 p-0"
                    onClick={onCreateNew}
                >
                    <Plus className="w-4 h-4" />
                </Button>
            </div>

            {/* Project List */}
            <ScrollArea className="flex-1">
                <div className="p-2">
                    {/* All Tasks Option */}
                    <button
                        onClick={() => onProjectSelect(null)}
                        className={cn(
                            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                            !activeProjectId 
                                ? "bg-accent text-accent-foreground" 
                                : "hover:bg-accent/50 text-muted-foreground"
                        )}
                    >
                        <div className="w-4 h-4 rounded bg-gradient-to-br from-blue-500 to-purple-500" />
                        <span className="flex-1 text-left font-medium">All Tasks</span>
                    </button>

                    <div className="my-2 border-t border-border/50" />

                    {/* Projects */}
                    {projects?.map(project => {
                        const stats = getProjectStats(project.id);
                        const isActive = activeProjectId === project.id;
                        const isCompleted = project.status === 'completed';

                        return (
                            <div
                                key={project.id}
                                className={cn(
                                    "group flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer mb-0.5",
                                    isActive 
                                        ? "bg-accent text-accent-foreground" 
                                        : "hover:bg-accent/50"
                                )}
                                onClick={() => onProjectSelect(project.id)}
                            >
                                {/* Status Circle */}
                                <div className={cn(
                                    "w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center",
                                    isCompleted 
                                        ? "border-green-500 bg-green-500" 
                                        : "border-purple-400"
                                )}>
                                    {isCompleted && <CheckCircle2 className="w-3 h-3 text-white" />}
                                </div>

                                {/* Name & Progress */}
                                <div className="flex-1 min-w-0">
                                    <div className={cn(
                                        "font-medium truncate",
                                        isCompleted && "line-through text-muted-foreground"
                                    )}>
                                        {project.name}
                                    </div>
                                    {stats.total > 0 && (
                                        <div className="flex items-center gap-2 mt-1">
                                            <Progress value={stats.progress} className="h-1 flex-1" />
                                            <span className="text-[10px] text-muted-foreground tabular-nums">
                                                {stats.done}/{stats.total}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <MoreHorizontal className="w-3.5 h-3.5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-40">
                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onProjectEdit(project); }}>
                                            <Edit2 className="w-3.5 h-3.5 mr-2" /> Edit
                                        </DropdownMenuItem>
                                        {!isCompleted && (
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onProjectComplete(project.id); }}>
                                                <CheckCircle2 className="w-3.5 h-3.5 mr-2" /> Complete
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem 
                                            onClick={(e) => { e.stopPropagation(); onProjectDelete(project.id); }}
                                            className="text-red-600"
                                        >
                                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    })}

                    {(!projects || projects.length === 0) && (
                        <div className="py-8 text-center">
                            <Folder className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground">No projects yet</p>
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}