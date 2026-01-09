import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Bot, User, Sparkles, Loader2, RotateCcw, Copy } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';

export default function AIChatPage() {
  const [searchParams] = useSearchParams();
  const contextType = searchParams.get('type');
  const contextId = searchParams.get('id');

  const initialMessageParam = searchParams.get('message');

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm your 123Done AI assistant. I can help you plan projects, breakdown tasks, or answer any questions. How can I help you today?" }
  ]);
  const [systemPrompt, setSystemPrompt] = useState("You are a helpful AI assistant integrated into the 123Done GTD productivity platform. Help users with task management, project planning, and productivity questions.");
  const [hasProcessedInitialMessage, setHasProcessedInitialMessage] = useState(false);
  
  // Handle initial message param - only run once
  useEffect(() => {
    if (initialMessageParam && !hasProcessedInitialMessage) {
        setInput(initialMessageParam);
        setHasProcessedInitialMessage(true);
    }
  }, [initialMessageParam, hasProcessedInitialMessage]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [contextData, setContextData] = useState(null);
  const [isInitializingContext, setIsInitializingContext] = useState(false);
  const scrollRef = useRef(null);

  // Initialize context if present
  useEffect(() => {
    const fetchContext = async () => {
        if (!contextType || !contextId) return;
        
        setIsInitializingContext(true);
        try {
            // Use filter with ID for efficiency
            let data = null;
            if (contextType === 'Project') {
                const results = await base44.entities.Project.filter({ id: contextId });
                data = results[0];
            } else if (contextType === 'Task') {
                const results = await base44.entities.Task.filter({ id: contextId });
                data = results[0];
            } else if (contextType === 'Context') {
                const results = await base44.entities.Context.filter({ id: contextId });
                data = results[0];
            }

            if (data) {
                setContextData(data);
                const contextDescription = `
User is currently viewing the ${contextType}: "${data.name || data.title}".
Details: ${data.description || 'No description'}.
Status: ${data.status || 'N/A'}.
ID: ${data.id}.
`;
                // Store system context separately, don't mix with messages
                setSystemPrompt(`You are a helpful AI assistant integrated into the 123Done GTD platform. ${contextDescription} \nPlease provide insights, suggestions, or answer questions specifically relevant to this ${contextType}.`);
                setMessages([
                    { role: 'assistant', content: `I see you're working on the **${data.name || data.title}** ${contextType}. How can I help you with it?` }
                ]);
            }
        } catch (err) {
            console.error("Failed to fetch context", err);
            toast.error("Could not load context data");
        } finally {
            setIsInitializingContext(false);
        }
    };

    fetchContext();
  }, [contextType, contextId]);

  const messagesLength = messages.length;
  useEffect(() => {
    if (scrollRef.current && messagesLength > 0) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messagesLength]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Construct prompt from history for context awareness - only include user/assistant messages
      const conversationHistory = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n');
      
      const contextPrompt = contextData ? `\nContext Data (${contextType}): ${JSON.stringify(contextData)}\n` : '';
      const fullPrompt = `System Instructions: ${systemPrompt}\n\n${conversationHistory}\n${contextPrompt}\nUser: ${input}\nAssistant:`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: fullPrompt,
        add_context_from_internet: false // Only enable when truly needed for web search
      });

      const aiResponse = typeof response === 'string' ? response : response?.response || JSON.stringify(response);
      
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (error) {
      console.error(error);
      toast.error("Failed to get response from AI");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-60px)] -mx-6 -mt-6">
      {/* Minimal Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/50 bg-muted/20">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-violet-500 flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-foreground">AI Assistant</h1>
            {contextData && (
              <span className="text-[10px] text-muted-foreground">
                Context: {contextData.name || contextData.title}
              </span>
            )}
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-7 text-xs gap-1 text-muted-foreground"
          onClick={() => {
            setMessages([{ role: 'assistant', content: "Hello! How can I help you today?" }]);
            setSystemPrompt("You are a helpful AI assistant integrated into the 123Done GTD productivity platform. Help users with task management, project planning, and productivity questions.");
            setContextData(null);
          }}
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </Button>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          {isInitializingContext && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-violet-500" />
            </div>
          )}
          
          {!isInitializingContext && messages.map((msg, idx) => (
            (msg.role === 'user' || msg.role === 'assistant') && (
              <div
                key={idx}
                className={cn(
                  "flex gap-2.5",
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {msg.role !== 'user' && (
                  <div className="h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  </div>
                )}
                
                <div className={cn(
                  "group relative max-w-[80%] rounded-xl px-3 py-2 text-sm",
                  msg.role === 'user' 
                    ? 'bg-violet-600 text-white' 
                    : 'bg-muted/50 border border-border/50'
                )}>
                  <div className="prose prose-sm dark:prose-invert max-w-none break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  
                  {msg.role !== 'user' && (
                    <button
                      className="absolute -right-8 top-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded"
                      onClick={() => copyToClipboard(msg.content)}
                    >
                      <Copy className="h-3 w-3 text-muted-foreground" />
                    </button>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                  </div>
                )}
              </div>
            )
          ))}
          
          {isLoading && (
            <div className="flex gap-2.5">
              <div className="h-6 w-6 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center flex-shrink-0">
                <Bot className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              </div>
              <div className="bg-muted/50 border border-border/50 rounded-xl px-3 py-2 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input Area - Minimal */}
      <div className="border-t border-border/50 bg-background px-4 py-3">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="max-w-2xl mx-auto flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={contextData ? `Ask about "${contextData.name || contextData.title}"...` : "Ask anything..."}
            className="flex-1 h-9 text-sm border-border/50"
            autoFocus
          />
          <Button 
            type="submit" 
            size="sm"
            disabled={isLoading || !input.trim()} 
            className="h-9 w-9 p-0 bg-violet-600 hover:bg-violet-700"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">AI can make mistakes. Verify important information.</p>
      </div>
    </div>
  );
}