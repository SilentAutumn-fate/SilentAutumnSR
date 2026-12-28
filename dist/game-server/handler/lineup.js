"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetCurLineupDataCsReq = onGetCurLineupDataCsReq;
exports.onGetAllLineupDataCsReq = onGetAllLineupDataCsReq;
exports.onReplaceLineupCsReq = onReplaceLineupCsReq;
exports.onChangeLineupLeaderCsReq = onChangeLineupLeaderCsReq;
exports.onSetLineupNameCsReq = onSetLineupNameCsReq;
exports.onJoinLineupCsReq = onJoinLineupCsReq;
exports.onQuitLineupCsReq = onQuitLineupCsReq;
exports.onSwitchLineupIndexCsReq = onSwitchLineupIndexCsReq;
exports.onSwapLineupCsReq = onSwapLineupCsReq;
const challenge_mgr_1 = require("../manager/challenge_mgr");
const scene_mgr_1 = require("../manager/scene_mgr");
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const lineup_mgr_1 = require("../manager/lineup_mgr");
const avatar_mgr_1 = require("../manager/avatar_mgr");
const E = starrail_1.starrail.Retcode;
function indexOf(req, session) {
    return req?.index ?? session.data.getDataInGame().currentLineupIndex;
}
function validIndex(index) { return Number.isInteger(index) && index >= 0 && index < 100; }
function editable(req, session) {
    if (req?.extraLineupType || req?.isVirtual)
        return E.RET_LINEUP_TYPE_NOT_MATCH;
    if (session.battle || session.challengeId || session.challengePeakId || session.challengeTierceId)
        return E.RET_LINEUP_NOT_ALLOW_EDIT;
    return validIndex(indexOf(req, session)) ? 0 : E.RET_LINEUP_INVALID_INDEX;
}
function validateSlots(slots, session) {
    const entries = Object.entries(slots);
    if (!entries.length)
        return E.RET_LINEUP_IS_EMPTY;
    if (entries.some(([slot]) => !Number.isInteger(Number(slot)) || Number(slot) < 0 || Number(slot) > 3))
        return E.RET_LINEUP_INVALID_MEMBER_POS;
    const owned = new Set(session.data.getDataJson().avatarIds().map((id) => (0, avatar_mgr_1.currentPathId)(session, id)));
    const ids = entries.map(([, id]) => (0, avatar_mgr_1.currentPathId)(session, id));
    if (entries.some(([, id]) => !Number.isInteger(id) || !owned.has((0, avatar_mgr_1.currentPathId)(session, id))))
        return E.RET_AVATAR_NOT_EXIST;
    if (new Set(ids).size !== ids.length)
        return E.RET_LINEUP_AVATAR_ALREADY_IN;
    return 0;
}
function teamAt(session, index) {
    const team = session.data.getDataInGame().team(index);
    return { ...team, slots: Object.fromEntries((0, lineup_mgr_1.savedSlots)(session, index)) };
}
async function commit(session, index, team) {
    if (!team.slots[team.leaderSlot])
        team.leaderSlot = Number(Object.keys(team.slots).sort((a, b) => Number(a) - Number(b))[0]);
    session.data.getDataInGame().setTeam(index, team);
    await session.data.saveDataInGame();
    if (index === session.data.getDataInGame().currentLineupIndex)
        (0, lineup_mgr_1.createLineup)(session);
    await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, lineup_mgr_1.lineupAt)(session, index) });
}
async function onGetCurLineupDataCsReq(_req, session) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdGetCurLineupDataScRsp, { retcode: 0, lineup: run ? (0, challenge_mgr_1.phaseLineup)(run) : (0, lineup_mgr_1.createLineup)(session) });
}
async function onGetAllLineupDataCsReq(_req, session) {
    const saved = session.data.getDataInGame();
    const indices = [...new Set([saved.currentLineupIndex, ...Object.keys(saved.lineupTeams).map(Number)])].sort((a, b) => a - b);
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (!run)
        (0, lineup_mgr_1.createLineup)(session);
    await session.sendRsp(cmdId_1.CmdID.CmdGetAllLineupDataScRsp, { retcode: 0, curIndex: saved.currentLineupIndex,
        lineupList: [...indices.map((index) => (0, lineup_mgr_1.lineupAt)(session, index)), ...(run ? (0, challenge_mgr_1.lineups)(run) : [])] });
}
async function onReplaceLineupCsReq(req, session) {
    let retcode = editable(req, session);
    const index = indexOf(req, session), list = req?.lineupSlotList ?? [];
    const slots = {};
    for (const entry of list) {
        const slot = entry?.slot;
        if (!Number.isInteger(slot) || slot < 0 || slot > 3 || Object.prototype.hasOwnProperty.call(slots, slot))
            retcode ||= E.RET_LINEUP_INVALID_MEMBER_POS;
        slots[slot] = entry?.id;
    }
    retcode ||= validateSlots(slots, session);
    const team = { ...session.data.getDataInGame().team(index), slots };
    if (req?.leaderSlot !== undefined) {
        if (!Number.isInteger(req.leaderSlot) || !slots[req.leaderSlot])
            retcode ||= E.RET_LINEUP_NOT_VALID_LEADER;
        else
            team.leaderSlot = req.leaderSlot;
    }
    if (!retcode)
        await commit(session, index, team);
    await session.sendRsp(cmdId_1.CmdID.CmdReplaceLineupScRsp, { retcode });
}
async function onChangeLineupLeaderCsReq(req, session) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (run) {
        const slot = req?.slot ?? 0;
        const phase = run.phases[run.index];
        let retcode = 0;
        if (session.battle || run.status !== 1)
            retcode = E.RET_LINEUP_NOT_ALLOW_EDIT;
        else if (!Number.isInteger(slot) || !phase.lineup[slot])
            retcode = E.RET_LINEUP_NOT_VALID_LEADER;
        if (!retcode) {
            phase.leaderSlot = slot;
            run.scene.leaderEntityId = 100000 + (0, scene_mgr_1.getBaseAvatarId)(phase.lineup[slot]);
            if (session.scene)
                session.scene.leaderEntityId = run.scene.leaderEntityId;
            await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, challenge_mgr_1.phaseLineup)(run) });
        }
        await session.sendRsp(cmdId_1.CmdID.CmdChangeLineupLeaderScRsp, { slot, retcode });
        return;
    }
    const saved = session.data.getDataInGame(), index = saved.currentLineupIndex, team = teamAt(session, index);
    let retcode = editable({}, session);
    if (!Number.isInteger(req?.slot) || !team.slots[req.slot])
        retcode ||= E.RET_LINEUP_NOT_VALID_LEADER;
    if (!retcode) {
        team.leaderSlot = req.slot;
        await commit(session, index, team);
    }
    await session.sendRsp(cmdId_1.CmdID.CmdChangeLineupLeaderScRsp, { slot: req?.slot ?? 0, retcode });
}
async function onSetLineupNameCsReq(req, session) {
    const index = indexOf(req, session), saved = session.data.getDataInGame();
    let retcode = editable(req, session);
    const name = typeof req?.name === 'string' ? req.name.trim() : '';
    if (!name || [...name].length > 20 || /[\u0000-\u001f\u007f]/.test(name) || Object.entries(saved.lineupTeams).some(([i, team]) => Number(i) !== index && team.name === name))
        retcode ||= E.RET_LINEUP_NAME_FORMAT_ERROR;
    const team = teamAt(session, index);
    if (!Object.keys(team.slots).length)
        retcode ||= E.RET_LINEUP_NOT_EXIST;
    if (!retcode)
        await commit(session, index, { ...team, name });
    await session.sendRsp(cmdId_1.CmdID.CmdSetLineupNameScRsp, { retcode, index, name });
}
async function onJoinLineupCsReq(req, session) {
    const index = indexOf(req, session), team = teamAt(session, index);
    let retcode = editable(req, session);
    if (req?.avatarType !== undefined && req.avatarType !== 3)
        retcode ||= E.RET_LINEUP_AVATAR_TYPE_INVALID;
    if (!Number.isInteger(req?.slot) || req.slot < 0 || req.slot > 3)
        retcode ||= E.RET_LINEUP_INVALID_MEMBER_POS;
    team.slots[req?.slot] = req?.baseAvatarId;
    retcode ||= validateSlots(team.slots, session);
    if (!retcode)
        await commit(session, index, team);
    await session.sendRsp(cmdId_1.CmdID.CmdJoinLineupScRsp, { retcode });
}
async function onQuitLineupCsReq(req, session) {
    const index = indexOf(req, session), team = teamAt(session, index);
    let retcode = editable(req, session);
    const entry = Object.entries(team.slots).find(([, id]) => (0, avatar_mgr_1.currentPathId)(session, id) === (0, avatar_mgr_1.currentPathId)(session, req?.baseAvatarId));
    if (!entry)
        retcode ||= E.RET_LINEUP_AVATAR_NOT_EXIST;
    else
        delete team.slots[entry[0]];
    retcode ||= validateSlots(team.slots, session);
    if (!retcode)
        await commit(session, index, team);
    await session.sendRsp(cmdId_1.CmdID.CmdQuitLineupScRsp, { retcode });
}
async function onSwitchLineupIndexCsReq(req, session) {
    const index = indexOf(req, session);
    let retcode = editable(req, session);
    const team = teamAt(session, index);
    retcode ||= validateSlots(team.slots, session);
    if (!retcode) {
        session.data.getDataInGame().switchTeam(index);
        await session.data.saveDataInGame();
        await session.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, lineup_mgr_1.createLineup)(session) });
    }
    await session.sendRsp(cmdId_1.CmdID.CmdSwitchLineupIndexScRsp, { retcode, index });
}
async function onSwapLineupCsReq(req, session) {
    const index = indexOf(req, session), team = teamAt(session, index);
    let retcode = editable(req, session);
    const from = req?.ENBIBCPPLDC, to = req?.MPIEGFCNBEN;
    if (!Number.isInteger(from) || !Number.isInteger(to))
        retcode ||= E.RET_LINEUP_INVALID_MEMBER_POS;
    else if (from === to)
        retcode ||= E.RET_LINEUP_SWAP_SAME_SLOT;
    else if (!(from in team.slots) || !(to in team.slots))
        retcode ||= E.RET_LINEUP_SWAP_NOT_EXIST;
    else
        [team.slots[from], team.slots[to]] = [team.slots[to], team.slots[from]];
    if (!retcode)
        await commit(session, index, team);
    await session.sendRsp(cmdId_1.CmdID.CmdSwapLineupScRsp, { retcode });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetCurLineupDataCsReq, action: onGetCurLineupDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetAllLineupDataCsReq, action: onGetAllLineupDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdChangeLineupLeaderCsReq, action: onChangeLineupLeaderCsReq },
    { cmdId: cmdId_1.CmdID.CmdReplaceLineupCsReq, action: onReplaceLineupCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetLineupNameCsReq, action: onSetLineupNameCsReq },
    { cmdId: cmdId_1.CmdID.CmdJoinLineupCsReq, action: onJoinLineupCsReq },
    { cmdId: cmdId_1.CmdID.CmdQuitLineupCsReq, action: onQuitLineupCsReq },
    { cmdId: cmdId_1.CmdID.CmdSwitchLineupIndexCsReq, action: onSwitchLineupIndexCsReq },
    { cmdId: cmdId_1.CmdID.CmdSwapLineupCsReq, action: onSwapLineupCsReq },
];
