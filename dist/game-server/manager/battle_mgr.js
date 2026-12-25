"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activeBattleInfo = activeBattleInfo;
exports.startBattle = startBattle;
exports.endBattle = endBattle;
exports.setLeaderSlot = setLeaderSlot;
exports.leaderSlotOf = leaderSlotOf;
exports.createBattleAvatar = createBattleAvatar;
exports.createBattle = createBattle;
exports.createChallengeStage = createChallengeStage;
const avatar_mgr_1 = require("./avatar_mgr");
const lineup_mgr_1 = require("./lineup_mgr");
const challenge_mgr_1 = require("./challenge_mgr");
const value_1 = require("../scene/commands/value");
const AVATAR_FORMAL_TYPE = 3;
const BATTLE_WORLD_LEVEL = 6;
const DEFAULT_BATTLE_ID = 1;
const DEFAULT_ROUNDS_LIMIT = 30;
const PURE_FICTION_ROUNDS_LIMIT = 4;
const PURE_FICTION_MODE = 1;
const MAX_U32 = 0xffffffff;
const BATTLE_AVATAR_HP = 10000;
const BATTLE_SP_BAR_MAX = 10000;
const BATTLE_SP_BAR_DEFAULT_CUR = 5000;
const ROSTER_SLOTS = 4;
const SKILL_INDEX_KEY = 'SkillIndex';
const DEFAULT_LEADER_SLOT = 0;
const TECHNIQUE_AVATAR_REMAP = [
    [8004, 8003],
    [8006, 8005],
    [8008, 8007],
    [8010, 8009],
    [8012, 8011],
];
const IGNORE_TOUGHNESS_AVATAR_IDS = [1006, 1308, 1317];
const IGNORE_TOUGHNESS_BUFF_ID = 1000119;
const TECHNIQUE_BUFF_RULES = [
    {
        avatarId: 1208,
        buffs: [
            { id: 120801, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 120802, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1224,
        buffs: [
            { id: 122402, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 122403, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            {
                id: 122401,
                ownerIsAvatar: true,
                dynamicValues: [
                    ['#ADF_1', 3],
                    ['#ADF_2', 3],
                ],
            },
        ],
    },
    {
        avatarId: 1304,
        buffs: [{ id: 130403, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 3]] }],
    },
    {
        avatarId: 1306,
        buffs: [
            { id: 130601, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 130602, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1308,
        buffs: [{ id: 130803, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] }],
    },
    {
        avatarId: 1309,
        buffs: [
            { id: 130901, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 130902, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1310,
        buffs: [
            { id: 131001, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 131002, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 1000112, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1412,
        buffs: [
            { id: 141201, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 1000121, ownerIsAvatar: false, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1414,
        buffs: [
            { id: 141401, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 1000121, ownerIsAvatar: false, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1510,
        buffs: [
            { id: 151001, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 151002, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
    {
        avatarId: 1503,
        buffs: [
            { id: 150301, ownerIsAvatar: true, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
            { id: 1000121, ownerIsAvatar: false, dynamicValues: [[SKILL_INDEX_KEY, 0]] },
        ],
    },
];
const ATTACKER_BUFF_BY_ELEMENT = [
    ['Physical', 1000111],
    ['Fire', 1000112],
    ['Ice', 1000113],
    ['Thunder', 1000114],
    ['Wind', 1000115],
    ['Quantum', 1000116],
    ['Imaginary', 1000117],
];
const NO_ATTACKER_BUFF = 0;
const GLOBAL_PASSIVE_OWNER_INDEX = 1;
const GLOBAL_PASSIVES = [
    [1407, 140703],
    [1506, 150602],
];
const STAGE_INVASION_BUFF_BASE = 3034000;
const PF_STAGE_ID_RANGES = [
    [30019000, 30019100],
    [30021000, 30021100],
    [30301000, 30399900],
];
const AS_STAGE_ID_RANGE = [420100, 420900];
const PF_TARGET_HEAD_CHALLENGE_ID = 10003;
const PF_TARGET_HEAD_PLAIN_ID = 10002;
const PF_TARGET_TOTAL_PROGRESS = 80000;
const PF_TARGET_NODE2_PROGRESS = 40000;
const PF_TARGET_TAIL_IDS = [2001, 2002];
const AS_TARGET_HEAD_ID = 90005;
const AS_TARGET_HEAD_PROGRESS = 2000;
const scratchBySession = new WeakMap();
function scratchOf(session) {
    let scratch = scratchBySession.get(session);
    if (!scratch) {
        scratch = { leaderSlot: DEFAULT_LEADER_SLOT };
        scratchBySession.set(session, scratch);
    }
    return scratch;
}
function activeBattleInfo(session) {
    return session.battle ? scratchOf(session).activeBattle ?? null : null;
}
function startBattle(session, battle) {
    scratchOf(session).activeBattle = battle;
    session.battle = {
        battleId: Number(battle?.battleId ?? DEFAULT_BATTLE_ID),
        stageId: Number(battle?.stageId ?? 0),
        avatarIds: (battle?.battleAvatarList ?? []).map((avatar) => Number(avatar?.id ?? 0)),
    };
    session.state.battleEntered = true;
}
function endBattle(session) {
    scratchOf(session).activeBattle = undefined;
    session.battle = null;
    session.state.battleEntered = false;
}
function setLeaderSlot(session, slot) {
    scratchOf(session).leaderSlot = Number(slot) || 0;
}
function leaderSlotOf(session) {
    if (session.challengeId || session.challengePeakId || session.challengeTierceId)
        return 0;
    const saved = session.data.getDataInGame();
    if (saved.lineupTeams?.[saved.currentLineupIndex]) {
        const team = saved.team();
        return team.slots[team.leaderSlot] ? team.leaderSlot : saved.lineupEntries()[0]?.[0] ?? 0;
    }
    return scratchOf(session).leaderSlot;
}
function safeLeaderSlot(session, rosterLength) {
    const slot = leaderSlotOf(session);
    return Number.isInteger(slot) && slot >= 0 && slot < rosterLength ? slot : 0;
}
function rosterIds(session) {
    if ((0, value_1.isFunMode)(session))
        return [...(0, value_1.getFunModeAvatarIds)(session)];
    return (0, lineup_mgr_1.selectedAvatarIds)(session, ROSTER_SLOTS);
}
function createBattleAvatar(session, avatarId) {
    const json = session.data.getDataJson();
    const avatar = json.avatar(avatarId);
    if (!avatar)
        return null;
    const lightcone = json.lightconeOf(avatarId);
    return {
        avatarType: AVATAR_FORMAL_TYPE,
        id: avatarId,
        level: Number(avatar.level ?? 0),
        rank: Number(avatar.data?.rank ?? 0),
        skilltreeList: battleSkillTree(session, avatarId),
        equipmentList: lightcone && lightcone.item_id > 0 ? [{
                id: lightcone.item_id,
                level: lightcone.level,
                promotion: lightcone.promotion,
                rank: lightcone.rank,
            }] : [],
        hp: BATTLE_AVATAR_HP,
        promotion: Number(avatar.promotion ?? 0),
        relicList: json.relicsOf(avatarId).map(battleRelic),
        spBar: battleSpBar(avatar),
        enhancedId: (0, avatar_mgr_1.isEnhanced)(session, avatarId) ? 1 : 0,
    };
}
function battleSpBar(avatar) {
    const max = Math.max(0, Number(avatar.sp_max ?? 0));
    const cur = Math.max(0, Number(avatar.sp_value ?? 0));
    if (max <= 0)
        return { curSp: BATTLE_SP_BAR_DEFAULT_CUR, maxSp: BATTLE_SP_BAR_MAX };
    const ratio = Math.round((cur / max) * BATTLE_SP_BAR_MAX);
    return { curSp: Math.min(BATTLE_SP_BAR_MAX, ratio), maxSp: BATTLE_SP_BAR_MAX };
}
function battleRelic(relic) {
    return {
        id: Number(relic.relic_id ?? 0),
        level: Number(relic.level ?? 0),
        mainAffixId: Number(relic.main_affix_id ?? 0),
        subAffixList: (relic.sub_affixes ?? []).map((affix) => ({
            affixId: Number(affix.sub_affix_id ?? 0),
            cnt: Number(affix.count ?? 0),
            step: Number(affix.step ?? 0),
        })),
    };
}
function battleSkillTree(session, avatarId) {
    return session.config
        .skillTreeOf(avatarId)
        .filter((skill) => skill.Level === skill.MaxLevel)
        .map((skill) => ({ pointId: Number(skill.PointID), level: Number(skill.MaxLevel) }));
}
function profileWaves(config) {
    return (config?.monsters ?? []).map((wave) => ({
        level: wave.reduce((max, monster) => Math.max(max, Number(monster.level ?? 0)), 0),
        monsterIds: wave.map((monster) => Number(monster.monster_id ?? 0)),
    }));
}
function stageWaves(stage) {
    const waves = (stage?.MonsterList ?? []);
    return waves.map((monsterIds) => ({
        level: Number(stage.Level ?? 0),
        monsterIds: Array.isArray(monsterIds) ? monsterIds.map(Number) : [],
    }));
}
function battleBuff(id, ownerIndex, dynamicValues) {
    return {
        id,
        level: 1,
        ownerIndex,
        waveFlag: MAX_U32,
        targetIndexList: [0],
        dynamicValues,
    };
}
function skillIndexValues(value) {
    return { [SKILL_INDEX_KEY]: value };
}
function addTechniqueBuffs(session, battle, avatarId, avatarIndex, rosterLength) {
    const profileAvatar = session.data.getDataJson().avatar(avatarId);
    if (!profileAvatar || (profileAvatar.techniques ?? []).length === 0)
        return;
    const remap = TECHNIQUE_AVATAR_REMAP.find(([from]) => from === avatarId);
    const buffedAvatarId = remap ? remap[1] : avatarId;
    if (IGNORE_TOUGHNESS_AVATAR_IDS.includes(buffedAvatarId)) {
        battle.buffList.push(battleBuff(IGNORE_TOUGHNESS_BUFF_ID, avatarIndex, skillIndexValues(0)));
    }
    const rule = TECHNIQUE_BUFF_RULES.find((entry) => entry.avatarId === buffedAvatarId);
    if (rule) {
        for (const buff of rule.buffs) {
            const dynamicValues = {};
            for (const [key, value] of buff.dynamicValues)
                dynamicValues[key] = value;
            battle.buffList.push(battleBuff(buff.id, buff.ownerIsAvatar ? avatarIndex : safeLeaderSlot(session, rosterLength), dynamicValues));
        }
        return;
    }
    battle.buffList.push(battleBuff(buffedAvatarId * 100 + 1, avatarIndex, skillIndexValues(0)));
}
function addTriggerAttack(session, battle, rosterLength) {
    battle.buffList.push(battleBuff(attackerBuffId(session, rosterLength), safeLeaderSlot(session, rosterLength), skillIndexValues(1)));
}
function attackerBuffId(session, rosterLength) {
    const roster = (0, value_1.isFunMode)(session)
        ? (0, value_1.getFunModeAvatarIds)(session)
        : (0, lineup_mgr_1.selectedAvatarIds)(session, ROSTER_SLOTS);
    const avatarId = Number(roster[safeLeaderSlot(session, rosterLength)] ?? 0);
    const element = session.config.getAvatar(avatarId)?.DamageType;
    const entry = ATTACKER_BUFF_BY_ELEMENT.find(([damageType]) => damageType === element);
    return entry ? entry[1] : NO_ATTACKER_BUFF;
}
function addStageBlessings(battle, blessings) {
    for (const blessing of blessings) {
        battle.buffList.push(battleBuff(Number(blessing), MAX_U32, skillIndexValues(0)));
    }
}
function addGlobalPassive(session, battle) {
    const json = session.data.getDataJson();
    for (const [avatarId, buffId] of GLOBAL_PASSIVES) {
        if (!json.avatar(avatarId))
            continue;
        battle.buffList.push(battleBuff(buffId, GLOBAL_PASSIVE_OWNER_INDEX, skillIndexValues(0)));
    }
}
function addStageInvasion(session, battle, rosterLength) {
    const stageId = (0, challenge_mgr_1.challengeStageId)(session);
    if (!stageId)
        return;
    const invasionId = Number(session.config.stageInvasionConfig.get(stageId)?.InvasionID ?? 0);
    if (!invasionId)
        return;
    battle.buffList.push(battleBuff(STAGE_INVASION_BUFF_BASE + invasionId, safeLeaderSlot(session, rosterLength), skillIndexValues(1)));
}
function inRange(value, [lo, hi]) {
    return value >= lo && value <= hi;
}
function addBattleTargets(session, battle) {
    const stageId = Number(battle.stageId ?? 0);
    const challengeMode_ = (0, challenge_mgr_1.isChallengeMode)(session);
    const firstNode = (0, value_1.isFirstChallengeNode)(session);
    if (PF_STAGE_ID_RANGES.some((range) => inRange(stageId, range))) {
        const headId = challengeMode_ ? PF_TARGET_HEAD_CHALLENGE_ID : PF_TARGET_HEAD_PLAIN_ID;
        const progress = !challengeMode_ || firstNode ? 0 : PF_TARGET_NODE2_PROGRESS;
        battle.battleTargetInfo = {
            1: {
                battleTargetList: [
                    { id: headId, progress, totalProgress: PF_TARGET_TOTAL_PROGRESS },
                ],
            },
            2: { battleTargetList: [] },
            3: { battleTargetList: [] },
            5: {
                battleTargetList: PF_TARGET_TAIL_IDS.map((id) => ({
                    id,
                    progress: 0,
                    totalProgress: 0,
                })),
            },
        };
        return;
    }
    if (inRange(stageId, AS_STAGE_ID_RANGE)) {
        battle.battleTargetInfo = {
            1: {
                battleTargetList: [
                    { id: AS_TARGET_HEAD_ID, progress: AS_TARGET_HEAD_PROGRESS, totalProgress: 0 },
                ],
            },
        };
    }
}
function createBattleInfo(waveLen, stageId, roundsLimit) {
    return {
        battleId: DEFAULT_BATTLE_ID,
        stageId,
        logicRandomSeed: Math.floor(Date.now() / 1000) % MAX_U32,
        roundsLimit,
        monsterWaveLength: waveLen,
        worldLevel: BATTLE_WORLD_LEVEL,
        monsterWaveList: [],
        battleAvatarList: [],
        buffList: [],
    };
}
function addMonsterWaves(battle, waves, maxHp) {
    for (const wave of waves) {
        battle.monsterWaveList.push({
            monsterParam: { level: wave.level },
            monsterList: wave.monsterIds.map((monsterId) => ({ monsterId, maxHp })),
        });
    }
}
function commonBattleSetup(session, battle, avatarIds, waves, blessings) {
    const rosterLength = avatarIds.length;
    let avatarIndex = 0;
    for (const selectedId of avatarIds) {
        const avatar = createBattleAvatar(session, selectedId);
        if (!avatar)
            continue;
        addTechniqueBuffs(session, battle, selectedId, avatarIndex, rosterLength);
        battle.battleAvatarList.push(avatar);
        avatarIndex += 1;
    }
    addMonsterWaves(battle, waves, (0, value_1.getFunModeHp)(session));
    addTriggerAttack(session, battle, rosterLength);
    addStageBlessings(battle, blessings);
    addGlobalPassive(session, battle);
    addStageInvasion(session, battle, rosterLength);
    addBattleTargets(session, battle);
}
function createBattle(session, eventId = 0) {
    const config = session.data.getDataJson().battle_config;
    const stage = eventId ? session.config.getStage(eventId) : undefined;
    const configuredWaves = stage ? stageWaves(stage).filter((wave) => wave.monsterIds.length) : [];
    const waves = configuredWaves.length ? configuredWaves : profileWaves(config);
    const battle = createBattleInfo(waves.length, configuredWaves.length ? eventId : Number(config?.stage_id ?? 0), Number(config?.cycle_count ?? DEFAULT_ROUNDS_LIMIT));
    commonBattleSetup(session, battle, rosterIds(session), waves, (config?.blessings ?? []).map((blessing) => Number(blessing.id ?? 0)));
    return battle;
}
function createChallengeStage(session) {
    const stageId = (0, challenge_mgr_1.challengeStageId)(session);
    if (!stageId)
        return {};
    const stage = session.config.getStage(stageId);
    if (!stage) {
        console.error(`[battle] challenge stage ${stageId} has no StageConfig row; returning an ` +
            'empty SceneBattleInfo instead of leaving the request unanswered');
        return {};
    }
    const waves = stageWaves(stage);
    const battle = createBattleInfo(waves.length, Number(stage.StageID ?? 0), (0, challenge_mgr_1.challengeMode)(session) !== PURE_FICTION_MODE
        ? DEFAULT_ROUNDS_LIMIT
        : PURE_FICTION_ROUNDS_LIMIT);
    commonBattleSetup(session, battle, rosterIds(session), waves, (0, challenge_mgr_1.challengeBlessings)(session));
    return battle;
}
