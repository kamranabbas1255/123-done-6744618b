import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DragDropContext } from '@hello-pangea/dnd';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { 
    CheckSquare, Clock, FileText, CheckCircle, Loader2, Plus, 
    Lightbulb, ArrowLeft, Star, Flag, Calendar, Hash, Filter
} from 'lucide-react';
import CollapsibleSection from '@/components/123done/CollapsibleSection';
import DraggableTaskList from '@/components/123done/DraggableTaskList';
import ProjectSidebar from '@/components/123done/ProjectSidebar';
import QuickTaskInput from '@/components/123done/QuickTaskInput';
import TaskInspector from '@/components/123done/TaskInspector';
import TaskEditDialog from '@/components/123done/TaskEditDialog';
import AIAssistant from '@/components/123done/AIAssistant';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { uniqBy } from 'lodash';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { STALE_TIMES } from '@/components/lib/constants';

export default function TasksPage() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [editingTask, setEditingTask] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [showInspector, setShowInspector] = useState(false);
    const [aiTask, setAiTask] = useState(null);
    const [activeProject, setActiveProject] = useState(null);
    const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const [projectFormData, setProjectFormData] = useState({ 
        name: '', description: '', desired_outcome: '', priority: 'medium', status: 'active' 
    });

    const projectIdParam = searchParams.get('projectId');

    useEffect(() => {
        if (projectIdParam) {
            setActiveProject(projectIdParam);
        }
    }, [projectIdParam]);

    // Fetch Tasks
            const { data: tasks, isLoading: tasksLoading } = useQuery({
                queryKey: ['tasks'],
                queryFn: async () => {
                    const user = await base44.auth.me();
                    const [createdTasks, assignedTasks] = await Promise.all([
                        base44.entities.Task.filter({ created_by: user.email }),
                        base44.entities.Task.filter({ assigned_to: user.email })
                    ]);
                    return uniqBy([...createdTasks, ...assignedTasks], 'id').filter(t => !t.deleted_at);
                },
                staleTime: STALE_TIMES.TASKS,
                retry: 2
            });

    // Fetch Projects
            const { data: projects, isLoading: projectsLoading } = useQuery({
                queryKey: ['projects'],
                queryFn: async () => {
                    const user = await base44.auth.me();
                    return base44.entities.Project.filter({ created_by: user.email });
                },
                staleTime: STALE_TIMES.PROJECTS,
                retry: 2
            });

    const currentProject = projects?.find(p => p.id === activeProject);

    // Mutations
    const createTaskMutation = useMutation({
        mutationFn: (data) => base44.entities.Task.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            toast.success("Task created");
        },
    });

    const updateTaskMutation = useMutation({
        mutationFn: async ({ id, updates }) => {
            if (updates.status === 'done') {
                return base44.functions.invoke('handleTaskCompletion', { taskId: id, status: 'done' });
            }
            return base44.entities.Task.update(id, updates);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            setEditingTask(null);
        },
    });

    const deleteTaskMutation = useMutation({
        mutationFn: (id) => base44.entities.Task.update(id, { deleted_at: new Date().toISOString() }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            toast.success("Task deleted");
        },
    });

    const createProjectMutation = useMutation({
        mutationFn: (data) => base44.entities.Project.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            setIsProjectDialogOpen(false);
            setProjectFormData({ name: '', description: '', desired_outcome: '', priority: 'medium', status: 'active' });
            toast.success("Project created");
        },
    });

    const updateProjectMutation = useMutation({
        mutationFn: ({ id, updates }) => base44.entities.Project.update(id, updates),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            setEditingProject(null);
            setIsProjectDialogOpen(false);
            toast.success("Project updated");
        }
    });

    const deleteProjectMutation = useMutation({
        mutationFn: (id) => base44.entities.Project.delete(id),
        onSuccess: (_, deletedId) => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            if (activeProject === deletedId) setActiveProject(null);
            toast.success("Project deleted");
        }
    });

    // Group tasks by status - GTD workflow
    const getTasksByStatus = () => {
        if (!tasks) return {};
        
        let filtered = activeProject 
            ? tasks.filter(t => t.project_id === activeProject)
            : tasks;
        
        return {
            next_action: filtered.filter(t => t.status === 'next_action'),
            waiting: filtered.filter(t => t.status === 'waiting'),
            scheduled: filtered.filter(t => t.status === 'scheduled'),
            someday: filtered.filter(t => t.status === 'someday'),
            reference: filtered.filter(t => t.status === 'reference'),
            done: filtered.filter(t => t.status === 'done'),
        };
    };

    // Drag and Drop Handler
    const handleDragEnd = (result) => {
        if (!result.destination) return;
        
        const { draggableId, destination } = result;
        const newStatus = destination.droppableId;
        
        // Update task status
        updateTaskMutation.mutate({ 
            id: draggableId, 
            updates: { status: newStatus } 
        });
    };

    const handleTaskSelect = (task) => {
        setSelectedTask(task);
        setShowInspector(true);
    };

    const handleProjectEdit = (project) => {
        setEditingProject(project);
        setProjectFormData({
            name: project.name || '',
            description: project.description || '',
            desired_outcome: project.desired_outcome || '',
            priority: project.priority || 'medium',
            status: project.status || 'active'
        });
        setIsProjectDialogOpen(true);
    };

    const handleProjectSubmit = () => {
        if (editingProject) {
            updateProjectMutation.mutate({ id: editingProject.id, updates: projectFormData });
        } else {
            createProjectMutation.mutate(projectFormData);
        }
    };

    if (tasksLoading || projectsLoading) {
        return (
            <div className="flex justify-center items-center h-[calc(100vh-120px)]">
                <Loader2 className="animate-spin text-violet-500 h-6 w-6" />
            </div>
        );
    }

    const taskGroups = getTasksByStatus();

    return (
        <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex -mx-6 -mt-6 h-[calc(100vh-60px)]">
                {/* Project Sidebar - Slack/OmniFocus style */}
                <ProjectSidebar
                    projects={projects}
                    tasks={tasks}
                    activeProjectId={activeProject}
                    onProjectSelect={setActiveProject}
                    onProjectEdit={handleProjectEdit}
                    onProjectDelete={(id) => setProjectToDelete(id)}
                    onProjectComplete={(id) => updateProjectMutation.mutate({ id, updates: { status: 'completed' } })}
                    onCreateNew={() => {
                        setEditingProject(null);
                        setProjectFormData({ name: '', description: '', desired_outcome: '', priority: 'medium', status: 'active' });
                        setIsProjectDialogOpen(true);
                    }}
                />

                {/* Main Content Area */}
                <div className={cn("flex-1 flex flex-col min-w-0", showInspector && "border-r border-border/50")}>
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-border/50 bg-muted/20 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "h-8 w-8 rounded-lg flex items-center justify-center",
                                activeProject ? "bg-purple-500" : "bg-violet-500"
                            )}>
                                {activeProject ? <Hash className="h-4 w-4 text-white" /> : <CheckSquare className="h-4 w-4 text-white" />}
                            </div>
                            <div>
                                <h1 className="text-lg font-semibold text-foreground">
                                    {currentProject?.name || 'All Tasks'}
                                </h1>
                                <p className="text-xs text-muted-foreground">
                                    {Object.values(taskGroups).flat().length} items
                                    {currentProject?.desired_outcome && ` • ${currentProject.desired_outcome}`}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Task Input - Slack style */}
                    <div className="px-4 py-3 border-b border-border/50 bg-muted/10">
                        <QuickTaskInput
                            onSubmit={createTaskMutation.mutate}
                            projects={projects}
                            defaultProjectId={activeProject}
                            placeholder={activeProject ? `Add task to ${currentProject?.name}...` : "Add a new task..."}
                        />
                    </div>

                    {/* Task Sections - OmniFocus outline with drag-drop */}
                    <div className="flex-1 overflow-y-auto space-y-3 py-3">
                        <CollapsibleSection
                            title="Next Actions"
                            icon={Flag}
                            accentColor="text-blue-500"
                            count={taskGroups.next_action?.length}
                            defaultOpen={true}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.next_action}
                                droppableId="next_action"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={(t) => updateTaskMutation.mutate({ id: t.id, updates: { status: 'done' } })}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskAI={setAiTask}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="No next actions - what's your next move?"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Waiting For"
                            icon={Clock}
                            accentColor="text-orange-500"
                            count={taskGroups.waiting?.length}
                            defaultOpen={true}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.waiting}
                                droppableId="waiting"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={(t) => updateTaskMutation.mutate({ id: t.id, updates: { status: 'done' } })}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskAI={setAiTask}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="Nothing waiting"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Scheduled"
                            icon={Calendar}
                            accentColor="text-purple-500"
                            count={taskGroups.scheduled?.length}
                            defaultOpen={true}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.scheduled}
                                droppableId="scheduled"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={(t) => updateTaskMutation.mutate({ id: t.id, updates: { status: 'done' } })}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskAI={setAiTask}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="Nothing scheduled"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Someday / Maybe"
                            icon={Star}
                            accentColor="text-amber-500"
                            count={taskGroups.someday?.length}
                            defaultOpen={false}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.someday}
                                droppableId="someday"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={(t) => updateTaskMutation.mutate({ id: t.id, updates: { status: 'done' } })}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskAI={setAiTask}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="No someday items"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Reference"
                            icon={FileText}
                            accentColor="text-slate-500"
                            count={taskGroups.reference?.length}
                            defaultOpen={false}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.reference}
                                droppableId="reference"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={(t) => updateTaskMutation.mutate({ id: t.id, updates: { status: 'done' } })}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskAI={setAiTask}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="No reference items"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Completed"
                            icon={CheckCircle}
                            accentColor="text-green-500"
                            count={taskGroups.done?.length}
                            defaultOpen={false}
                        >
                            <DraggableTaskList
                                tasks={taskGroups.done?.slice(0, 20)}
                                droppableId="done"
                                onDragEnd={handleDragEnd}
                                onTaskComplete={() => {}}
                                onTaskEdit={handleTaskSelect}
                                onTaskDelete={(t) => deleteTaskMutation.mutate(t.id)}
                                onTaskStatusChange={(t, status) => updateTaskMutation.mutate({ id: t.id, updates: { status } })}
                                emptyMessage="No completed tasks yet"
                            />
                        </CollapsibleSection>
                    </div>

                    {/* Tips Footer */}
                    <div className="px-6 py-3 bg-muted/30 border-t border-border/50 flex items-center gap-2 text-xs text-muted-foreground">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                        <span>Tip: Drag tasks between sections to change status</span>
                    </div>
                </div>

                {/* Inspector Panel */}
                {showInspector && selectedTask && (
                    <div className="w-80 flex-shrink-0">
                        <TaskInspector
                            task={selectedTask}
                            onClose={() => { setShowInspector(false); setSelectedTask(null); }}
                            onSave={(id, updates) => {
                                updateTaskMutation.mutate({ id, updates });
                                setShowInspector(false);
                                setSelectedTask(null);
                            }}
                            onDelete={(t) => {
                                deleteTaskMutation.mutate(t.id);
                                setShowInspector(false);
                                setSelectedTask(null);
                            }}
                        />
                    </div>
                )}
            </div>

            {/* Project Create/Edit Dialog */}
            <Dialog open={isProjectDialogOpen} onOpenChange={(open) => {
                setIsProjectDialogOpen(open);
                if (!open) {
                    setEditingProject(null);
                    setProjectFormData({ name: '', description: '', desired_outcome: '', priority: 'medium', status: 'active' });
                }
            }}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>{editingProject ? 'Edit Project' : 'New Project'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Project Name *</label>
                            <Input 
                                value={projectFormData.name} 
                                onChange={(e) => setProjectFormData({...projectFormData, name: e.target.value})}
                                placeholder="e.g., Launch Website"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Description</label>
                            <Textarea 
                                value={projectFormData.description} 
                                onChange={(e) => setProjectFormData({...projectFormData, description: e.target.value})}
                                className="min-h-[80px]"
                                placeholder="What is this project about?"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Desired Outcome</label>
                            <Input 
                                value={projectFormData.desired_outcome} 
                                onChange={(e) => setProjectFormData({...projectFormData, desired_outcome: e.target.value})}
                                placeholder="What does success look like?"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Status</label>
                                <Select 
                                    value={projectFormData.status} 
                                    onValueChange={(val) => setProjectFormData({...projectFormData, status: val})}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="on_hold">On Hold</SelectItem>
                                        <SelectItem value="completed">Completed</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Priority</label>
                                <Select 
                                    value={projectFormData.priority} 
                                    onValueChange={(val) => setProjectFormData({...projectFormData, priority: val})}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="low">Low</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="high">High</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsProjectDialogOpen(false)}>Cancel</Button>
                        <Button 
                            onClick={handleProjectSubmit}
                            disabled={!projectFormData.name || createProjectMutation.isPending || updateProjectMutation.isPending}
                        >
                            {editingProject ? 'Save Changes' : 'Create Project'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Task Edit Dialog */}
            <TaskEditDialog
                task={editingTask}
                open={!!editingTask}
                onOpenChange={(open) => !open && setEditingTask(null)}
                onSave={(id, updates) => updateTaskMutation.mutate({ id, updates })}
            />
            
            {/* AI Assistant */}
            {aiTask && (
                <AIAssistant 
                    task={aiTask} 
                    onCancel={() => setAiTask(null)}
                    onComplete={() => setAiTask(null)}
                />
            )}

            {/* Delete Project Confirmation */}
            <AlertDialog open={!!projectToDelete} onOpenChange={(open) => !open && setProjectToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Project?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the project. Tasks in this project won't be deleted but will be unassigned.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => {
                                deleteProjectMutation.mutate(projectToDelete);
                                setProjectToDelete(null);
                            }}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DragDropContext>
    );
}