import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import OutlineTaskRow from './OutlineTaskRow';

export default function OutlineSection({ 
    title, 
    icon: Icon, 
    count, 
    tasks = [], 
    defaultOpen = true,
    accentColor = "text-primary",
    onTaskComplete,
    onTaskEdit,
    onTaskDelete,
    onTaskAI,
    onTaskStatusChange,
    emptyMessage = "No tasks"
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="mb-1">
            {/* Section Header - OmniFocus style */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold",
                    "hover:bg-accent/50 transition-colors rounded-md",
                    "text-foreground"
                )}
            >
                {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                )}
                
                {Icon && <Icon className={cn("w-4 h-4", accentColor)} />}
                
                <span className="flex-1 text-left">{title}</span>
                
                <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {count ?? tasks.length}
                </span>
            </button>

            {/* Tasks List */}
            {isOpen && (
                <div className="ml-2 border-l border-border/50">
                    {tasks.length > 0 ? (
                        tasks.map(task => (
                            <OutlineTaskRow
                                key={task.id}
                                task={task}
                                onComplete={onTaskComplete}
                                onEdit={onTaskEdit}
                                onDelete={onTaskDelete}
                                onAI={onTaskAI}
                                onStatusChange={onTaskStatusChange}
                            />
                        ))
                    ) : (
                        <div className="py-4 px-6 text-sm text-muted-foreground italic">
                            {emptyMessage}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}