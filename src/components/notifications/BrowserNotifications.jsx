import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, BellOff, BellRing, Check, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Capability detection
const detectNotificationSupport = () => {
    if (typeof window === 'undefined') return { supported: false, reason: 'ssr' };
    if (!('Notification' in window)) return { supported: false, reason: 'api_missing' };
    
    // Check if we're in a secure context (required for notifications)
    if (window.isSecureContext === false) {
        return { supported: false, reason: 'insecure_context' };
    }
    
    return { supported: true, reason: null };
};

// Get current permission state
const getPermissionState = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
        return 'unsupported';
    }
    return Notification.permission;
};

// Create and show a browser notification
const showBrowserNotification = (title, options = {}) => {
    if (getPermissionState() !== 'granted') return null;
    
    const defaultOptions = {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: options.tag || 'default',
        requireInteraction: false,
        silent: false,
        ...options
    };
    
    try {
        const notification = new Notification(title, defaultOptions);
        
        notification.onclick = (event) => {
            event.preventDefault();
            window.focus();
            notification.close();
            options.onClick?.();
        };
        
        notification.onclose = () => {
            options.onClose?.();
        };
        
        notification.onerror = (error) => {
            console.error('Notification error:', error);
            options.onError?.(error);
        };
        
        // Auto-close after timeout if specified
        if (options.autoClose && options.autoCloseDelay) {
            setTimeout(() => notification.close(), options.autoCloseDelay);
        }
        
        return notification;
    } catch (error) {
        console.error('Failed to create notification:', error);
        return null;
    }
};

// Hook for notification management
export function useNotifications() {
    const [permission, setPermission] = useState('default');
    const [isSupported, setIsSupported] = useState(true);
    const [supportReason, setSupportReason] = useState(null);
    const activeNotifications = useRef(new Map());
    
    useEffect(() => {
        const { supported, reason } = detectNotificationSupport();
        setIsSupported(supported);
        setSupportReason(reason);
        
        if (supported) {
            setPermission(getPermissionState());
        }
        
        // Cleanup on unmount
        return () => {
            activeNotifications.current.forEach(notification => {
                try { notification.close(); } catch (e) { /* ignore */ }
            });
            activeNotifications.current.clear();
        };
    }, []);
    
    const requestPermission = useCallback(async () => {
        if (!isSupported) {
            toast.error('Browser notifications are not supported');
            return false;
        }
        
        if (permission === 'denied') {
            toast.error('Notifications are blocked. Please enable them in browser settings.');
            return false;
        }
        
        if (permission === 'granted') {
            return true;
        }
        
        try {
            const result = await Notification.requestPermission();
            setPermission(result);
            
            if (result === 'granted') {
                toast.success('Notifications enabled!');
                // Show a test notification
                showBrowserNotification('123Done', {
                    body: 'You will now receive task reminders',
                    tag: 'welcome',
                    autoClose: true,
                    autoCloseDelay: 3000
                });
                return true;
            } else if (result === 'denied') {
                toast.error('Notification permission denied');
                return false;
            }
            
            return false;
        } catch (error) {
            console.error('Permission request failed:', error);
            toast.error('Failed to request notification permission');
            return false;
        }
    }, [isSupported, permission]);
    
    const notify = useCallback((title, options = {}) => {
        if (!isSupported || permission !== 'granted') {
            // Fallback to in-app toast
            toast(title, {
                description: options.body,
                duration: options.autoCloseDelay || 5000
            });
            return null;
        }
        
        const notification = showBrowserNotification(title, options);
        
        if (notification && options.id) {
            activeNotifications.current.set(options.id, notification);
            notification.onclose = () => {
                activeNotifications.current.delete(options.id);
                options.onClose?.();
            };
        }
        
        return notification;
    }, [isSupported, permission]);
    
    const closeNotification = useCallback((id) => {
        const notification = activeNotifications.current.get(id);
        if (notification) {
            notification.close();
            activeNotifications.current.delete(id);
        }
    }, []);
    
    const closeAll = useCallback(() => {
        activeNotifications.current.forEach(notification => {
            try { notification.close(); } catch (e) { /* ignore */ }
        });
        activeNotifications.current.clear();
    }, []);
    
    return {
        permission,
        isSupported,
        supportReason,
        isEnabled: permission === 'granted',
        isDenied: permission === 'denied',
        requestPermission,
        notify,
        closeNotification,
        closeAll
    };
}

