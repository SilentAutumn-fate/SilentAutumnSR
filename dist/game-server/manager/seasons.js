"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.modes = exports.labels = void 0;
exports.progress = progress;
exports.changeProgress = changeProgress;
exports.modeOf = modeOf;
exports.choices = choices;
exports.gameTime = gameTime;
exports.selected = selected;
exports.inSeason = inSeason;
exports.abyssHalfLabel = abyssHalfLabel;
exports.nodeCommand = nodeCommand;
exports.seasonCommand = seasonCommand;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const node_v8_1 = require("node:v8");
exports.labels = {
    moc: '混沌回忆',
    pf: '虚构叙事',
    as: '末日幻影',
    peak: '异相仲裁',
    journey: '我见奇旅',
};
exports.modes = Object.keys(exports.labels);
const saves = new WeakMap();
function location(s) {
    const raw = Number(s.state?.uid);
    const uid = Number.isSafeInteger(raw) && raw > 0 && raw <= 0xffffffff ? raw : 0;
    const dir = s.data?.challengeSaveDir;
    const file = dir && uid ? path.join(dir, 'endgame-' + uid + '.bin') : undefined;
    const key = s.data ?? s;
    let cache = saves.get(key);
    if (!cache)
        saves.set(key, (cache = new Map()));
    return { uid, file, cache };
}
function progress(s) {
    const { uid, file, cache } = location(s);
    let value = cache.get(uid);
    if (!value) {
        value =
            file && fs.existsSync(file)
                ? (0, node_v8_1.deserialize)(fs.readFileSync(file))
                : {
                    version: 1,
                    peakBest: new Map(),
                    bossLineups: new Map(),
                    selected: {},
                    offset: 0,
                    records: new Map(),
                    peakHard: new Map(),
                    claims: new Map(),
                    peakClaims: new Map(),
                    journeyClaims: new Map(),
                    peakTeams: new Map(),
                    stageMap: new Map(),
                };
        if (value?.version !== 1 || !(value.records instanceof Map) || !(value.peakHard instanceof Map))
            throw new Error('Unsupported endgame save: ' + file);
        value.peakBest ??= new Map();
        value.bossLineups ??= new Map();
        value.claims ??= new Map();
        value.tierceSpecialClaims ??= new Map();
        value.challengeAttempts ??= new Map();
        value.peakClaims ??= new Map();
        value.journeyClaims ??= new Map();
        value.journeyMapTimes ??= new Map();
        if (!value.prefs) {
            value.prefs = new Map();
            const legacy = file && path.join(path.dirname(file), 'server-prefs-' + uid + '.json');
            if (legacy && fs.existsSync(legacy))
                try {
                    if (fs.statSync(legacy).size < 256 * 1024) {
                        const parsed = JSON.parse(fs.readFileSync(legacy, 'utf8'));
                        let total = 0;
                        for (const [key, text] of Object.entries(parsed)) {
                            const id = Number(key);
                            if (!Number.isInteger(id) || id < 1 || id > 0xffffffff || typeof text !== 'string')
                                continue;
                            const bytes = Buffer.from(text, 'base64');
                            if (bytes.length > 16 * 1024 || total + bytes.length > 128 * 1024 || value.prefs.size >= 512)
                                continue;
                            value.prefs.set(id, bytes);
                            total += bytes.length;
                        }
                    }
                }
                catch { }
        }
        value.peakTeams ??= new Map();
        value.stageMap ??= new Map();
        cache.set(uid, value);
    }
    return value;
}
function changeProgress(s, edit) {
    const { uid, file, cache } = location(s);
    const old = progress(s);
    const next = {
        ...old,
        selected: { ...old.selected },
        records: new Map(old.records),
        bossLineups: new Map(old.bossLineups),
        peakBest: new Map(old.peakBest),
        peakHard: new Map(old.peakHard),
        claims: new Map(old.claims),
        tierceSpecialClaims: new Map(old.tierceSpecialClaims),
        challengeAttempts: new Map(old.challengeAttempts),
        peakClaims: new Map(old.peakClaims),
        journeyClaims: new Map(old.journeyClaims),
        journeyMapTimes: new Map(old.journeyMapTimes),
        prefs: new Map(old.prefs),
        peakTeams: new Map(old.peakTeams),
        stageMap: new Map(old.stageMap),
    };
    edit(next);
    if (file) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = file + '.' + process.pid + '.tmp';
        fs.writeFileSync(tmp, (0, node_v8_1.serialize)(next));
        fs.renameSync(tmp, file);
    }
    cache.set(uid, next);
}
function modeOf(group) {
    return group >= 4000 ? 'journey' : group >= 3000 ? 'as' : group >= 2000 ? 'pf' : 'moc';
}
function choices(s, mode) {
    const rows = s.config.combat.rows;
    const groups = mode === 'peak'
        ? rows.groups.map((g) => g.ID)
        : mode === 'journey'
            ? rows.horiz.map((g) => g.ID)
            : rows.seasons
                .filter((row) => row.ScheduleID && modeOf(row.ID) === mode && rows.windows[row.ID])
                .map((row) => row.ID);
    return [...new Set(groups)].sort((a, b) => a - b);
}
const CLOCK_MODES = ['moc', 'pf', 'as', 'journey'];
const isClockMode = (mode) => !!mode && CLOCK_MODES.includes(mode);
function defaultWindow(s) {
    const windows = s.config.combat.rows.windows;
    const now = Date.now() / 1000;
    const activeAt = (mode, t) => choices(s, mode).some((id) => {
        const w = windows[id];
        return !!w && w[0] <= t && t < w[1];
    });
    if (activeAt('journey', now) || ['moc', 'pf', 'as'].every(m => activeAt(m, now)))
        return;
    for (const pfId of choices(s, 'pf').reverse()) {
        const pw = windows[pfId];
        if (!pw)
            continue;
        let [start, end] = pw;
        let ok = true;
        for (const mode of ['moc', 'as']) {
            const match = choices(s, mode)
                .reverse()
                .map((id) => windows[id])
                .find((w) => !!w && Math.min(end, w[1]) - Math.max(start, w[0]) >= 60);
            if (!match) {
                ok = false;
                break;
            }
            start = Math.max(start, match[0]);
            end = Math.min(end, match[1]);
        }
        if (ok && end - start >= 60)
            return { start: start * 1000, end: end * 1000 };
    }
    return;
}
function activeWindow(s, data) {
    const windows = s.config.combat.rows.windows;
    const anchor = isClockMode(data.anchor)
        ? data.anchor
        : Object.keys(data.selected).reverse().find((m) => isClockMode(m));
    const window = anchor && windows[data.selected[anchor]];
    if (!window)
        return defaultWindow(s);
    let [start, end] = window;
    for (const mode of Object.keys(data.selected).reverse()) {
        if (!isClockMode(mode) || mode === anchor)
            continue;
        const other = windows[data.selected[mode]];
        if (!other)
            continue;
        const lower = Math.max(start, other[0]), upper = Math.min(end, other[1]);
        if (upper - lower >= 60) {
            start = lower;
            end = upper;
        }
    }
    return { start: start * 1000, end: end * 1000 };
}
function gameTime(s) {
    const now = Date.now();
    if (!s.config?.combat)
        return now;
    const data = progress(s);
    const window = activeWindow(s, data);
    if (!window)
        return now;
    const { start, end } = window, time = now + data.offset;
    if (time >= start && time < end)
        return time;
    const period = end - start;
    return start + ((((time - start) % period) + period) % period);
}
function alignClock(s, data) {
    data.anchor = Object.keys(data.selected).reverse().find((m) => isClockMode(m));
    const window = activeWindow(s, data), now = Date.now();
    if (!window || (window.start <= now && now < window.end - 60000)) {
        data.offset = 0;
        return;
    }
    data.offset = Math.floor((window.start + window.end) / 2) - now;
}
function clockNote(s) {
    const data = progress(s);
    const pinnedAnchor = isClockMode(data.anchor)
        ? data.anchor
        : Object.keys(data.selected).reverse().find((m) => isClockMode(m));
    const window = activeWindow(s, data);
    const hint = (time) => {
        const available = (mode) => choices(s, mode).some(id => {
            const w = s.config.combat.rows.windows[id];
            return w && w[0] <= time && time < w[1];
        });
        if (available('journey') && !available('pf'))
            return '\n当前日期未开放虚构叙事。发送 /season pf latest 切换。';
        if (available('pf') && !available('journey'))
            return '\n当前日期未开放我见奇旅。发送 /season journey latest 切换。';
        return '';
    };
    if (!window)
        return hint(Date.now() / 1000);
    const now = gameTime(s) / 1000;
    const date = new Date((now + 8 * 3600) * 1000).toISOString().slice(0, 10);
    if (!pinnedAnchor) {
        return '\n游戏日期（东八区）' + date + '（自动对齐虚构叙事开放窗口）。' + hint(now);
    }
    const hidden = exports.modes.filter((mode) => {
        if (!isClockMode(mode) || !data.selected[mode])
            return false;
        const w = s.config.combat.rows.windows[data.selected[mode]];
        return w && (now < w[0] || now >= w[1]);
    });
    return ('\n游戏日期（东八区）' +
        date +
        '；/season reset 恢复。' +
        (hidden.length
            ? '\n日期不重叠：' + hidden.map((m) => exports.labels[m]).join('、') + ' 可能不显示，重新指定即可优先展示。'
            : hint(now)));
}
function selected(s, mode) {
    const pin = progress(s).selected[mode];
    if (pin)
        return pin;
    const ids = choices(s, mode);
    const now = gameTime(s) / 1000;
    const windows = s.config.combat.rows.windows;
    return ids.filter((id) => windows[id]?.[0] <= now && now < windows[id]?.[1]).at(-1) ?? ids.at(-1) ?? 0;
}
function inSeason(s, group) {
    if (group === 100 || group === 900)
        return true;
    const pin = progress(s).selected[modeOf(group)];
    if (pin)
        return group === pin;
    const window = s.config.combat.rows.windows[group];
    const now = gameTime(s) / 1000;
    return selected(s, modeOf(group)) === group || (!!window && window[0] <= now && now < window[1]);
}
const usage = '/season <moc|pf|as|peak|journey> <赛季ID|list|prev|next|latest|auto>，/season reset 恢复时间';
const nodeUsage = '/node 1、2、3：星启单练对应路线；普通挑战 1 上半、2 下半、3 完整。/node 0 恢复完整挑战。';
function abyssHalfLabel(half) {
    if (half === 1)
        return '只打上半；星启第 1 路';
    if (half === 2)
        return '只打下半；星启第 2 路';
    if (half === 3)
        return '星启第 3 路；普通上下半完整挑战';
    return '上下半（完整）；星启三路完整挑战';
}
function nodeCommand(s, args) {
    const [word, extra] = args.trim().toLowerCase().split(/\s+/);
    if (!word || word === 'status' || word === '状态') {
        return '深渊选路：' + abyssHalfLabel(progress(s).abyssHalf) + '\n' + nodeUsage;
    }
    if (word === 'help' || extra)
        return nodeUsage;
    let next;
    if (['1', 'upper', 'top', 'first', '一路', '第一路', '上', '上半'].includes(word))
        next = 1;
    else if (['2', 'lower', 'bottom', 'second', '二路', '第二路', '下', '下半'].includes(word))
        next = 2;
    else if (['3', 'third', '三路', '第三路'].includes(word))
        next = 3;
    else if (['0', 'both', 'all', 'full', 'reset', '双半', '全部', '完整', '默认'].includes(word))
        next = 0;
    if (next === undefined)
        return nodeUsage;
    if (s.battle || s.challengeId || s.challengePeakId || s.challengeTierceId)
        return '请先退出挑战和战斗，再切换路线。';
    changeProgress(s, (d) => {
        if (next === 0)
            delete d.abyssHalf;
        else
            d.abyssHalf = next;
    });
    return next
        ? '已设为：' + abyssHalfLabel(next) + '。/node 0 恢复完整挑战。'
        : '已恢复上下半和星启三路完整挑战。';
}
function seasonCommand(s, args) {
    const [word, op, extra] = args.trim().toLowerCase().split(/\s+/);
    if (word === 'node' || word === 'half' || word === '半场') {
        return nodeCommand(s, [op, extra].filter(Boolean).join(' '));
    }
    if (word === 'list' && !op)
        return exports.modes.map((m) => seasonCommand(s, m + ' list')).join('\n');
    if (!word || word === 'status')
        return (exports.modes
            .map((m) => exports.labels[m] +
            ' ' +
            m +
            '：' +
            selected(s, m) +
            (progress(s).selected[m] ? '（指定）' : '（自动）'))
            .join('\n') +
            '\n深渊选路：' +
            abyssHalfLabel(progress(s).abyssHalf) +
            clockNote(s) +
            '\n' +
            usage +
            '\n' +
            nodeUsage);
    if (word === 'help' || extra)
        return usage;
    const aliases = {
        moc: ['混沌'],
        pf: ['虚构'],
        as: ['末日'],
        peak: ['仲裁', '异相'],
        journey: ['奇旅', 'horiz'],
    };
    const mode = exports.modes.find((m) => word === m || word === exports.labels[m] || aliases[m].includes(word));
    if (mode && (!op || op === 'list')) {
        const ids = choices(s, mode);
        const ranges = [];
        for (let i = 0; i < ids.length; i++) {
            const start = ids[i];
            while (ids[i + 1] === ids[i] + 1)
                i++;
            ranges.push(start === ids[i] ? String(start) : start + '–' + ids[i]);
        }
        return exports.labels[mode] + ' 可用赛季ID：' + ranges.join('，') + (ids.length === 1 ? '（仅一期）' : '');
    }
    if (s.battle || s.challengeId || s.challengePeakId || s.challengeTierceId)
        return '请先退出挑战和战斗，再切换赛季。';
    if (word === 'reset' && !op) {
        changeProgress(s, (d) => {
            d.selected = {};
            d.offset = 0;
            delete d.anchor;
            delete d.abyssHalf;
        });
        return '已恢复自动赛季和完整挑战。请重新登录刷新页面。' + clockNote(s);
    }
    if (!mode)
        return usage;
    const ids = choices(s, mode);
    const at = ids.indexOf(selected(s, mode));
    const id = op === 'latest'
        ? ids.at(-1)
        : op === 'next'
            ? ids[at + 1]
            : op === 'prev'
                ? ids[at - 1]
                : /^\d+$/.test(op)
                    ? Number(op)
                    : 0;
    if (op !== 'auto' && !ids.includes(id))
        return '没有这个赛季。输入 /season ' + mode + ' list 查看。';
    changeProgress(s, (d) => {
        delete d.selected[mode];
        if (op !== 'auto')
            d.selected[mode] = id;
        if (isClockMode(mode))
            alignClock(s, d);
    });
    return (exports.labels[mode] +
        '：' +
        selected(s, mode) +
        (ids.length === 1 ? '（仅一期）' : '') +
        '。请重新打开页面，未刷新请重登。' +
        clockNote(s));
}
