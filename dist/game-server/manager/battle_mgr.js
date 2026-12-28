"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activeBattleInfo = activeBattleInfo;
exports.startBattle = startBattle;
exports.endBattle = endBattle;
exports.setLeaderSlot = setLeaderSlot;
exports.leaderSlotOf = leaderSlotOf;
exports.createBattleAvatar = createBattleAvatar;
exports.markTechnique = markTechnique;
exports.clearTechniques = clearTechniques;
exports.createBattle = createBattle;
exports.createChallengeStage = createChallengeStage;
const challenge_equipment_1 = require("./challenge-equipment");
const avatar_mgr_1 = require("./avatar_mgr");
const lineup_mgr_1 = require("./lineup_mgr");
const challenge_mgr_1 = require("./challenge_mgr");
const value_1 = require("../scene/commands/value");
const scene_mgr_1 = require("./scene_mgr");
const AVATAR_FORMAL_TYPE = 3;
const BATTLE_WORLD_LEVEL = 6;
const DEFAULT_BATTLE_ID = 1;
const DEFAULT_ROUNDS_LIMIT = 30;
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
const scratchBySession = new WeakMap();
function scratchOf(session) {
    let scratch = scratchBySession.get(session);
    if (!scratch) {
        scratch = { leaderSlot: DEFAULT_LEADER_SLOT, sequence: 0, techniques: new Set() };
        scratchBySession.set(session, scratch);
    }
    return scratch;
}
function activeBattleInfo(session) {
    return session.battle ? scratchOf(session).activeBattle ?? null : null;
}
function startBattle(session, battle, gridRunId) {
    const scratch = scratchOf(session);
    if (!gridRunId) {
        scratch.sequence = (scratch.sequence % MAX_U32) + 1;
        battle.battleId = scratch.sequence;
    }
    scratch.activeBattle = battle;
    scratch.techniques.clear();
    session.battle = {
        ...(gridRunId ? { gridRunId } : {}),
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
    if ((0, challenge_mgr_1.currentPhase)(session))
        return (0, challenge_mgr_1.currentPhase)(session).leaderSlot ?? 0;
    const saved = session.data.getDataInGame();
    if (saved.lineupTeams?.[saved.currentLineupIndex]) {
        const team = saved.team();
        return team.slots[team.leaderSlot] ? team.leaderSlot : saved.lineupEntries()[0]?.[0] ?? 0;
    }
    return scratchOf(session).leaderSlot;
}
function safeLeaderSlot(session, rosterLength) {
    let slot = leaderSlotOf(session);
    if (!(0, challenge_mgr_1.currentPhase)(session) && !(0, value_1.isFunMode)(session)) {
        const ids = rosterIds(session);
        if (ids[slot])
            slot = ids.slice(0, slot).filter(Boolean).length;
    }
    return Number.isInteger(slot) && slot >= 0 && slot < rosterLength ? slot : 0;
}
function rosterIds(session) {
    const phase = (0, challenge_mgr_1.currentPhase)(session);
    if (phase)
        return phase.lineup.slice();
    if ((0, value_1.isFunMode)(session))
        return [...(0, value_1.getFunModeAvatarIds)(session)];
    return (0, lineup_mgr_1.selectedAvatarIds)(session, ROSTER_SLOTS);
}
function createBattleAvatar(session, avatarId) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (run?.kind === 'journey' && run.journeyMembers) {
        const index = run.phases[run.index].lineup.indexOf(avatarId);
        const member = run.journeyMembers[index];
        const trial = member && session.config.combat.rows.journeyTrials[member.id];
        if (trial?.id === avatarId && (member.avatarType === 1 || member.avatarType === 9)) {
            const { skillTemplate, ...build } = trial;
            return { ...build, avatarType: member.avatarType, hp: 10000, spBar: { curSp: 5000, maxSp: 10000 },
                skilltreeList: session.config.skillTreeOf(avatarId)
                    .filter(point => Math.floor(point.PointID / 1000) === avatarId)
                    .map(point => ({ pointId: point.PointID, level: point.MaxLevel || 1 })) };
        }
    }
    const json = session.data.getDataJson();
    const avatar = json.avatar(avatarId);
    if (!avatar)
        return null;
    const phase = (0, challenge_mgr_1.currentPhase)(session);
    const { cone: lightcone, relics } = (0, challenge_equipment_1.battleEquipment)(json, avatarId, phase?.gear);
    const vitals = phase?.vitals?.get((0, scene_mgr_1.getBaseAvatarId)(avatarId));
    return {
        avatarType: AVATAR_FORMAL_TYPE,
        id: avatarId,
        level: Number(avatar.level ?? 0),
        rank: Number(avatar.data?.rank ?? 0),
        skilltreeList: Object.entries(avatar.data.skills).map(([pointId, level]) => ({
            pointId: Number(pointId),
            level: Number(level),
        })),
        equipmentList: lightcone && lightcone.item_id > 0
            ? [
                {
                    id: lightcone.item_id,
                    level: lightcone.level,
                    promotion: lightcone.promotion,
                    rank: lightcone.rank,
                },
            ]
            : [],
        hp: vitals?.hp ?? BATTLE_AVATAR_HP,
        promotion: Number(avatar.promotion ?? 0),
        relicList: relics.map(battleRelic),
        spBar: phase
            ? { curSp: vitals?.sp ?? BATTLE_SP_BAR_DEFAULT_CUR, maxSp: BATTLE_SP_BAR_MAX }
            : battleSpBar(avatar),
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
function stageWaves(stage) {
    const waves = (stage?.MonsterList ?? []);
    return waves.map((monsterIds, index) => ({
        index: index + 1,
        hardLevelGroup: stage.HardLevelGroup,
        eliteGroup: stage.WaveEliteGroups?.[index] ?? stage.EliteGroup,
        level: Number(stage.Level ?? 0),
        stageId: stage.StageID,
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
function markTechnique(session, entity) {
    const id = rosterIds(session).find((id) => id && (0, scene_mgr_1.getBaseAvatarId)(id) + 100000 === entity);
    if (!id || session.battle)
        return false;
    scratchOf(session).techniques.add(id);
    return true;
}
function clearTechniques(session) {
    scratchOf(session).techniques.clear();
}
function addTechniqueBuffs(session, battle, avatarId, avatarIndex, rosterLength) {
    if (!scratchOf(session).techniques.has(avatarId))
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
    const roster = rosterIds(session).filter(Boolean);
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
function addBattleTargets(session, battle) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (!run)
        return;
    if (run.mode === 'pf') {
        const targets = (0, challenge_mgr_1.currentPhase)(session).targets;
        battle.battleTargetInfo = {
            1: {
                battleTargetList: [
                    { id: 10003, progress: (0, challenge_mgr_1.sum)(run.scores), totalProgress: 40000 * run.phases.length },
                ],
            },
            2: { battleTargetList: [] },
            3: { battleTargetList: [] },
            5: { battleTargetList: targets.map((id) => ({ id, progress: 0, totalProgress: 0 })) },
        };
    }
    else if (run.mode === 'journey') {
        const goals = (0, challenge_mgr_1.currentPhase)(session).targets;
        const rules = session.config.combat.rows.journeyTargets;
        const checks = goals.map(id => ({ id, progress: 0, totalProgress: rules[id].value }));
        battle.battleTargetInfo = { 5: { battleTargetList: checks } };
        if (rules[goals[0]]?.stat === 'Fiction')
            battle.battleTargetInfo[1] = { battleTargetList: [{ id: 10003, progress: 0, totalProgress: 40000 }] };
    }
    else if (run.mode === 'peak') {
        battle.battleTargetInfo = {
            5: { battleTargetList: (0, challenge_mgr_1.currentPhase)(session).targets.map(id => ({ id, progress: 0, totalProgress: 0 })) },
        };
    }
    else if (run.mode === 'as') {
        const rules = session.config.combat.rows.rules;
        battle.battleTargetInfo = {
            1: { battleTargetList: [
                    { id: rules.bossHpTarget, progress: 0, totalProgress: rules.bossHpLimit },
                    { id: rules.bossTimeTarget, progress: rules.bossTimeLimit, totalProgress: rules.bossTimeLimit }
                ] },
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
            battleStageId: wave.stageId,
            battleWaveId: wave.index,
            monsterParam: { level: wave.level, hardLevelGroup: wave.hardLevelGroup, eliteGroup: wave.eliteGroup },
            monsterList: wave.monsterIds.map((monsterId) => ({ monsterId, maxHp })),
        });
    }
}
function commonBattleSetup(session, battle, avatarIds, waves, blessings) {
    const rosterLength = avatarIds.filter(Boolean).length;
    let avatarIndex = 0;
    for (const selectedId of avatarIds) {
        const avatar = createBattleAvatar(session, selectedId);
        if (!avatar)
            continue;
        addTechniqueBuffs(session, battle, selectedId, avatarIndex, rosterLength);
        avatar.index = avatarIndex;
        battle.battleAvatarList.push(avatar);
        avatarIndex += 1;
    }
    addMonsterWaves(battle, waves, (0, challenge_mgr_1.isChallengeMode)(session) ? 0 : (0, value_1.getFunModeHp)(session));
    addTriggerAttack(session, battle, rosterLength);
    addStageBlessings(battle, blessings);
    const run = (0, challenge_mgr_1.currentRun)(session);
    if (run?.kind === 'journey' && run.journeyAvatarBuffs?.length) {
        for (const [slotIndex, buffId] of run.journeyAvatarBuffs) {
            if (buffId > 0 && slotIndex >= 0 && slotIndex < avatarIndex) {
                battle.buffList.push({
                    id: buffId,
                    level: 1,
                    ownerIndex: slotIndex,
                    waveFlag: MAX_U32,
                    targetIndexList: [slotIndex],
                    dynamicValues: skillIndexValues(0),
                });
            }
        }
    }
    addGlobalPassive(session, battle);
    addStageInvasion(session, battle, rosterLength);
    addBattleTargets(session, battle);
}
function assemble(session, ids, rounds, level, buffs) {
    const stages = ids.map((id) => session.config.getStage(id));
    if (!stages.length ||
        stages.some((st) => !st?.Level ||
            !st.MonsterList?.length ||
            st.MonsterList.some((w) => !w.length || w.some((id) => !id))))
        return null;
    const waves = stages.flatMap(stageWaves);
    const roster = rosterIds(session).filter(Boolean);
    if (!roster.length)
        return null;
    const battle = createBattleInfo(waves.length, ids[0], rounds);
    battle.worldLevel = level;
    commonBattleSetup(session, battle, roster, waves, buffs);
    battle.buffList = battle.buffList.filter((b) => b.id);
    return battle.battleAvatarList.length === roster.length ? battle : null;
}
function createBattle(session, event, level = BATTLE_WORLD_LEVEL) {
    if ((0, challenge_mgr_1.isChallengeMode)(session))
        return null;
    const ids = Array.isArray(event) ? event : [session.config.combat.stageForEvent(event, level)];
    if (ids.some((id) => session.config.getStage(id)?.Type === 23))
        return null;
    return assemble(session, ids, DEFAULT_ROUNDS_LIMIT, level, []);
}
function createChallengeStage(session, event = 0) {
    const run = (0, challenge_mgr_1.currentRun)(session);
    const phase = (0, challenge_mgr_1.currentPhase)(session);
    if (!run || run.status !== 1 || !phase || run.waitingNext)
        return null;
    const id = event || run.currentEvent;
    if (!phase.events.includes(id) || run.cleared.includes(id))
        return null;
    run.currentEvent = id;
    const spent = run.mode === 'moc' ? (0, challenge_mgr_1.sum)(run.rounds) : run.rounds[run.index];
    return assemble(session, [id], Math.max(1, run.limit - spent), BATTLE_WORLD_LEVEL, (0, challenge_mgr_1.challengeBlessings)(session));
}
