import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Plus, BarChart3, List, Zap } from 'lucide-react';

const availableWidgets = [
    { type: 'stat', metric: 'inbox', label: 'Inbox Count', icon: BarChart3, defaultSize: 'col-span-1' },
    { type: 'stat', metric: 'next_action', label: 'Next Actions Count', icon: BarChart3, defaultSize: 'col-span-1' },
    { type: 'stat', metric: 'waiting', label: 'Waiting For Count', icon: BarChart3, defaultSize: 'col-span-1' },
    { type: 'stat', metric: 'done', label: 'Completed Count', icon: BarChart3, defaultSize: 'col-span-1' },
    { type: 'task_list', filter: 'inbox', label: 'Recent Inbox', icon: List, defaultSize: 'col-span-2 row-span-2' },
    { type: 'task_list', filter: 'next_action', label: 'Next Actions List', icon: List, defaultSize: 'col-span-2 row-span-2' },
    { type: 'quick_actions', label: 'Quick Actions', icon: Zap, defaultSize: 'col-span-2' },
];

export default function AddWidgetDialog({ onAdd, open, onOpenChange }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Widget</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 mt-4">
                    {availableWidgets.map((widget, idx) => (
                        <Button
                            key={idx}
                            variant="outline"
                            className="h-auto py-4 flex flex-col gap-2 items-center justify-center"
                            onClick={() => {
                                onAdd(widget);
                                onOpenChange(false);
                            }}
                        >
                            <widget.icon className="w-8 h-8 text-muted-foreground" />
                            <span>{widget.label}</span>
                        </Button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}