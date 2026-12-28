"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.challengeState = challengeState;
exports.currentRun = currentRun;
exports.currentPhase = currentPhase;
exports.isChallengeMode = isChallengeMode;
exports.challengeStageId = challengeStageId;
exports.challengeBlessings = challengeBlessings;
exports.challengeAvatarIds = challengeAvatarIds;
exports.challengeBuffId = challengeBuffId;
exports.loadStageInfo = loadStageInfo;
exports.resetChallengeState = resetChallengeState;
exports.teamIds = teamIds;
exports.validTeams = validTeams;
exports.makeRun = makeRun;
exports.mazeRun = mazeRun;
exports.regularKingAvailable = regularKingAvailable;
exports.kingIsHard = kingIsHard;
exports.peakRun = peakRun;
exports.journeyRun = journeyRun;
exports.phaseLineup = phaseLineup;
exports.carryVitals = carryVitals;
exports.lineups = lineups;
exports.sum = sum;
exports.snapshot = snapshot;
exports.tierceView = tierceView;
exports.trackScene = trackScene;
exports.activate = activate;
exports.retry = retry;
exports.recordKey = recordKey;
const challenge_equipment_1 = require("./challenge-equipment");
const lineup_mgr_1 = require("./lineup_mgr");
const avatar_mgr_1 = require("./avatar_mgr");
const scene_mgr_1 = require("./scene_mgr");
const seasons_1 = require("./seasons");
const sessions = new WeakMap();
function challengeState(s) {
    let state = sessions.get(s);
    if (!state)
        sessions.set(s, (state = {}));
    return state;
}
function currentRun(s) {
    return challengeState(s).run;
}
function currentPhase(s) {
    const r = currentRun(s);
    return r?.phases[r.index];
}
function isChallengeMode(s) {
    return !!currentRun(s);
}
function challengeStageId(s) {
    return currentRun(s)?.currentEvent ?? 0;
}
function challengeBlessings(s) {
    return currentPhase(s)?.tags ?? [];
}
function challengeAvatarIds(s) {
    return currentPhase(s)?.lineup ?? challengeState(s).draft?.lineup ?? [];
}
function challengeBuffId(s) {
    return currentPhase(s)?.buffId ?? challengeState(s).draft?.buffId ?? 0;
}
function loadStageInfo(s, id, index) {
    challengeState(s).draft = (0, seasons_1.progress)(s).stageMap.get(id)?.[index];
}
function resetChallengeState(s) {
    const st = challengeState(s);
    delete st.run;
    delete st.draft;
    s.challengeId = s.challengePeakId = s.challengeTierceId = 0;
    if (s.state) {
        s.state.currentChallengeId = 0;
        s.state.challengePeakActive = false;
    }
}
function teamIds(list = []) {
    return list.map((x) => Number(x?.id ?? x));
}
function validTeams(s, teams, trialIds = new Set()) {
    const seen = new Set();
    return (teams.length > 0 &&
        teams.every((t) => t.lineup.length > 0 &&
            t.lineup.length <= 4 &&
            t.lineup.every((id) => {
                const base = (0, scene_mgr_1.getBaseAvatarId)(id);
                if (!Number.isInteger(id) ||
                    id <= 0 ||
                    seen.has(base) ||
                    (!trialIds.has(id) && !s.data.getDataJson().avatar((0, avatar_mgr_1.currentPathId)(s, id))))
                    return false;
                seen.add(base);
                return true;
            })));
}
function makeRun(kind, mode, group, id, phases, limit, targets, index = 0, single = false, hard = false) {
    return {
        kind,
        mode,
        group,
        id,
        phases,
        limit,
        targets,
        index,
        single,
        hard,
        status: 1,
        cleared: [],
        stageResults: [],
        scores: phases.map(() => 0),
        rounds: phases.map(() => 0),
        deaths: phases.map(() => 0),
    };
}
function mazeRoom(row, i, third) {
    if (i === 2 && third)
        return {
            entry: third.MapEntranceID,
            group: third.MazeGroupID,
            events: third.EventIDList,
            monsters: third.NpcMonsterIDList,
            instances: third.ConfigList,
        };
    return i === 0
        ? {
            entry: row.MapEntranceID,
            group: row.MazeGroupID1,
            events: row.EventIDList1,
            monsters: row.NpcMonsterIDList1,
            instances: row.ConfigList1,
        }
        : {
            entry: row.MapEntranceID2,
            group: row.MazeGroupID2,
            events: row.EventIDList2,
            monsters: row.NpcMonsterIDList2,
            instances: row.ConfigList2,
        };
}
function mazeRun(s, id, teams, tierce = false, index = 0, single = false, practice = false) {
    const third = tierce ? s.config.getChallengeTierce(id) : undefined;
    const row = s.config.getChallenge(tierce ? third?.PreChallengeMazeID : id);
    if (!row || !(0, seasons_1.inSeason)(s, row.GroupID) || (tierce && !third))
        return;
    const mode = (0, seasons_1.modeOf)(row.GroupID);
    const count = tierce ? 3 : row.StageNum;
    if (index < 0 || index >= count || !Number.isInteger(index))
        return;
    if (teams.length !== count || !validTeams(s, single ? [teams[index]] : teams))
        return;
    const catalog = s.config.combat.rows;
    const story = catalog.story.find((r) => r.ID === row.ID);
    const pf = catalog.pfBuff.find((r) => r.GroupID === row.GroupID);
    const boss = catalog.asBuff.find((r) => r.GroupID === row.GroupID);
    const phases = [];
    for (let i = 0; i < count; i++) {
        const team = teams[i], buff = team.buffId;
        const allowed = mode === 'pf'
            ? [...(pf?.BuffList ?? []), ...(pf?.Sub ?? [])]
            : mode === 'as'
                ? [boss?.BuffList1, boss?.BuffList2, boss?.BuffList3][i]
                : [];
        if ((!single || i === index) && buff && !allowed?.includes(buff))
            return;
        const tags = [...new Set([row.MazeBuffID, buff].filter(Boolean))];
        phases.push({
            ...mazeRoom(row, i, third),
            buffId: buff,
            lineup: team.lineup.map((id) => (0, avatar_mgr_1.currentPathId)(s, id)),
            tags,
            targets: third?.BattleTargetID ?? story?.BattleTargetID ?? [],
        });
    }
    const run = makeRun(tierce ? 'tierce' : 'maze', mode, row.GroupID, id, phases, third?.Rounds ?? story?.TurnLimit ?? row.ChallengeCountDown ?? 30, third?.ChallengeTargetID ?? row.ChallengeTargetID, index, single);
    if (practice)
        run.practice = true;
    run.clearScore = third?.ClearScore ?? story?.ClearScore;
    if (mode === 'as' && !tierce) {
        for (const phase of phases) {
            if (phase.lineup.length)
                phase.gear = (0, challenge_equipment_1.captureEquipment)(s, phase.lineup);
        }
    }
    return run;
}
function regularKingAvailable(_s, _group) {
    return true;
}
function kingIsHard(s, group) {
    return !!(0, seasons_1.progress)(s).peakHard.get(group.ID);
}
function peakRun(s, id, ids, buffId) {
    const group = s.config.challengePeakGroupConfig.get((0, seasons_1.selected)(s, 'peak'));
    const peak = s.config.getChallengePeak(id);
    const isBoss = group?.BossLevelID === id;
    if (!peak || !group || !(isBoss || group.PreLevelIDList.includes(id)))
        return;
    const boss = s.config.challengePeakBossConfig.get(id);
    if (buffId && !boss?.BuffList?.includes(buffId))
        return;
    const hard = isBoss && kingIsHard(s, group);
    const saved = (0, seasons_1.progress)(s);
    const team = ids.length
        ? ids
        : saved.peakTeams.get(id) ??
            saved.records.get('peak:' + group.ID + ':' + id + (hard ? ':hard' : ''))?.teams[0] ??
            [];
    if (!isBoss) {
        const other = group.PreLevelIDList.filter((otherId) => otherId !== id)
            .flatMap((otherId) => saved.peakTeams.get(otherId) ?? saved.records.get('peak:' + group.ID + ':' + otherId)?.teams[0] ?? [])
            .map(scene_mgr_1.getBaseAvatarId);
        if (team.some((avatar) => other.includes((0, scene_mgr_1.getBaseAvatarId)(avatar))))
            return;
    }
    if (!validTeams(s, [{ lineup: team, buffId }]))
        return;
    const events = hard ? boss.HardEventIDList : peak.EventIDList;
    const monsters = events.map((e) => {
        const wave = s.config.getStage(e)?.MonsterList.at(-1) ?? [];
        const models = wave.map((mid) => (mid >= 100000000 ? Math.floor(mid / 100) : mid));
        const priority = (id, i) => (Math.floor(id / 1000) % 10) * 10 - Math.abs(i - Math.floor(models.length / 2));
        return models.reduce((best, id, i) => (priority(id, i) > priority(best, models.indexOf(best)) ? id : best), 0);
    });
    const rules = s.config.combat.rows.rules;
    const limit = hard ? rules.hardTurns : isBoss ? rules.bossTurns : rules.mobTurns;
    return makeRun('peak', 'peak', group.ID, id, [
        {
            entry: 3013501,
            group: 8,
            events,
            monsters,
            instances: [200001],
            lineup: team.map((id) => (0, avatar_mgr_1.currentPathId)(s, id)),
            gear: (0, challenge_equipment_1.captureEquipment)(s, team.map(id => (0, avatar_mgr_1.currentPathId)(s, id))),
            buffId,
            tags: [...new Set([...(hard ? boss.HardTagList : peak.TagList), buffId].filter(Boolean))],
            targets: hard ? [boss.HardTarget] : peak.NormalTargetList.slice(),
        },
    ], limit, peak.NormalTargetList, 0, false, hard);
}
function journeyRun(s, group, node, ids, trialIds) {
    const rows = s.config.combat.rows;
    const season = rows.horiz.find((r) => r.ID === group);
    if (!season ||
        group !== (0, seasons_1.selected)(s, 'journey') ||
        !rows.routes.some((r) => season.Groups.includes(r.ID) && r.Nodes.includes(node)) ||
        !validTeams(s, [{ lineup: ids, buffId: 0 }], trialIds))
        return;
    const row = rows.nodes.find((r) => r.ID === node);
    if (!row)
        return;
    return makeRun('journey', 'journey', group, node, [
        {
            lineup: ids.map((id) => (0, avatar_mgr_1.currentPathId)(s, id)),
            buffId: 0,
            entry: row.MapEntranceID,
            group: row.MazeGroupID,
            monsters: row.NpcMonsterIDList,
            instances: row.ConfigList,
            events: row.EventIDList,
            tags: [...row.Tags, ...row.Buffs].filter(Boolean),
            targets: [row.Target1, row.Target2],
        },
    ], 30, [row.Target1, row.Target2]);
}
function phaseLineup(run, i = run.index) {
    const phase = run.phases[i];
    const lineup = (0, lineup_mgr_1.buildLineup)({
        avatarIds: phase.lineup,
        leaderSlot: phase.leaderSlot,
        extraLineupType: [1, 3, 4][i] ?? 1,
    });
    if (phase.mp !== undefined)
        lineup.mp = phase.mp;
    for (const member of lineup.avatarList) {
        const vitals = phase.vitals?.get((0, scene_mgr_1.getBaseAvatarId)(member.id));
        member.hp = vitals?.hp ?? 10000;
        member.spBar.curSp = vitals?.sp ?? 5000;
    }
    return lineup;
}
function carryVitals(phase, avatars) {
    const roster = new Set(phase.lineup.map(scene_mgr_1.getBaseAvatarId));
    const percent = (value, max, otherwise) => Number.isFinite(value) && Number.isFinite(max) && max > 0
        ? Math.min(10000, Math.max(0, Math.round((value / max) * 10000)))
        : otherwise;
    if (!phase.vitals)
        phase.vitals = new Map();
    for (const unit of avatars) {
        const id = (0, scene_mgr_1.getBaseAvatarId)(unit.id), st = unit.avatarStatus;
        if (!roster.has(id) || !st)
            continue;
        const old = phase.vitals.get(id);
        phase.vitals.set(id, {
            hp: percent(st.leftHp, st.maxHp, old?.hp ?? 10000),
            sp: percent(st.leftSp, st.maxSp, old?.sp ?? 5000),
        });
    }
}
function lineups(run) {
    if (run.kind === 'maze' && run.single)
        return [phaseLineup(run)];
    return run.phases.map((_, i) => phaseLineup(run, i)).filter((l) => l.avatarList.length);
}
function sum(values) {
    return values.reduce((x, y) => x + y, 0);
}
function snapshot(run) {
    const buffs = run.phases.map((p) => p.buffId);
    return {
        challengeId: run.id,
        status: run.status,
        roundCount: sum(run.rounds),
        deadAvatarNum: sum(run.deaths),
        scoreId: run.scores[0],
        scoreTwo: run.scores[1] ?? 0,
        extraLineupType: phaseLineup(run).extraLineupType,
        stageInfo: run.mode === 'pf'
            ? { curStoryBuffs: { buffList: buffs } }
            : run.mode === 'as'
                ? { curBossBuffs: { buffList: buffs, challengeBossConst: 1 } }
                : undefined,
    };
}
function tierceView(run) {
    return { challengeId: run.id, stageIndex: run.index, isSingleStage: run.single, lineupList: lineups(run) };
}
function trackScene(s, scene) {
    const { planeId, floorId, entryId, leaderEntityId, gameModeType } = scene;
    s.scene = {
        planeId,
        floorId,
        entryId,
        leaderEntityId,
        gameModeType,
        entityIds: (0, scene_mgr_1.collectEntityIds)(scene),
        monsterEvents: (0, scene_mgr_1.collectMonsterEvents)(scene),
    };
}
function activate(s, run) {
    const checked = run?.single ? [run.phases[run.index]].filter(Boolean) : run?.phases;
    if (!run ||
        s.battle ||
        !checked?.length ||
        checked.some((p) => {
            const room = s.config.combat.room(p.entry, p.group);
            return (!room ||
                !p.events?.length ||
                p.events.some((e, i) => !p.monsters?.[i] ||
                    !room.monsters[p.instances?.[i]] ||
                    !s.config.getStage(e)?.MonsterList?.length));
        }))
        return false;
    const phase = run.phases[run.index];
    if (!phase.lineup.length)
        return false;
    run.scene = (0, scene_mgr_1.createChallengeScene)(phase.lineup, phase, s.state.uid, run.cleared);
    if (phase.leaderSlot)
        run.scene.leaderEntityId = 100000 + (0, scene_mgr_1.getBaseAvatarId)(phase.lineup[phase.leaderSlot]);
    run.currentEvent = phase.events.find((e) => !run.cleared.includes(e));
    resetChallengeState(s);
    challengeState(s).run = run;
    if (run.kind === 'peak')
        s.challengePeakId = run.id;
    else if (run.kind === 'tierce')
        s.challengeTierceId = run.id;
    else
        s.challengeId = run.id;
    s.state.currentChallengeId = run.id;
    s.state.challengePeakActive = run.kind === 'peak';
    s.lineups[0] = [...phase.lineup];
    trackScene(s, run.scene);
    return true;
}
function retry(s, run) {
    if (!run || s.battle)
        return false;
    const i = run.index;
    run.rounds[i] = run.scores[i] = run.deaths[i] = 0;
    delete run.phases[i].vitals;
    delete run.phases[i].mp;
    delete run.phases[i].leaderSlot;
    run.status = 1;
    delete run.journeySettlement;
    delete run.journeyFirstClear;
    delete run.waitingNext;
    delete run.pendingRecord;
    delete run.finalTargets;
    delete run.confirmed;
    run.stageResults = run.stageResults.filter(stage => stage.stageIndex !== i);
    run.cleared = [];
    return activate(s, run);
}
function recordKey(run) {
    return run.kind + ':' + run.group + ':' + run.id + (run.hard ? ':hard' : '');
}
