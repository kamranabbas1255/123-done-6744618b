import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Inbox, Folder } from 'lucide-react';

export default function QuickActionsWidget() {
    return (
        <Card className="h-full border-none shadow-sm bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900/50 dark:to-gray-800/50">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
                <Link to={createPageUrl('Capture')}>
                    <div className="group h-24 flex flex-col items-center justify-center gap-2 rounded-xl border bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 shadow-sm hover:shadow-lg cursor-pointer">
                        <div className="p-2 rounded-full bg-primary/10 group-hover:bg-primary-foreground/20 transition-colors">
                            <PlusCircle className="w-5 h-5 text-primary group-hover:text-primary-foreground" />
                        </div>
                        <span className="text-xs font-semibold">Capture</span>
                    </div>
                </Link>
                <Link to={createPageUrl('Inbox')}>
                    <div className="group h-24 flex flex-col items-center justify-center gap-2 rounded-xl border bg-background hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-300 shadow-sm hover:shadow-lg cursor-pointer">
                        <div className="p-2 rounded-full bg-blue-100 dark:bg-blue-900/50 group-hover:bg-white/20 transition-colors">
                            <Inbox className="w-5 h-5 text-blue-600 dark:text-blue-400 group-hover:text-white" />
                        </div>
                        <span className="text-xs font-semibold">Process Inbox</span>
                    </div>
                </Link>
            </CardContent>
        </Card>
    );
}