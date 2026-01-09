import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function WidgetConfigDialog({ widget, open, onOpenChange, onUpdate }) {
    const [config, setConfig] = useState({});

    // Fetch projects and contexts for filtering options
    const { data: projects } = useQuery({
        queryKey: ['projects'],
        queryFn: () => base44.entities.Project.list(),
        enabled: open && widget?.type === 'task_list'
    });

    const { data: contexts } = useQuery({
        queryKey: ['contexts'],
        queryFn: () => base44.entities.Context.list(),
        enabled: open && widget?.type === 'task_list'
    });

    useEffect(() => {
        if (widget) {
            setConfig({ ...widget });
        }
    }, [widget]);

    const handleSave = () => {
        onUpdate(widget.id, config);
        onOpenChange(false);
    };

    if (!widget) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Configure Widget</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Title</Label>
                        <Input 
                            value={config.title || ''} 
                            onChange={(e) => setConfig({...config, title: e.target.value})}
                            placeholder="Widget Title"
                        />
                    </div>

                    {widget.type === 'stat' && (
                        <div className="space-y-2">
                            <Label>Metric</Label>
                            <Select 
                                value={config.metric || 'inbox'} 
                                onValueChange={(val) => setConfig({...config, metric: val})}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="inbox">Inbox Count</SelectItem>
                                    <SelectItem value="next_action">Next Actions Count</SelectItem>
                                    <SelectItem value="waiting">Waiting For Count</SelectItem>
                                    <SelectItem value="done">Completed Count</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {widget.type === 'task_list' && (
                        <>
                            <div className="space-y-2">
                                <Label>Status Filter</Label>
                                <Select 
                                    value={config.filter || 'all'} 
                                    onValueChange={(val) => setConfig({...config, filter: val})}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        <SelectItem value="inbox">Inbox</SelectItem>
                                        <SelectItem value="next_action">Next Actions</SelectItem>
                                        <SelectItem value="waiting">Waiting For</SelectItem>
                                        <SelectItem value="scheduled">Scheduled</SelectItem>
                                        <SelectItem value="done">Completed</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Project Filter</Label>
                                <Select 
                                    value={config.projectId || 'all'} 
                                    onValueChange={(val) => setConfig({...config, projectId: val})}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Projects" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Projects</SelectItem>
                                        {projects?.map(p => (
                                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Context Filter</Label>
                                <Select 
                                    value={config.contextId || 'all'} 
                                    onValueChange={(val) => setConfig({...config, contextId: val})}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Contexts" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Contexts</SelectItem>
                                        {contexts?.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Limit Items</Label>
                                <Input 
                                    type="number"
                                    value={config.limit || 5} 
                                    onChange={(e) => setConfig({...config, limit: parseInt(e.target.value)})}
                                    min={1}
                                    max={20}
                                />
                            </div>
                        </>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}