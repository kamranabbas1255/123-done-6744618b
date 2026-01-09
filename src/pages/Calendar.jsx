import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import TaskEditDialog from '@/components/123done/TaskEditDialog';
import { cn } from '@/lib/utils';
import { useUserTasks, useTaskMutations } from '@/components/lib/queries';

export default function CalendarPage() {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [editingTask, setEditingTask] = useState(null);

    // Use centralized hooks
    const { data: tasks, isLoading } = useUserTasks();
    const { updateTask: updateTaskMutation } = useTaskMutations();

    const days = eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
    });

    // Generate padding days for grid
    const startDay = startOfMonth(currentMonth).getDay();
    const paddingDays = Array(startDay).fill(null);

    const getTasksForDate = (date) => {
        if (!tasks) return [];
        return tasks.filter(task => {
            if (task.deleted_at || task.status === 'done') return false;
            if (!task.due_date) return false;
            // Simple date match
            return isSameDay(new Date(task.due_date), date);
            // TODO: Project recurring tasks here for visualization
        });
    };

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

    const selectedTasks = getTasksForDate(selectedDate);

    return (
        <div className="space-y-6 h-[calc(100vh-100px)] flex flex-col">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
                    <div className="font-semibold w-40 text-center">
                        {format(currentMonth, 'MMMM yyyy')}
                    </div>
                    <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
                    <Button variant="outline" onClick={() => { setCurrentMonth(new Date()); setSelectedDate(new Date()); }}>Today</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
                {/* Calendar Grid */}
                <Card className="lg:col-span-2 flex flex-col">
                    <CardContent className="p-4 flex-1 flex flex-col">
                        <div className="grid grid-cols-7 mb-2 text-center text-sm font-medium text-muted-foreground">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                                <div key={d} className="py-2">{d}</div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 flex-1 auto-rows-fr gap-px bg-muted/20 border rounded-lg overflow-hidden">
                            {paddingDays.map((_, i) => (
                                <div key={`pad-${i}`} className="bg-background/50" />
                            ))}
                            {days.map(day => {
                                const dayTasks = getTasksForDate(day);
                                const isSelected = isSameDay(day, selectedDate);
                                return (
                                    <div 
                                        key={day.toISOString()}
                                        onClick={() => setSelectedDate(day)}
                                        className={cn(
                                            "bg-background p-2 min-h-[80px] cursor-pointer hover:bg-muted/50 transition-colors flex flex-col gap-1",
                                            isSelected && "ring-2 ring-primary ring-inset z-10",
                                            !isSameMonth(day, currentMonth) && "text-muted-foreground bg-muted/10",
                                            isToday(day) && "bg-primary/5"
                                        )}
                                    >
                                        <div className={cn(
                                            "text-xs font-medium h-6 w-6 rounded-full flex items-center justify-center mb-1",
                                            isToday(day) ? "bg-primary text-primary-foreground" : ""
                                        )}>
                                            {format(day, 'd')}
                                        </div>
                                        <div className="flex flex-col gap-1 overflow-hidden">
                                            {dayTasks.slice(0, 3).map(t => (
                                                <div key={t.id} className="text-[10px] truncate bg-primary/10 text-primary rounded px-1 py-0.5 border border-primary/20">
                                                    {t.title}
                                                </div>
                                            ))}
                                            {dayTasks.length > 3 && (
                                                <div className="text-[10px] text-muted-foreground pl-1">
                                                    +{dayTasks.length - 3} more
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Selected Day View */}
                <Card className="flex flex-col h-full">
                    <CardContent className="p-4 flex-1 flex flex-col h-full">
                        <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                            <CalendarIcon className="w-5 h-5 text-primary" />
                            {format(selectedDate, 'EEEE, MMM d')}
                            <Badge variant="secondary" className="ml-auto">
                                {selectedTasks.length} Tasks
                            </Badge>
                        </h3>
                        
                        <div className="space-y-3 overflow-y-auto flex-1 pr-2">
                            {selectedTasks.length === 0 ? (
                                <div className="text-center text-muted-foreground py-10">
                                    No tasks scheduled for this day.
                                </div>
                            ) : (
                                selectedTasks.map(task => (
                                    <div key={task.id} className="group flex items-start justify-between p-3 rounded-lg border bg-card hover:shadow-sm transition-all">
                                        <div className="space-y-1">
                                            <div className="font-medium text-sm">{task.title}</div>
                                            {task.description && <div className="text-xs text-muted-foreground line-clamp-1">{task.description}</div>}
                                            <div className="flex gap-2 pt-1">
                                                <Badge variant="outline" className="text-[10px] h-5">{task.priority}</Badge>
                                                {task.time_estimate && <Badge variant="outline" className="text-[10px] h-5">{task.time_estimate}m</Badge>}
                                                {task.recurrence && <Badge variant="secondary" className="text-[10px] h-5">{task.recurrence}</Badge>}
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setEditingTask(task)}>
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <TaskEditDialog
                task={editingTask}
                open={!!editingTask}
                onOpenChange={(open) => !open && setEditingTask(null)}
                onSave={(id, updates) => updateTaskMutation.mutateAsync({ id, updates })}
            />
        </div>
    );
}