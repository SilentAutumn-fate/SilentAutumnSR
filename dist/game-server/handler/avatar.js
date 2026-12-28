"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetAvatarDataCsReq = onGetAvatarDataCsReq;
exports.onGetBasicInfoCsReq = onGetBasicInfoCsReq;
exports.onSetAvatarPathCsReq = onSetAvatarPathCsReq;
exports.onSetPlayerOutfitCsReq = onSetPlayerOutfitCsReq;
exports.onSetAvatarEnhancedIdCsReq = onSetAvatarEnhancedIdCsReq;
exports.onDressAvatarSkinCsReq = onDressAvatarSkinCsReq;
exports.onTakeOffAvatarSkinCsReq = onTakeOffAvatarSkinCsReq;
exports.onGetBigDataAllRecommendCsReq = onGetBigDataAllRecommendCsReq;
exports.onGetBigDataRecommendCsReq = onGetBigDataRecommendCsReq;
exports.onGetPreAvatarGrowthInfoCsReq = onGetPreAvatarGrowthInfoCsReq;
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const inventory_1 = require("./inventory");
const avatar_mgr_1 = require("../manager/avatar_mgr");
const PAM_SKIN_IDS = [252000, 252001, 252002, 252003];
function availablePaths(session) {
    const gender = session.data.getIdMain() % 2;
    return session.data.getDataJson().avatarIds().filter((id) => (0, avatar_mgr_1.isMarch7th)(id) || ((0, avatar_mgr_1.isTrailblazer)(id) && id % 2 === gender));
}
async function onGetAvatarDataCsReq(req, session) {
    const sync = (0, avatar_mgr_1.buildAvatarSync)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdGetAvatarDataScRsp, {
        retcode: 0,
        isGetAll: !!req?.isGetAll,
        skinList: avatar_mgr_1.SKIN_LIST,
        basicTypeIdList: availablePaths(session),
        avatarList: sync.avatarList,
        avatarPathDataInfoList: sync.avatarPathDataInfoList,
        playerOutfitData: { EAKOLIJOEPA: (0, avatar_mgr_1.outfitIdsOf)(session) },
    });
}
async function onGetBasicInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetBasicInfoScRsp, {
        retcode: 0,
        gender: (0, avatar_mgr_1.playerGender)(session),
        isGenderSet: true,
        gameplayBirthday: session.state.birthday,
    });
}
async function onSetAvatarPathCsReq(req, session) {
    const pathId = Number(req?.avatarId ?? 0);
    const retcode = await switchPaths(session, [pathId]);
    await session.sendRsp(cmdId_1.CmdID.CmdSetAvatarPathScRsp, { retcode, avatarId: pathId });
}
async function switchPaths(session, paths) {
    if (session.battle || session.challengeId || session.challengePeakId || session.challengeTierceId)
        return starrail_1.starrail.Retcode.RET_LINEUP_NOT_ALLOW_EDIT;
    const available = availablePaths(session);
    if (paths.some((id) => !available.includes(id)) ||
        new Set(paths.map(avatar_mgr_1.baseAvatarId)).size !== paths.length) {
        return starrail_1.starrail.Retcode.RET_AVATAR_PATH_NOT_MATCH;
    }
    if (paths.length === 0)
        return 0;
    for (const pathId of paths) {
        if ((0, avatar_mgr_1.isMarch7th)(pathId)) {
            session.data.setMarch7Id(pathId);
            session.state.march7PathId = pathId;
        }
        else {
            session.data.setMainId(pathId);
            session.state.mcPathId = pathId;
        }
    }
    await session.data.saveDataInGame();
    for (const pathId of paths) {
        await session.sendMessage(cmdId_1.CmdID.CmdAvatarPathChangedNotify, {
            baseAvatarId: (0, avatar_mgr_1.baseAvatarId)(pathId),
            curMultiPathAvatarType: pathId,
        });
    }
    await (0, avatar_mgr_1.syncAvatarData)(session);
    await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, {
        lineup: (0, avatar_mgr_1.buildLineup)(session),
    });
    return 0;
}
async function onSetMultipleAvatarPathsCsReq(req, session) {
    const retcode = await switchPaths(session, req?.avatarIdList ?? []);
    await session.sendRsp(cmdId_1.CmdID.CmdSetMultipleAvatarPathsScRsp, { retcode });
}
async function onUnlockAvatarPathCsReq(req, session) {
    const pathId = req?.avatarId ?? 0;
    const paths = availablePaths(session);
    await session.sendRsp(cmdId_1.CmdID.CmdUnlockAvatarPathScRsp, {
        retcode: paths.includes(pathId) ? 0 : starrail_1.starrail.Retcode.RET_AVATAR_PATH_NOT_MATCH,
        avatarId: pathId,
        basicTypeIdList: paths,
    });
}
async function onSetPlayerOutfitCsReq(req, session) {
    const outfitIds = [...new Set(req?.playerOutfitData?.EAKOLIJOEPA ?? [])];
    if (outfitIds.some((id) => !inventory_1.PLAYER_OUTFIT_LIST.includes(id))) {
        await session.sendRsp(cmdId_1.CmdID.CmdSetPlayerOutfitScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_PLAYER_OUTFIT_NOT_OWNED,
        });
        return;
    }
    (0, avatar_mgr_1.setOutfitIds)(session, outfitIds);
    await session.data.saveDataInGame();
    await session.sendMessage(cmdId_1.CmdID.CmdPlayerSyncScNotify, {
        playerOutfitData: { EAKOLIJOEPA: outfitIds },
    });
    await session.sendRsp(cmdId_1.CmdID.CmdSetPlayerOutfitScRsp, { retcode: 0 });
}
async function onSetAvatarEnhancedIdCsReq(req, session) {
    const avatarId = Number(req?.avatarId ?? 0);
    const enhancedId = Number(req?.enhancedId ?? 0);
    (0, avatar_mgr_1.applyEnhancedId)(session, avatarId, enhancedId);
    await (0, avatar_mgr_1.syncAvatarData)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetAvatarEnhancedIdScRsp, {
        retcode: 0,
        growthAvatarId: avatarId,
        unkEnhancedId: enhancedId,
    });
}
async function onDressAvatarSkinCsReq(req, session) {
    const avatarId = Number(req?.avatarId ?? 0);
    const skinId = Number(req?.skinId ?? 0);
    if (avatar_mgr_1.AVATAR_SKIN_IDS.get(avatarId) !== skinId) {
        await session.sendRsp(cmdId_1.CmdID.CmdDressAvatarSkinScRsp, {
            retcode: avatar_mgr_1.SKIN_LIST.includes(skinId)
                ? starrail_1.starrail.Retcode.RET_AVATAR_SKIN_NOT_MATCH_AVATAR
                : starrail_1.starrail.Retcode.RET_AVATAR_SKIN_ITEM_NOT_EXIST,
        });
        return;
    }
    (0, avatar_mgr_1.updateSkinId)(session, avatarId, skinId);
    await session.data.saveDataInGame();
    await (0, avatar_mgr_1.syncAvatarData)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdDressAvatarSkinScRsp, { retcode: 0 });
}
async function onTakeOffAvatarSkinCsReq(req, session) {
    (0, avatar_mgr_1.updateSkinId)(session, Number(req?.avatarId ?? 0), 0);
    await session.data.saveDataInGame();
    await (0, avatar_mgr_1.syncAvatarData)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdTakeOffAvatarSkinScRsp, { retcode: 0 });
}
async function onGetPamSkinDataCsReq(_req, session) {
    const selected = session.data.getDataInGame().player.pamSkinId;
    await session.sendRsp(cmdId_1.CmdID.CmdGetPamSkinDataScRsp, {
        retcode: 0,
        curSkin: selected ?? PAM_SKIN_IDS[0],
        unlockSkinList: PAM_SKIN_IDS,
    });
}
async function onSelectPamSkinCsReq(req, session) {
    const player = session.data.getDataInGame().player;
    const curSkin = player.pamSkinId ?? PAM_SKIN_IDS[0];
    const setSkin = req?.pamSkin ?? 0;
    if (!PAM_SKIN_IDS.includes(setSkin)) {
        await session.sendRsp(cmdId_1.CmdID.CmdSelectPamSkinScRsp, {
            retcode: starrail_1.starrail.Retcode.RET_AVATAR_SKIN_ITEM_NOT_EXIST,
            curSkin,
            setSkin,
        });
        return;
    }
    player.pamSkinId = setSkin;
    await session.data.saveDataInGame();
    await session.sendRsp(cmdId_1.CmdID.CmdSelectPamSkinScRsp, { retcode: 0, curSkin: setSkin, setSkin });
}
async function onGetBigDataAllRecommendCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetBigDataAllRecommendScRsp, {
        retcode: 0,
        bigDataRecommendType: req?.bigDataRecommendType ?? 0,
    });
}
async function onGetBigDataRecommendCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetBigDataRecommendScRsp, {
        retcode: 0,
        bigDataRecommendType: req?.bigDataRecommendType ?? 0,
        equipAvatar: req?.equipAvatar ?? 0,
    });
}
async function onGetPreAvatarGrowthInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetPreAvatarGrowthInfoScRsp, { retcode: 0 });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetAvatarDataCsReq, action: onGetAvatarDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetPamSkinDataCsReq, action: onGetPamSkinDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdSelectPamSkinCsReq, action: onSelectPamSkinCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetAvatarPathCsReq, action: onSetAvatarPathCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetMultipleAvatarPathsCsReq, action: onSetMultipleAvatarPathsCsReq },
    { cmdId: cmdId_1.CmdID.CmdUnlockAvatarPathCsReq, action: onUnlockAvatarPathCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetBasicInfoCsReq, action: onGetBasicInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdTakeOffAvatarSkinCsReq, action: onTakeOffAvatarSkinCsReq },
    { cmdId: cmdId_1.CmdID.CmdDressAvatarSkinCsReq, action: onDressAvatarSkinCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetBigDataAllRecommendCsReq, action: onGetBigDataAllRecommendCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetBigDataRecommendCsReq, action: onGetBigDataRecommendCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetPreAvatarGrowthInfoCsReq, action: onGetPreAvatarGrowthInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetPlayerOutfitCsReq, action: onSetPlayerOutfitCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetAvatarEnhancedIdCsReq, action: onSetAvatarEnhancedIdCsReq },
];
