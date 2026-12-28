"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GridError = void 0;
exports.check = check;
exports.active = active;
exports.preparable = preparable;
exports.node = node;
exports.interestCap = interestCap;
exports.random = random;
exports.sample = sample;
exports.weighted = weighted;
class GridError extends Error {
    constructor(code) {
        super('GridFight retcode ' + code);
        this.code = code;
    }
}
exports.GridError = GridError;
function check(value, code = 6908) {
    if (!value)
        throw new GridError(code);
}
function active(save) {
    check(save.run, 6919);
    return save.run;
}
function preparable(save) {
    const r = active(save);
    check(r.phase === 'prepare', 6933);
    return r;
}
function node(d, r) {
    const n = d.routes[r.route]?.[r.index];
    check(n, 6900);
    return n;
}
function interestCap(d, r) {
    return r.overclock ? d.rules.OCGainInterestMax : d.rules.GainInterestMax;
}
function random(r, n) {
    check(n > 0 && Number.isSafeInteger(n), 6911);
    r.seed = (r.seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(r.seed ^ (r.seed >>> 15), r.seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
}
function sample(r, rows, count) {
    const available = rows.slice();
    const selected = [];
    while (available.length && selected.length < count)
        selected.push(available.splice(random(r, available.length), 1)[0]);
    return selected;
}
function weighted(r, weights) {
    let value = random(r, weights.reduce((a, b) => a + b, 0));
    for (let i = 0; i < weights.length; i++)
        if ((value -= weights[i]) < 0)
            return i;
    throw new GridError(6911);
}
