import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Inbox, CheckSquare, Clock, CheckCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const statConfig = {
    inbox: { label: 'Inbox', icon: Inbox, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/40 dark:to-blue-900/20' },
    next_action: { label: 'Next Actions', icon: CheckSquare, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/40 dark:to-emerald-900/20' },
    waiting: { label: 'Waiting For', icon: Clock, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/40 dark:to-amber-900/20' },
    done: { label: 'Completed', icon: CheckCircle, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-gradient-to-br from-violet-50 to-violet-100 dark:from-violet-950/40 dark:to-violet-900/20' },
};

export default function StatWidget({ metric }) {
    const { data: count, isLoading } = useQuery({
        queryKey: ['task-count', metric],
        queryFn: async () => {
            const user = await base44.auth.me();
            const tasks = await base44.entities.Task.filter({ created_by: user.email });
            return tasks.filter(t => t.status === metric).length;
        }
    });

    const config = statConfig[metric] || statConfig.inbox;
    const Icon = config.icon;

    if (isLoading) return <Skeleton className="h-32 w-full rounded-xl" />;

    return (
        <Card className={`h-full border-none shadow-sm transition-all hover:shadow-md ${config.bg}`}>
            <CardContent className="p-6 flex flex-col justify-between h-full relative overflow-hidden">
                <div className="absolute right-0 top-0 p-4 opacity-10 transform translate-x-2 -translate-y-2">
                    <Icon className="w-24 h-24" />
                </div>
                <div className="flex items-center justify-between z-10">
                    <div className={`p-2 rounded-lg bg-background/50 backdrop-blur-sm shadow-sm ${config.color}`}>
                        <Icon className="w-5 h-5" />
                    </div>
                </div>
                <div className="z-10 mt-4">
                    <div className="text-3xl font-bold tracking-tight">{count}</div>
                    <p className="text-sm font-medium text-muted-foreground/80">{config.label}</p>
                </div>
            </CardContent>
        </Card>
    );
}