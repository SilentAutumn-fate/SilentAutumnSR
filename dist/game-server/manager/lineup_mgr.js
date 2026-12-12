"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.savedSlots = savedSlots;
exports.lineupAt = lineupAt;
exports.createLineup = createLineup;
exports.hasExtendedLineupMp = hasExtendedLineupMp;
exports.defaultLineupAvatar = defaultLineupAvatar;
exports.buildLineup = buildLineup;
exports.selectedAvatarIds = selectedAvatarIds;
const constants_1 = require("../../common/constants");
const avatar_mgr_1 = require("./avatar_mgr");
function savedSlots(session, index = session.data.getDataInGame().currentLineupIndex ?? 0) {
    const saved = session.data.getDataInGame();
    const entries = saved.lineupEntries(index);
    return entries.length ? entries : index === (saved.currentLineupIndex ?? 0)
        ? session.data.getDataJson().avatarIds().slice(0, 4).map((id, slot) => [slot, id]) : [];
}
function lineupAt(session, index) {
    const saved = session.data.getDataInGame(), team = saved.team?.(index) ?? { name: '', leaderSlot: 0 };
    const entries = savedSlots(session, index).map(([slot, id]) => [slot, (0, avatar_mgr_1.currentPathId)(session, id)]);
    return buildLineup({ avatarIds: entries.map(([, id]) => id), slots: entries.map(([slot]) => slot),
        index, name: team.name || constants_1.SERVER_NAME,
        leaderSlot: entries.some(([slot]) => slot === team.leaderSlot) ? team.leaderSlot : entries[0]?.[0] ?? 0 });
}
function createLineup(session) {
    const lineup = lineupAt(session, session.data.getDataInGame().currentLineupIndex ?? 0);
    const ids = Array(4).fill(0);
    for (const avatar of lineup.avatarList)
        ids[avatar.slot] = avatar.id;
    session.lineups[lineup.index] = [...ids];
    session.lineups[0] = ids;
    return lineup;
}
function hasExtendedLineupMp(avatarIds) {
    return avatarIds.some((id) => id === 1408 || id === 1510);
}
function defaultLineupAvatar(id, slot) {
    return { id, slot, satiety: 0, hp: 10000, spBar: { curSp: 10000, maxSp: 10000 }, avatarType: 3 };
}
function buildLineup(opts) {
    const ids = Array.isArray(opts.avatarIds) ? opts.avatarIds : [];
    const extended = hasExtendedLineupMp(ids);
    const mp = extended ? 7 : opts.mp ?? opts.maxMp ?? 5;
    return { index: opts.index ?? 0, name: opts.name ?? (opts.extraLineupType === undefined ? constants_1.SERVER_NAME : ''),
        extraLineupType: opts.extraLineupType ?? 0, mp, maxMp: extended ? 7 : opts.maxMp ?? mp,
        leaderSlot: opts.leaderSlot ?? 0,
        avatarList: ids.flatMap((id, index) => id ? [defaultLineupAvatar(id, opts.slots?.[index] ?? index)] : []) };
}
function selectedAvatarIds(session, count) {
    const source = Array(4).fill(0);
    if ((session.challengeId || session.challengePeakId || session.challengeTierceId) && session.lineups[0]?.length) {
        session.lineups[0].slice(0, 4).forEach((id, slot) => { source[slot] = (0, avatar_mgr_1.currentPathId)(session, id); });
    }
    else
        for (const [slot, id] of savedSlots(session))
            source[slot] = (0, avatar_mgr_1.currentPathId)(session, id);
    return Array.from({ length: Math.max(0, Math.floor(Number(count)) || 0) }, (_, slot) => source[slot] ?? 0);
}
