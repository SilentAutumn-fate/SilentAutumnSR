"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refillCommand = refillCommand;
const cmdId_1 = require("../../../proto/cmdId");
const avatar_mgr_1 = require("../../manager/avatar_mgr");
const DEFAULT_SP = 10000;
const REFILL_REPLY = 'Refill skill point\n';
async function refillCommand(session) {
    for (const avatar of Object.values(session.data.getDataJson().avatars)) {
        avatar.sp_value = avatar.sp_max > 0 ? avatar.sp_max : DEFAULT_SP;
    }
    await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, avatar_mgr_1.buildLineup)(session) });
    return REFILL_REPLY;
}
//# sourceMappingURL=refill.js.map