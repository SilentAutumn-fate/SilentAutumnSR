"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetActivityScheduleConfigCsReq = onGetActivityScheduleConfigCsReq;
const seasons_1 = require("../manager/seasons");
const cmdId_1 = require("../../proto/cmdId");
const SCHEDULE_WINDOW_SECONDS = 365 * 24 * 60 * 60;
async function onGetActivityScheduleConfigCsReq(_req, session) {
    const schedules = session.config.activitySchedules?.schedules ?? [];
    const nowSeconds = Math.floor((0, seasons_1.gameTime)(session) / 1000);
    const pinned = session.state?.uid && session.config.combat ? (0, seasons_1.selected)(session, 'peak') : undefined;
    const groups = session.config.combat?.rows.groups ?? [];
    const modules = new Set(groups.map((g) => g.ActivityModule));
    const active = groups.find((g) => g.ID === pinned)?.ActivityModule;
    const filtered = active
        ? [
            ...schedules.filter((x) => !modules.has(x.panelId)),
            { activityId: Math.floor(active / 100), panelId: active },
        ]
        : schedules;
    const grid = session.config.grid;
    const excluded = new Set(grid?.modules.map(x => x.module));
    const visible = filtered.filter(x => !excluded.has(x.panelId));
    if (grid) {
        for (const panelId of [grid.rules.WholeSeason_ActivityModuleID, 7110001, grid.profile.active.module]) {
            if (!visible.some(x => x.panelId === panelId))
                visible.push({ activityId: Math.floor(panelId / 100), panelId });
        }
    }
    const scheduleData = visible.map((entry) => {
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
