import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

// ============================================
// VAPI.AI CONFIGURATION
// ============================================
const VAPI_PUBLIC_KEY = "f9b13b33-164b-42a0-beee-67bf7e898eab";
const VAPI_ASSISTANT_ID = "a4a33882-50d7-4c60-89a0-d5e7e2881236";
// ============================================

// Page mapping for navigation
const PAGE_MAPPING = {
    'capture': 'Capture',
    'quick capture': 'Capture',
    'inbox': 'Inbox',
    'tasks': 'Tasks',
    'projects': 'Projects',
    'sprint': 'Sprint',
    'focus': 'Sprint',
    'focus sprint': 'Sprint',
    'review': 'Review',
    'weekly review': 'Review',
    'settings': 'Settings',
    'search': 'Search',
    'calendar': 'Calendar',
    'ai chat': 'AIChat',
};

// Global state to persist Vapi across navigations
if (!window.__VAPI_GLOBAL_STATE__) {
    window.__VAPI_GLOBAL_STATE__ = {
        instance: null,
        isLoaded: false,
        isInitializing: false,
        scriptLoaded: false,
        navigationHandler: null,
        commandHandler: null
    };
}

export default function VoiceControl() {
    const [isLoaded, setIsLoaded] = useState(window.__VAPI_GLOBAL_STATE__.isLoaded);
    const [isLoading, setIsLoading] = useState(false);
    const vapiInstanceRef = useRef(window.__VAPI_GLOBAL_STATE__.instance);
    const navigate = useNavigate();

    // Process voice commands from transcript
    const processVoiceCommand = async (transcript) => {
        const text = transcript.toLowerCase().trim();
        console.log("Processing voice command:", text);

        // Navigation commands
        const navPhrases = ['go to', 'open', 'show me', 'navigate to', 'take me to'];
        for (const phrase of navPhrases) {
            if (text.includes(phrase)) {
                const target = text.split(phrase)[1]?.trim();
                if (target) {
                    for (const [key, page] of Object.entries(PAGE_MAPPING)) {
                        if (target.includes(key)) {
                            navigate(createPageUrl(page));
                            toast.success(`Opening ${page}`);
                            return { action: 'navigate', page };
                        }
                    }
                }
            }
        }

        // Direct page mentions
        for (const [key, page] of Object.entries(PAGE_MAPPING)) {
            if (text === key || text === `the ${key}`) {
                navigate(createPageUrl(page));
                toast.success(`Opening ${page}`);
                return { action: 'navigate', page };
            }
        }

        // Task creation commands
        const taskPhrases = ['add task', 'create task', 'new task', 'remind me to', 'remind me'];
        for (const phrase of taskPhrases) {
            if (text.includes(phrase)) {
                const taskTitle = text.split(phrase)[1]?.trim();
                if (taskTitle && taskTitle.length > 1) {
                    await base44.entities.Task.create({ 
                        title: taskTitle, 
                        status: 'inbox', 
                        source: 'voice' 
                    });
                    toast.success(`Added task: "${taskTitle}"`);
                    return { action: 'create_task', title: taskTitle };
                }
            }
        }

        // Complete task commands
        const completePhrases = ['complete', 'mark done', 'finish task', 'done with'];
        for (const phrase of completePhrases) {
            if (text.includes(phrase)) {
                const taskName = text.split(phrase)[1]?.trim();
                if (taskName) {
                    const user = await base44.auth.me();
                    const tasks = await base44.entities.Task.filter({ created_by: user.email });
                    const match = tasks.find(t => 
                        !t.deleted_at && 
                        t.status !== 'done' && 
                        t.title.toLowerCase().includes(taskName)
                    );
                    if (match) {
                        await base44.entities.Task.update(match.id, { status: 'done' });
                        toast.success(`Completed: "${match.title}"`);
                        return { action: 'complete_task', title: match.title };
                    } else {
                        toast.error(`Task "${taskName}" not found`);
                        return { action: 'error', message: 'Task not found' };
                    }
                }
            }
        }

        // Stats/review commands - navigate to review
        if (text.includes('stats') || text.includes('how am i doing') || text.includes('productivity') || text.includes('weekly review')) {
            navigate(createPageUrl('Review'));
            toast.success('Opening Review');
            return { action: 'navigate', page: 'Review' };
        }

        // Only create tasks when explicitly commanded - don't auto-create from conversation
        return null;
    };

    useEffect(() => {
        // Don't load if keys are not configured
        if (VAPI_PUBLIC_KEY === "YOUR_PUBLIC_API_KEY" || VAPI_ASSISTANT_ID === "YOUR_ASSISTANT_ID") {
            console.warn("Vapi.ai not configured. Please add your Public API Key and Assistant ID.");
            return;
        }

        // If already initialized globally, just sync local state
        if (window.__VAPI_GLOBAL_STATE__.isLoaded && window.__VAPI_GLOBAL_STATE__.instance) {
            vapiInstanceRef.current = window.__VAPI_GLOBAL_STATE__.instance;
            setIsLoaded(true);
            return;
        }

        // If currently initializing, wait
        if (window.__VAPI_GLOBAL_STATE__.isInitializing) {
            return;
        }

        // Check if script is already loaded
        if (window.vapiSDK || window.__VAPI_GLOBAL_STATE__.scriptLoaded) {
            initializeVapi();
            return;
        }

        setIsLoading(true);
        window.__VAPI_GLOBAL_STATE__.isInitializing = true;

        // Dynamically load Vapi script
        const script = document.createElement('script');
        script.src = "https://cdn.jsdelivr.net/gh/VapiAI/html-script-tag@latest/dist/assets/index.js";
        script.defer = true;
        script.async = true;

        script.onload = () => {
            window.__VAPI_GLOBAL_STATE__.scriptLoaded = true;
            initializeVapi();
        };

        script.onerror = () => {
            console.error("Failed to load Vapi SDK");
            toast.error("Voice assistant failed to load");
            setIsLoading(false);
            window.__VAPI_GLOBAL_STATE__.isInitializing = false;
        };

        document.body.appendChild(script);

        // No cleanup - we want Vapi to persist across navigations
    }, []);

    const initializeVapi = () => {
        // Already initialized globally
        if (window.__VAPI_GLOBAL_STATE__.instance) {
            vapiInstanceRef.current = window.__VAPI_GLOBAL_STATE__.instance;
            setIsLoaded(true);
            setIsLoading(false);
            window.__VAPI_GLOBAL_STATE__.isInitializing = false;
            return;
        }

        try {
            const instance = window.vapiSDK.run({
                apiKey: VAPI_PUBLIC_KEY,
                assistant: VAPI_ASSISTANT_ID,
                config: {
                    position: "bottom-right",
                    offset: "20px",
                    width: "50px",
                    height: "50px",
                    idle: {
                        color: "#8b5cf6",
                        type: "round",
                        icon: "https://unpkg.com/lucide-static@latest/icons/mic.svg"
                    },
                    loading: {
                        color: "#a78bfa",
                        type: "round",
                        icon: "https://unpkg.com/lucide-static@latest/icons/loader.svg"
                    },
                    active: {
                        color: "#ef4444",
                        type: "round",
                        icon: "https://unpkg.com/lucide-static@latest/icons/mic.svg"
                    }
                }
            });

            // Store globally to persist across navigations
            window.__VAPI_GLOBAL_STATE__.instance = instance;
            window.__VAPI_GLOBAL_STATE__.isLoaded = true;
            vapiInstanceRef.current = instance;

            // Listen for Vapi events
            if (instance) {
                instance.on?.('message', (message) => {
                    console.log('Vapi message:', message);
                    // Process function calls or transcripts from Vapi
                    if (message.type === 'transcript' && message.transcript) {
                        processVoiceCommand(message.transcript);
                    }
                    if (message.type === 'function-call') {
                        handleVapiFunctionCall(message);
                    }
                });

                instance.on?.('call-end', () => {
                    console.log('Vapi call ended');
                });
            }

            setIsLoaded(true);
            setIsLoading(false);
            window.__VAPI_GLOBAL_STATE__.isInitializing = false;
            console.log("Vapi.ai initialized successfully");

        } catch (error) {
            console.error("Failed to initialize Vapi:", error);
            toast.error("Voice assistant initialization failed");
            setIsLoading(false);
            window.__VAPI_GLOBAL_STATE__.isInitializing = false;
        }
    };

    // Handle function calls from Vapi
    const handleVapiFunctionCall = async (message) => {
        const { functionCall } = message;
        if (!functionCall) return;

        const { name, parameters } = functionCall;
        console.log('Function call:', name, parameters);

        switch (name) {
            case 'navigate':
                if (parameters?.page) {
                    const pageName = PAGE_MAPPING[parameters.page.toLowerCase()] || parameters.page;
                    navigate(createPageUrl(pageName));
                    toast.success(`Opening ${pageName}`);
                }
                break;
            case 'createTask':
                if (parameters?.title) {
                    await base44.entities.Task.create({
                        title: parameters.title,
                        status: 'inbox',
                        source: 'voice',
                        priority: parameters.priority || 'medium'
                    });
                    toast.success(`Added task: "${parameters.title}"`);
                }
                break;
            case 'completeTask':
                if (parameters?.taskName) {
                    const user = await base44.auth.me();
                    const tasks = await base44.entities.Task.filter({ created_by: user.email });
                    const match = tasks.find(t => 
                        !t.deleted_at && 
                        t.status !== 'done' && 
                        t.title.toLowerCase().includes(parameters.taskName.toLowerCase())
                    );
                    if (match) {
                        await base44.entities.Task.update(match.id, { status: 'done' });
                        toast.success(`Completed: "${match.title}"`);
                    }
                }
                break;
            default:
                console.log('Unknown function call:', name);
        }
    };

    // Show nothing if Vapi handles its own button, or show fallback if not configured
    if (VAPI_PUBLIC_KEY === "YOUR_PUBLIC_API_KEY" || VAPI_ASSISTANT_ID === "YOUR_ASSISTANT_ID") {
        // Return null - no visible button if not configured
        return null;
    }

    // Vapi handles its own UI widget once loaded
    return null;
}