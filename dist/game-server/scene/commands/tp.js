"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ENTER_SCENE_REASON_DIMENSION_MERGE = exports.ENTER_SCENE_REASON_NONE = void 0;
exports.pushScene = pushScene;
exports.tpCommand = tpCommand;
const cmdId_1 = require("../../../proto/cmdId");
const loadDataInGame_1 = require("../../../data/loadDataInGame");
const avatar_mgr_1 = require("../../manager/avatar_mgr");
const scene_mgr_1 = require("../../manager/scene_mgr");
const value_1 = require("./value");
const map_exploration_1 = require("../../manager/map-exploration");
exports.ENTER_SCENE_REASON_NONE = 0;
exports.ENTER_SCENE_REASON_DIMENSION_MERGE = 4;
const FREE_ROAM_GAME_MODE_TYPE = 1;
const MISSING_ARGUMENTS = 'Error: Missing arguments.\nUsage: /tp <entry_id> [plane_id] [floor_id]';
const INVALID_ENTRY_ID = 'Error: Invalid entry ID. Please provide a valid unsigned 32-bit integer.';
const INVALID_PLANE_ID = 'Error: Invalid plane ID. Please provide a valid unsigned 32-bit integer.';
const INVALID_FLOOR_ID = 'Error: Invalid floor ID. Please provide a valid unsigned 32-bit integer.';
async function pushScene(session, scene, reason, lineup) {
    (0, map_exploration_1.applySavedPropStates)(scene.sceneInfo, session.data.getDataInGame().propStates, session.config.portals);
    await session.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        reason,
        lineup,
        scene: scene.sceneInfo,
    });
    session.scene = {
        planeId: scene.planeId,
        floorId: scene.floorId,
        entryId: scene.sceneInfo.entryId,
        leaderEntityId: scene.sceneInfo.leaderEntityId,
        gameModeType: scene.sceneInfo.gameModeType,
        entityIds: (0, scene_mgr_1.collectEntityIds)(scene.sceneInfo),
        monsterEvents: (0, scene_mgr_1.collectMonsterEvents)(scene.sceneInfo),
    };
    const dataInGame = session.data.getDataInGame();
    dataInGame.scene = new loadDataInGame_1.SceneJson(scene.planeId, scene.floorId, scene.sceneInfo.entryId);
    const motion = (0, scene_mgr_1.leaderMotion)(scene.sceneInfo);
    if (motion?.pos) {
        dataInGame.position = new loadDataInGame_1.PositionJson(motion.pos.x ?? 0, motion.pos.y ?? 0, motion.pos.z ?? 0, motion.rot?.y ?? 0);
    }
    await session.data.saveDataInGame();
}
async function tpCommand(session, args) {
    const trimmed = args.trim();
    const fields = trimmed ? trimmed.split(/\s+/) : [''];
    let index = 0;
    const nextField = () => (index < fields.length ? fields[index++] : null);
    const entryText = nextField();
    if (entryText === null)
        return MISSING_ARGUMENTS;
    const entryId = (0, value_1.parseU32)(entryText);
    if (entryId === undefined)
        return INVALID_ENTRY_ID;
    let planeId = null;
    const planeText = nextField();
    if (planeText !== null) {
        const plane = (0, value_1.parseU32)(planeText);
        if (plane === undefined)
            return INVALID_PLANE_ID;
        planeId = plane;
    }
    let floorId = null;
    const floorText = nextField();
    if (floorText !== null) {
        const floor = (0, value_1.parseU32)(floorText);
        if (floor === undefined)
            return INVALID_FLOOR_ID;
        floorId = floor;
    }
    const lineup = (0, avatar_mgr_1.buildLineup)(session);
    const avatarIds = (lineup.avatarList ?? []).map((avatar) => avatar.id);
    const built = (0, scene_mgr_1.buildScene)({ entryId, avatarIds, gameModeType: FREE_ROAM_GAME_MODE_TYPE });
    if ((planeId !== null && planeId !== built.planeId) ||
        (floorId !== null && floorId !== built.floorId)) {
        console.log(`[command] /tp ${entryId}: plane/floor arguments (${planeId ?? '-'}/${floorId ?? '-'}) ` +
            `differ from MapEntrance (${built.planeId}/${built.floorId}); the entrance table wins`);
    }
    await pushScene(session, built, exports.ENTER_SCENE_REASON_NONE, lineup);
    return `Teleporting to entry ID: ${entryId} ${planeId ?? 'null'} ${floorId ?? 'null'}\n`;
}
