"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonData = exports.BattleConfigJson = exports.BattleTypeJson = exports.BattleBuffJson = exports.MonsterJson = exports.AvatarJson = exports.LightconeJson = exports.RelicJson = void 0;
exports.resolveDataPath = resolveDataPath;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const constants_1 = require("../common/constants");
class RelicJson {
    constructor(level, relic_id, relic_set_id, main_affix_id, sub_affixes, internal_uid, equip_avatar) {
        this.level = level;
        this.relic_id = relic_id;
        this.relic_set_id = relic_set_id;
        this.main_affix_id = main_affix_id;
        this.sub_affixes = sub_affixes;
        this.internal_uid = internal_uid;
        this.equip_avatar = equip_avatar;
    }
    static fromJson(json) {
        return new RelicJson(json.level, json.relic_id, json.relic_set_id, json.main_affix_id, json.sub_affixes ?? [], json.internal_uid, json.equip_avatar);
    }
    get uniqueId() {
        return 1 + this.internal_uid;
    }
    toRelicProto() {
        return {
            uniqueId: this.uniqueId,
            tid: this.relic_id,
            dressAvatarId: this.equip_avatar,
            exp: 0,
            isProtected: false,
            level: this.level,
            mainAffixId: this.main_affix_id,
            subAffixList: this.sub_affixes.map((v) => ({
                affixId: v.sub_affix_id,
                cnt: v.count,
                step: v.step,
            })),
        };
    }
    toBattleRelicProto() {
        return {
            id: this.relic_id,
            level: this.level,
            mainAffixId: this.main_affix_id,
            uniqueId: this.uniqueId,
            subAffixList: this.sub_affixes.map((v) => ({
                affixId: v.sub_affix_id,
                cnt: v.count,
                step: v.step,
            })),
        };
    }
    toEquipRelicProto() {
        return {
            type: this.relic_id % 10,
            relicUniqueId: this.uniqueId,
        };
    }
}
exports.RelicJson = RelicJson;
class LightconeJson {
    constructor(level, item_id, equip_avatar, rank, promotion, internal_uid) {
        this.level = level;
        this.item_id = item_id;
        this.equip_avatar = equip_avatar;
        this.rank = rank;
        this.promotion = promotion;
        this.internal_uid = internal_uid;
    }
    static fromJson(json) {
        return new LightconeJson(json.level, json.item_id, json.equip_avatar, json.rank, json.promotion, json.internal_uid);
    }
    get uniqueId() {
        return 2000 + this.internal_uid;
    }
    toEquipmentProto() {
        return {
            uniqueId: this.uniqueId,
            tid: this.item_id,
            dressAvatarId: this.equip_avatar,
            exp: 0,
            isProtected: false,
            level: this.level,
            promotion: this.promotion,
            rank: this.rank,
        };
    }
    toBattleEquipmentProto() {
        return {
            id: this.item_id,
            level: this.level,
            promotion: this.promotion,
            rank: this.rank,
        };
    }
}
exports.LightconeJson = LightconeJson;
class AvatarJson {
    constructor(owner_uid, avatar_id, data, level, promotion, techniques, sp_value, sp_max) {
        this.owner_uid = owner_uid;
        this.avatar_id = avatar_id;
        this.data = data;
        this.level = level;
        this.promotion = promotion;
        this.techniques = techniques;
        this.sp_value = sp_value;
        this.sp_max = sp_max;
    }
    static fromJson(json) {
        return new AvatarJson(json.owner_uid ?? 0, json.avatar_id, { rank: json.data?.rank ?? 0, skills: json.data?.skills ?? {} }, json.level, json.promotion, json.techniques ?? [], json.sp_value ?? 10000, json.sp_max ?? 10000);
    }
    skilltreeList() {
        return Object.entries(this.data.skills).map(([pointId, level]) => ({
            pointId: Number(pointId),
            level: Number(level),
        }));
    }
    toAvatarProto(lightcone) {
        return {
            baseAvatarId: this.avatar_id,
            exp: 0,
            level: this.level,
            promotion: this.promotion,
            equipmentUniqueId: lightcone ? lightcone.uniqueId : 0,
        };
    }
    toAvatarPathDataProto(lightcone, relics = []) {
        return {
            avatarId: this.avatar_id,
            rank: this.data.rank,
            pathEquipmentId: lightcone ? lightcone.uniqueId : 0,
            equipRelicList: relics.map((r) => r.toEquipRelicProto()),
            avatarPathSkillTree: Object.entries(this.data.skills).map(([pointId, level]) => ({
                pointId: Number(pointId),
                level: Number(level),
            })),
            dressedSkinId: 0,
            unlockTimestamp: 0,
            unkEnhancedId: 0,
        };
    }
    toBattleAvatarProto(index, lightcone, relics = []) {
        const battleAvatar = {
            index,
            avatarType: 1,
            id: this.avatar_id,
            level: this.level,
            rank: this.data.rank,
            skilltreeList: this.skilltreeList(),
            equipmentList: lightcone ? [lightcone.toBattleEquipmentProto()] : [],
            hp: 10000,
            promotion: this.promotion,
            relicList: relics.map((r) => r.toBattleRelicProto()),
            worldLevel: 6,
            spBar: { curSp: this.sp_value || 10000, maxSp: this.sp_max || 10000 },
        };
        const buffs = this.techniques.map((buffId) => ({
            waveFlag: 0xffffffff,
            ownerIndex: index,
            level: 1,
            id: buffId,
        }));
        return [battleAvatar, buffs];
    }
    toLineupAvatarProto(slot) {
        return {
            id: this.avatar_id,
            hp: 10000,
            satiety: 100,
            avatarType: 1,
            spBar: { curSp: this.sp_value || 10000, maxSp: this.sp_max || 10000 },
            slot,
        };
    }
}
exports.AvatarJson = AvatarJson;
class MonsterJson {
    constructor(monster_id, level, amount) {
        this.monster_id = monster_id;
        this.level = level;
        this.amount = amount;
    }
    static fromJson(json) {
        return new MonsterJson(json.monster_id, json.level, json.amount ?? 1);
    }
    toSceneMonster() {
        return { monsterId: this.monster_id, maxHp: 0, curHp: 0 };
    }
    static toSceneMonsterWave(waveIndex, monsters) {
        return {
            waveIndex: waveIndex < 1 ? waveIndex + 1 : waveIndex,
            monsterParam: {
                level: monsters.reduce((max, m) => Math.max(max, m.level), 0),
            },
            monsterList: monsters.map((m) => m.toSceneMonster()),
        };
    }
    static toSceneMonsterWaves(monsters) {
        return monsters.map((wave, index) => MonsterJson.toSceneMonsterWave(index + 1, wave));
    }
}
exports.MonsterJson = MonsterJson;
class BattleBuffJson {
    constructor(level, id, dynamic_key) {
        this.level = level;
        this.id = id;
        this.dynamic_key = dynamic_key;
    }
    static fromJson(json) {
        return new BattleBuffJson(json.level, json.id, json.dynamic_key);
    }
    toBattleBuffProto() {
        return {
            id: this.id,
            level: this.level,
            waveFlag: 0xffffffff,
            ownerIndex: 0xffffffff,
            dynamicValues: this.dynamic_key
                ? { [this.dynamic_key.key]: this.dynamic_key.value }
                : {},
        };
    }
}
exports.BattleBuffJson = BattleBuffJson;
var BattleTypeJson;
(function (BattleTypeJson) {
    BattleTypeJson[BattleTypeJson["Default"] = 0] = "Default";
    BattleTypeJson[BattleTypeJson["MOC"] = 1] = "MOC";
    BattleTypeJson[BattleTypeJson["PF"] = 2] = "PF";
    BattleTypeJson[BattleTypeJson["SU"] = 3] = "SU";
    BattleTypeJson[BattleTypeJson["AS"] = 4] = "AS";
})(BattleTypeJson || (exports.BattleTypeJson = BattleTypeJson = {}));
class BattleConfigJson {
    constructor(battle_type, blessings, custom_stats, cycle_count, stage_id, path_resonance_id, monsters) {
        this.battle_type = battle_type;
        this.blessings = blessings;
        this.custom_stats = custom_stats;
        this.cycle_count = cycle_count;
        this.stage_id = stage_id;
        this.path_resonance_id = path_resonance_id;
        this.monsters = monsters;
    }
    static fromJson(json) {
        return new BattleConfigJson(json?.battle_type ?? 'Default', (json?.blessings ?? []).map(BattleBuffJson.fromJson), json?.custom_stats ?? [], json?.cycle_count ?? 30, json?.stage_id ?? 0, json?.path_resonance_id ?? 0, (json?.monsters ?? []).map((wave) => wave.map(MonsterJson.fromJson)));
    }
}
exports.BattleConfigJson = BattleConfigJson;
class JsonData {
    constructor() {
        this.lightcones = [];
        this.relics = [];
        this.avatars = {};
        this.battle_config = BattleConfigJson.fromJson({});
    }
    loadFromObject(jsonData) {
        this.lightcones = (jsonData.lightcones ?? []).map(LightconeJson.fromJson);
        this.relics = (jsonData.relics ?? []).map(RelicJson.fromJson);
        this.avatars = Object.fromEntries(Object.entries(jsonData.avatars ?? {}).map(([key, value]) => [
            key,
            AvatarJson.fromJson(value),
        ]));
        this.battle_config = BattleConfigJson.fromJson(jsonData.battle_config ?? {});
        return this;
    }
    async loadJson(filePath) {
        const fileContent = await fs.promises.readFile(filePath, 'utf-8');
        return this.loadFromObject(JSON.parse(fileContent));
    }
    relicsOf(avatarId) {
        return this.relics
            .filter((r) => r.equip_avatar === avatarId)
            .sort((a, b) => (a.relic_id % 10) - (b.relic_id % 10));
    }
    lightconeOf(avatarId) {
        return this.lightcones.find((l) => l.equip_avatar === avatarId);
    }
    avatar(id) {
        return this.avatars[String(id)];
    }
    avatarIds() {
        return Object.values(this.avatars)
            .map((a) => a.avatar_id)
            .sort((a, b) => a - b);
    }
}
exports.JsonData = JsonData;
function resolveDataPath(...parts) {
    return path.join(constants_1.DATA_DIR, ...parts);
}
