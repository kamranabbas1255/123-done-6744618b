import React from 'react';
import { Button } from '@/components/ui/button';
import { Inbox, Sparkles } from 'lucide-react';

export default function InboxHeader({ 
  taskCount, 
  sortBy, 
  onSortChange,
  filterPriority,
  onFilterChange,
  onProcessAll,
  isProcessing
}) {
  return (
    <div className="px-5 py-5 border-b border-slate-100 dark:border-slate-800/60">
      <div className="flex items-center justify-between">
        {/* Left: Title */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
            <Inbox className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-[17px] font-semibold text-slate-900 dark:text-white">Inbox</h1>
            <p className="text-[12px] text-slate-400 mt-0.5">
              {taskCount === 0 ? 'All clear' : `${taskCount} to process`}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {taskCount > 0 && (
            <>
              <select 
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="h-8 px-2.5 text-[12px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-0 rounded-md outline-none cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="priority">Priority</option>
              </select>
              
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-3 gap-1.5 text-[12px] text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-900/30"
                onClick={onProcessAll}
                disabled={isProcessing}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Organize
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}