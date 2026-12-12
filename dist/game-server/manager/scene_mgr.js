"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIGHTEN_SECTION_RANGES = void 0;
exports.getBaseAvatarId = getBaseAvatarId;
exports.buildScene = buildScene;
exports.createScene = createScene;
exports.collectMonsterEvents = collectMonsterEvents;
exports.collectEntityIds = collectEntityIds;
exports.leaderMotion = leaderMotion;
exports.setLeaderMotion = setLeaderMotion;
exports.createChallengeScene = createChallengeScene;
exports.createPeakScene = createPeakScene;
exports.getAnchorMotion = getAnchorMotion;
exports.setMazeMapData = setMazeMapData;
const config_mgr_1 = require("./config_mgr");
const map_exploration_1 = require("./map-exploration");
const constants_1 = require("../../common/constants");
const FREE_ROAM_WORLD_ID = 501;
const MONSTER_WORLD_LEVEL = 6;
const PROP_ENTITY_ID_OFFSET = 1000;
const FREE_ROAM_GAME_MODE_TYPE = 1;
const CHALLENGE_GAME_MODE_TYPE = 4;
const CHALLENGE_ACTOR_UID = 1;
const FREE_ROAM_ACTOR_UID = 0;
const TOWN_PLANE_ID = 10000;
const AVATAR_FORMAL_TYPE = 3;
exports.LIGHTEN_SECTION_RANGES = [
    [0, 101],
    [10000, 10051],
    [20000, 20001],
    [30000, 30020],
];
function getBaseAvatarId(id) {
    if (constants_1.MC_AVATAR_IDS.includes(id))
        return constants_1.MC_AVATAR_IDS[0];
    if (constants_1.M7_AVATAR_IDS.includes(id))
        return constants_1.M7_AVATAR_IDS[0];
    return id;
}
function baseUidGen() {
    let current = 0;
    return { nextId: () => ++current };
}
function toVector(v) {
    return { x: v?.x ?? 0, y: v?.y ?? 0, z: v?.z ?? 0 };
}
function motionOf(pos, rot) {
    return { pos: toVector(pos), rot: toVector(rot) };
}
function leaderEntityIdOf(avatarIds) {
    if (!avatarIds || avatarIds.length === 0)
        return 0;
    return getBaseAvatarId(avatarIds[0]) + constants_1.PLAYER_ENTITY_OFFSET;
}
function savedValuesFor(floorId) {
    const row = config_mgr_1.configManager.savedValues.get(floorId);
    if (!row)
        return [];
    return Array.isArray(row.SavedValues) ? row.SavedValues : [];
}
function buildScene(req) {
    const entryId = req?.entryId ?? 0;
    const avatarIds = req?.avatarIds ?? [];
    const entrance = config_mgr_1.configManager.getEntrance(entryId);
    const planeId = entrance ? entrance.PlaneID : 0;
    const floorId = entrance ? entrance.FloorID : 0;
    const sceneInfo = createScene(planeId, floorId, entryId, 0, avatarIds);
    const gameModeType = req?.gameModeType ?? FREE_ROAM_GAME_MODE_TYPE;
    if (gameModeType !== FREE_ROAM_GAME_MODE_TYPE)
        sceneInfo.gameModeType = gameModeType;
    return {
        sceneInfo,
        leaderEntityId: sceneInfo.leaderEntityId,
        entityIds: collectEntityIds(sceneInfo),
        planeId,
        floorId,
    };
}
function createScene(planeId, floorId, entryId, teleportId, avatarIds = []) {
    const generator = baseUidGen();
    const sceneInfo = {
        gameModeType: FREE_ROAM_GAME_MODE_TYPE,
        planeId,
        floorId,
        entryId,
        sceneIdentifier: { floorId },
        floorSavedData: {},
        entityGroupList: [],
        entityList: [],
        openedChestIdList: [],
        customDataList: [],
        lightenSectionList: [],
        leaderEntityId: leaderEntityIdOf(avatarIds),
        worldId: config_mgr_1.configManager.getPlane(planeId)?.WorldID || FREE_ROAM_WORLD_ID,
        clientPosVersion: 1,
    };
    if (planeId !== TOWN_PLANE_ID) {
        for (const values of savedValuesFor(floorId)) {
            sceneInfo.floorSavedData[values.Name ?? ''] = values.MaxValue ?? 0;
        }
    }
    const groupMap = new Map();
    const anchor = config_mgr_1.configManager.findTeleport(floorId, entryId, teleportId);
    if (anchor && avatarIds.length > 0) {
        const group = { state: 1, groupId: 0, entityList: [], BANBECDCDHG: {} };
        addAvatarEntities(group, avatarIds, anchor.pos, anchor.rot, FREE_ROAM_ACTOR_UID);
        sceneInfo.entityGroupList.push(group);
    }
    const sceneConf = config_mgr_1.configManager.getScene(entryId);
    if (sceneConf?.planeID === planeId && planeId !== TOWN_PLANE_ID) {
        addPropEntities(groupMap, sceneConf.props ?? [], generator);
        addMonsterEntities(groupMap, sceneConf.monsters ?? [], generator);
    }
    for (const group of groupMap.values()) {
        sceneInfo.entityGroupList.push(group);
        for (const entity of group.entityList)
            sceneInfo.entityList.push(entity);
        sceneInfo.openedChestIdList.push(group.groupId);
        sceneInfo.customDataList.push({ groupId: group.groupId });
    }
    for (const [lo, hi] of exports.LIGHTEN_SECTION_RANGES) {
        for (let i = lo; i < hi; i++)
            sceneInfo.lightenSectionList.push(i);
    }
    return sceneInfo;
}
function getOrCreateGroup(groupMap, groupId) {
    let group = groupMap.get(groupId);
    if (!group) {
        group = { state: 1, groupId, entityList: [], BANBECDCDHG: {} };
        groupMap.set(groupId, group);
    }
    return group;
}
function addAvatarEntities(group, avatarIds, pos, rot, uid) {
    for (const avatarId of avatarIds ?? []) {
        const baseId = getBaseAvatarId(avatarId);
        group.entityList.push({
            instId: 1,
            entityId: baseId + constants_1.PLAYER_ENTITY_OFFSET,
            groupId: 0,
            actor: {
                baseAvatarId: baseId,
                avatarType: AVATAR_FORMAL_TYPE,
                uid,
                mapLayer: 0,
            },
            motion: motionOf(pos, rot),
        });
    }
}
function addPropEntities(groupMap, propConfigs, generator) {
    for (const propConf of propConfigs) {
        const group = getOrCreateGroup(groupMap, propConf.groupId);
        group.entityList.push({
            prop: { propId: propConf.propId, propState: (0, map_exploration_1.completedPropState)(propConf.propState) },
            groupId: group.groupId,
            instId: propConf.instId,
            entityId: PROP_ENTITY_ID_OFFSET + generator.nextId(),
            motion: motionOf(propConf.pos, propConf.rot),
        });
    }
}
function addMonsterEntities(groupMap, monsterConfigs, generator) {
    for (const monsConf of monsterConfigs) {
        const group = getOrCreateGroup(groupMap, monsConf.groupId);
        const monsterInfo = {
            monsterId: monsConf.monsterId,
            eventId: monsConf.eventId,
            worldLevel: MONSTER_WORLD_LEVEL,
        };
        const keepOwnId = Math.trunc(monsConf.monsterId / 1000) % 10 === 3;
        group.entityList.push({
            npcMonster: monsterInfo,
            groupId: group.groupId,
            instId: monsConf.instId,
            entityId: keepOwnId ? monsterInfo.monsterId : generator.nextId(),
            motion: motionOf(monsConf.pos, monsConf.rot),
        });
    }
}
function collectMonsterEvents(sceneInfo) {
    const entities = [
        ...(sceneInfo?.entityList ?? []),
        ...(sceneInfo?.entityGroupList ?? []).flatMap((group) => group.entityList ?? []),
    ];
    return new Map(entities.filter((entity) => entity.npcMonster).map((entity) => [entity.entityId, entity.npcMonster.eventId ?? 0]));
}
function collectEntityIds(sceneInfo) {
    const ids = [];
    const seen = new Set();
    const push = (id) => {
        if (seen.has(id))
            return;
        seen.add(id);
        ids.push(id);
    };
    for (const group of sceneInfo.entityGroupList ?? []) {
        for (const entity of group.entityList ?? [])
            push(entity.entityId);
    }
    for (const entity of sceneInfo.entityList ?? [])
        push(entity.entityId);
    return ids;
}
const hasEntityBody = (entity) => !!(entity && (entity.actor || entity.prop || entity.npcMonster || entity.npc || entity.summonUnit));
const leaderEntity = (sceneInfo) => {
    const leaderId = sceneInfo?.leaderEntityId ?? 0;
    if (!leaderId)
        return null;
    for (const group of sceneInfo.entityGroupList ?? []) {
        for (const entity of group.entityList ?? []) {
            if (entity.entityId === leaderId && hasEntityBody(entity))
                return entity;
        }
    }
    return null;
};
function leaderMotion(sceneInfo) {
    return leaderEntity(sceneInfo)?.motion ?? null;
}
function setLeaderMotion(sceneInfo, position) {
    const entity = leaderEntity(sceneInfo);
    if (!entity)
        return false;
    entity.motion = position?.pos
        ? { pos: toVector(position.pos), rot: toVector(position.rot) }
        : motionOf({ x: position?.x ?? 0, y: position?.y ?? 0, z: position?.z ?? 0 }, { x: 0, y: position?.rotY ?? 0, z: 0 });
    return true;
}
function createBaseScene(gameModeType, avatarIds, planeId, floorId, entryId, worldId) {
    const sceneInfo = {
        gameModeType,
        planeId,
        floorId,
        entryId,
        sceneIdentifier: { floorId },
        floorSavedData: {},
        entityGroupList: [],
        leaderEntityId: avatarIds && avatarIds.length > 0 ? avatarIds[0] : 0,
        worldId: worldId ?? 0,
    };
    for (const values of savedValuesFor(floorId)) {
        sceneInfo.floorSavedData[values.Name ?? ''] = values.MaxValue ?? 0;
    }
    const group = { state: 1, groupId: 0, entityList: [], BANBECDCDHG: {} };
    addAvatarEntities(group, avatarIds ?? [], { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, CHALLENGE_ACTOR_UID);
    sceneInfo.entityGroupList.push(group);
    return sceneInfo;
}
function addChallengeEntities(sceneInfo, groupId, monsterId, eventId, generator) {
    for (const sceneConf of config_mgr_1.configManager.sceneConfig.values()) {
        if (sceneConf.planeID !== sceneInfo.planeId)
            continue;
        for (const monsConf of sceneConf.monsters ?? []) {
            if (monsConf.groupId !== groupId)
                continue;
            const group = { state: 1, groupId, entityList: [], BANBECDCDHG: {} };
            group.entityList.push({
                npcMonster: {
                    monsterId,
                    eventId,
                    worldLevel: MONSTER_WORLD_LEVEL,
                },
                groupId,
                instId: monsConf.instId,
                entityId: generator.nextId(),
                motion: motionOf(monsConf.pos, monsConf.rot),
            });
            sceneInfo.entityGroupList.push(group);
            break;
        }
        for (const propConf of sceneConf.props ?? []) {
            if (propConf.groupId !== groupId)
                continue;
            const group = { state: 1, groupId, entityList: [], BANBECDCDHG: {} };
            group.entityList.push({
                prop: { propId: propConf.propId, propState: propConf.propState },
                groupId,
                instId: propConf.instId,
                entityId: generator.nextId(),
                motion: motionOf(propConf.pos, propConf.rot),
            });
            sceneInfo.entityGroupList.push(group);
        }
    }
}
function createChallengeScene(avatarIds, planeId, floorId, entryId, worldId, monsterId, eventId, groupId) {
    const sceneInfo = createBaseScene(CHALLENGE_GAME_MODE_TYPE, avatarIds, planeId, floorId, entryId, worldId);
    addChallengeEntities(sceneInfo, groupId, monsterId, eventId, baseUidGen());
    return sceneInfo;
}
function createPeakScene(avatarIds, planeId, floorId, entryId, monsterId, eventId, groupId) {
    return createChallengeScene(avatarIds, planeId, floorId, entryId, null, monsterId, eventId, groupId);
}
function getAnchorMotion(entryId) {
    const row = config_mgr_1.configManager.anchorConfig.get(entryId);
    if (!row)
        return null;
    const anchors = row.anchor;
    if (!Array.isArray(anchors) || anchors.length === 0)
        return null;
    return motionOf(anchors[0].pos, anchors[0].rot);
}
function setMazeMapData(mapInfo, floorId) {
    const planeIds = new Set();
    for (const entrance of config_mgr_1.configManager.mapEntrance.values()) {
        if (entrance.FloorID === floorId)
            planeIds.add(entrance.PlaneID);
    }
    mapInfo.mazeGroupList = [];
    mapInfo.mazePropList = [];
    for (const sceneConf of config_mgr_1.configManager.sceneConfig.values()) {
        if (!planeIds.has(sceneConf.planeID))
            continue;
        for (const propConf of sceneConf.props ?? []) {
            mapInfo.mazeGroupList.push({ EGEKIHGOBHM: [], groupId: propConf.groupId });
            mapInfo.mazePropList.push({
                groupId: propConf.groupId,
                configId: propConf.instId,
                state: propConf.propState,
            });
        }
    }
}
