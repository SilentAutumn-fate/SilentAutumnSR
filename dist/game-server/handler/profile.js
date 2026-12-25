"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetPhoneDataCsReq = onGetPhoneDataCsReq;
exports.onSelectPhoneThemeCsReq = onSelectPhoneThemeCsReq;
exports.onSelectChatBubbleCsReq = onSelectChatBubbleCsReq;
exports.onSelectPhoneCaseCsReq = onSelectPhoneCaseCsReq;
exports.onGetPlayerBoardDataCsReq = onGetPlayerBoardDataCsReq;
exports.onSetDisplayAvatarCsReq = onSetDisplayAvatarCsReq;
exports.onSetAssistAvatarCsReq = onSetAssistAvatarCsReq;
exports.onSetSignatureCsReq = onSetSignatureCsReq;
exports.onSetGameplayBirthdayCsReq = onSetGameplayBirthdayCsReq;
exports.onSetHeadIconCsReq = onSetHeadIconCsReq;
exports.onUpdatePlayerSettingCsReq = onUpdatePlayerSettingCsReq;
exports.onGetPlayerDetailInfoCsReq = onGetPlayerDetailInfoCsReq;
exports.onSetPersonalCardCsReq = onSetPersonalCardCsReq;
const cmdId_1 = require("../../proto/cmdId");
const LIST_AVATAR = [1415, 1001, 1310, 1303, 1501];
const SUPPORT_AVATAR = [1510, 1508, 1505];
const OWNED_CHAT_BUBBLES = [
    220000, 220001, 220002, 220003, 220004, 220005, 220006, 220007, 220008, 220009, 220010, 220012,
];
const OWNED_PHONE_THEMES = [
    221000, 221001, 221002, 221003, 221004, 221005, 221006, 221007, 221008, 221009, 221010, 221011,
    221012, 221013,
];
const OWNED_PHONE_CASES = [254000, 254001];
const OWNED_PERSONAL_CARD_SKINS = [253000, 253001, 253002, 253003, 253004, 253005];
const HEAD_FRAME_ITEM_ID = 226004;
const HEAD_FRAME_EXPIRE_TIME = 4294967295;
const scratchBySession = new WeakMap();
function scratchOf(session) {
    let scratch = scratchBySession.get(session);
    if (!scratch) {
        scratch = { assistAvatarIdList: [] };
        scratchBySession.set(session, scratch);
    }
    return scratch;
}
async function persist(session) {
    await session.data.saveDataInGame();
}
function displayAvatars(session) {
    const chosen = session.state.displayAvatarList;
    const ids = chosen && chosen.length > 0 ? chosen : LIST_AVATAR;
    return ids.map((avatarId, index) => ({ avatarId, posIndex: index + 1 }));
}
function assistAvatarIdList(session) {
    const chosen = scratchOf(session).assistAvatarIdList;
    return chosen.length > 0 ? [...chosen] : [...SUPPORT_AVATAR];
}
async function onGetPhoneDataCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetPhoneDataScRsp, {
        retcode: 0,
        curChatBubble: session.state.chatBubble,
        curPhoneTheme: session.state.phoneTheme,
        curPhoneCase: session.state.phoneCase,
        ownedChatBubbles: OWNED_CHAT_BUBBLES,
        ownedPhoneThemes: OWNED_PHONE_THEMES,
        ownedPhoneCases: OWNED_PHONE_CASES,
    });
}
async function onSelectPhoneThemeCsReq(req, session) {
    const themeId = Number(req?.themeId ?? 0);
    session.state.phoneTheme = themeId;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSelectPhoneThemeScRsp, {
        retcode: 0,
        curPhoneTheme: themeId,
    });
}
async function onSelectChatBubbleCsReq(req, session) {
    const bubbleId = Number(req?.bubbleId ?? 0);
    session.state.chatBubble = bubbleId;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSelectChatBubbleScRsp, {
        retcode: 0,
        curChatBubble: bubbleId,
    });
}
async function onSelectPhoneCaseCsReq(req, session) {
    const phoneCaseId = Number(req?.phoneCaseId ?? 0);
    session.state.phoneCase = phoneCaseId;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSelectPhoneCaseScRsp, {
        retcode: 0,
        curPhoneCase: phoneCaseId,
    });
}
async function onGetPlayerBoardDataCsReq(_req, session) {
    const unlockedHeadIconList = [...session.config.playerIconConfig.values()].map((icon) => ({
        id: icon.ID,
    }));
    await session.sendRsp(cmdId_1.CmdID.CmdGetPlayerBoardDataScRsp, {
        retcode: 0,
        displayAvatarVec: {
            isDisplay: true,
            displayAvatarList: displayAvatars(session),
        },
        signature: session.state.signature,
        unlockedPersonalCardList: OWNED_PERSONAL_CARD_SKINS,
        currentPersonalCardId: session.state.personalCard,
        headFrameInfo: {
            headFrameItemId: HEAD_FRAME_ITEM_ID,
            headFrameExpireTime: HEAD_FRAME_EXPIRE_TIME,
        },
        assistAvatarIdList: assistAvatarIdList(session),
        unlockedHeadIconList,
        currentHeadIconId: session.state.headIcon,
    });
}
async function onSetDisplayAvatarCsReq(req, session) {
    const displayAvatarList = req?.displayAvatarList ?? [];
    session.state.displayAvatarList = [...displayAvatarList]
        .sort((a, b) => (a?.posIndex ?? 0) - (b?.posIndex ?? 0))
        .map((entry) => Number(entry?.avatarId ?? 0))
        .filter((id) => id !== 0);
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetDisplayAvatarScRsp, {
        retcode: 0,
        displayAvatarList,
    });
}
async function onSetAssistAvatarCsReq(req, session) {
    const avatarId = Number(req?.avatarId ?? 0);
    const requested = req?.avatarIdList ?? [];
    let chosen;
    if (requested.length > 0)
        chosen = requested;
    else if (avatarId !== 0)
        chosen = [avatarId];
    else
        chosen = [];
    scratchOf(session).assistAvatarIdList = chosen.map(Number).filter((id) => id !== 0);
    await session.sendRsp(cmdId_1.CmdID.CmdSetAssistAvatarScRsp, {
        retcode: 0,
        avatarId,
        avatarIdList: requested,
    });
}
async function onSetSignatureCsReq(req, session) {
    const signature = req?.signature ?? '';
    session.state.signature = signature;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetSignatureScRsp, {
        retcode: 0,
        signature,
    });
}
async function onSetGameplayBirthdayCsReq(req, session) {
    const birthday = Number(req?.birthday ?? 0);
    session.state.birthday = birthday;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetGameplayBirthdayScRsp, {
        retcode: 0,
        birthday,
    });
}
async function onSetHeadIconCsReq(req, session) {
    const headIconId = Number(req?.id ?? 0);
    session.state.headIcon = headIconId;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetHeadIconScRsp, {
        retcode: 0,
        currentHeadIconId: headIconId,
    });
}
async function onUpdatePlayerSettingCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdUpdatePlayerSettingScRsp, {
        retcode: 0,
        playerSetting: req?.playerSetting,
    });
}
async function onGetPlayerDetailInfoCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetPlayerDetailInfoScRsp, {
        retcode: 0,
        detailInfo: {
            uid: Number(req?.uid ?? 0),
            level: session.state.level,
            worldLevel: session.state.worldLevel,
            headFrameInfo: {
                headFrameItemId: HEAD_FRAME_ITEM_ID,
                headFrameExpireTime: HEAD_FRAME_EXPIRE_TIME,
            },
        },
    });
}
async function onSetPersonalCardCsReq(req, session) {
    const id = Number(req?.id ?? 0);
    session.state.personalCard = id;
    await persist(session);
    await session.sendRsp(cmdId_1.CmdID.CmdSetPersonalCardScRsp, {
        retcode: 0,
        currentPersonalCardId: id,
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetPhoneDataCsReq, action: onGetPhoneDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdSelectPhoneThemeCsReq, action: onSelectPhoneThemeCsReq },
    { cmdId: cmdId_1.CmdID.CmdSelectChatBubbleCsReq, action: onSelectChatBubbleCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetPlayerBoardDataCsReq, action: onGetPlayerBoardDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetDisplayAvatarCsReq, action: onSetDisplayAvatarCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetAssistAvatarCsReq, action: onSetAssistAvatarCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetSignatureCsReq, action: onSetSignatureCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetGameplayBirthdayCsReq, action: onSetGameplayBirthdayCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetHeadIconCsReq, action: onSetHeadIconCsReq },
    { cmdId: cmdId_1.CmdID.CmdSelectPhoneCaseCsReq, action: onSelectPhoneCaseCsReq },
    { cmdId: cmdId_1.CmdID.CmdUpdatePlayerSettingCsReq, action: onUpdatePlayerSettingCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetPlayerDetailInfoCsReq, action: onGetPlayerDetailInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetPersonalCardCsReq, action: onSetPersonalCardCsReq },
];
//# sourceMappingURL=profile.js.map