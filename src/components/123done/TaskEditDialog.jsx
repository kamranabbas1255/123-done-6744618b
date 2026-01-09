import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Loader2, Calendar as CalendarIcon, Users, Repeat } from 'lucide-react';
import { toast } from 'sonner';
import UserSelect from '@/components/team/UserSelect';
import CommentSection from '@/components/team/CommentSection';

export default function TaskEditDialog({ task, open, onOpenChange, onSave }) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: '',
    priority: 'medium',
    energy_level: 'medium',
    time_estimate: '',
    due_date: '',
    project_id: 'none',
    context_id: 'none',
    recurrence: '',
    recurrence_config: { unit: 'none', interval: 1, rollover: 'stack' },
    tags: '',
    assigned_to: null,
    });

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
        const user = await base44.auth.me();
        return base44.entities.Project.filter({ created_by: user.email });
    },
  });

  const { data: contexts } = useQuery({
    queryKey: ['contexts'],
    queryFn: async () => {
        const user = await base44.auth.me();
        return base44.entities.Context.filter({ created_by: user.email });
    },
  });

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'inbox',
        priority: task.priority || 'medium',
        energy_level: task.energy_level || 'medium',
        time_estimate: task.time_estimate || '',
        due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
        project_id: task.project_id || 'none',
        context_id: task.context_id || 'none',
        recurrence: task.recurrence || '',
        recurrence_config: task.recurrence_config ? JSON.parse(task.recurrence_config) : { unit: 'none', interval: 1, rollover: 'stack' },
        tags: task.tags ? task.tags.join(', ') : '',
        assigned_to: task.assigned_to || null,
        });
        }
        }, [task]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
      const updates = {
        ...formData,
        time_estimate: formData.time_estimate ? parseInt(formData.time_estimate) : null,
        project_id: formData.project_id === 'none' ? null : formData.project_id,
        context_id: formData.context_id === 'none' ? null : formData.context_id,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        recurrence_config: JSON.stringify(formData.recurrence_config)
      };

    if (task.deleted_at) {
        // If editing a deleted task, we probably don't want to undelete it implicitly
        // but maybe we do? Let's assume standard edit doesn't change deletion status unless explicitly asked.
        // Actually, users shouldn't be able to edit deleted tasks easily, but if they do:
    }

    // Notify assignee if changed
    if (formData.assigned_to && formData.assigned_to !== task.assigned_to) {
        base44.entities.Notification.create({
            recipient_email: formData.assigned_to,
            message: `You were assigned to task: ${formData.title}`,
            type: 'assignment',
            link: '/Inbox' // Ideally direct link to task
        });
    }

    onSave(task.id, updates);
    onOpenChange(false);
  };

  const handleSyncToCalendar = async () => {
      if (!task.id) {
          toast.error("Save the task first before syncing.");
          return;
      }
      if (!formData.due_date) {
          toast.error("Please set a due date to sync with calendar.");
          return;
      }

      setIsSyncing(true);
      try {
          // If task has unsaved changes (like due date), we should probably save first.
          // For now, assuming user hits save, then opens again, OR we rely on backend fetching current DB state.
          // Let's force a save update for due_date if it changed in UI but not in DB yet? 
          // Actually, the backend function fetches from DB. So we MUST save first.
          
          // Let's do a quick update if needed or just warn.
          // Better UX: Trigger save then sync.
          if (formData.due_date !== (task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '')) {
              // changes exist
              await onSave(task.id, { due_date: formData.due_date });
              // Wait a bit for propagation? usually fast enough.
          }

          const response = await base44.functions.invoke('syncToCalendar', { taskId: task.id });
          if (response.data.error) throw new Error(response.data.error);
          
          toast.success("Synced to Google Calendar!");
      } catch (error) {
          console.error(error);
          toast.error("Failed to sync: " + error.message);
      } finally {
          setIsSyncing(false);
      }
  };

  if (!task) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] h-auto max-h-[95vh] rounded-none flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle>Edit Task</DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto p-6 pt-2">
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="min-h-[100px]"
              />
            </div>

            <div className="grid gap-4 border p-4 rounded-lg bg-muted/20">
                <div className="flex items-center gap-2 mb-2 font-medium text-sm">
                    <Repeat className="w-4 h-4" /> Recurrence Settings
                </div>
                <div className="grid grid-cols-3 gap-4">
                    <div className="grid gap-2">
                         <Label>Frequency</Label>
                         <Select
                            value={formData.recurrence_config?.unit || 'none'}
                            onValueChange={(val) => {
                                const newConfig = { ...formData.recurrence_config, unit: val };
                                let summary = '';
                                if (val !== 'none') summary = `Every ${newConfig.interval} ${val}(s)`;
                                handleChange('recurrence_config', newConfig);
                                handleChange('recurrence', summary);
                            }}
                         >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                <SelectItem value="day">Daily</SelectItem>
                                <SelectItem value="week">Weekly</SelectItem>
                                <SelectItem value="month">Monthly</SelectItem>
                                <SelectItem value="year">Yearly</SelectItem>
                            </SelectContent>
                         </Select>
                    </div>
                    {formData.recurrence_config?.unit !== 'none' && (
                        <>
                            <div className="grid gap-2">
                                <Label>Interval</Label>
                                <Input 
                                    type="number" 
                                    min="1"
                                    value={formData.recurrence_config?.interval || 1}
                                    onChange={(e) => {
                                         const newConfig = { ...formData.recurrence_config, interval: parseInt(e.target.value) };
                                         handleChange('recurrence_config', newConfig);
                                    }}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Rollover</Label>
                                <Select
                                    value={formData.recurrence_config?.rollover || 'stack'}
                                    onValueChange={(val) => {
                                        const newConfig = { ...formData.recurrence_config, rollover: val };
                                        handleChange('recurrence_config', newConfig);
                                    }}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="stack">Stack (Create All)</SelectItem>
                                        <SelectItem value="skip">Skip Missed</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                      id="tags"
                      placeholder="e.g. work, urgent (comma separated)"
                      value={formData.tags || ''}
                      onChange={(e) => handleChange('tags', e.target.value)}
                  />
              </div>
              <div className="grid gap-2">
                  <Label htmlFor="assignee">Assign To</Label>
                  <UserSelect 
                      value={formData.assigned_to} 
                      onChange={(val) => handleChange('assigned_to', val)} 
                  />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="project">Project</Label>
                <Select
                  value={formData.project_id || 'none'}
                  onValueChange={(value) => handleChange('project_id', value)}
                >
                  <SelectTrigger id="project">
                    <SelectValue placeholder="Select Project" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Project</SelectItem>
                    {projects?.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="context">Context</Label>
                <Select
                  value={formData.context_id || 'none'}
                  onValueChange={(value) => handleChange('context_id', value)}
                >
                  <SelectTrigger id="context">
                    <SelectValue placeholder="Select Context" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Context</SelectItem>
                    {contexts?.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleChange('status', value)}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="inbox">Inbox</SelectItem>
                    <SelectItem value="next_action">Next Action</SelectItem>
                    <SelectItem value="waiting">Waiting For</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="someday">Someday</SelectItem>
                    <SelectItem value="reference">Reference</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value) => handleChange('priority', value)}
                >
                  <SelectTrigger id="priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="energy">Energy Level</Label>
                <Select
                  value={formData.energy_level}
                  onValueChange={(value) => handleChange('energy_level', value)}
                >
                  <SelectTrigger id="energy">
                    <SelectValue placeholder="Select energy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="time">Time Estimate (min)</Label>
                <Input
                  id="time"
                  type="number"
                  value={formData.time_estimate}
                  onChange={(e) => handleChange('time_estimate', e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => handleChange('due_date', e.target.value)}
                />
              </div>
            </div>
            
            <div className="mt-6">
                <CommentSection taskId={task.id} />
            </div>

          </div>
        </div>

        <DialogFooter className="flex justify-between sm:justify-between w-full p-6 pt-2 border-t">
           <div>
               {formData.due_date && (
                   <Button 
                        type="button" 
                        variant="secondary" 
                        size="sm" 
                        onClick={handleSyncToCalendar}
                        disabled={isSyncing}
                        className="gap-2"
                    >
                       {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarIcon className="w-4 h-4" />}
                       {task?.google_event_id ? 'Update Calendar' : 'Add to Calendar'}
                   </Button>
               )}
           </div>
           <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>Save Changes</Button>
           </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}