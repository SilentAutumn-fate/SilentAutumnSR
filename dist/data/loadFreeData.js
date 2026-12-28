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
exports.JsonData = exports.AvatarJson = exports.LightconeJson = exports.RelicJson = void 0;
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
    constructor(owner_uid, avatar_id, data, level, promotion, sp_value, sp_max) {
        this.owner_uid = owner_uid;
        this.avatar_id = avatar_id;
        this.data = data;
        this.level = level;
        this.promotion = promotion;
        this.sp_value = sp_value;
        this.sp_max = sp_max;
    }
    static fromJson(json) {
        return new AvatarJson(json.owner_uid ?? 0, json.avatar_id, { rank: json.data?.rank ?? 0, skills: json.data?.skills ?? {} }, json.level, json.promotion, json.sp_value ?? 10000, json.sp_max ?? 10000);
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
class JsonData {
    constructor() {
        this.lightcones = [];
        this.relics = [];
        this.avatars = {};
    }
    loadFromObject(jsonData) {
        this.lightcones = (jsonData.lightcones ?? []).map(LightconeJson.fromJson);
        this.relics = (jsonData.relics ?? []).map(RelicJson.fromJson);
        this.avatars = Object.fromEntries(Object.entries(jsonData.avatars ?? {}).map(([key, value]) => [
            key,
            AvatarJson.fromJson(value),
        ]));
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
