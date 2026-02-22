/**
 * Safe logging utility for production.
 * Prevents debug logs from appearing in the browser console in production.
 */

const isDev = import.meta.env.DEV;

export const debugLog = (...args) => {
    if (isDev) {
        console.log(...args);
    }
};

export const debugDebug = (...args) => {
    if (isDev) {
        console.debug(...args);
    }
};

export const debugInfo = (...args) => {
    if (isDev) {
        console.info(...args);
    }
};

/**
 * Errors should always be logged for monitoring, 
 * but internal data (UIDs, paths) should be stripped in production if possible.
 */
export const errorLog = (message, error) => {
    if (isDev) {
        console.error(message, error);
    } else {
        // In production, log a sanitized version or send to Sentry
        console.error(message, error?.code || "An internal error occurred.");
    }
};
