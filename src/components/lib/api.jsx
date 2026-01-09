import { RETRY_CONFIG, TIMEOUTS } from './constants';

// Retry with exponential backoff
export async function withRetry(fn, options = {}) {
    const { 
        maxRetries = RETRY_CONFIG.MAX_RETRIES, 
        initialDelay = RETRY_CONFIG.INITIAL_DELAY,
        maxDelay = RETRY_CONFIG.MAX_DELAY,
        backoffMultiplier = RETRY_CONFIG.BACKOFF_MULTIPLIER 
    } = options;
    
    let lastError;
    let delay = initialDelay;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            
            // Don't retry on client errors (4xx) except 429 (rate limit)
            if (error?.response?.status >= 400 && error?.response?.status < 500 && error?.response?.status !== 429) {
                throw error;
            }
            
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, delay));
                delay = Math.min(delay * backoffMultiplier, maxDelay);
            }
        }
    }
    
    throw lastError;
}

// Timeout wrapper
export function withTimeout(promise, ms = TIMEOUTS.API_REQUEST) {
    return Promise.race([
        promise,
        new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Request timeout')), ms)
        )
    ]);
}

// Combined retry + timeout
export async function resilientCall(fn, options = {}) {
    const { timeout = TIMEOUTS.API_REQUEST, ...retryOptions } = options;
    return withRetry(() => withTimeout(fn(), timeout), retryOptions);
}

// Debounce helper
export function debounce(fn, delay) {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), delay);
    };
}