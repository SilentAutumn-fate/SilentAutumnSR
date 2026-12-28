"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const seasons_1 = require("../manager/seasons");
const MAX_VALUE = 16 * 1024, MAX_TOTAL = 128 * 1024, MAX_KEYS = 512;
function merged(s) {
    const map = new Map();
    for (const id of [18, 27, 118, 124, 3001, 3207, 3403, 3405, 3411, 3412, 3414, 3601, 3603, 3803, 3804, 4012, 4212, 4306, 4307, 4405, 4406, 4410, 4511, 4611, 4622, 4641, 4740, 5001])
        map.set(id, Buffer.from([1]));
    if (s.config?.combat) {
        const seen = (key, group) => {
            if (!group)
                return;
            const out = [];
            while (group >= 128) {
                out.push((group & 127) | 128);
                group >>>= 7;
            }
            map.set(key, Buffer.from([...out, group]));
        };
        seen(3606, (0, seasons_1.selected)(s, 'peak'));
        seen(5004, (0, seasons_1.selected)(s, 'journey'));
    }
    for (const [id, bytes] of (0, seasons_1.progress)(s).prefs ?? [])
        map.set(id, bytes);
    return map;
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetAllServerPrefsDataCsReq, action: (_, s) => {
            const prefs = merged(s);
            return s.sendRsp(cmdId_1.CmdID.CmdGetAllServerPrefsDataScRsp, { retcode: 0,
                serverPrefsList: Array.from(prefs, ([serverPrefsId, data]) => ({ serverPrefsId, data })) });
        } },
    { cmdId: cmdId_1.CmdID.CmdGetServerPrefsDataCsReq, action: (req, s) => {
            const id = req.PODFMBIDMLL;
            return s.sendRsp(cmdId_1.CmdID.CmdGetServerPrefsDataScRsp, { retcode: 0,
                serverPrefs: { serverPrefsId: id, data: merged(s).get(id) ?? Buffer.alloc(0) } });
        } },
    { cmdId: cmdId_1.CmdID.CmdUpdateServerPrefsCsReq, action: (req, s) => {
            const { serverPrefsId: id, data } = req.serverPrefs || {};
            const old = (0, seasons_1.progress)(s).prefs;
            const total = Array.from(old?.values() ?? []).reduce((n, b) => n + b.length, 0) - (old?.get(id)?.length || 0);
            const ok = Number.isInteger(id) && id > 0 && data != null && data.length <= MAX_VALUE && total + data.length <= MAX_TOTAL &&
                (old?.has(id) || !old || old.size < MAX_KEYS);
            if (ok && (!old?.has(id) || !Buffer.from(data).equals(old.get(id))))
                (0, seasons_1.changeProgress)(s, v => { v.prefs.set(id, Buffer.from(data)); });
            return s.sendRsp(cmdId_1.CmdID.CmdUpdateServerPrefsScRsp, {
                JKCOAIGJMMM: ok ? 0 : starrail_1.starrail.Retcode.RET_REQ_PARA_INVALID, PODFMBIDMLL: id
            });
        } },
    { cmdId: cmdId_1.CmdID.CmdUpdateTrackMainMissionCsReq, action: (req, s) => {
            const prevTrackMissionId = (0, seasons_1.progress)(s).trackMissionId || 0, trackMissionId = req.trackMissionId || 0;
            if (prevTrackMissionId !== trackMissionId)
                (0, seasons_1.changeProgress)(s, d => { d.trackMissionId = trackMissionId; });
            return s.sendRsp(cmdId_1.CmdID.CmdUpdateTrackMainMissionScRsp, { retcode: 0, trackMissionId, prevTrackMissionId });
        } },
    { cmdId: cmdId_1.CmdID.CmdRogueTournQueryCsReq, action: (_, s) => s.sendRsp(cmdId_1.CmdID.CmdRogueTournQueryScRsp, { retcode: 0, LFLCDNGALME: {}, PHGJIJELKDB: {} }) },
    { cmdId: cmdId_1.CmdID.CmdRogueTournGetCurRogueCocoonInfoCsReq, action: (_, s) => s.sendRsp(cmdId_1.CmdID.CmdRogueTournGetCurRogueCocoonInfoScRsp, { retcode: 0 }) },
    { cmdId: cmdId_1.CmdID.CmdCommonRogueQueryCsReq, action: (_, s) => s.sendRsp(cmdId_1.CmdID.CmdCommonRogueQueryScRsp, { retcode: 0, LFLCDNGALME: [] }) },
    { cmdId: cmdId_1.CmdID.CmdGetSwitchMascotDataCsReq, action: (req, s) => s.sendRsp(cmdId_1.CmdID.CmdGetSwitchMascotDataScRsp, { retcode: 0, NBFJHDJBLCF: req.NBFJHDJBLCF || 0, JNOEHPJJPOF: [] }) },
];
