"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fieldNames = fieldNames;
exports.checkFields = checkFields;
exports.assertFields = assertFields;
const knownFields = new WeakMap();
const reported = new Set();
function fieldNames(type) {
    const names = new Set();
    const fields = type?.fields;
    if (fields) {
        for (const key of Object.keys(fields))
            names.add(key);
    }
    const oneofs = type?.oneofs;
    if (oneofs) {
        for (const key of Object.keys(oneofs))
            names.add(key);
    }
    const proto = type?.prototype;
    if (proto) {
        for (const key of Object.getOwnPropertyNames(proto)) {
            if (key === 'constructor' || key === 'toJSON' || key === '$type')
                continue;
            names.add(key);
        }
    }
    return names;
}
function camelize(name) {
    return name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
function checkFields(type, object) {
    let known = knownFields.get(type);
    if (!known) {
        known = fieldNames(type);
        if (type && (typeof type === 'object' || typeof type === 'function'))
            knownFields.set(type, known);
    }
    const unknown = [];
    const suggestions = new Map();
    for (const key of Object.keys(object ?? {})) {
        if (known.has(key))
            continue;
        if (key.startsWith('$'))
            continue;
        unknown.push(key);
        const guess = camelize(key);
        if (known.has(guess))
            suggestions.set(key, guess);
    }
    return { unknown, suggestions };
}
function assertFields(typeName, type, object) {
    const { unknown, suggestions } = checkFields(type, object);
    if (unknown.length === 0)
        return;
    const details = unknown
        .map((k) => (suggestions.has(k) ? `${k} (did you mean ${suggestions.get(k)}?)` : k))
        .join(', ');
    const message = `[proto] ${typeName}: ignoring unknown field(s): ${details}`;
    const cacheKey = `${typeName}:${unknown.join(',')}`;
    if (reported.has(cacheKey))
        return;
    reported.add(cacheKey);
    if (process.env.SASR_STRICT_FIELDS === '1') {
        throw new Error(message);
    }
    console.warn(message);
}
//# sourceMappingURL=validate.js.map