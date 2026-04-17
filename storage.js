/**
 * ============================================
 * STORAGE HELPERS
 * ============================================
 * Provides utilities for localStorage with versioning and safe parsing
 */

const STORAGE_VERSION = 1;

/**
 * Safely load state from localStorage with versioning
 * @param {string} key - The localStorage key
 * @param {*} defaultValue - Default value if key doesn't exist or is invalid
 * @param {number} version - Expected version number
 * @returns {*} - Parsed data or defaultValue
 */
function loadState(key, defaultValue = null, version = STORAGE_VERSION) {
    try {
        const item = localStorage.getItem(key);
        
        if (!item) {
            console.log(`[Storage] Key "${key}" not found, using default`);
            return defaultValue;
        }

        // Parse the JSON
        const parsed = JSON.parse(item);

        // Check version if it's an object with version metadata
        if (parsed && typeof parsed === 'object' && parsed._version !== undefined) {
            if (parsed._version !== version) {
                console.warn(`[Storage] Version mismatch for "${key}". Expected ${version}, got ${parsed._version}. Using default.`);
                return defaultValue;
            }
            // Return the data without the version metadata
            return parsed.data;
        }

        // If no version metadata, assume it's valid (backward compatibility)
        return parsed;
    } catch (error) {
        console.error(`[Storage] Error loading "${key}":`, error);
        console.log(`[Storage] Using default value for "${key}"`);
        return defaultValue;
    }
}

/**
 * Safely save state to localStorage with versioning
 * @param {string} key - The localStorage key
 * @param {*} data - Data to save
 * @param {number} version - Version number to store
 * @returns {boolean} - True if successful, false otherwise
 */
function saveState(key, data, version = STORAGE_VERSION) {
    try {
        const payload = {
            _version: version,
            _timestamp: new Date().toISOString(),
            data: data
        };

        const jsonString = JSON.stringify(payload);
        localStorage.setItem(key, jsonString);
        
        console.log(`[Storage] Saved "${key}" (v${version}, ${jsonString.length} bytes)`);
        return true;
    } catch (error) {
        console.error(`[Storage] Error saving "${key}":`, error);
        
        // Handle quota exceeded error
        if (error.name === 'QuotaExceededError') {
            console.error('[Storage] localStorage quota exceeded');
        }
        
        return false;
    }
}

/**
 * Clear a specific key from localStorage
 * @param {string} key - The localStorage key to clear
 * @returns {boolean} - True if successful
 */
function clearState(key) {
    try {
        localStorage.removeItem(key);
        console.log(`[Storage] Cleared "${key}"`);
        return true;
    } catch (error) {
        console.error(`[Storage] Error clearing "${key}":`, error);
        return false;
    }
}

/**
 * Get the size of stored data (approximate)
 * @param {string} key - The localStorage key
 * @returns {number} - Size in bytes
 */
function getStateSize(key) {
    try {
        const item = localStorage.getItem(key);
        return item ? new Blob([item]).size : 0;
    } catch (error) {
        console.error(`[Storage] Error getting size for "${key}":`, error);
        return 0;
    }
}

/**
 * Create a debounced function
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Debounced function
 */
function debounce(func, delay = 300) {
    let timeoutId = null;

    return function debounced(...args) {
        // Clear the previous timeout
        if (timeoutId !== null) {
            clearTimeout(timeoutId);
        }

        // Set a new timeout
        timeoutId = setTimeout(() => {
            func.apply(this, args);
            timeoutId = null;
        }, delay);
    };
}

/**
 * Create a throttled function
 * @param {Function} func - Function to throttle
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Throttled function
 */
function throttle(func, delay = 300) {
    let lastRun = 0;

    return function throttled(...args) {
        const now = Date.now();
        if (now - lastRun >= delay) {
            func.apply(this, args);
            lastRun = now;
        }
    };
}
