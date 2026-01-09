
// Timing constants
export const TIMEOUTS = {
    API_REQUEST: 30000,      // 30 seconds
    VOICE_SUCCESS: 2000,     // 2 seconds
    VOICE_CONVERSATION: 5000, // 5 seconds
    TOAST_DURATION: 3000,    // 3 seconds
    DEBOUNCE: 300,           // 300ms
};

// Retry configuration
export const RETRY_CONFIG = {
    MAX_RETRIES: 3,
    INITIAL_DELAY: 1000,     // 1 second
    MAX_DELAY: 10000,        // 10 seconds
    BACKOFF_MULTIPLIER: 2,
};

// Query stale times - SINGLE SOURCE OF TRUTH
export const STALE_TIMES = {
    TASKS: 5000,             // 5 seconds
    PROJECTS: 30000,         // 30 seconds
    CONTEXTS: 60000,         // 1 minute
    USER: 300000,            // 5 minutes
    SPRINTS: 30000,          // 30 seconds
    MUSIC_PREFS: 60000,      // 1 minute
};

// Feature flags (can be extended for remote config)
export const FEATURES = {
    AI_ENABLED: true,
    VOICE_ENABLED: true,
    CALENDAR_SYNC: true,
};

// Priority mapping - used across multiple components
export const PRIORITY_MAP = {
    critical: 3,
    high: 2,
    medium: 1,
    low: 0,
};

// Sprint timer constants
export const SPRINT_CONFIG = {
    WORK_TIME: 50 * 60,      // 50 minutes in seconds
    REST_TIME: 10 * 60,      // 10 minutes in seconds
};
