import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import TaskEditDialog from '@/components/123done/TaskEditDialog';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, Filter, X, Calendar as CalendarIcon, Sparkles, Briefcase, Tag } from 'lucide-react';
import { format, isWithinInterval, parseISO, startOfDay, endOfDay } from 'date-fns';
import TaskCard from '@/components/123done/TaskCard';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function SearchPage() {
    const [query, setQuery] = useState('');
    const [filters, setFilters] = useState({
        priority: 'all',
        status: 'all',
        projectId: 'all',
        contextId: 'all',
        hasAiInsights: false,
        dateStart: '',
        dateEnd: '',
    });
    const [showFilters, setShowFilters] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const queryClient = useQueryClient();

    // Mutations
    const updateTaskMutation = useMutation({
        mutationFn: ({ id, updates }) => base44.entities.Task.update(id, updates),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            toast.success("Task updated");
        },
    });

    const deleteTaskMutation = useMutation({
        mutationFn: (id) => base44.entities.Task.update(id, { deleted_at: new Date().toISOString() }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            toast.success("Moved to Recycle Bin");
        },
    });

    // Fetch Data
    const { data: tasks = [] } = useQuery({
        queryKey: ['tasks'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Task.filter({ created_by: user.email });
        },
    });

    const { data: projects = [] } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Project.filter({ created_by: user.email });
        },
    });

    const { data: contexts = [] } = useQuery({
        queryKey: ['contexts'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Context.filter({ created_by: user.email });
        },
    });

    // Filter Logic
    const filteredResults = useMemo(() => {
        const lowerQuery = query.toLowerCase();

        // Filter Tasks
        const filteredTasks = tasks.filter(task => {
            // Exclude deleted tasks
            if (task.deleted_at) return false;
            
            const matchesQuery = !query || 
                task.title?.toLowerCase().includes(lowerQuery) || 
                task.description?.toLowerCase().includes(lowerQuery);
            
            const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
            const matchesStatus = filters.status === 'all' || task.status === filters.status;
            const matchesProject = filters.projectId === 'all' || task.project_id === filters.projectId;
            const matchesContext = filters.contextId === 'all' || task.context_id === filters.contextId;
            const matchesAI = !filters.hasAiInsights || (task.ai_insights && task.ai_insights.length > 0);
            
            let matchesDate = true;
            if (filters.dateStart || filters.dateEnd) {
                if (!task.due_date) matchesDate = false;
                else {
                    const taskDate = parseISO(task.due_date);
                    const start = filters.dateStart ? startOfDay(parseISO(filters.dateStart)) : new Date(0);
                    const end = filters.dateEnd ? endOfDay(parseISO(filters.dateEnd)) : new Date(8640000000000000);
                    matchesDate = isWithinInterval(taskDate, { start, end });
                }
            }

            return matchesQuery && matchesPriority && matchesStatus && matchesProject && matchesContext && matchesAI && matchesDate;
        });

        // Filter Projects (Simple name/desc search)
        const filteredProjects = projects.filter(p => 
            !query || p.name?.toLowerCase().includes(lowerQuery) || p.description?.toLowerCase().includes(lowerQuery)
        );

        // Filter Contexts (Simple name search)
        const filteredContexts = contexts.filter(c => 
            !query || c.name?.toLowerCase().includes(lowerQuery)
        );

        return { tasks: filteredTasks, projects: filteredProjects, contexts: filteredContexts };
    }, [query, filters, tasks, projects, contexts]);

    const clearFilters = () => {
        setFilters({
            priority: 'all',
            status: 'all',
            projectId: 'all',
            contextId: 'all',
            hasAiInsights: false,
            dateStart: '',
            dateEnd: '',
        });
        setQuery('');
    };

    const activeFilterCount = Object.values(filters).filter(v => v !== 'all' && v !== '' && v !== false).length;

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-10">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Search</h1>
                <p className="text-muted-foreground">Find tasks, projects, and contexts across your system.</p>
            </div>

            <Card>
                <CardContent className="p-4 space-y-4">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Search by keyword..." 
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <Button 
                            variant={showFilters || activeFilterCount > 0 ? "secondary" : "outline"}
                            onClick={() => setShowFilters(!showFilters)}
                            className="gap-2"
                        >
                            <Filter className="w-4 h-4" />
                            Filters
                            {activeFilterCount > 0 && <Badge variant="secondary" className="ml-1 px-1 h-5">{activeFilterCount}</Badge>}
                        </Button>
                        {(activeFilterCount > 0 || query) && (
                            <Button variant="ghost" size="icon" onClick={clearFilters} title="Clear all">
                                <X className="w-4 h-4" />
                            </Button>
                        )}
                    </div>

                    {showFilters && (
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-4 border-t animate-in slide-in-from-top-2">
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select value={filters.status} onValueChange={(v) => setFilters({...filters, status: v})}>
                                    <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Any Status</SelectItem>
                                        <SelectItem value="inbox">Inbox</SelectItem>
                                        <SelectItem value="next_action">Next Action</SelectItem>
                                        <SelectItem value="waiting">Waiting For</SelectItem>
                                        <SelectItem value="scheduled">Scheduled</SelectItem>
                                        <SelectItem value="someday">Someday</SelectItem>
                                        <SelectItem value="done">Done</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Priority</Label>
                                <Select value={filters.priority} onValueChange={(v) => setFilters({...filters, priority: v})}>
                                    <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Any Priority</SelectItem>
                                        <SelectItem value="critical">Critical</SelectItem>
                                        <SelectItem value="high">High</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="low">Low</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Project</Label>
                                <Select value={filters.projectId} onValueChange={(v) => setFilters({...filters, projectId: v})}>
                                    <SelectTrigger><SelectValue placeholder="Any Project" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Any Project</SelectItem>
                                        {projects.map(p => (
                                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Context</Label>
                                <Select value={filters.contextId} onValueChange={(v) => setFilters({...filters, contextId: v})}>
                                    <SelectTrigger><SelectValue placeholder="Any Context" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Any Context</SelectItem>
                                        {contexts.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Date Range (Start)</Label>
                                <Input type="date" value={filters.dateStart} onChange={(e) => setFilters({...filters, dateStart: e.target.value})} />
                            </div>

                            <div className="space-y-2">
                                <Label>Date Range (End)</Label>
                                <Input type="date" value={filters.dateEnd} onChange={(e) => setFilters({...filters, dateEnd: e.target.value})} />
                            </div>

                            <div className="space-y-2 flex items-center pt-8">
                                <div className="flex items-center space-x-2">
                                    <Checkbox 
                                        id="hasAI" 
                                        checked={filters.hasAiInsights}
                                        onCheckedChange={(checked) => setFilters({...filters, hasAiInsights: checked})}
                                    />
                                    <Label htmlFor="hasAI" className="flex items-center gap-1 cursor-pointer">
                                        <Sparkles className="w-3 h-3 text-purple-500" /> 
                                        Has AI Insights
                                    </Label>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Tabs defaultValue="tasks" className="w-full">
                <TabsList>
                    <TabsTrigger value="tasks">Tasks ({filteredResults.tasks.length})</TabsTrigger>
                    <TabsTrigger value="projects">Projects ({filteredResults.projects.length})</TabsTrigger>
                    <TabsTrigger value="contexts">Contexts ({filteredResults.contexts.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="tasks" className="mt-4 space-y-4">
                    {filteredResults.tasks.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">No tasks found matching your criteria.</div>
                    ) : (
                        filteredResults.tasks.map(task => (
                            <TaskCard 
                                key={task.id} 
                                task={task} 
                                onStatusChange={(t, s) => updateTaskMutation.mutate({ id: t.id, updates: { status: s } })}
                                onEdit={(t) => setEditingTask(t)}
                                onDelete={(t) => deleteTaskMutation.mutate(t.id)}
                            />
                        ))
                    )}
                </TabsContent>

                <TabsContent value="projects" className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredResults.projects.length === 0 ? (
                        <div className="col-span-full text-center py-10 text-muted-foreground">No projects found.</div>
                    ) : (
                        filteredResults.projects.map(project => (
                            <Card key={project.id} className="hover:shadow-md transition-all">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg flex justify-between items-start">
                                        <Link to={createPageUrl('Projects')} className="hover:underline flex items-center gap-2">
                                            <Briefcase className="w-4 h-4 text-primary" />
                                            {project.name}
                                        </Link>
                                        <Badge variant="outline">{project.status}</Badge>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground line-clamp-2">{project.description || 'No description'}</p>
                                    {project.deadline && (
                                        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                                            <CalendarIcon className="w-3 h-3" />
                                            Deadline: {format(parseISO(project.deadline), 'MMM d, yyyy')}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))
                    )}
                </TabsContent>

                <TabsContent value="contexts" className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {filteredResults.contexts.length === 0 ? (
                        <div className="col-span-full text-center py-10 text-muted-foreground">No contexts found.</div>
                    ) : (
                        filteredResults.contexts.map(context => (
                            <Card key={context.id} className="hover:shadow-md transition-all">
                                <CardContent className="p-4 flex items-center gap-3">
                                    <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-full text-orange-600 dark:text-orange-400">
                                        <Tag className="w-4 h-4" />
                                    </div>
                                    <Link to={createPageUrl('Contexts')} className="font-medium hover:underline">
                                        {context.name}
                                    </Link>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </TabsContent>
            </Tabs>

            <TaskEditDialog
                task={editingTask}
                open={!!editingTask}
                onOpenChange={(open) => !open && setEditingTask(null)}
                onSave={(id, updates) => updateTaskMutation.mutate({ id, updates })}
            />
        </div>
    );
}