import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export default function CollapsibleSection({
    title,
    icon: Icon,
    accentColor = 'text-blue-500',
    count,
    defaultOpen = true,
    children,
    actions
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger asChild>
                <div className={cn(
                    "flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none",
                    "hover:bg-accent/30 transition-colors border-b border-border/50",
                    "sticky top-0 bg-background/95 backdrop-blur-sm z-10"
                )}>
                    <ChevronRight className={cn(
                        "w-4 h-4 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-90"
                    )} />
                    
                    {Icon && <Icon className={cn("w-4 h-4", accentColor)} />}
                    
                    <span className="font-semibold text-sm text-foreground flex-1">
                        {title}
                    </span>
                    
                    {typeof count === 'number' && (
                        <span className="text-xs text-muted-foreground tabular-nums bg-muted px-1.5 py-0.5 rounded">
                            {count}
                        </span>
                    )}
                    
                    {actions && (
                        <div onClick={(e) => e.stopPropagation()}>
                            {actions}
                        </div>
                    )}
                </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
                {children}
            </CollapsibleContent>
        </Collapsible>
    );
}