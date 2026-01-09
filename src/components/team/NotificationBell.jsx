import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

export default function NotificationBell() {
    const queryClient = useQueryClient();

    const { data: notifications = [] } = useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            try {
                const user = await base44.auth.me();
                if (!user) return [];
                // In a real app, filtering would happen on the backend
                const all = await base44.entities.Notification.list();
                const myNotifications = all.filter(n => n.recipient_email === user.email);
                return myNotifications.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
            } catch (e) {
                return [];
            }
        },
        refetchInterval: 10000 // Poll every 10s
    });

    const unreadCount = notifications.filter(n => !n.is_read).length;

    const markAsReadMutation = useMutation({
        mutationFn: (id) => base44.entities.Notification.update(id, { is_read: true }),
        onSuccess: () => queryClient.invalidateQueries(['notifications'])
    });

    const handleRead = (n) => {
        if (!n.is_read) {
            markAsReadMutation.mutate(n.id);
        }
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                        <Badge 
                            variant="destructive" 
                            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] rounded-full"
                        >
                            {unreadCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 border-b font-medium">Notifications</div>
                <ScrollArea className="h-[300px]">
                    {notifications.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            No notifications
                        </div>
                    ) : (
                        <div className="flex flex-col">
                            {notifications.map(n => (
                                <div 
                                    key={n.id} 
                                    className={`p-4 border-b last:border-0 hover:bg-muted/50 transition-colors cursor-pointer ${!n.is_read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}
                                    onClick={() => handleRead(n)}
                                >
                                    <div className="text-sm">{n.message}</div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                        {formatDistanceToNow(new Date(n.created_date), { addSuffix: true })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
                {unreadCount > 0 && (
                    <div className="p-2 border-t text-center">
                        <Button variant="ghost" size="sm" className="text-xs w-full" onClick={() => notifications.forEach(n => !n.is_read && handleRead(n))}>
                            Mark all as read
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}