"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onPlayerGetTokenCsReq = onPlayerGetTokenCsReq;
exports.onPlayerLoginCsReq = onPlayerLoginCsReq;
exports.onPlayerLoginFinishCsReq = onPlayerLoginFinishCsReq;
exports.onContentPackageGetDataCsReq = onContentPackageGetDataCsReq;
exports.onSetClientPausedCsReq = onSetClientPausedCsReq;
exports.onGetArchiveDataCsReq = onGetArchiveDataCsReq;
exports.onGetUpdatedArchiveDataCsReq = onGetUpdatedArchiveDataCsReq;
const seasons_1 = require("../manager/seasons");
const cmdId_1 = require("../../proto/cmdId");
const CONTENT_PACKAGE_IDS = [
    200001, 200002, 200003, 200004, 200005, 200006, 200007, 200008, 200009, 200010, 200011, 200012,
    200013, 150017, 150015, 150021, 150018, 130011, 130012, 130013, 150025, 140006, 150026, 130014,
    150034, 150029, 150035, 150041, 150039, 150045, 150057, 150042, 150067, 150064, 150063, 150024,
    171002, 150068, 150070, 150071, 150073, 150074, 150075, 150076, 150077, 150078, 150079, 150132,
    150134,
];
const CONTENT_PACKAGE_RELEASE = 4;
function contentPackageData(session) {
    const table = session.config.contentPackages;
    const ids = table ? table.packages.map((entry) => entry.contentId) : [...CONTENT_PACKAGE_IDS];
    for (const extra of [...(session.config.combat?.rows.portals ?? []).map((p) => p.content), session.config.combat?.rows.rules.journeyPackage, session.config.grid?.rules.ContentID]) {
        if (extra && !ids.includes(extra))
            ids.push(extra);
    }
    return {
        curContentId: table?.curContentId ?? 0,
        contentPackageList: ids.map((contentId) => ({
            contentId,
            status: CONTENT_PACKAGE_RELEASE,
        })),
    };
}
async function onPlayerGetTokenCsReq(req, session) {
    if (req?.uid)
        session.state.uid = req.uid;
    const accountUid = Number(req?.accountUid);
    if (Number.isSafeInteger(accountUid) && accountUid > 0 && accountUid <= 0xffffffff)
        session.state.uid = accountUid;
    await session.sendRsp(cmdId_1.CmdID.CmdPlayerGetTokenScRsp, {
        retcode: 0,
        uid: session.state.uid,
        secretKeySeed: 0,
    });
}
async function onPlayerLoginCsReq(req, session) {
    const state = session.state;
    state.loginRandom = req?.loginRandom ?? 0;
    if (req?.nickname)
        state.nickname = req.nickname;
    if (req?.setNickname)
        state.nickname = req.setNickname;
    state.loggedIn = true;
    await session.sendRsp(cmdId_1.CmdID.CmdPlayerLoginScRsp, {
        retcode: 0,
        loginRandom: state.loginRandom,
        serverTimestampMs: (0, seasons_1.gameTime)(session),
        stamina: state.stamina,
        basicInfo: state.toBasicInfo(),
    });
}
async function onPlayerLoginFinishCsReq(_req, session) {
    session.state.stamina = session.state.maxStamina;
    await session.sendMessage(cmdId_1.CmdID.CmdStaminaInfoScNotify, { stamina: session.state.stamina });
    await session.sendMessage(cmdId_1.CmdID.CmdContentPackageSyncDataScNotify, {
        data: contentPackageData(session),
    });
    await session.sendRsp(cmdId_1.CmdID.CmdPlayerLoginFinishScRsp, { retcode: 0 });
}
async function onContentPackageGetDataCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdContentPackageGetDataScRsp, {
        retcode: 0,
        data: contentPackageData(session),
    });
}
async function onSetClientPausedCsReq(req, session) {
    session.state.clientPaused = !!req?.paused;
    await session.sendRsp(cmdId_1.CmdID.CmdSetClientPausedScRsp, {
        retcode: 0,
        paused: !!req?.paused,
    });
}
function archiveData(session) {
    const ids = session.data.getDataJson().avatarIds();
    return {
        archiveAvatarIdList: ids,
        archiveEquipmentIdList: session.data.getDataJson().lightcones.map((l) => l.item_id),
        archiveMissingEquipmentIdList: [],
        archiveRelicList: session.data.getDataJson().relics.map((r) => r.toRelicProto()),
    };
}
async function onGetArchiveDataCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetArchiveDataScRsp, {
        retcode: 0,
        archiveData: archiveData(session),
    });
}
async function onGetUpdatedArchiveDataCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetUpdatedArchiveDataScRsp, {
        retcode: 0,
        archiveData: archiveData(session),
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdPlayerGetTokenCsReq, action: onPlayerGetTokenCsReq },
    { cmdId: cmdId_1.CmdID.CmdPlayerLoginCsReq, action: onPlayerLoginCsReq },
    { cmdId: cmdId_1.CmdID.CmdPlayerLoginFinishCsReq, action: onPlayerLoginFinishCsReq },
    { cmdId: cmdId_1.CmdID.CmdContentPackageGetDataCsReq, action: onContentPackageGetDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetClientPausedCsReq, action: onSetClientPausedCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetArchiveDataCsReq, action: onGetArchiveDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetUpdatedArchiveDataCsReq, action: onGetUpdatedArchiveDataCsReq },
];
