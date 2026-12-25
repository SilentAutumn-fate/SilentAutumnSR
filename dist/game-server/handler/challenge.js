"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetChallengeCsReq = onGetChallengeCsReq;
exports.onGetChallengeGroupStatisticsCsReq = onGetChallengeGroupStatisticsCsReq;
exports.onLeaveChallengeCsReq = onLeaveChallengeCsReq;
exports.onLeaveChallengePeakCsReq = onLeaveChallengePeakCsReq;
exports.onLeaveChallengeTierceCsReq = onLeaveChallengeTierceCsReq;
exports.onStartChallengeCsReq = onStartChallengeCsReq;
exports.onGetCurChallengeCsReq = onGetCurChallengeCsReq;
exports.onTakeChallengeCumulativeRewardCsReq = onTakeChallengeCumulativeRewardCsReq;
exports.onGetChallengeTierceDataCsReq = onGetChallengeTierceDataCsReq;
exports.onGetCurChallengePeakCsReq = onGetCurChallengePeakCsReq;
exports.onGetChallengePeakDataCsReq = onGetChallengePeakDataCsReq;
exports.onStartChallengePeakCsReq = onStartChallengePeakCsReq;
exports.onGetChallengeTierceControllerCsReq = onGetChallengeTierceControllerCsReq;
exports.onReStartChallengePeakCsReq = onReStartChallengePeakCsReq;
exports.onSetChallengePeakMobLineupAvatarCsReq = onSetChallengePeakMobLineupAvatarCsReq;
exports.onSetChallengePeakBossHardModeCsReq = onSetChallengePeakBossHardModeCsReq;
exports.onGetFriendBattleRecordDetailCsReq = onGetFriendBattleRecordDetailCsReq;
exports.onStartChallengeTierceCsReq = onStartChallengeTierceCsReq;
exports.onSetChallengeTierceLineupCsReq = onSetChallengeTierceLineupCsReq;
const cmdId_1 = require("../../proto/cmdId");
const loadDataInGame_1 = require("../../data/loadDataInGame");
const avatar_mgr_1 = require("../manager/avatar_mgr");
const scene_mgr_1 = require("../manager/scene_mgr");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const value_1 = require("../scene/commands/value");
const AVATAR_FORMAL_TYPE = 3;
const AVATAR_UPGRADE_AVAILABLE_TYPE = 6;
const BATTLE_END_WIN = 1;
const ENTER_SCENE_REASON_NONE = 0;
const SHOWCASE_STARS = 7;
const SHOWCASE_TAKEN_REWARD = 42;
const SHOWCASE_MAX_LEVEL = 12;
const SHOWCASE_REWARD_DISPLAY_TYPE = 101212;
const STORY_MAX_LEVEL = 4;
const STORY_REWARD_DISPLAY_TYPE = 101404;
const PF_SCORE_ID = 40000;
const AS_SCORE_ID = 4000;
const REWARD_STARS_MOC = 36;
const REWARD_STARS_STORY = 12;
const TIERCE_STAGE_COUNT = 3;
const TIERCE_TRAILER_AVATAR_ID = 1508;
const PEAK_TARGET_KING = [3003, 3004, 3005];
const PEAK_STAR_REWARDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PEAK_SHOWCASE_AVATARS = [1508];
const PEAK_COUNT_OF_PEAKS = 3;
const PEAK_OBTAINED_STARS = 9;
const PEAK_UPDATE_COUNT_OF_PEAKS = 3;
const PEAK_UPDATE_OBTAINED_STARS = 9;
const FRIEND_RECORD_AVATAR_ID = 1508;
const FRIEND_RECORD_AVATAR_LEVEL = 80;
const LEAVE_SCENE = [20503, 20503001, 2050301, 1029];
const LEAVE_TIERCE_SCENES = [
    [10000, 10000000, 100000104, 2206],
    [10202, 10202001, 102020107, 0],
    [10304, 10304001, 1030402, 0],
];
function lineupIds(list) {
    return (list ?? []).map((avatar) => avatar?.id ?? 0);
}
function sceneEntities(sceneInfo) {
    const out = [];
    for (const group of sceneInfo?.entityGroupList ?? []) {
        for (const entity of group?.entityList ?? [])
            out.push(entity);
    }
    return out;
}
async function sendActorMotions(session, sceneInfo) {
    const motion = (0, scene_mgr_1.getAnchorMotion)(sceneInfo?.entryId ?? 0);
    if (!motion)
        return;
    for (const entity of sceneEntities(sceneInfo)) {
        if (!entity?.actor)
            continue;
        await session.sendMessage(cmdId_1.CmdID.CmdSceneEntityMoveScNotify, {
            entityId: entity.entityId,
            entryId: sceneInfo.entryId,
            motion,
        });
    }
}
async function rememberScene(session, sceneInfo, planeId, floorId, entryId, persist) {
    session.scene = {
        planeId,
        floorId,
        entryId,
        leaderEntityId: sceneInfo?.leaderEntityId ?? 0,
        gameModeType: sceneInfo?.gameModeType ?? 1,
        entityIds: (0, scene_mgr_1.collectEntityIds)(sceneInfo),
        monsterEvents: (0, scene_mgr_1.collectMonsterEvents)(sceneInfo),
    };
    if (!persist)
        return;
    const dataInGame = session.data.getDataInGame();
    if (!planeId || !entryId || !session.challengeId)
        return;
    dataInGame.scene = new loadDataInGame_1.SceneJson(planeId, floorId, entryId);
    const spawn = (0, scene_mgr_1.leaderMotion)(sceneInfo);
    dataInGame.position = spawn?.pos
        ? new loadDataInGame_1.PositionJson(spawn.pos.x ?? 0, spawn.pos.y ?? 0, spawn.pos.z ?? 0, spawn.rot?.y ?? 0)
        : new loadDataInGame_1.PositionJson(0, 0, 0, 0);
    await session.data.saveDataInGame();
}
async function leaveChallenge(session, scene, responseCmdId) {
    const [planeId, floorId, entryId, teleportId] = scene;
    const lineup = (0, avatar_mgr_1.buildLineup)(session);
    const avatarIds = (lineup.avatarList ?? []).map((avatar) => avatar.id);
    const sceneInfo = (0, scene_mgr_1.createScene)(planeId, floorId, entryId, teleportId, avatarIds);
    await session.sendMessage(cmdId_1.CmdID.CmdQuitBattleScNotify, {});
    await session.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        reason: ENTER_SCENE_REASON_NONE,
        lineup,
        scene: sceneInfo,
    });
    session.battle = null;
    (0, challenge_mgr_1.resetChallengeState)(session);
    await session.sendRsp(responseCmdId, { retcode: 0 });
    await rememberScene(session, sceneInfo, planeId, floorId, entryId, true);
}
async function onGetChallengeCsReq(_req, session) {
    const challengeList = [];
    const maxLevelList = [];
    for (const challengeConf of session.config.challengeConfig.values()) {
        const challenge = {
            challengeId: challengeConf.ID,
            star: SHOWCASE_STARS,
            takenReward: SHOWCASE_TAKEN_REWARD,
            scoreId: 0,
            scoreTwo: 0,
        };
        const history = {
            level: SHOWCASE_MAX_LEVEL,
            rewardDisplayType: SHOWCASE_REWARD_DISPLAY_TYPE,
        };
        if (challengeConf.ID > 20000) {
            history.level = STORY_MAX_LEVEL;
            history.rewardDisplayType = STORY_REWARD_DISPLAY_TYPE;
            if (challengeConf.ID < 30000) {
                challenge.scoreId = PF_SCORE_ID;
                challenge.scoreTwo = PF_SCORE_ID;
            }
        }
        maxLevelList.push(history);
        challengeList.push(challenge);
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetChallengeScRsp, { retcode: 0, challengeList, maxLevelList });
}
async function onGetChallengeGroupStatisticsCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetChallengeGroupStatisticsScRsp, {
        retcode: 0,
        groupId: req?.groupId ?? 0,
    });
}
async function onLeaveChallengeCsReq(_req, session) {
    await leaveChallenge(session, LEAVE_SCENE, cmdId_1.CmdID.CmdLeaveChallengeScRsp);
}
async function onLeaveChallengePeakCsReq(_req, session) {
    await leaveChallenge(session, LEAVE_SCENE, cmdId_1.CmdID.CmdLeaveChallengePeakScRsp);
}
async function onLeaveChallengeTierceCsReq(_req, session) {
    const mode = (0, challenge_mgr_1.challengeMode)(session);
    const scene = LEAVE_TIERCE_SCENES[mode] ?? LEAVE_TIERCE_SCENES[2];
    await leaveChallenge(session, scene, cmdId_1.CmdID.CmdLeaveChallengeTierceScRsp);
}
async function onStartChallengeCsReq(req, session) {
    if ((0, value_1.isCustomMode)(session)) {
        (0, challenge_mgr_1.setChallengeId)(session, (0, value_1.getCustomChallengeId)(session));
        (0, challenge_mgr_1.setChallengeBuffId)(session, (0, value_1.getCustomBuffId)(session));
        const list = (0, value_1.isFirstChallengeNode)(session)
            ? req?.avatarLineupFirst
            : req?.avatarLineupSecond;
        (0, challenge_mgr_1.appendChallengeAvatars)(session, lineupIds(list));
    }
    else {
        const challengeId = req?.challengeId ?? 0;
        (0, challenge_mgr_1.setChallengeId)(session, challengeId);
        const stageInfo = req?.stageInfo;
        if ((0, value_1.isFirstChallengeNode)(session)) {
            (0, challenge_mgr_1.appendChallengeAvatars)(session, lineupIds(req?.avatarLineupFirst));
            if (stageInfo) {
                if ((0, challenge_mgr_1.isPureFiction)(challengeId)) {
                    (0, challenge_mgr_1.setChallengeBuffId)(session, stageInfo.storyInfo?.buffOne ?? 0);
                }
                if ((0, challenge_mgr_1.isApocalypticShadow)(challengeId)) {
                    (0, challenge_mgr_1.setChallengeBuffId)(session, stageInfo.bossInfo?.buffOne ?? 0);
                }
            }
        }
        else {
            (0, challenge_mgr_1.appendChallengeAvatars)(session, lineupIds(req?.avatarLineupSecond));
            if (stageInfo) {
                if ((0, challenge_mgr_1.isPureFiction)(challengeId)) {
                    (0, challenge_mgr_1.setChallengeBuffId)(session, stageInfo.storyInfo?.buffTwo ?? 0);
                }
                if ((0, challenge_mgr_1.isApocalypticShadow)(challengeId)) {
                    (0, challenge_mgr_1.setChallengeBuffId)(session, stageInfo.bossInfo?.buffTwo ?? 0);
                }
            }
        }
    }
    const roster = (0, challenge_mgr_1.challengeAvatarIds)(session);
    const lineupInfo = (0, challenge_mgr_1.createChallengeLineup)(session, roster);
    const curChallenge = (0, challenge_mgr_1.createChallenge)(session, (0, challenge_mgr_1.currentChallengeId)(session), (0, challenge_mgr_1.challengeBuffId)(session));
    const ids = (0, challenge_mgr_1.challengeSceneIds)(session);
    const sceneInfo = (0, scene_mgr_1.createChallengeScene)(roster, ids[0], ids[1], ids[2], ids[3], ids[4], ids[5], ids[6]);
    (0, challenge_mgr_1.enterChallengeMode)(session);
    session.challengeId = (0, challenge_mgr_1.currentChallengeId)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdStartChallengeScRsp, {
        retcode: 0,
        scene: sceneInfo,
        curChallenge,
        lineupList: [lineupInfo],
    });
    await sendActorMotions(session, sceneInfo);
    await rememberScene(session, sceneInfo, ids[0], ids[1], ids[2], false);
}
async function onGetCurChallengeCsReq(_req, session) {
    const lineupInfo = (0, challenge_mgr_1.createChallengeLineup)(session, (0, challenge_mgr_1.challengeAvatarIds)(session));
    const curChallenge = (0, challenge_mgr_1.createChallenge)(session, (0, challenge_mgr_1.currentChallengeId)(session), (0, challenge_mgr_1.challengeBuffId)(session));
    const rsp = { retcode: 0 };
    if ((0, challenge_mgr_1.isChallengeMode)(session)) {
        rsp.curChallenge = curChallenge;
        rsp.lineupList = [lineupInfo];
    }
    else {
        console.log('NOT ON CHALLENGE');
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetCurChallengeScRsp, rsp);
}
async function onTakeChallengeCumulativeRewardCsReq(req, session) {
    const groupId = req?.groupId ?? 0;
    await session.sendRsp(cmdId_1.CmdID.CmdTakeChallengeCumulativeRewardScRsp, {
        retcode: 0,
        groupId,
        takenRewardList: [
            {
                starCount: groupId > 2000 ? REWARD_STARS_STORY : REWARD_STARS_MOC,
            },
        ],
    });
}
async function onGetChallengeTierceDataCsReq(_req, session) {
    const challengeInfoList = [];
    for (const info of session.config.challengeTierceConfig.values()) {
        const targets = info.ChallengeTargetID ?? [];
        const data = {
            challengeId: info.ID,
            FCJGHHILDEK: true,
            finishedTargetList: [
                ...(Array.isArray(targets) ? targets : []),
                info.ChallengeTierceTargetID,
            ],
            HGKCEEOONGA: [],
            MOGEEAJCFNO: [],
        };
        const scoreId = (0, challenge_mgr_1.isPureFiction)(info.ID)
            ? PF_SCORE_ID
            : (0, challenge_mgr_1.isApocalypticShadow)(info.ID)
                ? AS_SCORE_ID
                : 0;
        for (let index = 0; index < TIERCE_STAGE_COUNT; index++) {
            data.HGKCEEOONGA.push({
                endStatus: BATTLE_END_WIN,
                stageIndex: index,
                scoreId,
            });
            data.MOGEEAJCFNO.push({
                stageIndex: index,
                tierceAvatarIdList: [
                    {
                        id: TIERCE_TRAILER_AVATAR_ID + index,
                        avatarType: AVATAR_FORMAL_TYPE,
                        assistUid: 0,
                    },
                ],
                buffId: 0,
            });
        }
        challengeInfoList.push(data);
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetChallengeTierceDataScRsp, {
        retcode: 0,
        challengeInfoList,
    });
}
async function onGetCurChallengePeakCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetCurChallengePeakScRsp, {
        retcode: 0,
        bossBuffId: 0,
        peakId: 0,
        hasPassed: false,
    });
}
async function onGetChallengePeakDataCsReq(_req, session) {
    const challengePeakGroups = [];
    let currentPeakGroupId = 0;
    for (const { group, boss } of (0, challenge_mgr_1.peakGroupsWithBoss)(session)) {
        const buffId = (boss.BuffList ?? [])[0] ?? 0;
        challengePeakGroups.push({
            peakGroupId: group.ID,
            takenStarRewards: [...PEAK_STAR_REWARDS],
            countOfPeaks: PEAK_COUNT_OF_PEAKS,
            obtainedStars: PEAK_OBTAINED_STARS,
            peaks: [],
            peakBoss: {
                finishedTargetList: [...PEAK_TARGET_KING],
                hardModeHasPassed: true,
                hardMode: {
                    hasPassed: true,
                    bestCycleCount: 0,
                    buffId,
                    peakAvatarIdList: [...PEAK_SHOWCASE_AVATARS],
                    LAMPCACOCHP: [...PEAK_SHOWCASE_AVATARS],
                    EBNNJAEPBGD: [],
                },
            },
        });
        currentPeakGroupId = group.ID;
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetChallengePeakDataScRsp, {
        retcode: 0,
        challengePeakGroups,
        currentPeakGroupId,
    });
}
async function onStartChallengePeakCsReq(req, session) {
    const peakAvatarIdList = req?.peakAvatarIdList ?? [];
    if (peakAvatarIdList.length !== 0) {
        (0, challenge_mgr_1.setPeakKingStage)(session, true);
        (0, challenge_mgr_1.appendChallengeAvatars)(session, peakAvatarIdList);
    }
    else {
        (0, challenge_mgr_1.setPeakKingStage)(session, false);
        (0, challenge_mgr_1.loadPeakLineup)(session, req?.peakId ?? 0);
    }
    const roster = (0, challenge_mgr_1.challengeAvatarIds)(session);
    const lineupInfo = (0, challenge_mgr_1.createPeakLineup)(session, roster);
    (0, challenge_mgr_1.createChallengePeak)(session, req?.peakId ?? 0, req?.bossBuffId ?? 0);
    const ids = (0, challenge_mgr_1.challengePeakSceneIds)(session);
    const sceneInfo = (0, scene_mgr_1.createPeakScene)(roster, ids[0], ids[1], ids[2], ids[3], ids[4], ids[5]);
    await session.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        reason: ENTER_SCENE_REASON_NONE,
        lineup: lineupInfo,
        scene: sceneInfo,
    });
    (0, challenge_mgr_1.enterChallengeMode)(session);
    session.challengePeakId = req?.peakId ?? 0;
    await sendActorMotions(session, sceneInfo);
    await session.sendRsp(cmdId_1.CmdID.CmdStartChallengePeakScRsp, { retcode: 0 });
    await rememberScene(session, sceneInfo, ids[0], ids[1], ids[2], false);
}
async function onGetChallengeTierceControllerCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetChallengeTierceControllerScRsp, { retcode: 0 });
}
async function onReStartChallengePeakCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdReStartChallengePeakScRsp, { retcode: 0 });
}
async function onSetChallengePeakMobLineupAvatarCsReq(req, session) {
    const update = {
        peakGroupId: req?.peakGroupId ?? 0,
        countOfPeaks: PEAK_UPDATE_COUNT_OF_PEAKS,
        obtainedStars: PEAK_UPDATE_OBTAINED_STARS,
        peaks: [],
    };
    for (const list of req?.lineupList ?? []) {
        const peakId = list?.peakId ?? 0;
        const peakAvatarIdList = list?.peakAvatarIdList ?? [];
        update.peaks.push({
            peakId,
            peakAvatarIdList,
            finishedTargetList: [],
            hasPassed: false,
            peakBuildList: [],
            cyclesUsed: 0,
        });
        (0, challenge_mgr_1.savePeakLineup)(session, peakId, peakAvatarIdList);
    }
    await session.sendMessage(cmdId_1.CmdID.CmdChallengePeakGroupDataUpdateScNotify, {
        challengePeakGroup: update,
    });
    await session.sendRsp(cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarScRsp, { retcode: 0 });
}
async function onSetChallengePeakBossHardModeCsReq(req, session) {
    const isHardMode = !!req?.isHardMode;
    (0, challenge_mgr_1.setChallengePeakHard)(session, isHardMode);
    await session.sendRsp(cmdId_1.CmdID.CmdSetChallengePeakBossHardModeScRsp, {
        retcode: 0,
        isHardMode,
        peakGroupId: req?.peakGroupId ?? 0,
    });
}
async function onGetFriendBattleRecordDetailCsReq(req, session) {
    const records = [];
    for (const { group, boss } of (0, challenge_mgr_1.peakGroupsWithBoss)(session)) {
        const buffId = (boss.BuffList ?? [])[0] ?? 0;
        records.push({
            groupId: group.ID,
            CDFFIGJLGMM: {
                buffId,
                peakId: group.BossLevelID,
                HAMDKIHGKGO: true,
                CFLDOMPACKI: true,
                MCJNLLBBDHN: [],
                lineup: {
                    avatarList: [
                        {
                            level: FRIEND_RECORD_AVATAR_LEVEL,
                            index: 0,
                            id: FRIEND_RECORD_AVATAR_ID,
                            avatarType: AVATAR_UPGRADE_AVAILABLE_TYPE,
                            MDOJNENGCFE: 0,
                        },
                    ],
                },
            },
            HDCHFBKDCEB: [],
        });
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetFriendBattleRecordDetailScRsp, {
        retcode: 0,
        uid: req?.uid ?? 0,
        LGIBJLFBFCG: records,
    });
}
async function onStartChallengeTierceCsReq(req, session) {
    const challengeId = req?.challengeId ?? 0;
    const isSingleStage = !!req?.isSingleStage;
    const stageIndex = req?.stageIndex ?? 0;
    console.log(`REQ CHALLENGE ID: ${challengeId}, IS SINGLE STAGE: ${isSingleStage}, ` +
        `STAGE INDEX: ${stageIndex}`);
    (0, challenge_mgr_1.setChallengeId)(session, challengeId);
    if (isSingleStage === false) {
        (0, challenge_mgr_1.saveStageInfoList)(session, challengeId, req?.stageInfoList ?? []);
    }
    (0, challenge_mgr_1.loadStageInfo)(session, challengeId, stageIndex);
    const roster = (0, challenge_mgr_1.challengeAvatarIds)(session);
    const lineupInfo = (0, challenge_mgr_1.createChallengeLineup)(session, roster);
    const curTierce = (0, challenge_mgr_1.createChallengeTierce)(session, challengeId, isSingleStage, stageIndex, (0, challenge_mgr_1.challengeBuffId)(session), lineupInfo);
    const ids = (0, challenge_mgr_1.challengeSceneIds)(session);
    const sceneInfo = (0, scene_mgr_1.createChallengeScene)(roster, ids[0], ids[1], ids[2], ids[3], ids[4], ids[5], ids[6]);
    (0, challenge_mgr_1.enterChallengeMode)(session);
    session.challengeId = challengeId;
    session.challengeTierceId = challengeId;
    await sendActorMotions(session, sceneInfo);
    await session.sendRsp(cmdId_1.CmdID.CmdStartChallengeTierceScRsp, {
        retcode: 0,
        scene: sceneInfo,
        curTierceChallenge: curTierce,
    });
    await rememberScene(session, sceneInfo, ids[0], ids[1], ids[2], false);
}
async function onSetChallengeTierceLineupCsReq(req, session) {
    (0, challenge_mgr_1.saveStageInfoList)(session, req?.challengeId ?? 0, req?.stageInfoList ?? []);
    await session.sendRsp(cmdId_1.CmdID.CmdSetChallengeTierceLineupScRsp, { retcode: 0 });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetChallengeCsReq, action: onGetChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeGroupStatisticsCsReq, action: onGetChallengeGroupStatisticsCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeCsReq, action: onStartChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengeCsReq, action: onLeaveChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengePeakCsReq, action: onLeaveChallengePeakCsReq },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengeTierceCsReq, action: onLeaveChallengeTierceCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetCurChallengeCsReq, action: onGetCurChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengePeakDataCsReq, action: onGetChallengePeakDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeTierceControllerCsReq, action: onGetChallengeTierceControllerCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetCurChallengePeakCsReq, action: onGetCurChallengePeakCsReq },
    {
        cmdId: cmdId_1.CmdID.CmdTakeChallengeCumulativeRewardCsReq,
        action: onTakeChallengeCumulativeRewardCsReq,
    },
    { cmdId: cmdId_1.CmdID.CmdStartChallengePeakCsReq, action: onStartChallengePeakCsReq },
    { cmdId: cmdId_1.CmdID.CmdReStartChallengePeakCsReq, action: onReStartChallengePeakCsReq },
    {
        cmdId: cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarCsReq,
        action: onSetChallengePeakMobLineupAvatarCsReq,
    },
    {
        cmdId: cmdId_1.CmdID.CmdSetChallengePeakBossHardModeCsReq,
        action: onSetChallengePeakBossHardModeCsReq,
    },
    { cmdId: cmdId_1.CmdID.CmdGetFriendBattleRecordDetailCsReq, action: onGetFriendBattleRecordDetailCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeTierceCsReq, action: onStartChallengeTierceCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetChallengeTierceLineupCsReq, action: onSetChallengeTierceLineupCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeTierceDataCsReq, action: onGetChallengeTierceDataCsReq },
];
//# sourceMappingURL=challenge.js.map