import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function TaskListWidget({ title, statusFilter, projectId, contextId, limit = 5 }) {
    const { data: tasks, isLoading } = useQuery({
        queryKey: ['tasks-list-widget', statusFilter, projectId, contextId, limit],
        queryFn: async () => {
            const user = await base44.auth.me();
            let allTasks = await base44.entities.Task.filter({ created_by: user.email });
            
            let filtered = allTasks.filter(t => {
                if (t.deleted_at) return false;
                if (statusFilter && statusFilter !== 'all' && t.status !== statusFilter) return false;
                if (projectId && projectId !== 'all' && t.project_id !== projectId) return false;
                if (contextId && contextId !== 'all' && t.context_id !== contextId) return false;
                return true;
            });
            
            // Sort by priority then date
            const pMap = { critical: 3, high: 2, medium: 1, low: 0 };
            filtered.sort((a, b) => {
                const pDiff = (pMap[b.priority] || 0) - (pMap[a.priority] || 0);
                if (pDiff !== 0) return pDiff;
                return new Date(b.created_date) - new Date(a.created_date);
            });
            
            return filtered.slice(0, limit);
        }
    });

    return (
        <Card className="h-full flex flex-col border-none shadow-sm">
            <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{title}</CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px]" asChild>
                        <Link to={createPageUrl(statusFilter === 'inbox' ? 'Inbox' : 'NextActions')}>View All</Link>
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="flex-1 p-0">
                {isLoading ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin h-5 w-5 text-muted-foreground" /></div>
                ) : tasks?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full py-8 text-muted-foreground space-y-2">
                        <div className="p-3 bg-muted/50 rounded-full">
                            <Loader2 className="h-4 w-4 opacity-0" /> {/* Spacer */}
                        </div>
                        <p className="text-sm">All caught up!</p>
                    </div>
                ) : (
                    <div className="divide-y">
                        {tasks?.map(task => (
                            <div key={task.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors cursor-default group">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                        task.priority === 'critical' ? 'bg-red-500' :
                                        task.priority === 'high' ? 'bg-orange-500' :
                                        task.priority === 'medium' ? 'bg-yellow-500' :
                                        'bg-blue-500'
                                    }`} />
                                    <div className="grid gap-0.5 min-w-0">
                                        <div className="font-medium text-sm truncate">{task.title}</div>
                                        <div className="text-[10px] text-muted-foreground">
                                            {formatDistanceToNow(new Date(task.created_date), { addSuffix: true })}
                                        </div>
                                    </div>
                                </div>
                                <Badge variant="outline" className="text-[10px] capitalize opacity-0 group-hover:opacity-100 transition-opacity bg-background">
                                    {task.priority}
                                </Badge>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}