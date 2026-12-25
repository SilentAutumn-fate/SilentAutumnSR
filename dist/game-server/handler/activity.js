"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetActivityScheduleConfigCsReq = onGetActivityScheduleConfigCsReq;
const cmdId_1 = require("../../proto/cmdId");
const SCHEDULE_WINDOW_SECONDS = 365 * 24 * 60 * 60;
async function onGetActivityScheduleConfigCsReq(_req, session) {
    const schedules = session.config.activitySchedules?.schedules ?? [];
    const nowSeconds = Math.floor(Date.now() / 1000);
    const scheduleData = schedules.map((entry) => {
        return {
            activityId: entry.panelId,
            panelId: entry.activityId,
            beginTime: nowSeconds - SCHEDULE_WINDOW_SECONDS,
            endTime: nowSeconds + SCHEDULE_WINDOW_SECONDS,
        };
    });
    await session.sendRsp(cmdId_1.CmdID.CmdGetActivityScheduleConfigScRsp, {
        retcode: 0,
        scheduleData,
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetActivityScheduleConfigCsReq, action: onGetActivityScheduleConfigCsReq },
];
//# sourceMappingURL=activity.js.map