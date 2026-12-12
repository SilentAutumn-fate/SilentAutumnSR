"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetMailCsReq = onGetMailCsReq;
exports.onTakeMailAttachmentCsReq = onTakeMailAttachmentCsReq;
const cmdId_1 = require("../../proto/cmdId");
const constants_1 = require("../../common/constants");
const MAIL_TYPE_STAR = 1;
const MAIL_TIME = 1723334400;
const MAIL_EXPIRE_TIME = 17186330890;
const MAIL_CONTENT = `${constants_1.SERVER_NAME} is a free and open-source Star Rail server\n` +
    'Welcome, Trailblazer.\n' +
    'Use https://relic-builder.vercel.app to setup relic :Đ';
function readmeMail() {
    return {
        sender: 'March 7th',
        title: 'Readme',
        isRead: false,
        id: 1,
        content: MAIL_CONTENT,
        time: MAIL_TIME,
        expireTime: MAIL_EXPIRE_TIME,
        mailType: MAIL_TYPE_STAR,
        attachment: { itemList: [{ itemId: 1503, num: 1 }] },
    };
}
async function onGetMailCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetMailScRsp, {
        retcode: 0,
        totalNum: 1,
        isEnd: true,
        start: 0,
        mailList: [readmeMail()],
    });
}
async function onTakeMailAttachmentCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdTakeMailAttachmentScRsp, {
        retcode: 0,
        succMailIdList: [...(req?.mailIdList ?? [])],
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetMailCsReq, action: onGetMailCsReq },
    { cmdId: cmdId_1.CmdID.CmdTakeMailAttachmentCsReq, action: onTakeMailAttachmentCsReq },
];
