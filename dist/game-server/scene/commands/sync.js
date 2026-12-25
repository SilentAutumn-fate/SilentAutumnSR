"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncCommand = syncCommand;
const cmdId_1 = require("../../../proto/cmdId");
const avatar_mgr_1 = require("../../manager/avatar_mgr");
const SYNC_REPLY = 'Sync items with config\n';
const NO_AVATAR = 0;
function equipmentProto(lightcone, dressAvatarId) {
    return {
        uniqueId: lightcone.uniqueId,
        tid: lightcone.item_id,
        level: lightcone.level,
        rank: lightcone.rank,
        promotion: lightcone.promotion,
        isProtected: true,
        dressAvatarId,
    };
}
function relicProto(relic, dressAvatarId) {
    return {
        uniqueId: relic.uniqueId,
        tid: relic.relic_id,
        level: relic.level,
        mainAffixId: relic.main_affix_id,
        exp: 0,
        isProtected: true,
        dressAvatarId,
        subAffixList: relic.sub_affixes.map((affix) => ({
            affixId: affix.sub_affix_id,
            cnt: affix.count,
            step: affix.step,
        })),
    };
}
async function syncCommand(session) {
    await session.data.updateDataJson();
    const data = session.data.getDataJson();
    await session.sendMessage(cmdId_1.CmdID.CmdPlayerSyncScNotify, {
        equipmentList: data.lightcones.map((lightcone) => equipmentProto(lightcone, NO_AVATAR)),
        relicList: data.relics.map((relic) => relicProto(relic, NO_AVATAR)),
    });
    await session.sendMessage(cmdId_1.CmdID.CmdPlayerSyncScNotify, {
        equipmentList: data.lightcones.map((lightcone) => equipmentProto(lightcone, lightcone.equip_avatar)),
        relicList: data.relics.map((relic) => relicProto(relic, relic.equip_avatar)),
    });
    await session.sendMessage(cmdId_1.CmdID.CmdPlayerSyncScNotify, {
        avatarSync: (0, avatar_mgr_1.buildAvatarSync)(session),
    });
    return SYNC_REPLY;
}
//# sourceMappingURL=sync.js.map