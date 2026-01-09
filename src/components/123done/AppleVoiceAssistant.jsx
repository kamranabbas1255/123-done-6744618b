import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, VolumeX, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { FEATURES } from '@/components/lib/constants';

const PAGE_MAPPING = {
    'capture': 'Capture',
    'quick capture': 'Capture',
    'inbox': 'Inbox',
    'tasks': 'Tasks',
    'sprint': 'Sprint',
    'focus': 'Sprint',
    'review': 'Review',
    'settings': 'Settings',
    'search': 'Search',
    'calendar': 'Calendar',
};

// Text-to-speech with better voice selection
const speak = (text, onEnd) => {
    if (!('speechSynthesis' in window)) {
        onEnd?.();
        return;
    }
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => 
        v.name.includes('Samantha') || 
        v.name.includes('Google') || 
        v.name.includes('Natural') ||
        v.name.includes('Premium') ||
        (v.lang.startsWith('en') && v.localService)
    ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
    
    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    
    window.speechSynthesis.speak(utterance);
};

// ChatGPT-style Glowing Orb
const GlowingOrb = ({ isActive, isProcessing, isSpeaking }) => {
    return (
        <div className="relative w-40 h-40 flex items-center justify-center">
            {/* Outer glow rings */}
            <motion.div
                className="absolute w-48 h-48 rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.05) 50%, transparent 70%)',
                }}
                animate={(isActive || isSpeaking || isProcessing) ? { 
                    scale: [1, 1.15, 1], 
                    opacity: [0.5, 0.8, 0.5] 
                } : { scale: 1, opacity: 0.3 }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            
            {/* Secondary glow */}
            <motion.div
                className="absolute w-44 h-44 rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(6, 182, 212, 0.2) 0%, transparent 60%)',
                }}
                animate={(isActive || isSpeaking) ? { 
                    scale: [1, 1.1, 1], 
                    rotate: [0, 180, 360],
                    opacity: [0.4, 0.7, 0.4] 
                } : { scale: 1, opacity: 0.2 }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Main orb container */}
            <motion.div
                className="relative w-32 h-32 rounded-full overflow-hidden shadow-2xl"
                animate={(isActive || isSpeaking) ? { scale: [1, 1.03, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                style={{
                    boxShadow: isActive || isSpeaking || isProcessing
                        ? '0 0 60px rgba(59, 130, 246, 0.5), 0 0 100px rgba(6, 182, 212, 0.3), inset 0 0 30px rgba(255,255,255,0.1)'
                        : '0 0 40px rgba(59, 130, 246, 0.3), 0 0 60px rgba(6, 182, 212, 0.2)',
                }}
            >
                {/* Animated gradient background */}
                <motion.div
                    className="absolute inset-0"
                    style={{
                        background: isSpeaking
                            ? 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 25%, #14b8a6 50%, #10b981 75%, #0ea5e9 100%)'
                            : isProcessing
                            ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 25%, #a855f7 50%, #ec4899 75%, #6366f1 100%)'
                            : 'linear-gradient(135deg, #1e3a5f 0%, #1e40af 25%, #3b82f6 50%, #0ea5e9 75%, #06b6d4 100%)',
                    }}
                    animate={{ 
                        backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'],
                    }}
                    transition={{ 
                        duration: isProcessing ? 1.5 : 4, 
                        repeat: Infinity, 
                        ease: "easeInOut" 
                    }}
                />

                {/* Swirling overlay effect */}
                <motion.div
                    className="absolute inset-0 opacity-60"
                    style={{
                        background: 'conic-gradient(from 0deg, transparent 0%, rgba(255,255,255,0.3) 25%, transparent 50%, rgba(6,182,212,0.4) 75%, transparent 100%)',
                    }}
                    animate={{ rotate: [0, 360] }}
                    transition={{ 
                        duration: isSpeaking ? 2 : isProcessing ? 1 : 6, 
                        repeat: Infinity, 
                        ease: "linear" 
                    }}
                />

                {/* Inner highlight */}
                <div 
                    className="absolute inset-0"
                    style={{
                        background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.4) 0%, transparent 50%)',
                    }}
                />

                {/* Depth shadow */}
                <div 
                    className="absolute inset-0"
                    style={{
                        background: 'radial-gradient(circle at 70% 70%, rgba(0,0,0,0.3) 0%, transparent 50%)',
                    }}
                />
            </motion.div>

            {/* Floating particles when active */}
            {(isActive || isSpeaking) && (
                <>
                    {[...Array(6)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400/60"
                            initial={{ 
                                x: 0, 
                                y: 0, 
                                opacity: 0 
                            }}
                            animate={{ 
                                x: [0, (Math.random() - 0.5) * 100],
                                y: [0, (Math.random() - 0.5) * 100],
                                opacity: [0, 0.8, 0],
                                scale: [0, 1, 0]
                            }}
                            transition={{ 
                                duration: 2 + Math.random(), 
                                repeat: Infinity, 
                                delay: i * 0.3,
                                ease: "easeOut"
                            }}
                        />
                    ))}
                </>
            )}
        </div>
    );
};

