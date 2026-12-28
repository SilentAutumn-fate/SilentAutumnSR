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
const challenge_1 = require("./challenge");
const grid_fight_1 = require("./grid-fight");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const MONSTER_BATTLE_TYPE_TRIGGER_BATTLE = 1;
const MONSTER_BATTLE_TYPE_DIRECT_DIE_SKIP_BATTLE = 3;
const MONSTER_BATTLE_TYPE_NO_BATTLE = 4;
const IGNORE_BATTLE = [1509, 1504, 1501, 1414, 1405, 1404, 1225, 1321, 1314, 1312, 1305, 1302, 1217, 1108];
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
const lastFarm = new WeakMap();
function begin(s, battle) {
    (0, battle_mgr_1.startBattle)(s, battle);
    if (!(0, challenge_mgr_1.isChallengeMode)(s) && s.config.getStage(battle.stageId)?.Type === 5)
        lastFarm.set(s, { stageId: battle.stageId, level: battle.worldLevel });
    else
        lastFarm.delete(s);
}
async function activateFarm(req, s) {
    const entityId = req.entityId ?? 0, level = req.worldLevel ?? 0;
    const eventId = s.scene?.monsterEvents?.get(entityId);
    const stage = eventId && s.config.combat.stageForEvent(eventId, level);
    const ok = !s.battle &&
        !(0, challenge_mgr_1.currentRun)(s) &&
        !!eventId &&
        Number.isInteger(level) &&
        level >= 0 &&
        level <= 6 &&
        s.config.getStage(stage)?.Type === 5;
    if (ok)
        s.scene.activeFarm = { entityId, eventId, level };
    await s.sendRsp(cmdId_1.CmdID.CmdDPNJPMJEHBH, {
        JKCOAIGJMMM: ok ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_FAIL,
        BAFNGNPHHEC: level,
        OOPKIKDJLOK: entityId,
    });
}
async function reenterFarm(req, s) {
    const stageId = req.DADNKEELLDB ?? 0;
    const prev = lastFarm.get(s);
    const battleInfo = !s.battle && !(0, challenge_mgr_1.currentRun)(s) && prev?.stageId === stageId
        ? (0, battle_mgr_1.createBattle)(s, [stageId], prev.level)
        : null;
    if (battleInfo)
        begin(s, battleInfo);
    await s.sendRsp(cmdId_1.CmdID.CmdReEnterLastElementStageScRsp, {
        retcode: battleInfo ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_FAIL,
        stageId,
        battleInfo,
    });
}
async function launchTask(s, kind, cmd, id, level, count, fields) {
    const stages = s.config.combat.task(kind, id, level, count);
    const battle = !s.battle && stages.length ? (0, battle_mgr_1.createBattle)(s, stages, level) : null;
    if (battle)
        begin(s, battle);
    await s.sendRsp(cmd, {
        ...fields,
        retcode: battle ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_FAIL,
        battleInfo: battle,
    });
}
async function onStartCocoonStageCsReq(req, s) {
    return launchTask(s, 'cocoon', cmdId_1.CmdID.CmdStartCocoonStageScRsp, req.cocoonId, req.worldLevel ?? 0, req.wave ?? 1, { cocoonId: req.cocoonId, propEntityId: req.propEntityId, wave: req.wave ?? 1 });
}
async function onQuickStartCocoonStageCsReq(req, s) {
    return launchTask(s, 'cocoon', cmdId_1.CmdID.CmdQuickStartCocoonStageScRsp, req.cocoonId, req.worldLevel ?? 0, req.wave ?? 1, { cocoonId: req.cocoonId, wave: req.wave ?? 1 });
}
async function onQuickStartFarmElementCsReq(req, s) {
    return launchTask(s, 'farm', cmdId_1.CmdID.CmdStartQuickFarmElementRsp, req.farmElementId, req.worldLevel ?? 0, 1, {
        farmElementId: req.farmElementId,
        worldLevel: req.worldLevel,
    });
}
async function onStartBattleCollegeCsReq(req, s) {
    return launchTask(s, 'college', cmdId_1.CmdID.CmdStartBattleCollegeScRsp, req.id, 6, 1, { id: req.id });
}
function enterSceneBattle(session, eventId = 0) {
    const selected = session.scene?.activeFarm;
    const level = selected && selected.eventId === eventId ? selected.level : session.state.worldLevel ?? 6;
    const active = (0, battle_mgr_1.activeBattleInfo)(session);
    if (active)
        return !eventId ||
            eventId === active.stageId ||
            session.config.combat.stageForEvent(eventId, active.worldLevel) === active.stageId
            ? active
            : null;
    const battle = (0, challenge_mgr_1.isChallengeMode)(session)
        ? (0, battle_mgr_1.createChallengeStage)(session, eventId)
        : eventId
            ? (0, battle_mgr_1.createBattle)(session, eventId, level)
            : null;
    if (!battle)
        return null;
    begin(session, battle);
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
    if (skillIndex === 1 && (!isChallenge || (0, challenge_mgr_1.phaseLineup)((0, challenge_mgr_1.currentRun)(session)).mp > 0))
        (0, battle_mgr_1.markTechnique)(session, Number(req?.castEntityId || attackerId));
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
        if (!knownMonster)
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
    const mismatch = !battle ||
        battleId !== battle.battleId ||
        (stageId && stageId !== battle.stageId) ||
        ![1, 2, 3].includes(status);
    if (!mismatch && battle.gridRunId)
        return (0, grid_fight_1.finishGridBattle)(session, status, req.stt?.APAGMJNECCN?.HFLPDCJDIAC);
    const response = session.sendRsp(cmdId_1.CmdID.CmdPVEBattleResultScRsp, {
        retcode: mismatch ? starrail_1.starrail.Retcode.RET_BATTLE_STAGE_NOT_MATCH : 0,
        battleId,
        endStatus: status,
        stageId: stageId || battle?.stageId || 0,
    });
    if (mismatch)
        return response;
    (0, battle_mgr_1.endBattle)(session);
    const settlement = (0, challenge_mgr_1.currentRun)(session) ? (0, challenge_1.settleChallenge)(session, req) : undefined;
    await Promise.all([response, settlement]);
}
async function onSceneCastSkillCostMpCsReq(req, session) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    const entity = Number(req?.castEntityId || req?.attackedByEntityId || 0);
    let retcode = 0;
    if (run) {
        const phase = run.phases[run.index];
        const available = (0, challenge_mgr_1.phaseLineup)(run).mp;
        if (run.status !== 1 || session.battle)
            retcode = starrail_1.starrail.Retcode.RET_BATTLE_FAIL;
        else if (available < 1)
            retcode = starrail_1.starrail.Retcode.RET_MAZE_MP_NOT_ENOUGH;
        else if (!(0, battle_mgr_1.markTechnique)(session, entity))
            retcode = starrail_1.starrail.Retcode.RET_AVATAR_NOT_EXIST;
        else
            phase.mp = available - 1;
    }
    else
        (0, battle_mgr_1.markTechnique)(session, entity);
    await session.sendRsp(cmdId_1.CmdID.CmdSceneCastSkillCostMpScRsp, { retcode, castEntityId: entity });
    if (run && !retcode)
        await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, challenge_mgr_1.phaseLineup)(run) });
}
async function onSyncClientResVersionCsReq(req, session) {
    console.log(`CLIENT RES VERSION: ${req?.clientResVersion ?? 0}`);
    await session.sendRsp(cmdId_1.CmdID.CmdSyncClientResVersionScRsp, {
        retcode: 0,
        clientResVersion: Number(req?.clientResVersion ?? 0),
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdActiveFarmElementCsReq, action: activateFarm },
    { cmdId: cmdId_1.CmdID.CmdDBMMBDOINNC, action: reenterFarm },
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
