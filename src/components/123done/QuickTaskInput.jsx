import React, { useState, useRef, useEffect } from 'react';
import { Plus, Send, Folder, Calendar, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export default function QuickTaskInput({ 
    onSubmit, 
    projects, 
    defaultProjectId,
    placeholder = "Add a task...",
    className 
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [title, setTitle] = useState('');
    const [projectId, setProjectId] = useState(defaultProjectId || '');
    const [priority, setPriority] = useState('medium');
    const [dueDate, setDueDate] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        if (defaultProjectId) {
            setProjectId(defaultProjectId);
        }
    }, [defaultProjectId]);

    const handleSubmit = (e) => {
        e?.preventDefault();
        if (!title.trim()) return;

        onSubmit({
            title: title.trim(),
            project_id: projectId && projectId !== 'none' ? projectId : null,
            priority,
            due_date: dueDate || null,
            status: 'next_action'
        });

        setTitle('');
        setDueDate('');
        setIsExpanded(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
        if (e.key === 'Escape') {
            setIsExpanded(false);
            setTitle('');
        }
    };

    return (
        <div className={cn("relative", className)}>
            {!isExpanded ? (
                <Button
                    variant="ghost"
                    className="w-full justify-start text-muted-foreground hover:text-foreground gap-2 h-10"
                    onClick={() => {
                        setIsExpanded(true);
                        setTimeout(() => inputRef.current?.focus(), 50);
                    }}
                >
                    <Plus className="w-4 h-4" />
                    {placeholder}
                </Button>
            ) : (
                <div className="bg-card border border-border rounded-lg shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-3">
                        <Input
                            ref={inputRef}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Task title..."
                            className="border-0 shadow-none text-base font-medium focus-visible:ring-0 px-0"
                            autoFocus
                        />
                    </div>

                    {/* Quick Options Bar */}
                    <div className="flex items-center gap-2 px-3 py-2 border-t border-border/50 bg-muted/30">
                        {/* Project Selector */}
                        <Select value={projectId} onValueChange={setProjectId}>
                            <SelectTrigger className="h-7 w-auto gap-1.5 text-xs border-0 bg-transparent hover:bg-accent">
                                <Folder className="w-3.5 h-3.5 text-purple-500" />
                                <SelectValue placeholder="Project" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No Project</SelectItem>
                                {projects?.map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Priority */}
                        <Select value={priority} onValueChange={setPriority}>
                            <SelectTrigger className="h-7 w-auto gap-1.5 text-xs border-0 bg-transparent hover:bg-accent">
                                <Flag className={cn(
                                    "w-3.5 h-3.5",
                                    priority === 'high' || priority === 'critical' ? "text-orange-500" : "text-muted-foreground"
                                )} />
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Due Date */}
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {dueDate ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Due'}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-2" align="start">
                                <Input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="h-8"
                                />
                            </PopoverContent>
                        </Popover>

                        <div className="flex-1" />

                        <Button
                            size="sm"
                            className="h-7 gap-1.5"
                            onClick={handleSubmit}
                            disabled={!title.trim()}
                        >
                            <Send className="w-3.5 h-3.5" />
                            Add
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}