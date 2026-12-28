"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = exports.PLAYER_OUTFIT_LIST = void 0;
exports.onGetBagCsReq = onGetBagCsReq;
exports.onUseItemCsReq = onUseItemCsReq;
const challenge_mgr_1 = require("../manager/challenge_mgr");
const cmdId_1 = require("../../proto/cmdId");
const constants_1 = require("../../common/constants");
const starrail_1 = require("../../proto/starrail");
const material_catalog_1 = require("../../data/material-catalog");
const ITEM_LIST = [251001, 251002, 251003, 251004, 101, 238, 239];
exports.PLAYER_OUTFIT_LIST = [
    227016, 227015, 229001, 227004, 227013, 227012, 227010, 227009, 227008, 227007, 227006, 227005,
    227003, 227002, 227001,
    227017, 227018, 227019, 227020, 227021, 227022,
];
const AVATAR_FORMAL_TYPE = 3;
const WIDE_MP_AVATAR_IDS = [1408, 1510];
function bagEquipment(lightcone) {
    return {
        uniqueId: lightcone.uniqueId,
        tid: lightcone.item_id,
        level: lightcone.level,
        rank: lightcone.rank,
        promotion: lightcone.promotion,
        dressAvatarId: lightcone.equip_avatar,
        exp: 0,
        isProtected: true,
    };
}
function bagRelic(relic) {
    return {
        uniqueId: relic.uniqueId,
        tid: relic.relic_id,
        level: relic.level,
        mainAffixId: relic.main_affix_id,
        dressAvatarId: relic.equip_avatar,
        exp: 0,
        isProtected: true,
        subAffixList: relic.sub_affixes.map((affix) => ({
            affixId: affix.sub_affix_id,
            cnt: affix.count,
            step: affix.step,
        })),
    };
}
function currentLineup(session) {
    const members = session.data.getDataInGame().lineupEntries().map(([, avatarId]) => avatarId);
    const mp = members.some((id) => WIDE_MP_AVATAR_IDS.includes(id)) ? 7 : 5;
    return {
        name: constants_1.SERVER_NAME,
        mp,
        maxMp: mp,
        avatarList: members.map((id, index) => ({
            id,
            slot: index,
            satiety: 0,
            hp: 10000,
            spBar: { curSp: 10000, maxSp: 10000 },
            avatarType: AVATAR_FORMAL_TYPE,
        })),
    };
}
async function onGetBagCsReq(_req, session) {
    const profile = session.data.getDataJson();
    await session.sendRsp(cmdId_1.CmdID.CmdGetBagScRsp, {
        retcode: 0,
        materialList: (0, material_catalog_1.catalogMaterials)(session.config.materialCatalog, ITEM_LIST.map((tid) => ({ tid, num: 100 })), exports.PLAYER_OUTFIT_LIST),
        equipmentList: profile.lightcones.map(bagEquipment),
        relicList: profile.relics.map(bagRelic),
    });
}
async function onUseItemCsReq(req, session) {
    if (session.battle || (0, challenge_mgr_1.currentRun)(session))
        return session.sendRsp(cmdId_1.CmdID.CmdUseItemScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_ITEM_INVALID_USE, useItemId: req?.useItemId ?? 0, useItemCount: req?.useItemCount ?? 0,
        });
    await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, {
        lineup: currentLineup(session),
    });
    await session.sendRsp(cmdId_1.CmdID.CmdUseItemScRsp, {
        retcode: 0,
        useItemId: req?.useItemId ?? 0,
        useItemCount: req?.useItemCount ?? 0,
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetBagCsReq, action: onGetBagCsReq },
    { cmdId: cmdId_1.CmdID.CmdUseItemCsReq, action: onUseItemCsReq },
];
