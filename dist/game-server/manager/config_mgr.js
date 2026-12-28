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
exports.configManager = exports.ConfigManager = void 0;
exports.resourcesDir = resourcesDir;
const grid_catalog_1 = require("../../data/grid-catalog");
const gameplay_portals_1 = require("./gameplay-portals");
const combat_catalog_1 = require("../../data/combat-catalog");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const constants_1 = require("../../common/constants");
const material_catalog_1 = require("../../data/material-catalog");
const activity_schedules_1 = require("../../data/activity-schedules");
const content_packages_1 = require("../../data/content-packages");
function resourcesDir() {
    return path.join(constants_1.DATA_DIR, 'resources');
}
class SceneTable extends Map {
    constructor(invalidate) {
        super();
        this.invalidate = invalidate;
    }
    set(id, row) {
        this.invalidate();
        return super.set(id, row);
    }
    delete(id) {
        this.invalidate();
        return super.delete(id);
    }
    clear() {
        this.invalidate();
        super.clear();
    }
}
class ConfigManager {
    constructor() {
        this.dir = resourcesDir();
        this.materialCatalog = null;
        this.activitySchedules = null;
        this.contentPackages = null;
        this.resetScenes = () => { this.sceneIndex = undefined; };
        this.sceneConfig = new SceneTable(this.resetScenes);
        this.mapEntrance = new SceneTable(this.resetScenes);
        this.mazePlane = new Map();
        this.avatarConfig = new Map();
        this.avatarSkillTree = new Map();
        this.stageConfig = new Map();
        this.stageInvasionConfig = new Map();
        this.challengeConfig = new Map();
        this.challengePeakConfig = new Map();
        this.challengePeakGroupConfig = new Map();
        this.challengePeakBossConfig = new Map();
        this.challengeTierceConfig = new Map();
        this.tutorialGuideConfig = new Map();
        this.tutorialSubGuideConfig = new Map();
        this.tutorialConfig = new Map();
        this.activityConfig = new Map();
        this.playerIconConfig = new Map();
        this.mainMissionConfig = new Map();
        this.questConfig = new Map();
        this.savedValues = new Map();
        this.interactConfig = new Map();
        this.buffInfoConfig = new Map();
        this.loaded = false;
        this.skillTreeByAvatar = new Map();
    }
    load() {
        if (this.loaded)
            return;
        if (!fs.existsSync(this.dir)) {
            throw new Error(`[config] design data not found at ${this.dir}. ` +
                'The src/data/resources/*.json tables are required.');
        }
        this.indexInto(this.sceneConfig, this.read('res.json', 'scene_config'), (e) => e.entryID);
        this.indexInto(this.mapEntrance, this.read('MapEntrance.json', 'map_entrance_config'), (e) => e.ID);
        this.indexInto(this.mazePlane, this.read('MazePlane.json', 'maze_plane_config'), (e) => e.PlaneID);
        this.indexInto(this.avatarConfig, this.read('AvatarConfig.json', 'avatar_config'), (e) => e.AvatarID);
        this.indexInto(this.avatarSkillTree, this.read('AvatarSkillTreeConfig.json', 'avatar_skill_tree'), (e) => e.PointID);
        this.combat = new combat_catalog_1.CombatCatalog(this.dir);
        this.grid = (0, grid_catalog_1.loadGridCatalog)(this.dir);
        const catalog = this.combat.rows;
        this.portals = new gameplay_portals_1.GameplayPortals(catalog.portals, catalog.portalObjects);
        this.portals.install(this.mapEntrance, this.sceneConfig);
        this.indexInto(this.stageConfig, catalog.stages, e => e.StageID);
        this.indexInto(this.stageInvasionConfig, catalog.invasions, e => e.StageID);
        this.indexInto(this.challengeConfig, catalog.maze, e => e.ID);
        this.indexInto(this.challengePeakConfig, catalog.peak, e => e.ID);
        this.indexInto(this.challengePeakGroupConfig, catalog.groups, e => e.ID);
        this.indexInto(this.challengePeakBossConfig, catalog.boss, e => e.ID);
        this.indexInto(this.challengeTierceConfig, catalog.tierce, e => e.ID);
        this.indexInto(this.tutorialSubGuideConfig, this.read('TutorialSubGuideGroup.json', 'tutorial_sub_guide_config'), (e) => e.GroupID);
        this.indexInto(this.tutorialGuideConfig, this.read('TutorialGuideGroup.json', 'tutorial_guide_config'), (e) => e.GroupID);
        this.indexInto(this.tutorialConfig, this.read('TutorialData.json', 'tutorial_config'), (e) => e.TutorialID);
        this.indexInto(this.activityConfig, this.read('ActivityConfig.json', 'activity_config'), (e) => e.ActivityID);
        this.indexInto(this.playerIconConfig, this.read('AvatarPlayerIcon.json', 'player_icon_config'), (e) => e.ID);
        this.indexInto(this.mainMissionConfig, this.read('MainMission.json', 'main_mission_config'), (e) => e.MainMissionID);
        this.indexInto(this.questConfig, this.read('QuestData.json', 'quest_config'), (e) => e.QuestID);
        this.indexInto(this.savedValues, this.read('FloorSavedValuesConfig.json', 'saved_values'), (e) => e.FloorID);
        for (const row of catalog.pfBuff)
            this.buffInfoConfig.set(row.GroupID, {
                GroupID: row.GroupID, BuffList1: row.BuffList, BuffList2: row.BuffList,
            });
        this.indexInto(this.buffInfoConfig, catalog.asBuff, row => row.GroupID);
        this.materialCatalog = (0, material_catalog_1.loadMaterialCatalog)(this.dir);
        this.indexInto(this.interactConfig, this.read('InteractConfig.json', 'interact_config'), row => row.InteractID);
        if (!this.materialCatalog) {
            console.warn('[config] sandbox-materials.json missing: full-material inventory is unavailable; using legacy materials');
        }
        try {
            this.activitySchedules = (0, activity_schedules_1.loadActivitySchedules)(this.dir);
        }
        catch (error) {
            console.warn(`[config] activity-schedules.json ignored: ${error.message}`);
            this.activitySchedules = null;
        }
        if (!this.activitySchedules) {
            console.warn('[config] activity-schedules.json missing: activity schedule is empty');
        }
        try {
            this.contentPackages = (0, content_packages_1.loadContentPackages)(this.dir);
        }
        catch (error) {
            console.warn(`[config] content-packages.json ignored: ${error.message}`);
            this.contentPackages = null;
        }
        if (!this.contentPackages) {
            console.warn('[config] content-packages.json missing: nav-map worlds stay content-locked');
        }
        this.loaded = true;
    }
    indexSkillTreeByAvatar() {
        this.skillTreeByAvatar.clear();
        for (const row of this.avatarSkillTree.values()) {
            const list = this.skillTreeByAvatar.get(row.AvatarID) ?? [];
            list.push(row);
            this.skillTreeByAvatar.set(row.AvatarID, list);
        }
    }
    read(file, key) {
        const full = path.join(this.dir, file);
        if (!fs.existsSync(full)) {
            console.warn(`[config] missing ${file}; treating .${key} as empty`);
            return [];
        }
        const json = JSON.parse(fs.readFileSync(full, 'utf-8'));
        const value = json[key];
        if (!Array.isArray(value)) {
            console.warn(`[config] ${file} has no array .${key}`);
            return [];
        }
        return value;
    }
    indexInto(map, rows, keyOf) {
        for (const row of rows) {
            const key = keyOf(row);
            if (key === undefined || key === null)
                continue;
            map.set(Number(key), row);
        }
    }
    getScene(entryId) {
        return this.sceneConfig.get(entryId);
    }
    getEntrance(id) {
        return this.mapEntrance.get(id);
    }
    indexedScenes() {
        if (this.sceneIndex)
            return this.sceneIndex;
        const floors = new Map();
        const ids = new Set(this.portals?.byMap.keys());
        for (const scene of this.sceneConfig.values()) {
            const floor = this.getEntrance(scene.entryID)?.FloorID;
            if (!floor)
                continue;
            const group = floors.get(floor);
            if (group)
                group.push(scene);
            else
                floors.set(floor, [scene]);
            for (const teleport of scene.teleports ?? []) {
                if (teleport.teleportId > 0)
                    ids.add(teleport.teleportId);
            }
        }
        return this.sceneIndex = { floors, teleports: [...ids] };
    }
    unlockedTeleports() {
        return this.indexedScenes().teleports.slice();
    }
    scenesOnFloor(floorId, preferredEntryId = 0) {
        const group = this.indexedScenes().floors.get(floorId);
        if (!group)
            return [];
        const scenes = group.slice();
        if (preferredEntryId && scenes.length > 1) {
            const preferred = scenes.findIndex(scene => scene.entryID === preferredEntryId);
            if (preferred > 0)
                scenes.unshift(...scenes.splice(preferred, 1));
        }
        return scenes;
    }
    findTeleport(floorId, entryId, teleportId) {
        const teleports = this.scenesOnFloor(floorId, entryId).flatMap((scene) => scene.teleports ?? []);
        if (teleportId) {
            return this.portals?.destination(floorId, teleportId)
                ?? teleports.find((teleport) => teleport.teleportId === teleportId)
                ?? this.portals?.destination(floorId, teleportId, true);
        }
        const special = this.portals?.destination(floorId, entryId, true);
        if (special)
            return special;
        const entrance = this.getEntrance(entryId);
        const spawn = entrance?.StartGroupID && entrance?.StartAnchorID
            ? teleports.find((teleport) => teleport.groupId === entrance.StartGroupID &&
                teleport.anchorId === entrance.StartAnchorID)
            : undefined;
        return spawn ?? teleports.find((teleport) => teleport.teleportId === entryId) ?? teleports[0];
    }
    getPlane(planeId) {
        return this.mazePlane.get(planeId);
    }
    getPlaneByFloor(floorId) {
        for (const plane of this.mazePlane.values()) {
            if (plane.StartFloorID === floorId)
                return plane;
            if (plane.FloorIDList && plane.FloorIDList.includes(floorId))
                return plane;
        }
        return undefined;
    }
    getAvatar(id) {
        return this.avatarConfig.get(id);
    }
    getStage(stageId) {
        return this.stageConfig.get(stageId);
    }
    getChallenge(id) {
        return this.challengeConfig.get(id);
    }
    getChallengePeak(id) {
        return this.challengePeakConfig.get(id);
    }
    getChallengeTierce(id) {
        return this.challengeTierceConfig.get(id);
    }
    skillTreeOf(avatarId) {
        if (this.skillTreeByAvatar.size === 0)
            this.indexSkillTreeByAvatar();
        return this.skillTreeByAvatar.get(avatarId) ?? [];
    }
    getBuffInfo(groupId) {
        return this.buffInfoConfig.get(groupId);
    }
    challengesInGroup(groupId) {
        return [...this.challengeConfig.values()]
            .filter((c) => c.GroupID === groupId)
            .sort((a, b) => a.ID - b.ID);
    }
}
exports.ConfigManager = ConfigManager;
exports.configManager = new ConfigManager();
