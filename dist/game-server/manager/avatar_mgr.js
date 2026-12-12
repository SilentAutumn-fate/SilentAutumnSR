"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKIN_LIST = exports.AVATAR_SKIN_IDS = void 0;
exports.isTrailblazer = isTrailblazer;
exports.isMarch7th = isMarch7th;
exports.baseAvatarId = baseAvatarId;
exports.currentPathId = currentPathId;
exports.getSkinId = getSkinId;
exports.updateSkinId = updateSkinId;
exports.isEnhanced = isEnhanced;
exports.applyEnhancedId = applyEnhancedId;
exports.outfitIdsOf = outfitIdsOf;
exports.setOutfitIds = setOutfitIds;
exports.createAvatar = createAvatar;
exports.createAvatarPathData = createAvatarPathData;
exports.buildAvatarSync = buildAvatarSync;
exports.syncAvatarData = syncAvatarData;
exports.playerGender = playerGender;
exports.buildLineup = buildLineup;
const cmdId_1 = require("../../proto/cmdId");
const constants_1 = require("../../common/constants");
const lineup_mgr_1 = require("./lineup_mgr");
const DEFAULT_SKIN_IDS = [
    [1001, 1100101],
    [1303, 1130301],
    [1310, 1131001],
    [1415, 1141501],
    [1407, 1140701],
    [1501, 1150101],
];
exports.AVATAR_SKIN_IDS = new Map([
    ...DEFAULT_SKIN_IDS,
    [1505, 1150501],
    [1409, 1140901],
    [1511, 1151101],
]);
exports.SKIN_LIST = [...exports.AVATAR_SKIN_IDS.values()];
const defaultSkinIds = new Map(DEFAULT_SKIN_IDS);
const DEFAULT_ENHANCE_AVATAR_IDS = [
    1005, 1006, 1205, 1212, 1306, 1307, 1306, 1102, 1217, 1310, 1004,
];
const PROMOTION_REWARD_STEPS = [1, 2, 3, 4, 5];
const AVATAR_FORMAL_TYPE = 3;
const TRAILBLAZER_BASE_ID = 8001;
const MARCH_7TH_BASE_ID = 1001;
const MULTI_PATH_MAR_7TH_ROGUE = 1224;
const DEFAULT_HP = 10000;
const DEFAULT_SP = 10000;
const scratchBySession = new WeakMap();
function scratchOf(session) {
    let scratch = scratchBySession.get(session);
    if (!scratch) {
        scratch = {
            enhanceIds: [...DEFAULT_ENHANCE_AVATAR_IDS],
        };
        scratchBySession.set(session, scratch);
    }
    return scratch;
}
function isTrailblazer(avatarId) {
    return constants_1.MC_AVATAR_IDS.includes(avatarId);
}
function isMarch7th(avatarId) {
    return constants_1.M7_AVATAR_IDS.includes(avatarId);
}
function baseAvatarId(avatarId) {
    if (isTrailblazer(avatarId))
        return TRAILBLAZER_BASE_ID;
    if (avatarId === MULTI_PATH_MAR_7TH_ROGUE)
        return MARCH_7TH_BASE_ID;
    return avatarId;
}
function currentPathId(session, avatarId) {
    if (isTrailblazer(avatarId))
        return session.data.getIdMain();
    if (isMarch7th(avatarId))
        return session.data.getIdM7();
    return avatarId;
}
function getSkinId(session, avatarId) {
    return session.data.getDataInGame().player.avatarSkinIds?.[avatarId] ??
        defaultSkinIds.get(avatarId) ?? 0;
}
function updateSkinId(session, avatarId, skinId) {
    const player = session.data.getDataInGame().player;
    (player.avatarSkinIds ??= {})[avatarId] = skinId;
}
function isEnhanced(session, avatarId) {
    return scratchOf(session).enhanceIds.includes(avatarId);
}
function applyEnhancedId(session, avatarId, enhancedId) {
    const slots = scratchOf(session).enhanceIds;
    if (enhancedId === 0) {
        const index = slots.indexOf(avatarId);
        if (index !== -1)
            slots[index] = 0;
        return;
    }
    if (slots.includes(avatarId))
        return;
    const free = slots.indexOf(0);
    if (free !== -1)
        slots[free] = avatarId;
}
function outfitIdsOf(session) {
    return [...(session.data.getDataInGame().player.outfitIds ?? [])];
}
function setOutfitIds(session, ids) {
    session.data.getDataInGame().player.outfitIds = [...ids];
}
function equipRelicList(json, avatarId) {
    return json.relicsOf(avatarId).map((relic) => relic.toEquipRelicProto());
}
function skillTree(avatar) {
    if (!avatar)
        return [];
    return Object.entries(avatar.data.skills).map(([pointId, level]) => ({
        pointId: Number(pointId),
        level: Number(level),
    }));
}
function createAvatar(session, avatar) {
    const json = session.data.getDataJson();
    const proto = avatar.toAvatarProto(json.lightconeOf(avatar.avatar_id));
    proto.baseAvatarId = baseAvatarId(avatar.avatar_id);
    proto.curMultiPathAvatarType = currentPathId(session, avatar.avatar_id);
    proto.hasTakenPromotionRewardList = PROMOTION_REWARD_STEPS.filter((step) => step <= avatar.promotion);
    return proto;
}
function createAvatarPathData(session, avatarId) {
    const json = session.data.getDataJson();
    const avatar = json.avatar(avatarId);
    const lightcone = json.lightconeOf(avatarId);
    return {
        avatarId,
        rank: avatar?.data.rank ?? 0,
        dressedSkinId: getSkinId(session, avatarId),
        unkEnhancedId: isEnhanced(session, avatarId) ? 1 : 0,
        pathEquipmentId: lightcone ? lightcone.uniqueId : 0,
        equipRelicList: equipRelicList(json, avatarId),
        avatarPathSkillTree: skillTree(avatar),
    };
}
function buildAvatarSync(session) {
    const json = session.data.getDataJson();
    const avatarList = [];
    const avatarPathDataInfoList = [];
    const seen = new Set();
    for (const id of json.avatarIds()) {
        if (isTrailblazer(id) && id % 2 !== session.data.getIdMain() % 2)
            continue;
        avatarPathDataInfoList.push(createAvatarPathData(session, id));
        const baseId = baseAvatarId(id);
        if (seen.has(baseId))
            continue;
        const avatar = json.avatar(currentPathId(session, id)) ?? json.avatar(id);
        if (avatar) {
            seen.add(baseId);
            avatarList.push(createAvatar(session, avatar));
        }
    }
    return { avatarList, avatarPathDataInfoList };
}
async function syncAvatarData(session) {
    await session.sendMessage(cmdId_1.CmdID.CmdPlayerSyncScNotify, {
        avatarSync: buildAvatarSync(session),
    });
}
function playerGender(session) {
    return session.data.getIdMain() % 2 === 0 ? 2 : 1;
}
function lineupAvatar(json, avatarId, slot) {
    const avatar = json.avatar(avatarId);
    return {
        id: avatarId,
        slot,
        satiety: 0,
        hp: DEFAULT_HP,
        spBar: {
            curSp: avatar?.sp_value || avatar?.sp_max || DEFAULT_SP,
            maxSp: avatar?.sp_max || DEFAULT_SP,
        },
        avatarType: AVATAR_FORMAL_TYPE,
    };
}
function buildLineup(session) {
    const lineup = (0, lineup_mgr_1.createLineup)(session);
    lineup.avatarList = lineup.avatarList.map((avatar) => lineupAvatar(session.data.getDataJson(), avatar.id, avatar.slot));
    return lineup;
}
