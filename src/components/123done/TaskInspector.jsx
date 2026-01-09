import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
    X, Calendar, Clock, Flag, Folder, Tag, Repeat, 
    Sparkles, CheckCircle2, Trash2, User
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TaskInspector({ task, onClose, onSave, onDelete }) {
    const [formData, setFormData] = useState({});

    const { data: projects } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Project.filter({ created_by: user.email });
        },
    });

    const { data: contexts } = useQuery({
        queryKey: ['contexts'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Context.filter({ created_by: user.email });
        },
    });

    useEffect(() => {
        if (task) {
            setFormData({
                title: task.title || '',
                description: task.description || '',
                status: task.status || 'inbox',
                priority: task.priority || 'medium',
                energy_level: task.energy_level || 'medium',
                time_estimate: task.time_estimate || '',
                due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
                project_id: task.project_id || '',
                context_id: task.context_id || '',
                tags: task.tags ? task.tags.join(', ') : '',
            });
        }
    }, [task]);

    const handleSave = () => {
        const updates = {
            ...formData,
            time_estimate: formData.time_estimate ? parseInt(formData.time_estimate) : null,
            project_id: formData.project_id || null,
            context_id: formData.context_id || null,
            tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        };
        onSave(task.id, updates);
    };

    if (!task) return null;

    return (
        <div className="h-full flex flex-col bg-card border-l border-border">
            {/* Inspector Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                <h3 className="font-semibold text-sm text-foreground">Inspector</h3>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onClose}>
                    <X className="w-4 h-4" />
                </Button>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-4 space-y-5">
                    {/* Title */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Title</Label>
                        <Input
                            value={formData.title || ''}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="font-medium"
                        />
                    </div>

                    {/* Note/Description */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Note</Label>
                        <Textarea
                            value={formData.description || ''}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="min-h-[80px] text-sm"
                            placeholder="Add notes..."
                        />
                    </div>

                    <Separator />

                    {/* Status & Priority Row */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Status
                            </Label>
                            <Select
                                value={formData.status}
                                onValueChange={(val) => setFormData({ ...formData, status: val })}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="inbox">Inbox</SelectItem>
                                    <SelectItem value="next_action">Next Action</SelectItem>
                                    <SelectItem value="waiting">Waiting</SelectItem>
                                    <SelectItem value="scheduled">Scheduled</SelectItem>
                                    <SelectItem value="someday">Someday</SelectItem>
                                    <SelectItem value="reference">Reference</SelectItem>
                                    <SelectItem value="done">Done</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                <Flag className="w-3 h-3" /> Priority
                            </Label>
                            <Select
                                value={formData.priority}
                                onValueChange={(val) => setFormData({ ...formData, priority: val })}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="critical">Critical</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Dates Row */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> Due Date
                            </Label>
                            <Input
                                type="date"
                                value={formData.due_date || ''}
                                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                                className="h-9"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Estimate
                            </Label>
                            <div className="relative">
                                <Input
                                    type="number"
                                    value={formData.time_estimate || ''}
                                    onChange={(e) => setFormData({ ...formData, time_estimate: e.target.value })}
                                    className="h-9 pr-10"
                                    placeholder="0"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                    min
                                </span>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    {/* Project */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <Folder className="w-3 h-3" /> Project
                        </Label>
                        <Select
                            value={formData.project_id || 'none'}
                            onValueChange={(val) => setFormData({ ...formData, project_id: val === 'none' ? '' : val })}
                        >
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder="No Project" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No Project</SelectItem>
                                {projects?.map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Context */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                            <Tag className="w-3 h-3" /> Context
                        </Label>
                        <Select
                            value={formData.context_id || 'none'}
                            onValueChange={(val) => setFormData({ ...formData, context_id: val === 'none' ? '' : val })}
                        >
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder="No Context" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No Context</SelectItem>
                                {contexts?.map(c => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Tags */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Tags</Label>
                        <Input
                            value={formData.tags || ''}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            placeholder="work, urgent (comma separated)"
                            className="h-9"
                        />
                    </div>

                    {/* Energy Level */}
                    <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Energy Required</Label>
                        <Select
                            value={formData.energy_level}
                            onValueChange={(val) => setFormData({ ...formData, energy_level: val })}
                        >
                            <SelectTrigger className="h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low Energy</SelectItem>
                                <SelectItem value="medium">Medium Energy</SelectItem>
                                <SelectItem value="high">High Energy</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </ScrollArea>

            {/* Footer Actions */}
            <div className="p-4 border-t border-border bg-muted/30 flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => onDelete?.(task)}
                >
                    <Trash2 className="w-4 h-4 mr-1" /> Delete
                </Button>
                <div className="flex-1" />
                <Button variant="outline" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button size="sm" onClick={handleSave}>
                    Save
                </Button>
            </div>
        </div>
    );
}