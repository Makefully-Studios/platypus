/**
 * Dev-time detectors for Platypus 4 → 5 input migration.
 * Warnings are rate-limited once per key so logs stay readable.
 */

const warned = new Set();

/**
 * @param {string} key Unique warn id
 * @param {string} message
 */
export function warnOnce (key, message) {
    if (warned.has(key)) {
        return;
    }
    warned.add(key);
    console.warn(`[platypus 5 input] ${message}`);
}

/** @param {string} name */
export function looksLikePhysicalControl (name) {
    if (!name || typeof name !== 'string') {
        return false;
    }
    return (
        name.startsWith('Key') ||
        name.startsWith('Arrow') ||
        name.startsWith('Digit') ||
        name.startsWith('Numpad') ||
        name.startsWith('mouse:') ||
        name.endsWith('Button') ||
        name.endsWith('Bumper') ||
        name.endsWith('Trigger') ||
        name.endsWith('DPad') ||
        name.endsWith('Stick') ||
        name === 'Space' ||
        name === 'Enter' ||
        name === 'Escape' ||
        name === 'Tab' ||
        name === 'Backspace' ||
        /^key:/i.test(name)
    );
}

/**
 * @param {string} eventName
 */
export function warnLegacyInputEvent (eventName) {
    if (!eventName || typeof eventName !== 'string') {
        return;
    }
    if (eventName.endsWith(':triggered') || eventName === 'triggered') {
        warnOnce(`triggered:${eventName}`,
            `Legacy "${eventName}" detected. In Platypus 5 / Engagefully use ":pressed" for the down edge (old ActionState.triggered → :pressed). See the v5 migration guide.`);
    }
    if (eventName.endsWith(':down') || eventName.endsWith(':up')) {
        const base = eventName.replace(/:(down|up)$/, '');
        warnOnce(`phase:${eventName}`,
            `Legacy "${eventName}" detected. Prefer Engagefully phases ":pressed" / ":released" (and ":held") on logical actions, or map "${base}" through HandlerInput actionMap. See the v5 migration guide.`);
    }
}

/**
 * Scan a controlMap for physical keys that should now live on HandlerInput.actionMap.
 * @param {Object} map
 * @param {string} [context]
 */
export function warnPhysicalControlMap (map, context = 'EntityController.controlMap') {
    if (!map || typeof map !== 'object') {
        return;
    }
    for (const key of Object.keys(map)) {
        if (looksLikePhysicalControl(key)) {
            warnOnce(`controlMap:${context}:${key}`,
                `${context} key "${key}" looks like a physical control. In Platypus 5, put physical bindings on HandlerInput.actionMap and use logical action names on EntityController.controlMap.`);
        }
    }
}

/**
 * Soft-scan a message payload for old ActionState boolean fields used as the primary API.
 * @param {*} message
 * @param {string} eventName
 */
export function warnLegacyActionStatePayload (message, eventName) {
    if (!message || typeof message !== 'object') {
        return;
    }
    if ('triggered' in message && ('pressed' in message || 'released' in message)) {
        warnOnce(`actionState:${eventName}`,
            `Legacy ActionState-style payload on "${eventName}" (pressed/released/triggered booleans). Prefer Engagefully phases: :pressed (edge), :released (edge), :held (while down). Old triggered → :pressed; old is-down pressed → :held.`);
    }
}

/** Test helper */
export function clearInputMigrationWarnings () {
    warned.clear();
}
