import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Folder, Zap, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import AmbientSoundMixer from '@/components/focus/AmbientSoundMixer';
import { base44 } from '@/api/base44Client';
import { useUserTasks, useUserProjects, useUserContexts } from '@/components/lib/queries';
import { SPRINT_CONFIG, STALE_TIMES } from '@/components/lib/constants';

const { WORK_TIME, REST_TIME } = SPRINT_CONFIG;

export default function SprintPage() {
    const [timeLeft, setTimeLeft] = useState(WORK_TIME);
    const [isActive, setIsActive] = useState(false);
    const [mode, setMode] = useState('work'); 
    const [configOpen, setConfigOpen] = useState(false);

    const [sprintConfig, setSprintConfig] = useState({
        projectId: 'none',
        contextId: 'none',
        folder: 'none', 
        priority: 'all',
        dueDate: ''
    });

    // Use centralized hooks
    const { data: projects } = useUserProjects();
    const { data: contexts } = useUserContexts();
    
    const { data: tasks } = useUserTasks({
        select: (data) => {
            return data.filter(t => {
                if (t.status === 'done') return false;
                const matchProject = sprintConfig.projectId === 'none' || t.project_id === sprintConfig.projectId;
                const matchContext = sprintConfig.contextId === 'none' || t.context_id === sprintConfig.contextId;
                const matchFolder = sprintConfig.folder === 'none' || (sprintConfig.folder === 'all') || t.status === sprintConfig.folder;
                const matchPriority = sprintConfig.priority === 'all' || t.priority === sprintConfig.priority;
                const matchDate = !sprintConfig.dueDate || (t.due_date && t.due_date === sprintConfig.dueDate);
                return matchProject && matchContext && matchFolder && matchPriority && matchDate;
            });
        }
    });

    // Handle sprint completion
    const handleSprintComplete = useCallback(async () => {
        try {
            await base44.entities.SprintSession.create({
                start_time: new Date(Date.now() - WORK_TIME * 1000).toISOString(),
                end_time: new Date().toISOString(),
                duration_seconds: WORK_TIME,
                mode: 'work',
                status: 'completed',
                project_id: sprintConfig.projectId !== 'none' ? sprintConfig.projectId : null
            });
            toast.success("Sprint recorded to Review!");
        } catch (error) {
            console.error('Failed to save sprint session:', error);
        }
    }, [sprintConfig.projectId]);

    const startTimeRef = useRef(null);
    const targetTimeRef = useRef(null);

    useEffect(() => {
        let interval = null;
        if (isActive && timeLeft > 0) {
            if (!startTimeRef.current) {
                startTimeRef.current = Date.now();
                targetTimeRef.current = startTimeRef.current + timeLeft * 1000;
            }
            interval = setInterval(() => {
                const remaining = Math.max(0, Math.round((targetTimeRef.current - Date.now()) / 1000));
                setTimeLeft(remaining);
            }, 100);
        } else if (timeLeft === 0) {
            startTimeRef.current = null;
            targetTimeRef.current = null;
            setIsActive(false);
            if (mode === 'work') {
                handleSprintComplete();
                toast.success("Sprint Complete! Time for a break.");
                setMode('rest');
                setTimeLeft(REST_TIME);
            } else {
                toast.success("Break over! Ready for another sprint?");
                setMode('work');
                setTimeLeft(WORK_TIME);
            }
        }
        return () => clearInterval(interval);
    }, [isActive, timeLeft, mode, handleSprintComplete]);

    const toggleTimer = () => {
        if (!isActive) {
            startTimeRef.current = null;
            targetTimeRef.current = null;
        }
        setIsActive(!isActive);
    };
    
    const resetTimer = () => {
        setIsActive(false);
        setMode('work');
        setTimeLeft(WORK_TIME);
        startTimeRef.current = null;
        targetTimeRef.current = null;
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const progress = mode === 'work' 
        ? ((WORK_TIME - timeLeft) / WORK_TIME) * 100 
        : ((REST_TIME - timeLeft) / REST_TIME) * 100;

    const isConfigActive = sprintConfig.projectId !== 'none' || sprintConfig.contextId !== 'none' || (sprintConfig.folder !== 'none' && sprintConfig.folder !== 'all');

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header - OmniFocus minimal */}
            <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-amber-500 flex items-center justify-center">
                    <Zap className="h-4 w-4 text-white" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-foreground">Focus Sprint</h1>
                    <p className="text-xs text-muted-foreground">50 min work · 10 min rest</p>
                </div>
            </div>

            {/* Timer - Central, minimal */}
            <div className={cn(
                "relative bg-card border rounded-xl p-8 text-center overflow-hidden",
                mode === 'work' ? "border-amber-500/50" : "border-green-500/50"
            )}>
                {/* Progress ring background */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <svg className="w-48 h-48 -rotate-90">
                        <circle
                            cx="96" cy="96" r="88"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="text-muted/20"
                        />
                        <circle
                            cx="96" cy="96" r="88"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={553}
                            strokeDashoffset={553 - (553 * progress) / 100}
                            className={cn(
                                "transition-all duration-1000",
                                mode === 'work' ? "text-amber-500" : "text-green-500"
                            )}
                        />
                    </svg>
                </div>

                <div className="relative z-10 space-y-6">
                    <div>
                        <div className={cn(
                            "text-6xl font-mono font-bold tabular-nums",
                            mode === 'work' ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400"
                        )}>
                            {formatTime(timeLeft)}
                        </div>
                        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mt-2">
                            {mode === 'work' ? 'Deep Work' : 'Rest'}
                        </div>
                    </div>
                    
                    <div className="flex items-center justify-center gap-3">
                        <Button 
                            size="lg" 
                            onClick={toggleTimer} 
                            className={cn(
                                "h-12 px-8 gap-2",
                                mode === 'work' 
                                    ? "bg-amber-500 hover:bg-amber-600" 
                                    : "bg-green-500 hover:bg-green-600"
                            )}
                        >
                            {isActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            {isActive ? 'Pause' : 'Start'}
                        </Button>
                        <Button size="lg" variant="outline" onClick={resetTimer} className="h-12 w-12 p-0">
                            <RotateCcw className="w-5 h-5" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Ambient Sound Mixer - User's personal sound preferences */}
            <AmbientSoundMixer isSprintActive={isActive} />

            {/* Collapsible Sprint Config */}
            <Collapsible open={configOpen} onOpenChange={setConfigOpen}>
                <CollapsibleTrigger asChild>
                    <button className="flex items-center justify-between w-full px-4 py-3 bg-card border border-border/50 rounded-lg text-sm hover:bg-accent/50 transition-colors">
                        <div className="flex items-center gap-2">
                            <Folder className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">Sprint Focus</span>
                            {isConfigActive && (
                                <Badge variant="secondary" className="text-[10px] ml-2">
                                    {tasks?.length || 0} tasks
                                </Badge>
                            )}
                        </div>
                        <ChevronDown className={cn(
                            "w-4 h-4 text-muted-foreground transition-transform",
                            configOpen && "rotate-180"
                        )} />
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                    <div className="bg-card border border-border/50 rounded-lg p-4 space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-medium uppercase text-muted-foreground">Project</label>
                                <Select 
                                    value={sprintConfig.projectId} 
                                    onValueChange={(v) => setSprintConfig({...sprintConfig, projectId: v})}
                                >
                                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Any Project</SelectItem>
                                        {projects?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-medium uppercase text-muted-foreground">Context</label>
                                <Select 
                                    value={sprintConfig.contextId} 
                                    onValueChange={(v) => setSprintConfig({...sprintConfig, contextId: v})}
                                >
                                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Any" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Any Context</SelectItem>
                                        {contexts?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-medium uppercase text-muted-foreground">Status</label>
                                <Select 
                                    value={sprintConfig.folder} 
                                    onValueChange={(v) => setSprintConfig({...sprintConfig, folder: v})}
                                >
                                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Any</SelectItem>
                                        <SelectItem value="next_action">Ready</SelectItem>
                                        <SelectItem value="waiting">Hold</SelectItem>
                                        <SelectItem value="all">All Active</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-medium uppercase text-muted-foreground">Due Date</label>
                                <input 
                                    type="date" 
                                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                                    value={sprintConfig.dueDate}
                                    onChange={(e) => setSprintConfig({...sprintConfig, dueDate: e.target.value})}
                                />
                            </div>
                        </div>

                        {/* Target Tasks Preview */}
                        {isConfigActive && tasks && tasks.length > 0 && (
                            <div className="pt-3 border-t border-border/50 space-y-2">
                                <span className="text-xs text-muted-foreground">Target Tasks</span>
                                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                    {tasks.slice(0, 5).map(task => (
                                        <div key={task.id} className="flex items-center gap-2 text-sm py-1">
                                            <div className={cn(
                                                "w-1.5 h-1.5 rounded-full flex-shrink-0",
                                                task.priority === 'critical' ? 'bg-red-500' :
                                                task.priority === 'high' ? 'bg-orange-500' :
                                                task.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-300'
                                            )} />
                                            <span className="truncate">{task.title}</span>
                                        </div>
                                    ))}
                                    {tasks.length > 5 && (
                                        <span className="text-xs text-muted-foreground">+{tasks.length - 5} more</span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </CollapsibleContent>
            </Collapsible>
        </div>
    );
}