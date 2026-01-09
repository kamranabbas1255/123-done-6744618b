import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2, CheckCircle2, Lightbulb, Calendar, CheckSquare, RotateCcw, Target, BarChart3, ChevronRight, Inbox, Clock, Star, FileText, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { STALE_TIMES } from '@/components/lib/constants';

const ReviewSection = ({ title, icon: Icon, accentColor, items, onToggle, checkedItems, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const completedCount = items.filter(item => checkedItems[item.id]).length;
    
    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger className="w-full">
                <div className="flex items-center gap-2 px-4 py-2.5 hover:bg-muted/50 transition-colors rounded-lg">
                    <ChevronRight className={cn("w-4 h-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                    <Icon className={cn("w-4 h-4", accentColor)} />
                    <span className="font-medium text-sm text-foreground flex-1 text-left">{title}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{completedCount}/{items.length}</span>
                </div>
            </CollapsibleTrigger>
            <CollapsibleContent>
                <div className="divide-y divide-border/30">
                    {items.map((item) => {
                        const isChecked = checkedItems[item.id];
                        return (
                            <div 
                                key={item.id}
                                onClick={() => onToggle(item.id)}
                                className={cn(
                                    "group cursor-pointer flex items-start gap-3 px-4 py-3 pl-10 hover:bg-muted/30 transition-colors"
                                )}
                            >
                                <div className={cn(
                                    "mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all",
                                    isChecked
                                        ? "bg-green-500 border-green-500"
                                        : "border-muted-foreground/30 group-hover:border-primary/50"
                                )}>
                                    {isChecked && <CheckCircle2 className="w-3 h-3 text-white" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className={cn(
                                        "font-medium text-sm transition-colors",
                                        isChecked ? "text-muted-foreground line-through" : "text-foreground"
                                    )}>
                                        {item.title}
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CollapsibleContent>
        </Collapsible>
    );
};

const StatCard = ({ label, value, icon: Icon, colorClass }) => (
    <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white dark:bg-muted/30 border border-border/50 hover:border-border transition-colors">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", colorClass)}>
            <Icon className="w-4 h-4 text-white" />
        </div>
        <div>
            <span className="text-xl font-bold text-foreground">{value}</span>
            <p className="text-xs text-muted-foreground">{label}</p>
        </div>
    </div>
);

const PerformanceTable = ({ tasks, projects, sprints }) => {
    const getStats = (items, dateField = 'updated_date', statusField = 'status', statusValue = 'done') => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const completed = items.filter(i => 
            (statusField ? i[statusField] === statusValue : true) && 
            i[dateField]
        );

        return {
            today: completed.filter(i => new Date(i[dateField]) >= startOfDay).length,
            weekly: completed.filter(i => new Date(i[dateField]) >= startOfWeek).length,
            monthly: completed.filter(i => new Date(i[dateField]) >= startOfMonth).length
        };
    };

    const taskStats = getStats(tasks || [], 'updated_date', 'status', 'done');
    const projectStats = getStats(projects || [], 'updated_date', 'status', 'completed');
    const sprintStats = getStats(sprints || [], 'end_time', 'status', 'completed');

    return (
        <div className="bg-white dark:bg-muted/20 rounded-xl border border-border/50 overflow-hidden">
            <div className="px-4 py-3 border-b border-border/50 bg-muted/20 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-500" />
                <span className="font-semibold text-sm">Performance Overview</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-border/30 bg-muted/10">
                            <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Metric</th>
                            <th className="px-4 py-2.5 text-center font-medium text-muted-foreground">Daily</th>
                            <th className="px-4 py-2.5 text-center font-medium text-muted-foreground">Weekly</th>
                            <th className="px-4 py-2.5 text-center font-medium text-muted-foreground">Monthly</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                        <tr className="hover:bg-muted/5 transition-colors">
                            <td className="px-4 py-2.5 font-medium flex items-center gap-2"><CheckSquare className="w-4 h-4 text-blue-500"/> Tasks</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{taskStats.today}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{taskStats.weekly}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{taskStats.monthly}</td>
                        </tr>
                        <tr className="hover:bg-muted/5 transition-colors">
                            <td className="px-4 py-2.5 font-medium flex items-center gap-2"><Target className="w-4 h-4 text-emerald-500"/> Projects</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{projectStats.today}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{projectStats.weekly}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{projectStats.monthly}</td>
                        </tr>
                        <tr className="hover:bg-muted/5 transition-colors">
                            <td className="px-4 py-2.5 font-medium flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500"/> Sprints</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{sprintStats.today}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{sprintStats.weekly}</td>
                            <td className="px-4 py-2.5 text-center font-semibold">{sprintStats.monthly}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default function ReviewPage() {
    const [checkedItems, setCheckedItems] = useState(() => {
        try {
            const saved = localStorage.getItem('123done_review_checklist');
            if (saved) {
                const { items, date } = JSON.parse(saved);
                // Reset if it's a new week
                const savedDate = new Date(date);
                const now = new Date();
                const diffDays = Math.floor((now - savedDate) / (1000 * 60 * 60 * 24));
                if (diffDays < 7) return items;
            }
        } catch (e) {}
        return {};
    });

    // Persist checklist to localStorage
    React.useEffect(() => {
        localStorage.setItem('123done_review_checklist', JSON.stringify({
            items: checkedItems,
            date: new Date().toISOString()
        }));
    }, [checkedItems]);

    // Fetch data for stats
    const { data: tasks } = useQuery({
        queryKey: ['tasks', 'review-stats'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Task.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.TASKS,
    });

    const { data: projects } = useQuery({
        queryKey: ['projects', 'review-stats'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Project.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.PROJECTS,
    });

    const { data: contexts } = useQuery({
        queryKey: ['contexts', 'review-stats'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.Context.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.CONTEXTS,
    });

    const { data: sprints } = useQuery({
        queryKey: ['sprints', 'review-stats'],
        queryFn: async () => {
            const user = await base44.auth.me();
            return base44.entities.SprintSession.filter({ created_by: user.email });
        },
        staleTime: STALE_TIMES.TASKS,
    });

    // Calculate stats
    const stats = useMemo(() => {
        if (!tasks || !projects || !contexts || !sprints) return null;

        const activeTasks = tasks.filter(t => !t.deleted_at);
        const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        return {
            inbox: activeTasks.filter(t => t.status === 'inbox').length,
            standingBy: activeTasks.filter(t => t.status === 'waiting').length,
            reference: activeTasks.filter(t => t.status === 'reference').length,
            oneDay: activeTasks.filter(t => t.status === 'someday').length,
            nextActions: activeTasks.filter(t => t.status === 'next_action').length,
            completed: activeTasks.filter(t => t.status === 'done').length,
            recurring: activeTasks.filter(t => t.recurrence || t.recurrence_config).length,
            projects: projects.filter(p => p.status !== 'dropped').length,
            contexts: contexts.length,
            sprints: sprints.filter(s => s.status === 'completed').length,
            dueSoon: activeTasks.filter(t => t.due_date && new Date(t.due_date) <= nextWeek && t.status !== 'done').length
        };
    }, [tasks, projects, contexts, sprints]);

    const reviewSections = [
        {
            title: "Capture",
            icon: Inbox,
            accentColor: "text-blue-500",
            items: [
                { id: "process_inbox", title: "Process Inbox to Zero", description: "Clear out all items from inbox - clarify, organize, or delete" },
                { id: "empty_capture", title: "Empty Quick Capture", description: "Process any items from your quick capture and move to appropriate lists" }
            ]
        },
        {
            title: "Organize",
            icon: CheckSquare,
            accentColor: "text-violet-500",
            items: [
                { id: "review_next_actions", title: "Review All Next Actions", description: "Check that all next actions are still relevant and actionable" },
                { id: "review_projects", title: "Review All Projects", description: "Ensure each project has at least one next action defined" },
                { id: "review_contexts", title: "Review Contexts", description: "Verify contexts are still relevant and update as needed" },
                { id: "review_standing_by", title: "Review Standing By List", description: "Follow up on delegated items or convert back to next actions" },
                { id: "review_reference", title: "Review Reference Items", description: "Organize reference materials and remove outdated information" },
                { id: "review_recurring", title: "Review Recurring Tasks", description: "Verify recurring patterns are still needed and adjust schedules" }
            ]
        },
        {
            title: "Reflect",
            icon: Star,
            accentColor: "text-amber-500",
            items: [
                { id: "review_one_day", title: "Review One Day List", description: "Check if any items are ready to become active projects" },
                { id: "review_completed", title: "Review Completed Items", description: "Celebrate wins and archive old completed tasks" },
                { id: "review_past_calendar", title: "Review Past Calendar", description: "Check for any action items from past meetings or events" },
                { id: "review_upcoming_calendar", title: "Review Upcoming Calendar", description: "Prepare for upcoming events and commitments" }
            ]
        },
        {
            title: "Engage",
            icon: Target,
            accentColor: "text-emerald-500",
            items: [
                { id: "review_goals", title: "Review Goals & Horizons", description: "Ensure your projects align with higher-level goals" },
                { id: "creative_thinking", title: "Creative & Spontaneous Thinking", description: "Brainstorm new ideas, projects, or improvements" }
            ]
        }
    ];

    const totalItems = reviewSections.reduce((acc, section) => acc + section.items.length, 0);
    const completedCount = Object.values(checkedItems).filter(Boolean).length;
    const progress = Math.round((completedCount / totalItems) * 100);

    const handleToggle = (id) => {
        setCheckedItems(prev => ({ ...prev, [id]: !prev[id] }));
    };

    if (!stats) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>;

    return (
        <div className="max-w-5xl mx-auto pb-20 animate-in fade-in duration-200">
            {/* Progress Header */}
            <div className="bg-white dark:bg-muted/20 rounded-xl border border-border/50 p-4 mb-6">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
                            <RotateCcw className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-foreground">Weekly Review</h1>
                            <p className="text-xs text-muted-foreground">{completedCount} of {totalItems} completed</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="text-2xl font-bold text-teal-600 dark:text-teal-400">{progress}%</span>
                    </div>
                </div>
                <Progress value={progress} className="h-2" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Checklist */}
                <div className="lg:col-span-2 space-y-2">
                    <div className="bg-white dark:bg-muted/20 rounded-xl border border-border/50 overflow-hidden">
                        {reviewSections.map((section, idx) => (
                            <div key={section.title} className={cn(idx > 0 && "border-t border-border/30")}>
                                <ReviewSection 
                                    {...section} 
                                    onToggle={handleToggle} 
                                    checkedItems={checkedItems} 
                                />
                            </div>
                        ))}
                    </div>

                    {/* Pro Tip */}
                    <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 flex gap-3 items-start">
                        <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                            <span className="font-semibold">Pro Tip:</span> Schedule a sacred 1-2 hour block every week for your review. Friday afternoons work great!
                        </p>
                    </div>
                </div>

                {/* Right Column - Stats */}
                <div className="space-y-4">
                    {/* System Overview */}
                    <div className="bg-white dark:bg-muted/20 rounded-xl border border-border/50 p-4">
                        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-violet-500" />
                            System Overview
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            <StatCard label="Inbox" value={stats.inbox} icon={Inbox} colorClass="bg-blue-500" />
                            <StatCard label="Next Actions" value={stats.nextActions} icon={CheckSquare} colorClass="bg-violet-500" />
                            <StatCard label="Waiting" value={stats.standingBy} icon={Clock} colorClass="bg-orange-500" />
                            <StatCard label="Someday" value={stats.oneDay} icon={Star} colorClass="bg-amber-500" />
                            <StatCard label="Reference" value={stats.reference} icon={FileText} colorClass="bg-slate-500" />
                            <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} colorClass="bg-green-500" />
                            <StatCard label="Projects" value={stats.projects} icon={Target} colorClass="bg-emerald-500" />
                            <StatCard label="Due Soon" value={stats.dueSoon} icon={Calendar} colorClass="bg-red-500" />
                        </div>
                    </div>

                    {/* Performance Table */}
                    <PerformanceTable 
                        tasks={tasks?.filter(t => !t.deleted_at)} 
                        projects={projects} 
                        sprints={sprints} 
                    />

                    {/* Best Practices */}
                    <div className="bg-white dark:bg-muted/20 rounded-xl border border-border/50 p-4">
                        <h3 className="font-semibold text-sm mb-3">Best Practices</h3>
                        <div className="space-y-3">
                            <div className="flex items-start gap-2">
                                <Calendar className="w-4 h-4 text-emerald-500 mt-0.5" />
                                <div>
                                    <p className="text-xs font-medium">Schedule It</p>
                                    <p className="text-xs text-muted-foreground">Block time every week</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <Target className="w-4 h-4 text-red-500 mt-0.5" />
                                <div>
                                    <p className="text-xs font-medium">Be Thorough</p>
                                    <p className="text-xs text-muted-foreground">Don't rush the process</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <RotateCcw className="w-4 h-4 text-blue-500 mt-0.5" />
                                <div>
                                    <p className="text-xs font-medium">Make it Routine</p>
                                    <p className="text-xs text-muted-foreground">Consistency is key</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}