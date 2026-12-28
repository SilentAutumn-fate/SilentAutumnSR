"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.lineupAvatarIds = lineupAvatarIds;
exports.createLineup = createLineup;
exports.onGetCurSceneInfoCsReq = onGetCurSceneInfoCsReq;
exports.worldScene = worldScene;
exports.onSceneEntityMoveCsReq = onSceneEntityMoveCsReq;
exports.onEnterSceneCsReq = onEnterSceneCsReq;
exports.onGetSceneMapInfoCsReq = onGetSceneMapInfoCsReq;
exports.onGetUnlockTeleportCsReq = onGetUnlockTeleportCsReq;
exports.onEnterSectionCsReq = onEnterSectionCsReq;
exports.onSceneEntityTeleportCsReq = onSceneEntityTeleportCsReq;
exports.onGetFirstTalkNpcCsReq = onGetFirstTalkNpcCsReq;
exports.onGetFirstTalkByPerformanceNpcCsReq = onGetFirstTalkByPerformanceNpcCsReq;
exports.onGetNpcTakenRewardCsReq = onGetNpcTakenRewardCsReq;
exports.onUpdateGroupPropertyCsReq = onUpdateGroupPropertyCsReq;
exports.onChangePropTimelineInfoCsReq = onChangePropTimelineInfoCsReq;
exports.onDeactivateFarmElementCsReq = onDeactivateFarmElementCsReq;
exports.onGetEnteredSceneCsReq = onGetEnteredSceneCsReq;
exports.onInteractPropCsReq = onInteractPropCsReq;
exports.onChangeEraFlipperDataCsReq = onChangeEraFlipperDataCsReq;
exports.onSetTrainWorldIdCsReq = onSetTrainWorldIdCsReq;
const gameplay_portals_1 = require("../manager/gameplay-portals");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const lineup_mgr_1 = require("../manager/lineup_mgr");
const loadDataInGame_1 = require("../../data/loadDataInGame");
const constants_1 = require("../../common/constants");
const map_exploration_1 = require("../manager/map-exploration");
const scene_mgr_1 = require("../manager/scene_mgr");
const NPC_TALK_EVENT_LIST = [2136, 2134];
function isPlayerWindowEntity(entityId) {
    return (entityId > 99999 && entityId < 1000000) || entityId === 0;
}
function lineupAvatarIds(session) {
    const lineup = (0, lineup_mgr_1.createLineup)(session);
    return lineup.avatarList
        .sort((a, b) => Number(b.slot === lineup.leaderSlot) - Number(a.slot === lineup.leaderSlot) || a.slot - b.slot)
        .map((avatar) => avatar.id);
}
function createLineup(avatarIds) {
    const mp = (0, lineup_mgr_1.hasExtendedLineupMp)(avatarIds) ? 7 : 5;
    const avatarList = [];
    avatarIds.forEach((id, slot) => avatarList.push((0, lineup_mgr_1.defaultLineupAvatar)(id, slot)));
    return {
        name: constants_1.SERVER_NAME,
        mp,
        maxMp: mp,
        avatarList,
    };
}
function rememberScene(session, built) {
    session.scene = {
        planeId: built.planeId,
        floorId: built.floorId,
        entryId: built.sceneInfo.entryId,
        leaderEntityId: built.leaderEntityId,
        gameModeType: built.sceneInfo.gameModeType,
        entityIds: built.entityIds,
        monsterEvents: (0, scene_mgr_1.collectMonsterEvents)(built.sceneInfo),
    };
}
const POSITION_SAVE_INTERVAL_MS = 1000;
const POSITION_EPSILON = 10;
const positionScratch = new WeakMap();
function scratchOf(session) {
    let scratch = positionScratch.get(session);
    if (!scratch) {
        scratch = {
            lastSavedMs: 0,
            lastSaved: new loadDataInGame_1.PositionJson(0, 0, 0, 0),
            latest: new loadDataInGame_1.PositionJson(0, 0, 0, 0),
        };
        positionScratch.set(session, scratch);
    }
    return scratch;
}
function positionDelta(a, b) {
    return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.rotY - b.rotY));
}
async function trackPosition(session, position, force = false) {
    if ((0, challenge_mgr_1.currentRun)(session))
        return;
    const scratch = scratchOf(session);
    const dataInGame = session.data.getDataInGame();
    scratch.latest = position;
    dataInGame.position = position;
    if (!force) {
        const now = Date.now();
        if (now - scratch.lastSavedMs < POSITION_SAVE_INTERVAL_MS)
            return;
        if (positionDelta(position, scratch.lastSaved) < POSITION_EPSILON)
            return;
    }
    scratch.lastSaved = position;
    scratch.lastSavedMs = Date.now();
    await session.data.saveDataInGame();
}
function positionOfMotion(motion) {
    if (!motion || !motion.pos)
        return null;
    return new loadDataInGame_1.PositionJson(motion.pos.x ?? 0, motion.pos.y ?? 0, motion.pos.z ?? 0, motion.rot?.y ?? 0);
}
function motionFromVectors(pos, rot) {
    return {
        pos: { x: pos?.x ?? 0, y: pos?.y ?? 0, z: pos?.z ?? 0 },
        rot: { x: rot?.x ?? 0, y: rot?.y ?? 0, z: rot?.z ?? 0 },
    };
}
function pickPlayerMotion(motions, leaderEntityId) {
    for (const entityMotion of motions) {
        if (entityMotion?.motion && leaderEntityId && entityMotion.entityId === leaderEntityId) {
            return entityMotion.motion;
        }
    }
    for (const entityMotion of motions) {
        if (entityMotion?.motion && isPlayerWindowEntity(entityMotion.entityId ?? 0)) {
            return entityMotion.motion;
        }
    }
    return null;
}
async function onGetCurSceneInfoCsReq(_req, session) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (run)
        return session.sendRsp(cmdId_1.CmdID.CmdGetCurSceneInfoScRsp, { retcode: 0, scene: run.scene });
    const scene = worldScene(session);
    await session.sendRsp(cmdId_1.CmdID.CmdGetCurSceneInfoScRsp, { retcode: 0, scene });
}
function worldScene(session) {
    const dataInGame = session.data.getDataInGame();
    const entryId = dataInGame.scene?.entry_id || constants_1.DEFAULT_ENTRY_ID;
    const avatarIds = lineupAvatarIds(session);
    const built = (0, scene_mgr_1.buildScene)({ entryId, avatarIds });
    (0, map_exploration_1.applySavedPropStates)(built.sceneInfo, dataInGame.propStates, session.config.portals);
    const saved = dataInGame.position;
    if (saved && !saved.isEmpty() && dataInGame.scene?.entry_id === entryId) {
        (0, scene_mgr_1.setLeaderMotion)(built.sceneInfo, saved);
    }
    rememberScene(session, built);
    return built.sceneInfo;
}
async function onSceneEntityMoveCsReq(req, session) {
    const motions = req?.entityMotionList ?? [];
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (run) {
        const actors = run.scene.entityGroupList[0].entityList;
        for (const { entityId, motion } of motions) {
            const actor = actors.find(a => a.entityId === entityId);
            if (actor && motion)
                actor.motion = motion;
        }
        return session.sendRsp(cmdId_1.CmdID.CmdSceneEntityMoveScRsp, { retcode: 0, entityMotionList: motions });
    }
    if (process.env.SASR_SCENE_DEBUG === '1') {
        for (const entity of motions) {
            if (entity?.motion && isPlayerWindowEntity(entity.entityId ?? 0)) {
                console.log(`[POSITION] entity_id: ${entity.entityId}, motion: ${JSON.stringify(entity.motion)}`);
            }
        }
    }
    await session.sendRsp(cmdId_1.CmdID.CmdSceneEntityMoveScRsp, {
        retcode: 0,
        entityMotionList: motions,
    });
    const motion = pickPlayerMotion(motions, session.scene?.leaderEntityId ?? 0);
    const position = positionOfMotion(motion);
    if (position)
        await trackPosition(session, position);
}
async function onEnterSceneCsReq(req, session) {
    if ((0, challenge_mgr_1.currentRun)(session))
        return session.sendRsp(cmdId_1.CmdID.CmdEnterSceneScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTRY_ID_NOT_MATCH, sceneIdentifier: req?.sceneIdentifier,
        });
    const requestedEntryId = req?.entryId ?? 0;
    const requestedFloorId = req?.sceneIdentifier?.floorId || 0;
    const teleportId = req?.teleportId ?? 0;
    let entrance = session.config.getEntrance(requestedEntryId);
    const portal = session.config.portals?.byMap.get(teleportId || requestedEntryId);
    if (portal && (!entrance || entrance.FloorID === portal.floor) &&
        (!requestedFloorId || requestedFloorId === portal.floor)) {
        entrance = session.config.getEntrance(portal.entry);
    }
    if (!entrance && requestedFloorId && (!requestedEntryId || requestedEntryId === requestedFloorId)) {
        const scenes = session.config.scenesOnFloor(requestedFloorId, session.scene?.entryId);
        const target = scenes.find((scene) => scene.teleports?.some((anchor) => anchor.teleportId === teleportId)) ?? scenes[0];
        if (target)
            entrance = session.config.getEntrance(target.entryID);
    }
    const avatarIds = lineupAvatarIds(session);
    if (!entrance || (requestedFloorId && requestedFloorId !== entrance.FloorID)) {
        await session.sendRsp(cmdId_1.CmdID.CmdEnterSceneScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTRY_ID_NOT_MATCH,
            sceneIdentifier: req?.sceneIdentifier,
        });
        return;
    }
    const { ID: entryId, FloorID: floorId, PlaneID: planeId } = entrance;
    const sceneInfo = (0, scene_mgr_1.createScene)(planeId, floorId, entryId, teleportId, avatarIds);
    (0, map_exploration_1.applySavedPropStates)(sceneInfo, session.data.getDataInGame().propStates, session.config.portals);
    const spawn = positionOfMotion((0, scene_mgr_1.leaderMotion)(sceneInfo));
    if (!spawn) {
        await session.sendRsp(cmdId_1.CmdID.CmdEnterSceneScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTITY_POS_NOT_MATCH,
            sceneIdentifier: req?.sceneIdentifier,
        });
        return;
    }
    const sceneIdentifier = { ...req?.sceneIdentifier, floorId };
    sceneInfo.sceneIdentifier = sceneIdentifier;
    await session.sendRsp(cmdId_1.CmdID.CmdEnterSceneScRsp, {
        retcode: 0,
        sceneIdentifier,
        isOverMap: true,
        isCloseMap: !!req?.isCloseMap,
    });
    console.log(`ENTER SCENE ENTRY ID: ${entryId}, PLANE ID: ${planeId}, FLOOR ID: ${floorId}, ` +
        `TELEPORT ID: ${teleportId}`);
    await session.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        lineup: (0, lineup_mgr_1.createLineup)(session),
        reason: 0,
        scene: sceneInfo,
    });
    session.data.getDataInGame().scene = new loadDataInGame_1.SceneJson(planeId, floorId, entryId);
    rememberScene(session, {
        sceneInfo,
        leaderEntityId: sceneInfo.leaderEntityId,
        entityIds: (0, scene_mgr_1.collectEntityIds)(sceneInfo),
        planeId,
        floorId,
    });
    (0, lineup_mgr_1.createLineup)(session);
    await trackPosition(session, spawn, true);
}
async function onGetSceneMapInfoCsReq(req, session) {
    const identifiers = req?.sceneIdentifiers ?? [];
    if (identifiers.length === 0) {
        await session.sendRsp(cmdId_1.CmdID.CmdGetSceneMapInfoScRsp, { retcode: 0, sceneMapInfo: [] });
        return;
    }
    for (const info of identifiers) {
        const floorId = info?.floorId ?? 0;
        const mapInfo = {
            entryId: floorId,
            floorId,
            curMapEntryId: floorId,
            sceneIdentifier: info,
            lightenSectionList: [],
            unlockedTeleportList: [],
            mazePropList: [],
            mazeGroupList: [],
        };
        const scenes = session.config.scenesOnFloor(floorId, session.scene?.entryId);
        if (scenes.length > 0) {
            for (const [lo, hi] of scene_mgr_1.LIGHTEN_SECTION_RANGES) {
                for (let i = lo; i < hi; i++)
                    mapInfo.lightenSectionList.push(i);
            }
        }
        const teleports = new Set();
        const groups = new Set();
        for (const p of session.config.portals?.byMap.values() ?? []) {
            if (p.floor !== floorId)
                continue;
            teleports.add(p.mapping);
            groups.add(p.group);
        }
        for (const obj of session.config.portals?.objects.get(floorId) ?? [])
            groups.add(obj.group);
        const props = new Set();
        for (const sceneConf of scenes) {
            for (const teleConf of sceneConf.teleports ?? []) {
                if (teleConf.teleportId > 0)
                    teleports.add(teleConf.teleportId);
            }
            for (const propConf of sceneConf.props ?? []) {
                const key = `${propConf.groupId}:${propConf.instId}`;
                if (props.has(key))
                    continue;
                props.add(key);
                mapInfo.mazePropList.push({
                    groupId: propConf.groupId,
                    configId: propConf.instId,
                    state: propConf.portal ? propConf.propState : session.data?.getDataInGame().propStates?.[(0, map_exploration_1.propStateKey)(floorId, propConf.groupId, propConf.instId)] ?? (0, map_exploration_1.completedPropState)(propConf.propState),
                });
                groups.add(propConf.groupId);
            }
        }
        mapInfo.unlockedTeleportList = [...teleports];
        mapInfo.mazeGroupList = [...groups].map((groupId) => ({ groupId }));
        await session.sendRsp(cmdId_1.CmdID.CmdGetSceneMapInfoScRsp, {
            retcode: 0,
            sceneMapInfo: [mapInfo],
        });
    }
}
async function onGetUnlockTeleportCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetUnlockTeleportScRsp, {
        retcode: 0,
        unlockedTeleportList: session.config.unlockedTeleports(),
    });
}
async function onEnterSectionCsReq(req, session) {
    console.log(`ENTER SECTION Id: ${req?.sectionId ?? 0}`);
    await session.sendRsp(cmdId_1.CmdID.CmdEnterSectionScRsp, { retcode: 0 });
}
async function onSceneEntityTeleportCsReq(req, session) {
    const entryId = Number(req?.entryId ?? 0);
    const scene = session.scene;
    if (!scene?.leaderEntityId) {
        await session.sendRsp(cmdId_1.CmdID.CmdSceneEntityTeleportScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_NOT_IN_SCENE,
        });
        return;
    }
    if ((0, challenge_mgr_1.currentRun)(session)) {
        return session.sendRsp(cmdId_1.CmdID.CmdSceneEntityTeleportScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTITY_POS_NOT_MATCH,
        });
    }
    const anchor = entryId ? session.config.findTeleport(scene.floorId, scene.entryId, entryId) : undefined;
    const motion = entryId
        ? anchor && motionFromVectors(anchor.pos, anchor.rot)
        : req?.entityMotion?.motion;
    const position = positionOfMotion(motion);
    if (!position || ![position.x, position.y, position.z, position.rotY].every(Number.isFinite)) {
        await session.sendRsp(cmdId_1.CmdID.CmdSceneEntityTeleportScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTITY_POS_NOT_MATCH,
        });
        return;
    }
    await session.sendRsp(cmdId_1.CmdID.CmdSceneEntityTeleportScRsp, {
        retcode: 0,
        entityMotion: { entityId: scene.leaderEntityId, motion },
        clientPosVersion: 1,
    });
    await trackPosition(session, position, true);
}
async function onGetFirstTalkNpcCsReq(req, session) {
    const npcIdList = req?.npcIdList ?? [];
    await session.sendRsp(cmdId_1.CmdID.CmdGetFirstTalkNpcScRsp, {
        retcode: 0,
        npcMeetStatusList: npcIdList.map((npcId) => ({
            npcId,
            isMeet: true,
        })),
    });
}
async function onGetFirstTalkByPerformanceNpcCsReq(req, session) {
    const performanceIdList = req?.performanceIdList ?? [];
    await session.sendRsp(cmdId_1.CmdID.CmdGetFirstTalkByPerformanceNpcScRsp, {
        retcode: 0,
        npcMeetStatusList: performanceIdList.map((performanceId) => ({
            performanceId,
            isMeet: true,
        })),
    });
}
async function onGetNpcTakenRewardCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetNpcTakenRewardScRsp, {
        retcode: 0,
        npcId: req?.npcId ?? req?.JCPHIHJEBMI ?? 0,
        talkEventList: [...NPC_TALK_EVENT_LIST],
    });
}
async function onUpdateGroupPropertyCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdUpdateGroupPropertyScRsp, {
        retcode: 0,
        floorId: req?.floorId ?? 0,
        groupId: req?.groupId ?? 0,
        dimensionId: req?.dimensionId ?? 0,
        propertyName: req?.propertyName ?? '',
    });
}
async function onChangePropTimelineInfoCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdChangePropTimelineInfoScRsp, {
        retcode: 0,
        propEntityId: req?.propEntityId ?? 0,
    });
}
async function onDeactivateFarmElementCsReq(req, session) {
    const id = Number(req?.entityId ?? 0);
    const current = session.scene?.activeFarm;
    const ok = !current || id === current.entityId;
    if (current && ok)
        delete session.scene.activeFarm;
    await session.sendRsp(cmdId_1.CmdID.CmdAPIMIMMBOCL, {
        JKCOAIGJMMM: ok ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_FAIL, OOPKIKDJLOK: id,
    });
}
async function onGetEnteredSceneCsReq(_req, session) {
    const floors = new Map();
    const unlock = (planeId, floorId) => {
        if (planeId > 0 && floorId > 0)
            floors.set(`${planeId}:${floorId}`, { planeId, floorId });
    };
    for (const entrance of session.config.mapEntrance.values()) {
        unlock(entrance.PlaneID, entrance.FloorID);
    }
    for (const plane of session.config.mazePlane.values()) {
        unlock(plane.PlaneID, plane.StartFloorID);
        for (const floorId of plane.FloorIDList ?? [])
            unlock(plane.PlaneID, floorId);
    }
    const enteredSceneInfoList = [...floors.values()];
    await session.sendMessage(cmdId_1.CmdID.CmdEnteredSceneChangeScNotify, { enteredSceneInfoList });
    await session.sendRsp(cmdId_1.CmdID.CmdGetEnteredSceneScRsp, {
        retcode: 0,
        enteredSceneInfoList,
    });
}
async function onInteractPropCsReq(req, session) {
    console.log(`INTERACT ID ${req?.interactId2 ?? 0} on PROP ENTITY ID: ${req?.propEntityId ?? 0}`);
    const props = session.scene?.gameModeType === undefined || session.scene.gameModeType === 1
        ? (0, gameplay_portals_1.emittedProps)(session.config.getScene(session.scene?.entryId ?? 0)) : undefined;
    const prop = props?.[Number(req?.propEntityId) - 1001];
    if (prop?.portal) {
        return session.sendRsp(cmdId_1.CmdID.CmdInteractPropScRsp, {
            retcode: 0, propEntityId: req.propEntityId, propState: prop.propState,
        });
    }
    const interaction = session.config.interactConfig.get(Number(req?.interactId2));
    if (!prop || !interaction) {
        await session.sendRsp(cmdId_1.CmdID.CmdInteractPropScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_SCENE_ENTITY_POS_NOT_MATCH,
            propEntityId: req?.propEntityId ?? 0,
        });
        return;
    }
    const save = session.data.getDataInGame();
    save.propStates ??= {};
    const state = interaction.TargetState;
    save.propStates[(0, map_exploration_1.propStateKey)(session.scene.floorId, prop.groupId, prop.instId)] = state;
    await session.data.saveDataInGame();
    await session.sendRsp(cmdId_1.CmdID.CmdInteractPropScRsp, {
        retcode: 0,
        propEntityId: req?.propEntityId ?? 0,
        propState: state,
    });
    await session.sendMessage(cmdId_1.CmdID.CmdSceneGroupRefreshScNotify, {
        floorId: session.scene.floorId,
        groupRefreshList: [{ groupId: prop.groupId, state: 1, refreshEntity: [{ addEntity: {
                            entityId: req.propEntityId, groupId: prop.groupId, instId: prop.instId,
                            prop: { propId: prop.propId, propState: state },
                            motion: motionFromVectors(prop.pos, prop.rot),
                        } }] }],
    });
}
async function onChangeEraFlipperDataCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdChangeEraFlipperDataScRsp, {
        retcode: 0,
        data: req?.data,
    });
}
async function onSetTrainWorldIdCsReq(req, session) {
    const trainWorldId = req?.trainWorldId ?? 0;
    await session.sendMessage(cmdId_1.CmdID.CmdTrainWorldIdChangeScNotify, { trainWorldId });
    await session.sendRsp(cmdId_1.CmdID.CmdSetTrainWorldIdScRsp, {
        retcode: 0,
        trainWorldId,
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetCurSceneInfoCsReq, action: onGetCurSceneInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdSceneEntityMoveCsReq, action: onSceneEntityMoveCsReq },
    { cmdId: cmdId_1.CmdID.CmdEnterSceneCsReq, action: onEnterSceneCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetSceneMapInfoCsReq, action: onGetSceneMapInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetUnlockTeleportCsReq, action: onGetUnlockTeleportCsReq },
    { cmdId: cmdId_1.CmdID.CmdEnterSectionCsReq, action: onEnterSectionCsReq },
    { cmdId: cmdId_1.CmdID.CmdSceneEntityTeleportCsReq, action: onSceneEntityTeleportCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetFirstTalkNpcCsReq, action: onGetFirstTalkNpcCsReq },
    {
        cmdId: cmdId_1.CmdID.CmdGetFirstTalkByPerformanceNpcCsReq,
        action: onGetFirstTalkByPerformanceNpcCsReq,
    },
    { cmdId: cmdId_1.CmdID.CmdGetNpcTakenRewardCsReq, action: onGetNpcTakenRewardCsReq },
    { cmdId: cmdId_1.CmdID.CmdFinishFirstTalkNpcCsReq, action: (req, s) => s.sendRsp(cmdId_1.CmdID.CmdFinishFirstTalkNpcScRsp, { JKCOAIGJMMM: 0, GCBDPAFMKAN: req.GCBDPAFMKAN }) },
    { cmdId: cmdId_1.CmdID.CmdFinishFirstTalkByPerformanceNpcCsReq, action: (req, s) => s.sendRsp(cmdId_1.CmdID.CmdFinishFirstTalkByPerformanceNpcScRsp, { retcode: 0, performanceId: req.GMKMJEMFPMM }) },
    { cmdId: cmdId_1.CmdID.CmdUpdateGroupPropertyCsReq, action: onUpdateGroupPropertyCsReq },
    { cmdId: cmdId_1.CmdID.CmdChangePropTimelineInfoCsReq, action: onChangePropTimelineInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdDeactivateFarmElementCsReq, action: onDeactivateFarmElementCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetEnteredSceneCsReq, action: onGetEnteredSceneCsReq },
    { cmdId: cmdId_1.CmdID.CmdInteractPropCsReq, action: onInteractPropCsReq },
    { cmdId: cmdId_1.CmdID.CmdChangeEraFlipperDataCsReq, action: onChangeEraFlipperDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetTrainWorldIdCsReq, action: onSetTrainWorldIdCsReq },
];
