import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { Plus, Check } from 'lucide-react';

export default function InboxEmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-20 px-6">
      {/* Simple illustration */}
      <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-5">
        <Check className="w-8 h-8 text-emerald-500" strokeWidth={2.5} />
      </div>

      <h2 className="text-[18px] font-semibold text-slate-900 dark:text-white mb-1.5">
        All clear
      </h2>
      <p className="text-[14px] text-slate-500 text-center max-w-[280px] mb-6 leading-relaxed">
        Nothing in your inbox. Capture new items when they come to mind.
      </p>

      <Link to={createPageUrl('Capture')}>
        <Button size="sm" className="h-9 px-4 gap-2 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg text-[13px]">
          <Plus className="w-4 h-4" />
          New capture
        </Button>
      </Link>
    </div>
  );
}