"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onStartCocoonStageCsReq = onStartCocoonStageCsReq;
exports.onQuickStartCocoonStageCsReq = onQuickStartCocoonStageCsReq;
exports.onQuickStartFarmElementCsReq = onQuickStartFarmElementCsReq;
exports.onStartBattleCollegeCsReq = onStartBattleCollegeCsReq;
exports.onSceneEnterStageCsReq = onSceneEnterStageCsReq;
exports.onSceneCastSkillCsReq = onSceneCastSkillCsReq;
exports.onGetCurBattleInfoCsReq = onGetCurBattleInfoCsReq;
exports.onPVEBattleResultCsReq = onPVEBattleResultCsReq;
exports.onSceneCastSkillCostMpCsReq = onSceneCastSkillCostMpCsReq;
exports.onSyncClientResVersionCsReq = onSyncClientResVersionCsReq;
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const battle_mgr_1 = require("../manager/battle_mgr");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const MONSTER_BATTLE_TYPE_TRIGGER_BATTLE = 1;
const MONSTER_BATTLE_TYPE_DIRECT_DIE_SKIP_BATTLE = 3;
const MONSTER_BATTLE_TYPE_NO_BATTLE = 4;
const IGNORE_BATTLE = [
    1509, 1504, 1501, 1414, 1405, 1404, 1225, 1321, 1314, 1312, 1305, 1302, 1217, 1108,
];
const SKIP_BATTLE = [1506, 1408, 1308, 1510];
const ATTACKER_ENTITY_OFFSET = 100000;
const MONSTER_ENTITY_THRESHOLD = 1000000;
function getBattleType(targetEntityId, attackerId, skillIndex, isChallenge) {
    if (skillIndex !== 1)
        return MONSTER_BATTLE_TYPE_TRIGGER_BATTLE;
    if (attackerId >= 1 && attackerId <= 1000)
        return MONSTER_BATTLE_TYPE_TRIGGER_BATTLE;
    if (attackerId >= ATTACKER_ENTITY_OFFSET) {
        const attackerOffset = attackerId - ATTACKER_ENTITY_OFFSET;
        if (IGNORE_BATTLE.includes(attackerOffset))
            return MONSTER_BATTLE_TYPE_NO_BATTLE;
        if (SKIP_BATTLE.includes(attackerOffset)) {
            if (isChallenge)
                return MONSTER_BATTLE_TYPE_TRIGGER_BATTLE;
            return targetEntityId > MONSTER_ENTITY_THRESHOLD
                ? MONSTER_BATTLE_TYPE_TRIGGER_BATTLE
                : MONSTER_BATTLE_TYPE_DIRECT_DIE_SKIP_BATTLE;
        }
    }
    return MONSTER_BATTLE_TYPE_TRIGGER_BATTLE;
}
async function onStartCocoonStageCsReq(req, session) {
    const battle = (0, battle_mgr_1.createBattle)(session);
    (0, battle_mgr_1.startBattle)(session, battle);
    await session.sendRsp(cmdId_1.CmdID.CmdStartCocoonStageScRsp, {
        retcode: 0,
        cocoonId: Number(req?.cocoonId ?? 0),
        propEntityId: Number(req?.propEntityId ?? 0),
        wave: Number(req?.wave ?? 0),
        battleInfo: battle,
    });
}
async function onQuickStartCocoonStageCsReq(req, session) {
    const battle = (0, battle_mgr_1.createBattle)(session);
    (0, battle_mgr_1.startBattle)(session, battle);
    await session.sendRsp(cmdId_1.CmdID.CmdQuickStartCocoonStageScRsp, {
        retcode: 0,
        cocoonId: Number(req?.cocoonId ?? 0),
        wave: Number(req?.wave ?? 0),
        battleInfo: battle,
    });
}
async function onQuickStartFarmElementCsReq(req, session) {
    const battle = (0, battle_mgr_1.createBattle)(session);
    (0, battle_mgr_1.startBattle)(session, battle);
    await session.sendRsp(cmdId_1.CmdID.CmdStartQuickFarmElementRsp, {
        retcode: 0,
        worldLevel: Number(req?.worldLevel ?? 0),
        battleInfo: battle,
    });
}
async function onStartBattleCollegeCsReq(req, session) {
    const battle = (0, battle_mgr_1.createBattle)(session);
    (0, battle_mgr_1.startBattle)(session, battle);
    await session.sendRsp(cmdId_1.CmdID.CmdStartBattleCollegeScRsp, {
        retcode: 0,
        id: Number(req?.id ?? 0),
        battleInfo: battle,
    });
}
function enterSceneBattle(session, eventId = 0) {
    const active = (0, battle_mgr_1.activeBattleInfo)(session);
    if (active)
        return active;
    const challenge = (0, challenge_mgr_1.isChallengeMode)(session) ? (0, battle_mgr_1.createChallengeStage)(session) : null;
    const battle = challenge?.monsterWaveList?.some((wave) => wave.monsterList?.length)
        ? challenge
        : (0, battle_mgr_1.createBattle)(session, eventId);
    if (!battle.battleAvatarList?.length ||
        !battle.monsterWaveList?.some((wave) => wave.monsterList?.length))
        return null;
    (0, battle_mgr_1.startBattle)(session, battle);
    return battle;
}
async function onSceneEnterStageCsReq(req, session) {
    const battleInfo = enterSceneBattle(session, Number(req?.eventId ?? 0));
    await session.sendRsp(cmdId_1.CmdID.CmdSceneEnterStageScRsp, {
        retcode: battleInfo ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_FAIL,
        battleInfo,
    });
}
async function onSceneCastSkillCsReq(req, session) {
    const attackerId = Number(req?.attackedByEntityId ?? 0);
    const skillIndex = Number(req?.skillIndex ?? 0);
    const isChallenge = (0, challenge_mgr_1.isChallengeMode)(session);
    console.log(`SKILL INDEX: ${skillIndex}`);
    console.log(`ATTACKED BY ENTITY ID: ${attackerId}`);
    let battleInfo = null;
    const monsterBattleInfo = [];
    const targetIds = new Set([
        ...(req?.assistMonsterEntityIdList ?? []),
        ...(req?.assistMonsterEntityInfo ?? []).flatMap((group) => group.entityIdList ?? []),
        ...(req?.hitTargetEntityIdList ?? []).filter((id) => session.scene?.monsterEvents?.has(id)),
    ]);
    for (const rawId of targetIds) {
        const entityId = Number(rawId ?? 0);
        if (entityId <= 0)
            continue;
        const battleType = getBattleType(entityId, attackerId, skillIndex, isChallenge);
        const knownMonster = session.scene?.monsterEvents?.has(entityId);
        const legacyTarget = attackerId <= 1000 || entityId < 1000 ||
            (!isChallenge && (attackerId > MONSTER_ENTITY_THRESHOLD || entityId > MONSTER_ENTITY_THRESHOLD));
        if (!knownMonster && !legacyTarget)
            continue;
        monsterBattleInfo.push({
            targetMonsterEntityId: entityId,
            monsterBattleType: battleType,
        });
    }
    const trigger = monsterBattleInfo.find((info) => info.monsterBattleType === MONSTER_BATTLE_TYPE_TRIGGER_BATTLE);
    if (trigger) {
        battleInfo = enterSceneBattle(session, session.scene?.monsterEvents?.get(trigger.targetMonsterEntityId));
    }
    await session.sendRsp(cmdId_1.CmdID.CmdSceneCastSkillScRsp, {
        retcode: trigger && !battleInfo ? starrail_1.starrail.Retcode.RET_BATTLE_FAIL : 0,
        castEntityId: Number(req?.castEntityId ?? 0),
        monsterBattleInfo,
        battleInfo,
    });
}
async function onGetCurBattleInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetCurBattleInfoScRsp, {
        retcode: 0,
        battleInfo: (0, battle_mgr_1.activeBattleInfo)(session),
    });
}
async function onPVEBattleResultCsReq(req, session) {
    const battle = session.battle;
    const battleId = Number(req?.battleId ?? 0);
    const stageId = Number(req?.stageId ?? 0);
    const status = Number(req?.endStatus ?? 0);
    const mismatch = battle && ((battleId && battleId !== battle.battleId) ||
        (stageId && stageId !== battle.stageId));
    const response = session.sendRsp(cmdId_1.CmdID.CmdPVEBattleResultScRsp, {
        retcode: mismatch ? starrail_1.starrail.Retcode.RET_BATTLE_STAGE_NOT_MATCH : 0,
        battleId: battleId || battle?.battleId || 0,
        endStatus: status,
        stageId: stageId || battle?.stageId || 0,
    });
    if (!mismatch) {
        (0, battle_mgr_1.endBattle)(session);
    }
    await response;
}
async function onSceneCastSkillCostMpCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdSceneCastSkillCostMpScRsp, {
        retcode: 0,
        castEntityId: Number(req?.castEntityId ?? 0),
    });
}
async function onSyncClientResVersionCsReq(req, session) {
    console.log(`CLIENT RES VERSION: ${req?.clientResVersion ?? 0}`);
    await session.sendRsp(cmdId_1.CmdID.CmdSyncClientResVersionScRsp, {
        retcode: 0,
        clientResVersion: Number(req?.clientResVersion ?? 0),
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdStartCocoonStageCsReq, action: onStartCocoonStageCsReq },
    { cmdId: cmdId_1.CmdID.CmdQuickStartCocoonStageCsReq, action: onQuickStartCocoonStageCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartQuickFarmElementCsReq, action: onQuickStartFarmElementCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartBattleCollegeCsReq, action: onStartBattleCollegeCsReq },
    { cmdId: cmdId_1.CmdID.CmdSceneCastSkillCsReq, action: onSceneCastSkillCsReq },
    { cmdId: cmdId_1.CmdID.CmdSceneEnterStageCsReq, action: onSceneEnterStageCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetCurBattleInfoCsReq, action: onGetCurBattleInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdPVEBattleResultCsReq, action: onPVEBattleResultCsReq },
    { cmdId: cmdId_1.CmdID.CmdSceneCastSkillCostMpCsReq, action: onSceneCastSkillCostMpCsReq },
    { cmdId: cmdId_1.CmdID.CmdSyncClientResVersionCsReq, action: onSyncClientResVersionCsReq },
];
