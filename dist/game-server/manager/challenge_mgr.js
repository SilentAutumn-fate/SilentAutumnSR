"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.challengeState = challengeState;
exports.resetChallengeState = resetChallengeState;
exports.isChallengeMode = isChallengeMode;
exports.enterChallengeMode = enterChallengeMode;
exports.challengeStageId = challengeStageId;
exports.challengeBlessings = challengeBlessings;
exports.challengeAvatarIds = challengeAvatarIds;
exports.setChallengeBuffId = setChallengeBuffId;
exports.challengeBuffId = challengeBuffId;
exports.setChallengeId = setChallengeId;
exports.currentChallengeId = currentChallengeId;
exports.challengeMode = challengeMode;
exports.isPureFiction = isPureFiction;
exports.isApocalypticShadow = isApocalypticShadow;
exports.isChallengePeakHard = isChallengePeakHard;
exports.setChallengePeakHard = setChallengePeakHard;
exports.setPeakKingStage = setPeakKingStage;
exports.challengeSceneIds = challengeSceneIds;
exports.challengePeakSceneIds = challengePeakSceneIds;
exports.calChallengePeakEventId = calChallengePeakEventId;
exports.appendChallengeAvatars = appendChallengeAvatars;
exports.buildChallengeLineup = buildChallengeLineup;
exports.createChallengeLineup = createChallengeLineup;
exports.createPeakLineup = createPeakLineup;
exports.createChallenge = createChallenge;
exports.createChallengePeak = createChallengePeak;
exports.createChallengeTierce = createChallengeTierce;
exports.saveStageInfoList = saveStageInfoList;
exports.loadStageInfo = loadStageInfo;
exports.savePeakLineup = savePeakLineup;
exports.loadPeakLineup = loadPeakLineup;
exports.peakGroupsWithBoss = peakGroupsWithBoss;
const value_1 = require("../scene/commands/value");
const CHALLENGE_STATUS_DOING = 1;
const LINEUP_CHALLENGE = 1;
const LINEUP_CHALLENGE_2 = 3;
const AVATAR_FORMAL_TYPE = 3;
const PF_SCORE_ID = 40000;
const PF_MIN_ID = 20000;
const PF_MAX_ID = 30000;
const AS_MIN_ID = 30000;
const LINEUP_MP = 5;
const LINEUP_MP_EXTENDED = 7;
const LINEUP_MP_EXTENDED_AVATAR_IDS = [1408, 1510];
const LINEUP_AVATAR_HP = 10000;
const LINEUP_SP = 10000;
const LINEUP_INDEX = 0;
const TIERCE_DEFAULT_ROSTERS = [[1508], [1509], [1510]];
function freshState() {
    return {
        blessings: [],
        onChallenge: false,
        mode: 0,
        planeId: 0,
        floorId: 0,
        entryId: 0,
        worldId: 0,
        monsterId: 0,
        eventId: 0,
        groupId: 0,
        mazeGroupId: 0,
        stageId: 0,
        challengeId: 0,
        buffId: 0,
        peakHard: true,
        onPeakKingStage: false,
        avatarIds: [],
        savedPeakLineups: new Map(),
        stageMap: new Map(),
    };
}
const stateBySession = new WeakMap();
function challengeState(session) {
    let state = stateBySession.get(session);
    if (!state) {
        state = freshState();
        stateBySession.set(session, state);
    }
    return state;
}
function resetChallengeState(session) {
    const state = challengeState(session);
    state.onChallenge = false;
    state.mode = 0;
    state.planeId = 0;
    state.floorId = 0;
    state.entryId = 0;
    state.worldId = 0;
    state.monsterId = 0;
    state.eventId = 0;
    state.groupId = 0;
    state.mazeGroupId = 0;
    state.stageId = 0;
    state.challengeId = 0;
    state.buffId = 0;
    state.blessings = [];
    state.avatarIds = [];
    session.challengeId = 0;
    session.challengePeakId = 0;
    session.challengeTierceId = 0;
}
function isChallengeMode(session) {
    return challengeState(session).onChallenge;
}
function enterChallengeMode(session) {
    challengeState(session).onChallenge = true;
}
function challengeStageId(session) {
    return challengeState(session).stageId;
}
function challengeBlessings(session) {
    return challengeState(session).blessings;
}
function challengeAvatarIds(session) {
    return challengeState(session).avatarIds;
}
function setChallengeBuffId(session, buffId) {
    challengeState(session).buffId = buffId;
}
function challengeBuffId(session) {
    return challengeState(session).buffId;
}
function setChallengeId(session, challengeId) {
    challengeState(session).challengeId = challengeId;
}
function currentChallengeId(session) {
    return challengeState(session).challengeId;
}
function challengeMode(session) {
    return challengeState(session).mode;
}
function isPureFiction(challengeId) {
    return challengeId > PF_MIN_ID && challengeId < PF_MAX_ID;
}
function isApocalypticShadow(challengeId) {
    return challengeId > AS_MIN_ID;
}
function isChallengePeakHard(session) {
    const state = challengeState(session);
    return state.peakHard && state.onPeakKingStage;
}
function setChallengePeakHard(session, hard) {
    challengeState(session).peakHard = hard;
}
function setPeakKingStage(session, on) {
    challengeState(session).onPeakKingStage = on;
}
function challengeSceneIds(session) {
    const state = challengeState(session);
    return [
        state.planeId,
        state.floorId,
        state.entryId,
        state.worldId,
        state.monsterId,
        state.eventId,
        state.groupId,
        state.mazeGroupId,
    ];
}
function challengePeakSceneIds(session) {
    const state = challengeState(session);
    return [
        state.planeId,
        state.floorId,
        state.entryId,
        state.monsterId,
        state.eventId,
        state.groupId,
        state.mazeGroupId,
    ];
}
function calChallengePeakEventId(session, eventId) {
    return isChallengePeakHard(session) ? eventId + 1 : eventId;
}
function setChallengeInfo(session, floorId, worldId, monsterId, eventId, groupId, mazeGroupId, planeId, entryId) {
    const state = challengeState(session);
    state.floorId = floorId;
    state.worldId = worldId;
    state.monsterId = monsterId;
    state.eventId = eventId;
    state.groupId = groupId;
    state.mazeGroupId = mazeGroupId;
    state.planeId = planeId;
    state.entryId = entryId;
    state.stageId = eventId;
}
function setChallengePeakInfo(session, floorId, monsterId, eventId, groupId, mazeGroupId, planeId, entryId) {
    const state = challengeState(session);
    state.floorId = floorId;
    state.monsterId = monsterId;
    state.eventId = eventId;
    state.groupId = groupId;
    state.mazeGroupId = mazeGroupId;
    state.planeId = planeId;
    state.entryId = entryId;
    state.stageId = eventId;
}
function addBlessings(session, ids) {
    challengeState(session).blessings.push(...ids);
}
function setChallengeMode(session, mode) {
    challengeState(session).mode = mode;
}
function lastId(list) {
    return list && list.length > 0 ? list[list.length - 1] : 0;
}
function appendChallengeAvatars(session, ids) {
    challengeState(session).avatarIds.push(...ids);
}
function matchingPlanes(session, floorId) {
    const planes = [];
    for (const plane of session.config.mazePlane.values()) {
        if ((plane.FloorIDList ?? []).includes(floorId))
            planes.push(plane);
    }
    return planes;
}
function lineupAvatar(json, avatarId, slot) {
    const avatar = json.avatar(avatarId);
    return {
        id: avatarId,
        slot,
        satiety: 0,
        hp: LINEUP_AVATAR_HP,
        spBar: {
            curSp: avatar?.sp_value || avatar?.sp_max || LINEUP_SP,
            maxSp: avatar?.sp_max || LINEUP_SP,
        },
        avatarType: AVATAR_FORMAL_TYPE,
    };
}
function buildChallengeLineup(session, avatarIds, extraLineupType) {
    const json = session.data.getDataJson();
    const extended = avatarIds.some((id) => LINEUP_MP_EXTENDED_AVATAR_IDS.includes(id));
    const mp = extended ? LINEUP_MP_EXTENDED : LINEUP_MP;
    const lineup = {
        mp,
        maxMp: mp,
        name: '',
        extraLineupType,
        isVirtual: false,
        leaderSlot: 0,
        avatarList: avatarIds.map((avatarId, slot) => lineupAvatar(json, avatarId, slot)),
    };
    session.lineups[LINEUP_INDEX] = [...avatarIds];
    return lineup;
}
function createChallengeLineup(session, avatarIds) {
    const type = (0, value_1.isFirstChallengeNode)(session) ? LINEUP_CHALLENGE : LINEUP_CHALLENGE_2;
    return buildChallengeLineup(session, avatarIds, type);
}
function createPeakLineup(session, avatarIds) {
    return buildChallengeLineup(session, avatarIds, LINEUP_CHALLENGE);
}
function createChallenge(session, challengeId, buffId) {
    const firstNode = (0, value_1.isFirstChallengeNode)(session);
    const curChallenge = {
        challengeId,
        scoreId: isPureFiction(challengeId) ? PF_SCORE_ID : 0,
        scoreTwo: 0,
        status: CHALLENGE_STATUS_DOING,
        extraLineupType: firstNode ? LINEUP_CHALLENGE : LINEUP_CHALLENGE_2,
    };
    const challengeConf = session.config.getChallenge(challengeId);
    if (!challengeConf)
        return curChallenge;
    const entranceId = firstNode ? challengeConf.MapEntranceID : challengeConf.MapEntranceID2;
    const entrance = session.config.getEntrance(entranceId);
    if (!entrance)
        return curChallenge;
    for (const plane of matchingPlanes(session, entrance.FloorID)) {
        if (firstNode) {
            if (isPureFiction(challengeId)) {
                const buffList = [buffId, challengeConf.MazeBuffID ?? 0];
                addBlessings(session, buffList);
                curChallenge.stageInfo = { curStoryBuffs: { buffList } };
                setChallengeMode(session, 1);
            }
            else if (isApocalypticShadow(challengeId)) {
                const buffList = [buffId, challengeConf.MazeBuffID ?? 0];
                addBlessings(session, buffList);
                curChallenge.stageInfo = {
                    curBossBuffs: { buffList, challengeBossConst: 1 },
                };
                setChallengeMode(session, 2);
            }
            setChallengeInfo(session, entrance.FloorID, plane.WorldID, lastId(challengeConf.NpcMonsterIDList1), lastId(challengeConf.EventIDList1), challengeConf.MazeGroupID1, challengeConf.MazeGroupID1, plane.PlaneID, challengeConf.MapEntranceID);
            continue;
        }
        const mazeGroupId2 = challengeConf.MazeGroupID2;
        if (mazeGroupId2 === undefined || mazeGroupId2 === null) {
            console.warn(`[challenge] challenge id ${challengeId} does not support the 2nd node; ` +
                'switch back with /node');
            continue;
        }
        if (isPureFiction(challengeId)) {
            const buffList = [challengeConf.MazeBuffID ?? 0, buffId];
            addBlessings(session, buffList);
            curChallenge.stageInfo = { curStoryBuffs: { buffList } };
            setChallengeMode(session, 1);
        }
        else if (isApocalypticShadow(challengeId)) {
            const buffList = [challengeConf.MazeBuffID ?? 0, buffId];
            addBlessings(session, buffList);
            curChallenge.stageInfo = { curBossBuffs: { buffList, challengeBossConst: 1 } };
            setChallengeMode(session, 2);
        }
        setChallengeInfo(session, entrance.FloorID, plane.WorldID, lastId(challengeConf.NpcMonsterIDList2), lastId(challengeConf.EventIDList2), mazeGroupId2, mazeGroupId2, plane.PlaneID, challengeConf.MapEntranceID2);
    }
    return curChallenge;
}
function createChallengePeak(session, peakId, buffId) {
    const peak = session.config.getChallengePeak(peakId);
    if (!peak)
        return;
    const entrance = session.config.getEntrance(peak.MapEntranceID);
    if (!entrance)
        return;
    if (buffId !== 0)
        addBlessings(session, [buffId]);
    if (isChallengePeakHard(session)) {
        for (const boss of session.config.challengePeakBossConfig.values()) {
            if (boss.ID === peakId)
                addBlessings(session, boss.HardTagList ?? []);
        }
    }
    else {
        addBlessings(session, peak.TagList ?? []);
    }
    setChallengePeakInfo(session, entrance.FloorID, lastId(peak.NpcMonsterIDList), calChallengePeakEventId(session, lastId(peak.EventIDList)), peak.MazeGroupID, peak.MazeGroupID, entrance.PlaneID, peak.MapEntranceID);
}
function tierceStageParams(challengeConf, tierce, stageIndex) {
    switch (stageIndex) {
        case 0:
            return {
                npcMonsterId: lastId(challengeConf.NpcMonsterIDList1),
                eventId: lastId(challengeConf.EventIDList1),
                mazeGroupId: challengeConf.MazeGroupID1,
                mapEntranceId: challengeConf.MapEntranceID,
            };
        case 1:
            return {
                npcMonsterId: lastId(challengeConf.NpcMonsterIDList2),
                eventId: lastId(challengeConf.EventIDList2),
                mazeGroupId: challengeConf.MazeGroupID1,
                mapEntranceId: challengeConf.MapEntranceID,
            };
        case 2:
            return {
                npcMonsterId: lastId(tierce.NpcMonsterIDList),
                eventId: lastId(tierce.EventIDList),
                mazeGroupId: challengeConf.MazeGroupID1,
                mapEntranceId: challengeConf.MapEntranceID,
            };
        default:
            return null;
    }
}
function createChallengeTierce(session, challengeId, isSingleStage, stageIndex, buffId, lineup) {
    const curTierce = {
        challengeId,
        isSingleStage,
        lineupList: [lineup],
    };
    const challengeConf = session.config.getChallenge(challengeId - 1);
    const tierce = session.config.getChallengeTierce(challengeId);
    if (!challengeConf || !tierce)
        return curTierce;
    const entrance = session.config.getEntrance(challengeConf.MapEntranceID);
    if (!entrance)
        return curTierce;
    for (const plane of matchingPlanes(session, entrance.FloorID)) {
        if (isPureFiction(challengeId)) {
            addBlessings(session, [buffId, challengeConf.MazeBuffID ?? 0]);
            setChallengeMode(session, 1);
        }
        else if (isApocalypticShadow(challengeId)) {
            addBlessings(session, [buffId, challengeConf.MazeBuffID ?? 0]);
            setChallengeMode(session, 2);
        }
        const params = tierceStageParams(challengeConf, tierce, stageIndex);
        if (!params)
            continue;
        setChallengeInfo(session, entrance.FloorID, plane.WorldID, params.npcMonsterId, params.eventId, params.mazeGroupId, params.mazeGroupId, plane.PlaneID, params.mapEntranceId);
    }
    return curTierce;
}
function saveStageInfoList(session, challengeId, stageInfoList) {
    const stages = (stageInfoList ?? []).map((info) => ({
        lineup: (info?.tierceAvatarIdList ?? info?.lineup ?? []).map((avatar) => avatar?.id ?? 0),
        buffId: info?.buffId ?? 0,
    }));
    challengeState(session).stageMap.set(challengeId, stages);
}
function loadStageInfo(session, challengeId, stageIndex) {
    const state = challengeState(session);
    const stages = state.stageMap.get(challengeId);
    if (!stages) {
        const defaults = TIERCE_DEFAULT_ROSTERS[stageIndex];
        if (!defaults)
            return;
        state.avatarIds = [...defaults];
        state.buffId = 0;
        return;
    }
    if (stageIndex >= stages.length)
        return;
    const stage = stages[stageIndex];
    state.avatarIds = [...stage.lineup];
    state.buffId = stage.buffId;
}
function savePeakLineup(session, peakId, avatarIds) {
    challengeState(session).savedPeakLineups.set(peakId, [...avatarIds]);
}
function loadPeakLineup(session, peakId) {
    const saved = challengeState(session).savedPeakLineups.get(peakId);
    if (saved)
        appendChallengeAvatars(session, saved);
}
function peakGroupsWithBoss(session) {
    const bossById = new Map();
    for (const boss of session.config.challengePeakBossConfig.values())
        bossById.set(boss.ID, boss);
    const out = [];
    for (const group of session.config.challengePeakGroupConfig.values()) {
        const boss = bossById.get(group.BossLevelID);
        if (boss)
            out.push({ group, boss });
    }
    return out;
}
//# sourceMappingURL=challenge_mgr.js.map