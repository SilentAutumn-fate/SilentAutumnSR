"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetFriendListInfoCsReq = onGetFriendListInfoCsReq;
exports.onGetFriendLoginInfoCsReq = onGetFriendLoginInfoCsReq;
exports.onGetChatFriendHistoryCsReq = onGetChatFriendHistoryCsReq;
exports.onGetChatEmojiListCsReq = onGetChatEmojiListCsReq;
exports.onGetPrivateChatHistoryCsReq = onGetPrivateChatHistoryCsReq;
exports.onSendMsgCsReq = onSendMsgCsReq;
exports.onTriggerAiPamSpeakCsReq = onTriggerAiPamSpeakCsReq;
exports.onSearchPlayerCsReq = onSearchPlayerCsReq;
const help_1 = require("../scene/commands/help");
const cmdId_1 = require("../../proto/cmdId");
const commands_1 = require("../scene/commands");
const constants_1 = require("../../common/constants");
const CHAT_TYPE_PRIVATE = 1;
const MSG_TYPE_CUSTOM_TEXT = 1;
const HCMEILLLKBD_JDOAIPKBIPE = 1;
const PLAYING_CHALLENGE_PEAK = 9;
const SERVER_CHAT_UID = 2000;
const GET_CHAT_FRIEND_HISTORY_CS_REQ = cmdId_1.CmdID.CmdGetChatFriendHistoryCsReq;
function nowSeconds() {
    return Math.floor(Date.now() / 1000);
}
function textMessage(text) {
    return {
        messageType: MSG_TYPE_CUSTOM_TEXT,
        chatData: { messageText: text },
    };
}
function makeTextChat(uid, text) {
    return {
        messageDatas: [textMessage(text)],
        CKHPFFENOBE: { roleId: uid, KPOBMNLKLOK: HCMEILLLKBD_JDOAIPKBIPE },
        BKOALKHDLOB: { roleId: uid, KPOBMNLKLOK: HCMEILLLKBD_JDOAIPKBIPE },
    };
}
function serverChatMessage(text) {
    return {
        messageDatas: [textMessage(text)],
        CKHPFFENOBE: { roleId: SERVER_CHAT_UID, KPOBMNLKLOK: HCMEILLLKBD_JDOAIPKBIPE },
    };
}
async function sendServerMessage(session, msg, toUid = session.state?.uid ?? 1337) {
    await session.sendMessage(cmdId_1.CmdID.CmdRevcMsgScNotify, {
        chatType: CHAT_TYPE_PRIVATE,
        toUid,
        recvMessageData: serverChatMessage(msg),
    });
}
const contactBootstrappedAtLogin = new WeakSet();
const contactBootstrappedOnOpen = new WeakSet();
async function bootstrapPrivateContact(session, phase) {
    const seen = phase === 'open' ? contactBootstrappedOnOpen : contactBootstrappedAtLogin;
    if (seen.has(session)) {
        return;
    }
    seen.add(session);
    await sendServerMessage(session, (0, help_1.chatWelcome)(session), session.state.uid);
}
async function handleCommand(session, msg) {
    const outcome = await (0, commands_1.handleCommand)(session, msg);
    if (outcome.handled) {
        if (outcome.reply)
            await sendServerMessage(session, outcome.reply);
        return;
    }
    await sendServerMessage(session, msg);
}
function friendEntry() {
    return {
        playingState: PLAYING_CHALLENGE_PEAK,
        createTime: 0,
        remarkName: constants_1.SERVER_NAME,
        isMarked: true,
        playerInfo: {
            uid: SERVER_CHAT_UID,
            nickname: constants_1.SERVER_NAME,
            level: 70,
            headIcon: 200140,
            signature: '',
        },
    };
}
async function onGetFriendListInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetFriendListInfoScRsp, {
        retcode: 0,
        friendList: [friendEntry()],
    });
    await bootstrapPrivateContact(session, 'login');
}
async function onGetFriendLoginInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetFriendLoginInfoScRsp, {
        retcode: 0,
        OMFOMBGFHPA: [SERVER_CHAT_UID],
    });
    await bootstrapPrivateContact(session, 'login');
}
async function onGetChatFriendHistoryCsReq(_req, session) {
    console.log(`[chat] GetChatFriendHistoryCsReq (${GET_CHAT_FRIEND_HISTORY_CS_REQ}) from uid ${session.state.uid}`);
    await session.sendRsp(cmdId_1.CmdID.CmdGetChatFriendHistoryScRsp, {
        retcode: 0,
        friendHistoryInfo: [{ contactSide: SERVER_CHAT_UID, lastSendTime: nowSeconds() }],
    });
    await bootstrapPrivateContact(session, 'open');
}
async function onGetChatEmojiListCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetChatEmojiListScRsp, {
        retcode: 0,
        chatEmojiList: [],
    });
}
async function onGetPrivateChatHistoryCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetPrivateChatHistoryScRsp, {
        retcode: 0,
        targetSide: req?.targetSide ?? 0,
        contactSide: SERVER_CHAT_UID,
        chatMessageList: [makeTextChat(SERVER_CHAT_UID, (0, help_1.chatWelcome)(session))],
    });
}
async function onSendMsgCsReq(req, session) {
    const msgText = req?.messageDatas?.chatData?.messageText ?? '';
    if (msgText.length > 0) {
        const reply = (0, help_1.languageReply)(session, msgText);
        if (reply !== null) {
            await sendServerMessage(session, reply);
        }
        else if (msgText.includes('/')) {
            await handleCommand(session, msgText);
        }
        else {
            await sendServerMessage(session, msgText);
        }
    }
    else {
        console.debug('[chat] empty message received');
    }
    await session.sendRsp(cmdId_1.CmdID.CmdSendMsgScRsp, { retcode: 0 });
}
async function onTriggerAiPamSpeakCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdTriggerAiPamSpeakScRsp, {
        retcode: 0,
        JMPPMNAONHM: req?.JMPPMNAONHM ?? 0,
        BDPIMPJOJBK: req?.BDPIMPJOJBK ?? 0,
    });
}
async function onSearchPlayerCsReq(req, session) {
    const requested = (req?.uidList ?? []).map(Number);
    const matched = requested.includes(SERVER_CHAT_UID);
    await session.sendRsp(cmdId_1.CmdID.CmdSearchPlayerScRsp, {
        retcode: 0,
        resultUidList: matched ? [SERVER_CHAT_UID] : [],
        simpleInfoList: matched ? [friendEntry().playerInfo] : [],
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetFriendListInfoCsReq, action: onGetFriendListInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetFriendLoginInfoCsReq, action: onGetFriendLoginInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdSearchPlayerCsReq, action: onSearchPlayerCsReq },
    { cmdId: GET_CHAT_FRIEND_HISTORY_CS_REQ, action: onGetChatFriendHistoryCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetPrivateChatHistoryCsReq, action: onGetPrivateChatHistoryCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChatEmojiListCsReq, action: onGetChatEmojiListCsReq },
    { cmdId: cmdId_1.CmdID.CmdSendMsgCsReq, action: onSendMsgCsReq },
    { cmdId: cmdId_1.CmdID.CmdTriggerAiPamSpeakCsReq, action: onTriggerAiPamSpeakCsReq },
];
//# sourceMappingURL=chat.js.map