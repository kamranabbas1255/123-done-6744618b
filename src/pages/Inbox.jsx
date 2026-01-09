import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Components
import InboxHeader from '@/components/inbox/InboxHeader';
import InboxTaskItem from '@/components/inbox/InboxTaskItem';
import InboxEmptyState from '@/components/inbox/InboxEmptyState';
import QuickProcessPanel from '@/components/inbox/QuickProcessPanel';
import AIAssistant from '@/components/123done/AIAssistant';

// Hooks
import { useInboxTasks, useUserProjects, useUserContexts, useTaskMutations, queryKeys } from '@/components/lib/queries';

export default function InboxPage() {
  const queryClient = useQueryClient();
  
  // State
  const [selectedTask, setSelectedTask] = useState(null);
  const [aiAssistantTask, setAiAssistantTask] = useState(null);
  const [sortBy, setSortBy] = useState('newest');
  const [filterPriority, setFilterPriority] = useState('all');
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  // Data fetching
  const { data: tasks, isLoading } = useInboxTasks({ sortBy, filterPriority });
  const { data: projects = [] } = useUserProjects();
  const { data: contexts = [] } = useUserContexts();
  const { updateTask: updateTaskMutation, deleteTask: deleteTaskMutation } = useTaskMutations();

  // Handlers
  const handleTaskSelect = (task) => {
    setSelectedTask(selectedTask?.id === task.id ? null : task);
  };

  const handleProcess = async (taskId, updates) => {
    await updateTaskMutation.mutateAsync({ id: taskId, updates });
    setSelectedTask(null);
    toast.success('Item processed');
  };

  const handleQuickMove = async (task, status) => {
    await updateTaskMutation.mutateAsync({ id: task.id, updates: { status } });
    toast.success(`Moved to ${status.replace('_', ' ')}`);
  };

  const handleComplete = async (task) => {
    await updateTaskMutation.mutateAsync({ id: task.id, updates: { status: 'done' } });
    toast.success('Marked as done');
  };

  const handleDelete = async (task) => {
    await deleteTaskMutation.mutateAsync(task.id);
    setSelectedTask(null);
    toast.success('Item deleted');
  };

  const handleProcessAll = async () => {
    if (!tasks?.length) return;
    
    setIsProcessingAll(true);
    try {
      // Process first 5 tasks with AI
      const toProcess = tasks.slice(0, 5);
      for (const task of toProcess) {
        await base44.functions.invoke('processTaskAI', { taskId: task.id });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
      toast.success(`Processed ${toProcess.length} items with AI`);
    } catch (error) {
      toast.error('AI processing failed');
    } finally {
      setIsProcessingAll(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)]">
        <Loader2 className="animate-spin text-slate-400 h-6 w-6" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-60px)] -mx-6 -mt-6 bg-white dark:bg-slate-900">
      {/* Main list */}
      <div className={cn(
        "flex-1 flex flex-col min-w-0",
        selectedTask && "lg:border-r lg:border-slate-100 dark:lg:border-slate-800"
      )}>
        <InboxHeader 
          taskCount={tasks?.length || 0}
          sortBy={sortBy}
          onSortChange={setSortBy}
          filterPriority={filterPriority}
          onFilterChange={setFilterPriority}
          onProcessAll={handleProcessAll}
          isProcessing={isProcessingAll}
        />

        {tasks?.length > 0 ? (
          <div className="flex-1 overflow-y-auto">
            {tasks.map(task => (
              <InboxTaskItem
                key={task.id}
                task={task}
                isSelected={selectedTask?.id === task.id}
                onSelect={handleTaskSelect}
                onComplete={handleComplete}
                onQuickMove={handleQuickMove}
                onAI={setAiAssistantTask}
                onDelete={handleDelete}
                projects={projects}
              />
            ))}
          </div>
        ) : (
          <InboxEmptyState />
        )}
      </div>

      {/* Side panel */}
      {selectedTask && (
        <div className="hidden lg:block w-72 flex-shrink-0">
          <QuickProcessPanel
            task={selectedTask}
            projects={projects}
            onProcess={handleProcess}
            onDelete={handleDelete}
            onAI={setAiAssistantTask}
            onClose={() => setSelectedTask(null)}
          />
        </div>
      )}

      {aiAssistantTask && (
        <AIAssistant
          task={aiAssistantTask}
          onComplete={() => {
            setAiAssistantTask(null);
            queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
          }}
          onCancel={() => setAiAssistantTask(null)}
        />
      )}
    </div>
  );
}