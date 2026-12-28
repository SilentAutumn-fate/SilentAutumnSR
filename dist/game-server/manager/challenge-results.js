"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportedTargets = reportedTargets;
exports.phaseScore = phaseScore;
exports.defeated = defeated;
exports.stageResult = stageResult;
exports.stars = stars;
exports.winRecord = winRecord;
exports.peakKey = peakKey;
exports.bestKnights = bestKnights;
exports.updateKnightTeams = updateKnightTeams;
exports.acceptKnight = acceptKnight;
exports.attemptCount = attemptCount;
exports.hasTierceBadge = hasTierceBadge;
exports.hasEverEarnedBadge = hasEverEarnedBadge;
exports.autoSettleMaxLevel = autoSettleMaxLevel;
exports.historyMaxLevel = historyMaxLevel;
exports.saveRecord = saveRecord;
const scene_mgr_1 = require("./scene_mgr");
const seasons_1 = require("./seasons");
const challenge_mgr_1 = require("./challenge_mgr");
const challenge_equipment_1 = require("./challenge-equipment");
function reportedTargets(st) {
    const out = new Map();
    for (const list of Object.values(st.battleTargetInfo ?? {})) {
        for (const t of list.battleTargetList ?? []) {
            if (!t?.id)
                continue;
            const old = out.get(t.id);
            if (!old || Object.hasOwn(t, 'progress'))
                out.set(t.id, { id: t.id, progress: t.progress ?? 0, totalProgress: t.totalProgress ?? 0 });
        }
    }
    return Array.from(out.values());
}
function phaseScore(s, r, st, win, actual) {
    const prior = r.scores[r.index];
    const progressOf = (id) => actual.find(t => t.id === id)?.progress;
    if (r.mode === 'pf') {
        const global = Math.max(progressOf(10003) ?? 0, ...r.phases[r.index].targets.map(id => progressOf(id) ?? 0));
        const earned = st.challengeScore || Math.max(0, global - (0, challenge_mgr_1.sum)(r.scores));
        return Math.min(40000, prior + earned);
    }
    if (r.mode === 'as') {
        const rules = s.config.combat.rows.rules;
        const hp = Math.min(rules.bossHpLimit, win ? rules.bossHpLimit : progressOf(rules.bossHpTarget) ?? 0);
        const clock = win ? Math.min(rules.bossTimeLimit, progressOf(rules.bossTimeTarget) ?? 0) : 0;
        return Math.min(rules.bossHpLimit + (win ? rules.bossTimeLimit : 0), prior + (st.challengeScore || hp + clock));
    }
    return prior;
}
function defeated(r, units) {
    const ids = r.phases[r.index].lineup.map(scene_mgr_1.getBaseAvatarId);
    const fallen = new Map();
    for (const a of units) {
        const id = (0, scene_mgr_1.getBaseAvatarId)(a.id);
        if (!ids.includes(id))
            continue;
        const status = a.avatarStatus;
        const down = status?.maxHp > 0 && Object.hasOwn(status, 'leftHp') && status.leftHp === 0;
        fallen.set(id, Math.max(fallen.get(id) ?? 0, Number(a.dieTimes) || Number(down)));
    }
    return (0, challenge_mgr_1.sum)([...fallen.values()]);
}
function stageResult(s, r, endStatus, targets) {
    const stageIndex = r.index;
    return { stageIndex, endStatus, scoreId: r.scores[stageIndex],
        INLLMKEDGLC: r.rounds[stageIndex], IBECKONIICF: r.deaths[stageIndex],
        lineup: { MNABNJOEHLF: r.phases[stageIndex].lineup.map((avatarId, slot) => ({
                avatarId, avatarType: 3, slot, level: s.data.getDataJson().avatar(avatarId)?.level ?? 0
            })) }, battleTargetList: targets };
}
function stars(mask) { return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1); }
function goals(s, r) {
    if (r.status !== 2)
        return [];
    if (r.kind === 'peak') {
        const rules = s.config.combat.rows.peakTargets;
        const turns = (0, challenge_mgr_1.sum)(r.rounds), deaths = (0, challenge_mgr_1.sum)(r.deaths);
        const ids = r.hard ? [...r.targets, s.config.challengePeakBossConfig.get(r.id).HardTarget] : r.targets;
        return ids.filter(id => {
            const t = rules[id];
            return !!t && (t.stat === 'cycles' ? turns : deaths) <= t.limit;
        });
    }
    if (r.kind === 'tierce' && r.single)
        return [];
    const reached = (id) => {
        const target = s.config.combat.rows.targets.find(t => t.ID === id);
        if (!target)
            return false;
        if (target.Type === 14)
            return (0, challenge_mgr_1.sum)(r.scores) >= target.P1;
        if (target.Type === 12)
            return r.limit - (0, challenge_mgr_1.sum)(r.rounds) >= target.P1;
        if (target.Type === 4)
            return (0, challenge_mgr_1.sum)(r.deaths) <= (target.P1 ?? 0);
        return false;
    };
    const result = r.targets.filter(reached);
    if (r.kind === 'tierce' && result.length === 3) {
        const color = s.config.getChallengeTierce(r.id).ChallengeTierceTargetID;
        if (reached(color))
            result.push(color);
    }
    return result;
}
function winRecord(s, r) {
    const completed = goals(s, r);
    return { passed: r.status === 2, stars: r.targets.reduce((m, id, i) => completed.includes(id) ? m | (1 << i) : m, 0),
        targets: completed, rounds: (0, challenge_mgr_1.sum)(r.rounds), scores: [...r.scores], deaths: (0, challenge_mgr_1.sum)(r.deaths), hard: r.hard,
        teams: r.phases.map(p => [...p.lineup]), buffs: r.phases.map(p => p.buffId),
        gear: r.phases.some(p => p.gear) ? r.phases.map(p => p.gear ?? []) : undefined,
        stageResults: r.stageResults.slice() };
}
function peakKey(group, id) { return 'peak:' + group + ':' + id; }
function activeKnights(d, group) {
    const list = new Map();
    for (const id of group.PreLevelIDList) {
        const rec = d.records.get(peakKey(group.ID, id));
        if (rec?.passed)
            list.set(id, rec);
    }
    return list;
}
function bestKnights(d, group) {
    return d.peakBest.get(group.ID) ?? activeKnights(d, group);
}
function rememberKnights(d, group) {
    const now = activeKnights(d, group);
    const prior = d.peakBest.get(group.ID);
    const total = (m) => (0, challenge_mgr_1.sum)([...m.values()].map(rec => stars(rec.stars)));
    if (!prior || total(now) > total(prior) || total(now) === total(prior) && now.size > prior.size)
        d.peakBest.set(group.ID, now);
}
function updateKnightTeams(s, group, next, run) {
    const sameRoster = (a, b) => a.length === b.length &&
        a.map(scene_mgr_1.getBaseAvatarId).sort().join(',') === b.map(scene_mgr_1.getBaseAvatarId).sort().join(',');
    const gear = (0, challenge_equipment_1.gearKeys)(run?.phases[0].gear);
    let reset = false;
    (0, seasons_1.changeProgress)(s, d => {
        rememberKnights(d, group);
        for (const [id, rec] of activeKnights(d, group)) {
            const list = next.get(id);
            if ((list && !sameRoster(list, rec.teams[0])) ||
                (id !== run?.id && rec.gear && [...(0, challenge_equipment_1.gearKeys)(rec.gear[0])].some(x => gear.has(x)))) {
                d.records.delete(peakKey(group.ID, id));
                reset = true;
            }
        }
        d.peakTeams = next;
    });
    return reset;
}
function acceptKnight(s, r, record) {
    const group = s.config.challengePeakGroupConfig.get(r.group);
    (0, seasons_1.changeProgress)(s, d => {
        rememberKnights(d, group);
        d.records.set((0, challenge_mgr_1.recordKey)(r), record);
        d.peakTeams.set(r.id, [...record.teams[0]]);
        rememberKnights(d, group);
    });
}
function betterThan(r, a, b) {
    if (!b || b.inherited)
        return true;
    if (r.mode === 'pf' || r.mode === 'as')
        return (0, challenge_mgr_1.sum)(a.scores) > (0, challenge_mgr_1.sum)(b.scores);
    if (a.targets.length !== b.targets.length)
        return a.targets.length > b.targets.length;
    return a.rounds < b.rounds;
}
function attemptCount(s, recordKeyStr) {
    const state = (0, seasons_1.progress)(s);
    const tracked = state.challengeAttempts?.get(recordKeyStr);
    if (tracked !== undefined)
        return tracked;
    const rec = state.records.get(recordKeyStr);
    return rec?.passed && !rec.inherited ? 1 : 0;
}
function hasTierceBadge(s, groupId) {
    const season = s.config.combat.rows.seasons.find(r => r.ID === groupId);
    if (!season?.Tierce)
        return false;
    const tierce = s.config.getChallengeTierce(season.Tierce);
    if (!tierce)
        return false;
    return !!(0, seasons_1.progress)(s).records.get('tierce:' + groupId + ':' + tierce.ID)?.targets?.includes(tierce.ChallengeTierceTargetID);
}
function hasEverEarnedBadge(s, mode) {
    for (const season of s.config.combat.rows.seasons) {
        if (season.Tierce && (0, seasons_1.modeOf)(season.ID) === mode && hasTierceBadge(s, season.ID))
            return true;
    }
    return false;
}
function autoSettleMaxLevel(s, groupId) {
    const rows = s.config.combat.rows;
    const season = rows.seasons.find(r => r.ID === groupId);
    const mode = (0, seasons_1.modeOf)(groupId);
    const type = season ? season.Type / 2 : mode === 'pf' ? 2 : mode === 'as' ? 3 : 1;
    const cfg = rows.autoSettle.find(r => r.Type === type);
    if (!cfg)
        return mode === 'moc' ? 9 : 3;
    let cap = cfg.Base;
    if (season?.Tierce)
        cap += hasEverEarnedBadge(s, mode) ? cfg.WithBadge : cfg.WithoutBadge;
    return cap;
}
function historyMaxLevel(s, mode) {
    const { seasons, maze } = s.config.combat.rows;
    const scheduled = new Set(seasons.filter(r => r.ScheduleID && (0, seasons_1.modeOf)(r.ID) === mode).map(r => r.ID));
    return maze.reduce((max, row) => scheduled.has(row.GroupID) ? Math.max(max, row.Floor ?? 0) : max, 0);
}
function autoSettleLimit(s, group) {
    return Math.min(historyMaxLevel(s, (0, seasons_1.modeOf)(group)), autoSettleMaxLevel(s, group));
}
function sharedStars(d, group, id, targets, mask) {
    const key = 'maze:' + group + ':' + id;
    const old = d.records.get(key);
    const merged = (old?.stars ?? 0) | mask;
    if (old?.passed && old.stars === merged)
        return false;
    d.records.set(key, {
        ...old ?? { rounds: 0, scores: [], teams: [], buffs: [], deaths: 0, inherited: true },
        passed: true, stars: merged, targets: targets.filter((_, i) => merged & (1 << i))
    });
    return !old?.passed;
}
function saveRecord(s, r, record) {
    const result = { better: false, extraFloors: [], colorReward: false, mergedStars: 0 };
    if (r.kind === 'journey' || (r.kind === 'tierce' && r.single) || (r.kind === 'maze' && r.practice))
        return result;
    const name = (0, challenge_mgr_1.recordKey)(r), old = (0, seasons_1.progress)(s).records.get(name);
    const countAttempt = r.kind === 'maze' || r.kind === 'tierce';
    const boss = r.kind === 'maze' && r.mode === 'as' && r.stageResults.length === 2;
    if (!record.passed && !boss) {
        if (countAttempt)
            (0, seasons_1.changeProgress)(s, d => d.challengeAttempts.set(name, attemptCount(s, name) + 1));
        return result;
    }
    result.better = record.passed && betterThan(r, record, old);
    if (r.kind === 'peak') {
        const group = s.config.challengePeakGroupConfig.get(r.group);
        if (group.PreLevelIDList.includes(r.id)) {
            if (old && (!(0, challenge_equipment_1.sameBuild)(old.gear?.[0], record.gear?.[0]) || !!(old.stars & ~record.stars))) {
                r.pendingRecord = record;
                result.better = false;
            }
            else if (result.better)
                acceptKnight(s, r, record);
        }
        else if (result.better)
            (0, seasons_1.changeProgress)(s, d => d.records.set(name, record));
        return result;
    }
    const third = r.kind === 'tierce' && s.config.getChallengeTierce(r.id);
    const row = s.config.getChallenge(third ? third.PreChallengeMazeID : r.id);
    const mergedStars = record.passed ? record.stars | (old?.stars ?? 0) : (old?.stars ?? 0);
    result.mergedStars = mergedStars;
    const skip = record.passed && mergedStars === 7 && row.Floor > 1 && row.Floor <= autoSettleLimit(s, r.group);
    const nextAttempt = attemptCount(s, name) + 1;
    (0, seasons_1.changeProgress)(s, d => {
        if (countAttempt)
            d.challengeAttempts.set(name, nextAttempt);
        if (boss)
            d.bossLineups.set(name, record);
        if (!record.passed)
            return;
        const best = result.better ? record : old;
        d.records.set(name, { ...best, stars: mergedStars,
            targets: [...new Set([...(old?.targets ?? []), ...record.targets])] });
        if (third) {
            if (sharedStars(d, r.group, row.ID, row.ChallengeTargetID, record.stars))
                result.extraFloors.push(row.ID);
            const color = third.ChallengeTierceTargetID;
            result.colorReward = record.targets.includes(color) && !old?.targets.includes(color);
        }
        if (skip)
            for (const prior of s.config.combat.rows.maze) {
                if (prior.GroupID === r.group && prior.Floor > 0 && prior.Floor < row.Floor &&
                    sharedStars(d, r.group, prior.ID, prior.ChallengeTargetID, 7))
                    result.extraFloors.push(prior.ID);
            }
    });
    return result;
}
