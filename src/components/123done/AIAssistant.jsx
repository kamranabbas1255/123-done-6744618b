import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, Brain, Zap, ListChecks, CheckCircle, X, LayoutTemplate, Layers, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

export default function AIAssistant({
  task,
  onComplete,
  onCancel,
  initialTab = 'optimize',
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'optimize');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Clear error and result when switching tabs
  useEffect(() => {
    setError(null);
    setResult(null);
  }, [activeTab]);

  const invokeAI = async (prompt, addContext = false) => {
    setIsProcessing(true);
    setError(null);
    setResult(null);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: addContext,
      });
      const responseText = typeof response === 'string' ? response : response?.response || JSON.stringify(response);
      setResult(responseText);
    } catch (err) {
      setError('AI operation failed. Please try again.');
      console.error('AI Error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeepResearch = () => {
    invokeAI(`Research this task comprehensively:
    Title: "${task.title}"
    Description: ${task.description || 'No description provided'}
    Provide:
    1. Key information and context needed
    2. Best practices and methodologies
    3. Common pitfalls to avoid
    4. Step-by-step approach suggestions
    5. Estimated time and resources needed
    Be thorough but concise.`, true);
  };

  const handleOptimize = () => {
    invokeAI(`Analyze and optimize this task for maximum efficiency:
    Title: "${task.title}"
    Description: ${task.description || 'No description provided'}
    Provide:
    1. Recommended priority level
    2. Optimal energy level needed
    3. Accurate time estimate
    4. Best time of day to tackle this
    5. Tools/Context needed
    6. Ways to simplify or automate`, false);
  };

  const handleBreakdown = async () => {
    setIsProcessing(true);
    setResult(null);
    setError(null);
    try {
        const response = await base44.functions.invoke('breakdownTaskAI', { taskId: task.id });
        if (response.data.error) throw new Error(response.data.error);
        setResult(response.data); 
    } catch (err) {
        console.error(err);
        setError('Failed to breakdown task');
    } finally {
        setIsProcessing(false);
    }
  };

  const handleOrganize = async () => {
     setIsProcessing(true);
     setError(null);
     try {
         const response = await base44.functions.invoke('processTaskAI', { taskId: task.id });
         if (response.data.error) throw new Error(response.data.error);
         setResult("Task organized successfully! Checked logic and applied appropriate contexts.");
     } catch (err) {
         setError('Organization failed');
     } finally {
         setIsProcessing(false);
     }
  };

  const handleCreateSubtasks = async () => {
      if (!result?.subtasks) return;
      setIsProcessing(true);
      try {
          const response = await base44.functions.invoke('confirmTaskBreakdown', { 
              parentTaskId: task.id, 
              subtasks: result.subtasks 
          });
          if (response.data.error) throw new Error(response.data.error);
          toast.success(`Created ${response.data.count} subtasks!`);
          onCancel();
      } catch (err) {
          console.error(err);
          setError('Failed to create subtasks');
      } finally {
          setIsProcessing(false);
      }
  };

  const handleAutoCreate = () => {
    invokeAI(`You are an AI agent that completes tasks autonomously. 
    Task: "${task.title}"
    Description: ${task.description || 'No description'}
    
    Your mission:
    1. Research everything necessary to complete this task.
    2. Create a comprehensive completion report or draft.
    3. Provide actionable deliverables.
    4. Document what was accomplished.
    
    Complete this task as thoroughly as possible.`, true);
  };

  const handleSaveAndClose = async () => {
    if (result) await onComplete(result);
    else onCancel();
  };

  const tabs = [
      { id: 'optimize', label: 'Optimize', icon: Sparkles, color: 'text-cyan-400' },
      { id: 'subtasks', label: 'Sub-Tasks', icon: Layers, color: 'text-purple-400' },
      { id: 'research', label: 'Research', icon: Brain, color: 'text-pink-400' },
      { id: 'organize', label: 'Organize', icon: LayoutTemplate, color: 'text-orange-400' },
      { id: 'complete', label: 'Complete', icon: Zap, color: 'text-yellow-400' }
  ];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#0F1117] border border-slate-800 rounded-2xl shadow-2xl max-w-3xl w-full flex flex-col overflow-hidden relative">
        
        {/* Header Gradient */}
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-500 p-6 pb-8 relative">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3 text-white">
                    <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                        <Brain className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold">AI Assistant</h2>
                        <p className="text-xs text-white/80 font-medium">Powered by advanced AI</p>
                    </div>
                </div>
                <button onClick={onCancel} className="text-white/70 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                </button>
            </div>
            
            {/* Task Title Input Lookalike */}
            <div className="bg-white/20 backdrop-blur-md rounded-lg p-3 border border-white/10 shadow-inner">
                <p className="text-white font-medium text-lg truncate">{task.title}</p>
            </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-6">
            <div className="flex gap-1 bg-slate-900/50 p-1 rounded-xl border border-slate-800/50 overflow-x-auto">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap",
                                isActive 
                                    ? "bg-[#1E212B] text-white shadow-sm border border-slate-700" 
                                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                            )}
                        >
                            <Icon className={cn("w-4 h-4", isActive ? tab.color : "text-slate-500")} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>
        </div>

        {/* Main Content Area */}
        <div className="p-6 flex-1 min-h-[400px] flex flex-col">
            <AnimatePresence mode="wait">
                <motion.div 
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="flex-1 flex flex-col"
                >
                    {!result ? (
                        <div className="border border-blue-500/30 bg-blue-500/5 rounded-xl p-6 flex-1 flex flex-col items-start text-left relative overflow-hidden group">
                            {/* Decoration */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

                            <div className="flex items-center gap-2 mb-4">
                                {activeTab === 'optimize' && <Sparkles className="w-5 h-5 text-cyan-400" />}
                                {activeTab === 'subtasks' && <Layers className="w-5 h-5 text-purple-400" />}
                                {activeTab === 'research' && <Brain className="w-5 h-5 text-pink-400" />}
                                {activeTab === 'organize' && <LayoutTemplate className="w-5 h-5 text-orange-400" />}
                                {activeTab === 'complete' && <Zap className="w-5 h-5 text-yellow-400" />}
                                <h3 className="text-lg font-semibold text-white">
                                    {activeTab === 'optimize' && "Task Optimization"}
                                    {activeTab === 'subtasks' && "Break Down Task"}
                                    {activeTab === 'research' && "Deep Research"}
                                    {activeTab === 'organize' && "Smart Organize"}
                                    {activeTab === 'complete' && "Auto-Complete"}
                                </h3>
                            </div>

                            <p className="text-slate-400 mb-8 max-w-xl text-sm leading-relaxed">
                                {activeTab === 'optimize' && "AI will analyze this task and suggest optimizations for priority, energy level, timing, and efficiency to help you complete it faster and easier."}
                                {activeTab === 'subtasks' && "Break this task down into smaller, manageable sub-tasks with time estimates and assignments."}
                                {activeTab === 'research' && "Gather comprehensive context, best practices, and resources needed to execute this task effectively."}
                                {activeTab === 'organize' && "Automatically categorize, tag, and assign this task to the right project and context."}
                                {activeTab === 'complete' && "Let the AI agent attempt to autonomously complete this task or draft the deliverables for you."}
                            </p>

                            <Button 
                                onClick={() => {
                                    if (activeTab === 'optimize') handleOptimize();
                                    if (activeTab === 'subtasks') handleBreakdown();
                                    if (activeTab === 'research') handleDeepResearch();
                                    if (activeTab === 'organize') handleOrganize();
                                    if (activeTab === 'complete') handleAutoCreate();
                                }} 
                                disabled={isProcessing}
                                className={cn(
                                    "w-full h-12 text-base font-semibold shadow-lg transition-all",
                                    isProcessing ? "opacity-80" : "hover:scale-[1.01] hover:shadow-xl",
                                    activeTab === 'optimize' && "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white border-0",
                                    activeTab === 'subtasks' && "bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white border-0",
                                    activeTab === 'research' && "bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white border-0",
                                    activeTab === 'organize' && "bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white border-0",
                                    activeTab === 'complete' && "bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-white border-0"
                                )}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        {activeTab === 'optimize' && <Sparkles className="w-5 h-5 mr-2" />}
                                        {activeTab === 'subtasks' && <Layers className="w-5 h-5 mr-2" />}
                                        {activeTab === 'research' && <Brain className="w-5 h-5 mr-2" />}
                                        {activeTab === 'organize' && <LayoutTemplate className="w-5 h-5 mr-2" />}
                                        {activeTab === 'complete' && <Zap className="w-5 h-5 mr-2" />}
                                        
                                        {activeTab === 'optimize' && "Optimize Task"}
                                        {activeTab === 'subtasks' && "Generate Sub-Tasks"}
                                        {activeTab === 'research' && "Start Research"}
                                        {activeTab === 'organize' && "Organize Now"}
                                        {activeTab === 'complete' && "Run Auto-Agent"}
                                    </>
                                )}
                            </Button>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col">
                            <ScrollArea className="flex-1 bg-[#1E212B] rounded-xl border border-slate-800 p-4 mb-4">
                                {result.subtasks ? (
                                     <div className="space-y-3">
                                         <div className="flex justify-between items-center mb-4">
                                            <h3 className="font-semibold text-white">Proposed Subtasks</h3>
                                            <span className="text-xs text-slate-400">{result.subtasks.length} items</span>
                                         </div>
                                         {result.subtasks.map((sub, idx) => (
                                             <div key={idx} className="flex flex-col p-3 border border-slate-700 rounded-lg bg-slate-800/50">
                                                 <div className="flex justify-between font-medium text-slate-200 text-sm">
                                                     <span>{idx + 1}. {sub.title}</span>
                                                     <span className="text-slate-500 text-xs">{sub.time_estimate}m</span>
                                                 </div>
                                                 <p className="text-slate-400 text-xs mt-1">{sub.description}</p>
                                             </div>
                                         ))}
                                     </div>
                                 ) : (
                                     <div className="prose prose-invert prose-sm max-w-none">
                                        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-300">
                                            {typeof result === 'string' ? result : JSON.stringify(result, null, 2)}
                                        </pre>
                                     </div>
                                 )}
                            </ScrollArea>
                            
                            <div className="flex justify-end gap-3">
                                <Button variant="ghost" onClick={() => setResult(null)} className="text-slate-400 hover:text-white hover:bg-slate-800">
                                    Back
                                </Button>
                                {result.subtasks ? (
                                    <Button onClick={handleCreateSubtasks} className="bg-purple-600 hover:bg-purple-700 text-white">
                                        Create Subtasks
                                    </Button>
                                ) : (
                                    <Button onClick={handleSaveAndClose} className="bg-blue-600 hover:bg-blue-700 text-white">
                                        Save Results
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end">
            <Button variant="ghost" onClick={onCancel} className="text-slate-400 hover:text-white hover:bg-slate-800">
                Cancel
            </Button>
        </div>
      </div>
    </div>
  );
}