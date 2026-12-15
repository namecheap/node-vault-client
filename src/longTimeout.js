'use strict';

/**
 * setTimeout() for delays longer than Node.js allows. Node.js caps a timer at 2^31-1 ms (about
 * 24.8 days) and fires a longer one after 1 ms instead, while a Vault token TTL can be longer.
 * A long delay is waited out in steps of at most MAX_DELAY.
 *
 * Replaces the unmaintained `long-timeout` package with the two functions this client uses.
 * The e2e renewal-timer guard (test/e2e/renewal-timer-guard.mjs) wraps both exports, so callers
 * must look them up on this module at each call rather than keep a reference.
 */

const MAX_DELAY = 2147483647; // 2^31-1 ms

class LongTimeout {
    constructor(listener, delay) {
        this.__listener = listener;
        this.__remaining = Number.isFinite(delay) && delay > 0 ? delay : 0;
        this.__timer = null;
        this.__arm();
    }

    __arm() {
        if (this.__remaining <= MAX_DELAY) {
            this.__timer = setTimeout(this.__listener, this.__remaining);
            return;
        }
        this.__timer = setTimeout(() => {
            this.__remaining -= MAX_DELAY;
            this.__arm();
        }, MAX_DELAY);
    }

    close() {
        clearTimeout(this.__timer);
        this.__timer = null;
    }
}

module.exports = {
    MAX_DELAY,
    /**
     * @param {Function} listener called once the delay has passed
     * @param {number} delay milliseconds; may exceed MAX_DELAY
     * @returns {LongTimeout} handle for clearTimeout()
     */
    setTimeout: (listener, delay) => new LongTimeout(listener, delay),
    /**
     * @param {LongTimeout|null|undefined} timer a handle from setTimeout(); nothing happens for a
     *      missing or already cleared one
     */
    clearTimeout: (timer) => {
        if (timer) {
            timer.close();
        }
    },
};
