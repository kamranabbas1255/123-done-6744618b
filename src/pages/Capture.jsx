import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import VoiceRecorder from '@/components/123done/VoiceRecorder';
import { base44 } from '@/api/base44Client';
import { Paperclip, Lightbulb, Loader2, X, Plus, Keyboard } from 'lucide-react';
import { toast } from 'sonner';
import { useTaskMutations, queryKeys } from '@/components/lib/queries';
import { useQueryClient } from '@tanstack/react-query';

export default function CapturePage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [fileUrl, setFileUrl] = useState(null);
  const [fileName, setFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);
  
  const { createTask: createTaskMutation } = useTaskMutations();
  
  const handleCapture = async () => {
      if (title.trim()) {
        try {
          const newTask = await createTaskMutation.mutateAsync({
            title: title.trim(),
            description: '',
            status: 'inbox',
            source: 'ui',
            file_url: fileUrl
          });
          
          // Reset form
          setTitle('');
          setFileUrl(null);
          setFileName('');
          toast.success('Task captured! View it in Inbox');
          
          // Background AI processing with feedback
          toast.promise(
            base44.functions.invoke('processTaskAI', { taskId: newTask.id }),
            {
              loading: 'AI organizing...',
              success: 'AI organized your task!',
              error: 'AI processing skipped'
            }
          );
        } catch (error) {
          toast.error('Failed to capture task');
        }
      }
  };

  const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          handleCapture();
      }
  };

  return (
    <div className="max-w-2xl mx-auto pt-4">
      <div className="space-y-6">
        {/* Header - OmniFocus Quick Entry style */}
        <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-orange-500 flex items-center justify-center">
                <Plus className="h-4 w-4 text-white" />
            </div>
            <div>
                <h1 className="text-lg font-semibold text-foreground">Quick Capture</h1>
                <p className="text-xs text-muted-foreground">Get it out of your head</p>
            </div>
        </div>

        {/* Main Capture Card - Cleaner OmniFocus style */}
        <div className="bg-card border border-border/50 rounded-lg overflow-hidden">
            <form onSubmit={(e) => { e.preventDefault(); handleCapture(); }}>
                {/* Main Input */}
                <div className="p-4 border-b border-border/50">
                    <Textarea
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="What's on your mind?"
                        className="min-h-[100px] text-base p-0 resize-none border-0 shadow-none focus-visible:ring-0 bg-transparent placeholder:text-muted-foreground/50"
                        autoFocus
                    />
                </div>

                {/* Actions Bar */}
                <div className="flex items-center gap-2 p-3 bg-muted/30">
                    {/* Hidden file input */}
                    <input 
                        type="file" 
                        ref={fileInputRef}
                        className="hidden"
                        disabled={isUploading}
                        onChange={async (e) => {
                            if(e.target.files?.length) {
                                const file = e.target.files[0];
                                setIsUploading(true);
                                try {
                                    const { file_url } = await base44.integrations.Core.UploadFile({ file });
                                    setFileUrl(file_url);
                                    setFileName(file.name);
                                    toast.success(`Attached ${file.name}`);
                                } catch (err) {
                                    console.error(err);
                                    toast.error("Upload failed");
                                } finally {
                                    setIsUploading(false);
                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                }
                            }
                        }}
                    />

                    {fileUrl ? (
                        <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-1 rounded text-xs">
                            <Paperclip className="w-3 h-3" />
                            <span className="truncate max-w-[100px]">{fileName}</span>
                            <button type="button" onClick={() => { setFileUrl(null); setFileName(''); }} className="ml-1 hover:text-red-600">
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ) : (
                        <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm"
                            className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground" 
                            disabled={isUploading}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
                            Attach
                        </Button>
                    )}

                    <VoiceRecorder 
                        onTranscription={(text) => setTitle(prev => prev + (prev ? ' ' : '') + text)} 
                        variant="ghost"
                        className="h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                        showLabel={true}
                    />

                    <div className="flex-1" />

                    <div className="flex items-center gap-1 text-xs text-muted-foreground mr-2">
                        <Keyboard className="w-3.5 h-3.5" />
                        <span>⌘↵</span>
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        disabled={createTaskMutation.isPending || !title.trim() || isUploading}
                        className="h-8 px-4 gap-1.5 bg-violet-600 hover:bg-violet-700"
                    >
                        {createTaskMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Plus className="w-3.5 h-3.5" />
                        )}
                        Save to Inbox
                    </Button>
                </div>
            </form>
        </div>

        {/* Tip - Minimal */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>Tip: Don't organize while capturing. Just get it out of your head.</span>
        </div>

      </div>
    </div>
  );
  }