// Notification permission toggle component
export function NotificationToggle({ className }) {
    const { 
        permission, 
        isSupported, 
        isEnabled, 
        isDenied,
        requestPermission 
    } = useNotifications();
    
    const [isRequesting, setIsRequesting] = useState(false);
    
    const handleToggle = async () => {
        if (isEnabled) {
            toast.info('To disable notifications, use your browser settings');
            return;
        }
        
        setIsRequesting(true);
        await requestPermission();
        setIsRequesting(false);
    };
    
    if (!isSupported) {
        return (
            <div className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
                <BellOff className="w-4 h-4" />
                <span>Notifications not supported</span>
            </div>
        );
    }
    
    return (
        <div className={cn("flex items-center justify-between gap-4", className)}>
            <div className="flex items-center gap-2">
                {isEnabled ? (
                    <BellRing className="w-4 h-4 text-green-500" />
                ) : isDenied ? (
                    <BellOff className="w-4 h-4 text-red-500" />
                ) : (
                    <Bell className="w-4 h-4 text-muted-foreground" />
                )}
                <div>
                    <p className="text-sm font-medium">Browser Notifications</p>
                    <p className="text-xs text-muted-foreground">
                        {isEnabled && 'Enabled - You will receive reminders'}
                        {isDenied && 'Blocked - Enable in browser settings'}
                        {!isEnabled && !isDenied && 'Get task reminders and updates'}
                    </p>
                </div>
            </div>
            
            <Switch
                checked={isEnabled}
                onCheckedChange={handleToggle}
                disabled={isRequesting || isDenied}
            />
        </div>
    );
}

// Compact notification button for headers/toolbars
export function NotificationButton({ className }) {
    const { isSupported, isEnabled, isDenied, requestPermission } = useNotifications();
    const [isRequesting, setIsRequesting] = useState(false);
    
    if (!isSupported) return null;
    
    const handleClick = async () => {
        if (isEnabled) {
            toast.info('Notifications are enabled');
            return;
        }
        if (isDenied) {
            toast.error('Please enable notifications in browser settings');
            return;
        }
        
        setIsRequesting(true);
        await requestPermission();
        setIsRequesting(false);
    };
    
    return (
        <Button
            variant="ghost"
            size="sm"
            className={cn("h-8 w-8 p-0", className)}
            onClick={handleClick}
            disabled={isRequesting}
            title={
                isEnabled ? 'Notifications enabled' : 
                isDenied ? 'Notifications blocked' : 
                'Enable notifications'
            }
        >
            {isEnabled ? (
                <BellRing className="w-4 h-4 text-green-500" />
            ) : isDenied ? (
                <BellOff className="w-4 h-4 text-red-500" />
            ) : (
                <Bell className="w-4 h-4" />
            )}
        </Button>
    );
}

// Helper to send task-related notifications
export function useTaskNotifications() {
    const { notify, isEnabled } = useNotifications();
    
    const notifyTaskDue = useCallback((task) => {
        return notify('Task Due Soon', {
            body: task.title,
            tag: `task-due-${task.id}`,
            id: `task-due-${task.id}`,
            autoClose: true,
            autoCloseDelay: 10000,
            onClick: () => {
                // Could navigate to task
            }
        });
    }, [notify]);
    
    const notifyTaskAssigned = useCallback((task) => {
        return notify('New Task Assigned', {
            body: task.title,
            tag: `task-assigned-${task.id}`,
            id: `task-assigned-${task.id}`,
            autoClose: true,
            autoCloseDelay: 8000
        });
    }, [notify]);
    
    const notifyTaskCompleted = useCallback((task) => {
        return notify('Task Completed! 🎉', {
            body: task.title,
            tag: `task-completed-${task.id}`,
            id: `task-completed-${task.id}`,
            autoClose: true,
            autoCloseDelay: 5000
        });
    }, [notify]);
    
    const notifyReminder = useCallback((message, options = {}) => {
        return notify('Reminder', {
            body: message,
            tag: 'reminder',
            autoClose: true,
            autoCloseDelay: 10000,
            ...options
        });
    }, [notify]);
    
    return {
        isEnabled,
        notifyTaskDue,
        notifyTaskAssigned,
        notifyTaskCompleted,
        notifyReminder
    };
}

export default {
    useNotifications,
    useTaskNotifications,
    NotificationToggle,
    NotificationButton
};