// Floating mic button
const VoiceButton = ({ onClick, isListening, disabled }) => (
    <motion.button
        onClick={onClick}
        disabled={disabled}
        className={cn(
            "fixed bottom-20 md:bottom-6 right-6 z-[60]",
            "w-14 h-14 rounded-full",
            "flex items-center justify-center",
            "backdrop-blur-xl shadow-lg",
            "border border-white/20 dark:border-white/10",
            "transition-colors duration-300",
            disabled && "opacity-50 cursor-not-allowed",
            isListening 
                ? "bg-gradient-to-br from-blue-500/90 via-cyan-500/90 to-teal-500/90" 
                : "bg-white/80 dark:bg-slate-800/80 hover:bg-white/90 dark:hover:bg-slate-700/90"
        )}
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={!disabled ? { scale: 0.95 } : {}}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
        {!isListening && !disabled && (
            <motion.div
                className="absolute inset-0 rounded-full border border-slate-300/50 dark:border-slate-600/50"
                animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
        )}
        <Mic className={cn("w-6 h-6 transition-colors duration-300", isListening ? "text-white" : "text-slate-600 dark:text-slate-300")} />
    </motion.button>
);

export default function AppleVoiceAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [aiResponse, setAiResponse] = useState('');
    const [status, setStatus] = useState('idle');
    const [isSupported, setIsSupported] = useState(true);
    
    const navigate = useNavigate();
    const recognitionRef = useRef(null);
    const isProcessingRef = useRef(false);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.abort();
                recognitionRef.current = null;
            }
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        };
    }, []);

    // Load voices on mount
    useEffect(() => {
        if (typeof window === 'undefined') return;
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setIsSupported(false);
        }
        
        // Preload voices
        if ('speechSynthesis' in window) {
            window.speechSynthesis.getVoices();
            window.speechSynthesis.onvoiceschanged = () => {
                window.speechSynthesis.getVoices();
            };
        }
    }, []);

    // Speak AI response
    const speakResponse = useCallback((text) => {
        if (isMuted) return;
        
        setIsSpeaking(true);
        speak(text, () => {
            setIsSpeaking(false);
        });
    }, [isMuted]);

    // Process voice commands
    const processVoiceCommand = useCallback(async (text) => {
        const lowerText = text.toLowerCase().trim();
        
        // Navigation commands
        const navPhrases = ['go to', 'open', 'show me', 'navigate to', 'take me to'];
        for (const phrase of navPhrases) {
            if (lowerText.includes(phrase)) {
                const target = lowerText.split(phrase)[1]?.trim();
                if (target) {
                    for (const [key, page] of Object.entries(PAGE_MAPPING)) {
                        if (target.includes(key)) {
                            navigate(createPageUrl(page));
                            const msg = `Opening ${page}`;
                            speakResponse(msg);
                            return { success: true, message: msg };
                        }
                    }
                }
            }
        }

        // Task creation
        const taskPhrases = ['add task', 'create task', 'new task', 'remind me to', 'remind me'];
        for (const phrase of taskPhrases) {
            if (lowerText.includes(phrase)) {
                const taskTitle = text.split(new RegExp(phrase, 'i'))[1]?.trim();
                if (taskTitle && taskTitle.length > 1) {
                    await base44.entities.Task.create({ 
                        title: taskTitle, 
                        status: 'inbox', 
                        source: 'voice' 
                    });
                    const msg = `Got it! I've added "${taskTitle}" to your inbox.`;
                    speakResponse(msg);
                    return { success: true, message: 'Captured in Inbox' };
                }
            }
        }

        // Complete task
        const completePhrases = ['complete', 'mark done', 'finish task', 'done with'];
        for (const phrase of completePhrases) {
            if (lowerText.includes(phrase)) {
                const taskName = lowerText.split(phrase)[1]?.trim();
                if (taskName) {
                    const user = await base44.auth.me();
                    const tasks = await base44.entities.Task.filter({ created_by: user.email });
                    const match = tasks.find(t => 
                        !t.deleted_at && t.status !== 'done' && 
                        t.title.toLowerCase().includes(taskName)
                    );
                    if (match) {
                        await base44.entities.Task.update(match.id, { status: 'done' });
                        const msg = `Done! I've marked "${match.title}" as complete.`;
                        speakResponse(msg);
                        return { success: true, message: `Completed: ${match.title}` };
                    }
                }
            }
        }

        // List tasks / What's next
        if (lowerText.includes("what's next") || lowerText.includes('my tasks') || lowerText.includes('what do i have')) {
            const user = await base44.auth.me();
            const tasks = await base44.entities.Task.filter({ created_by: user.email, status: 'next_action' });
            const activeTasks = tasks.filter(t => !t.deleted_at).slice(0, 3);
            
            if (activeTasks.length === 0) {
                const msg = "You have no next actions right now. Great job staying on top of things!";
                speakResponse(msg);
                return { success: true, message: msg, isConversation: true };
            }
            
            const taskList = activeTasks.map(t => t.title).join(', ');
            const msg = `You have ${activeTasks.length} next action${activeTasks.length > 1 ? 's' : ''}. ${taskList}.`;
            speakResponse(msg);
            return { success: true, message: msg, isConversation: true };
        }

        // Inbox count
        if (lowerText.includes('inbox') && (lowerText.includes('how many') || lowerText.includes('count'))) {
            const user = await base44.auth.me();
            const tasks = await base44.entities.Task.filter({ created_by: user.email, status: 'inbox' });
            const inboxCount = tasks.filter(t => !t.deleted_at).length;
            
            const msg = inboxCount === 0 
                ? "Your inbox is empty! Inbox zero achieved!" 
                : `You have ${inboxCount} item${inboxCount > 1 ? 's' : ''} in your inbox.`;
            speakResponse(msg);
            return { success: true, message: msg, isConversation: true };
        }

        // AI conversational response for anything else
        try {
            const user = await base44.auth.me();
            const tasks = await base44.entities.Task.filter({ created_by: user.email });
            const activeTasks = tasks.filter(t => !t.deleted_at);
            const inboxCount = activeTasks.filter(t => t.status === 'inbox').length;
            const nextActions = activeTasks.filter(t => t.status === 'next_action').length;
            
            const response = await base44.integrations.Core.InvokeLLM({
                prompt: `You are a helpful, friendly voice assistant for a GTD task management app called 123Done.

User context:
- Inbox items: ${inboxCount}
- Next actions: ${nextActions}
- Total active tasks: ${activeTasks.length}

The user said: "${text}"

Respond naturally and conversationally. Keep your response SHORT (2-3 sentences max) since it will be spoken aloud.

Available commands you can suggest:
- "Add task [task name]" - to create a task
- "Open [page name]" - to navigate (inbox, tasks, calendar, sprint, settings, search, review)
- "Complete [task name]" - to mark a task done
- "What's next" - to hear next actions

If they're asking a question, answer it helpfully. If they seem to want to do something, guide them on the right command. Be warm and helpful, not robotic.`,
            });
            
            const aiMsg = typeof response === 'string' ? response : response?.response || "I'm here to help with your tasks!";
            setAiResponse(aiMsg);
            speakResponse(aiMsg);
            return { success: true, message: aiMsg, isConversation: true };
        } catch (err) {
            console.error('AI response error:', err);
            const fallback = "I'm here to help! Try saying 'Add task' followed by your task, or 'Open inbox'.";
            speakResponse(fallback);
            return { success: true, message: fallback, isConversation: true };
        }
    }, [navigate, speakResponse]);

    // Define stopListening first as it has no dependencies
    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.abort();
            } catch (e) {
                // Ignore
            }
            recognitionRef.current = null;
        }
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        setIsListening(false);
        setIsProcessing(false);
        setIsSpeaking(false);
        setStatus('idle');
        isProcessingRef.current = false;
    }, []);

    // Handle final transcript - defined with useCallback to avoid stale closures
    const handleFinalTranscript = useCallback(async (text) => {
        // Prevent duplicate processing
        if (isProcessingRef.current) return;
        isProcessingRef.current = true;
        
        setIsProcessing(true);
        setStatus('processing');
        setIsListening(false);
        
        // Stop recognition immediately
        if (recognitionRef.current) {
            try {
                recognitionRef.current.abort();
            } catch (e) {
                // Ignore abort errors
            }
            recognitionRef.current = null;
        }
        
        try {
            const result = await processVoiceCommand(text);
            
            setStatus('success');
            setIsProcessing(false);
            
            if (!result.isConversation) {
                toast.success(result.message);
            }
            
            // Auto close after response - use a ref check for speaking state
            const closeDelay = result.isConversation ? 5000 : 2000;
            setTimeout(() => {
                // Check if still speaking via speechSynthesis API directly
                const stillSpeaking = 'speechSynthesis' in window && window.speechSynthesis.speaking;
                if (!stillSpeaking) {
                    setIsOpen(false);
                    setStatus('idle');
                    setTranscript('');
                    setAiResponse('');
                    isProcessingRef.current = false;
                } else {
                    // If still speaking, try again in 1 second
                    setTimeout(() => {
                        setIsOpen(false);
                        setStatus('idle');
                        setTranscript('');
                        setAiResponse('');
                        isProcessingRef.current = false;
                    }, 2000);
                }
            }, closeDelay);
        } catch (error) {
            console.error('Error processing voice command:', error);
            setStatus('idle');
            setIsProcessing(false);
            isProcessingRef.current = false;
            toast.error("Failed to process command");
        }
    }, [processVoiceCommand]);

    const startListening = useCallback(() => {
        if (!isSupported) {
            toast.error("Voice recognition not supported in this browser");
            return;
        }

        // Prevent starting if already processing
        if (isProcessingRef.current) {
            return;
        }

        // Stop any ongoing speech
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        setIsSpeaking(false);
        setAiResponse('');

        // Clean up any existing recognition instance
        if (recognitionRef.current) {
            try {
                recognitionRef.current.abort();
            } catch (e) {
                // Ignore
            }
            recognitionRef.current = null;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = navigator.language || 'en-US';
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            setIsListening(true);
            setStatus('listening');
            setTranscript('');
            isProcessingRef.current = false;
        };

        recognition.onresult = (event) => {
            // Skip if already processing
            if (isProcessingRef.current) return;
            
            let interimTranscript = '';
            let finalTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const t = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += t;
                } else {
                    interimTranscript += t;
                }
            }
            
            setTranscript(finalTranscript || interimTranscript);
            
            if (finalTranscript && !isProcessingRef.current) {
                handleFinalTranscript(finalTranscript);
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            
            // Don't show error for intentional abort
            if (event.error === 'aborted') {
                return;
            }
            
            if (event.error === 'not-allowed') {
                toast.error("Microphone access denied. Please allow microphone access.");
            } else if (event.error === 'no-speech') {
                toast.info("No speech detected. Please try again.");
            } else if (event.error === 'network') {
                toast.error("Network error. Please check your connection.");
            } else {
                toast.error("Voice recognition failed. Please try again.");
            }
            stopListening();
        };

        recognition.onend = () => {
            // Only reset listening state if not processing
            if (!isProcessingRef.current) {
                setIsListening(false);
            }
        };

        recognitionRef.current = recognition;
        
        try {
            recognition.start();
            setIsOpen(true);
        } catch (error) {
            console.error('Failed to start recognition:', error);
            toast.error("Failed to start voice recognition");
            stopListening();
        }
    }, [isSupported, handleFinalTranscript, stopListening]);

    const handleClose = useCallback(() => {
        stopListening();
        setIsOpen(false);
        setTranscript('');
        setAiResponse('');
    }, [stopListening]);

    const handleButtonClick = useCallback(() => {
        if (isOpen || isListening) {
            handleClose();
        } else {
            startListening();
        }
    }, [isOpen, isListening, handleClose, startListening]);

    const toggleMute = () => {
        if (!isMuted && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
        }
        setIsMuted(!isMuted);
    };

    // Get user's first name for personalized greeting
    const [userName, setUserName] = useState('');
    useEffect(() => {
        base44.auth.me().then(user => {
            if (user?.full_name) {
                setUserName(user.full_name.split(' ')[0]);
            }
        }).catch(() => {});
    }, []);

    if (!isSupported || !FEATURES.VOICE_ENABLED) return null;

    return (
        <>
            {!isOpen && (
                <VoiceButton 
                    onClick={handleButtonClick} 
                    isListening={isListening}
                    disabled={false}
                />
            )}

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        className="fixed bottom-24 md:bottom-24 right-4 md:right-6 z-[60] w-[calc(100%-2rem)] md:w-96"
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    >
                        <div className="bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-700/50 overflow-hidden">
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
                                <span className="text-sm font-medium text-white">Voice Assistant</span>
                                <button
                                    onClick={handleClose}
                                    className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Main content */}
                            <div className="p-6 flex flex-col items-center">
                                {/* Compact Orb */}
                                <div className="scale-75 -my-4">
                                    <GlowingOrb 
                                        isActive={isListening} 
                                        isProcessing={isProcessing} 
                                        isSpeaking={isSpeaking} 
                                    />
                                </div>

                                {/* Status text */}
                                <div className="mt-2 text-center">
                                    {!transcript && !aiResponse && (
                                        <p className="text-sm font-medium text-white">
                                            {status === 'listening' && `Listening${userName ? `, ${userName}` : ''}...`}
                                            {status === 'processing' && 'Thinking...'}
                                            {status === 'idle' && 'Tap mic to speak'}
                                        </p>
                                    )}
                                    
                                    {transcript && (
                                        <p className="text-sm font-medium text-white">
                                            "{transcript}"
                                        </p>
                                    )}

                                    {aiResponse && (
                                        <p className="mt-2 text-xs text-slate-300 leading-relaxed max-h-24 overflow-y-auto">
                                            {aiResponse}
                                        </p>
                                    )}
                                </div>

                                {/* Hint */}
                                {!transcript && status === 'listening' && (
                                    <p className="mt-3 text-[10px] text-slate-500 text-center">
                                        Try: "Add task..." or "What's next?"
                                    </p>
                                )}
                            </div>

                            {/* Bottom controls */}
                            <div className="px-4 py-3 border-t border-slate-700/50 flex justify-center gap-3">
                                <motion.button
                                    onClick={toggleMute}
                                    className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
                                        isMuted 
                                            ? "bg-red-500/20 text-red-400" 
                                            : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                                    )}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                </motion.button>
                                <motion.button
                                    onClick={isListening ? stopListening : startListening}
                                    disabled={isProcessing}
                                    className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
                                        isListening 
                                            ? "bg-cyan-500 text-white" 
                                            : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                                    )}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <Mic className="w-5 h-5" />
                                </motion.button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}