"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unstuckCommand = unstuckCommand;
const avatar_mgr_1 = require("../../manager/avatar_mgr");
const scene_mgr_1 = require("../../manager/scene_mgr");
const tp_1 = require("./tp");
const UNSTUCK_PLANE_ID = 20421;
const UNSTUCK_FLOOR_ID = 20421001;
const UNSTUCK_ENTRY_ID = 2042101;
const UNSTUCK_TELEPORT_ID = 2042106;
async function unstuckCommand(session) {
    const lineup = (0, avatar_mgr_1.buildLineup)(session);
    const avatarIds = (lineup.avatarList ?? []).map((avatar) => avatar.id);
    const sceneInfo = (0, scene_mgr_1.createScene)(UNSTUCK_PLANE_ID, UNSTUCK_FLOOR_ID, UNSTUCK_ENTRY_ID, UNSTUCK_TELEPORT_ID, avatarIds);
    await (0, tp_1.pushScene)(session, { sceneInfo, planeId: UNSTUCK_PLANE_ID, floorId: UNSTUCK_FLOOR_ID }, tp_1.ENTER_SCENE_REASON_DIMENSION_MERGE, lineup);
    return undefined;
}
//# sourceMappingURL=unstuck.js.map