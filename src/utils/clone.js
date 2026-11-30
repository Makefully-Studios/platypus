/**
 * Deep-clones plain JSON-like definitions (level pieces, entity templates, etc.)
 * without sharing nested arrays or objects with the source.
 *
 * Functions and class references are returned as-is so entity templates that
 * store component constructors (instead of string type ids) remain usable.
 *
 * @method cloneDefinition
 * @param {*} definition
 * @return {*}
 */
export function cloneDefinition (definition) {
    // Primitives, null, and functions/classes pass through unchanged.
    if (definition === null || typeof definition !== 'object') {
        return definition;
    }
    if (Array.isArray(definition)) {
        return definition.map(cloneDefinition);
    }

    return Object.fromEntries(
        Object.entries(definition).map(([key, value]) => [key, cloneDefinition(value)])
    );
}
