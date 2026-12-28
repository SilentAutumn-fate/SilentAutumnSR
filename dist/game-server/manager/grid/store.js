"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentCycle = currentCycle;
exports.gridSave = gridSave;
exports.transact = transact;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_v8_1 = require("node:v8");
const players = new WeakMap();
const epoch = Date.parse('2025-08-18T04:00:00+08:00') / 1000;
function currentCycle(days, now = Math.floor(Date.now() / 1000)) {
    const span = days * 86400, begin = epoch + Math.floor((now - epoch) / span) * span;
    return { begin, end: begin + span, score: 0, claimed: [] };
}
function location(s) {
    const owner = s.data ?? s;
    let cache = players.get(owner);
    if (!cache)
        players.set(owner, cache = new Map());
    const raw = Number(s.state?.uid);
    const uid = Number.isInteger(raw) && raw > 0 && raw <= 0xffffffff ? raw : 0;
    const dir = s.data?.challengeSaveDir;
    return { cache, uid, file: dir && uid ? (0, node_path_1.join)(dir, 'gridfight-' + uid + '.bin') : undefined };
}
function gridSave(s) {
    const { cache, file, uid } = location(s);
    const d = s.config.grid, { season, period } = d.profile.active;
    const cycle = currentCycle(d.rules.WeeklyScore_Refresh);
    let v = cache.get(uid);
    if (!v) {
        const maxExp = d.profile.active.cap * d.profile.active.period;
        v = file && (0, node_fs_1.existsSync)(file) ? (0, node_v8_1.deserialize)((0, node_fs_1.readFileSync)(file)) : {
            version: 1, season, period, nextRun: 1, nextBattle: 700000000, seasonExp: maxExp,
            cycle, permanent: d.permanent.map(x => x.id), seasonal: d.seasonal.map(x => x.id), archives: [], formations: []
        };
        const r = v?.run;
        if (v?.version !== 1 || v.season !== season || v.period !== period || !Array.isArray(v.archives) ||
            !Number.isSafeInteger(v.cycle?.begin) || !Array.isArray(v.formations) ||
            (r && (!d.divisions[r.division] || !d.routes[r.route]?.[r.index] ||
                d.routes[r.route].length !== r.plan?.length || r.units.some(u => !d.roles[u.id]) ||
                (r.phase === 'battle' && !r.battle?.battleId))))
            throw Error('Unsupported GridFight save: ' + file);
        if (r) {
            if (!Array.isArray(r.forges))
                r.forges = [];
            if (!Array.isArray(r.projections))
                r.projections = [];
            if (!Array.isArray(r.unlockedProjections))
                r.unlockedProjections = [];
            if (!Array.isArray(r.traitTracks))
                r.traitTracks = [];
        }
        cache.set(uid, v);
    }
    if (cycle.begin > v.cycle.begin) {
        v = { ...v, cycle };
        cache.set(uid, v);
    }
    return v;
}
function transact(s, action) {
    const { cache, file, uid } = location(s);
    const next = (0, node_v8_1.deserialize)((0, node_v8_1.serialize)(gridSave(s)));
    const result = action(next);
    if (file) {
        (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(file), { recursive: true });
        const tmp = file + '.' + process.pid + '.tmp';
        (0, node_fs_1.writeFileSync)(tmp, (0, node_v8_1.serialize)(next));
        (0, node_fs_1.renameSync)(tmp, file);
    }
    cache.set(uid, next);
    return result;
}
