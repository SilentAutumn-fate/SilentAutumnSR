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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var DataService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataService = void 0;
const common_1 = require("@nestjs/common");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const loadFreeData_1 = require("./loadFreeData");
const loadDataInGame_1 = require("./loadDataInGame");
const config_mgr_1 = require("../game-server/manager/config_mgr");
const constants_1 = require("../common/constants");
let DataService = DataService_1 = class DataService {
    constructor(config) {
        this.config = config;
        this.challengeSaveDir = (0, loadFreeData_1.resolveDataPath)('progress');
        this.logger = new common_1.Logger(DataService_1.name);
        this.dataVersion = {};
        this.dataJson = new loadFreeData_1.JsonData();
        this.dataInGame = new loadDataInGame_1.DataInGame();
        this.mainId = 8006;
        this.march7Id = 1224;
        this.playerSaveProvider = null;
        this.saveChain = Promise.resolve();
    }
    loadAll() {
        this.loadVersion();
        this.config.load();
        this.loadFreeData();
        this.loadDataInGame();
        this.logger.log(`data loaded: versions=${Object.keys(this.dataVersion).length} ` +
            `avatars=${this.dataJson.avatarIds().length} ` +
            `relics=${this.dataJson.relics.length} ` +
            `lightcones=${this.dataJson.lightcones.length} ` +
            `scenes=${this.config.sceneConfig.size}`);
    }
    loadVersion() {
        const file = (0, loadFreeData_1.resolveDataPath)('version.json');
        if (!fs.existsSync(file)) {
            this.logger.warn(`version.json not found at ${file}`);
            this.dataVersion = {};
            return;
        }
        this.dataVersion = JSON.parse(fs.readFileSync(file, 'utf-8'));
    }
    loadFreeData() {
        const file = (0, loadFreeData_1.resolveDataPath)('freesr-data.json');
        if (!fs.existsSync(file)) {
            this.logger.warn(`freesr-data.json not found at ${file}`);
        }
        else {
            this.dataJson.loadFromObject(JSON.parse(fs.readFileSync(file, 'utf-8')));
        }
        const UNRELEASED_PLAYABLE_IDS = new Set([1601]);
        for (const avatar of this.config.avatarConfig.values()) {
            const id = avatar.AvatarID;
            if ((avatar.Release !== true && !UNRELEASED_PLAYABLE_IDS.has(id)) || avatar.AdventurePlayerID !== id ||
                (id >= 8001 && !constants_1.MC_AVATAR_IDS.includes(id)) || this.dataJson.avatar(id)) {
                continue;
            }
            const family = constants_1.MC_AVATAR_IDS.includes(id)
                ? constants_1.MC_AVATAR_IDS.filter((pathId) => pathId % 2 === id % 2)
                : constants_1.M7_AVATAR_IDS.includes(id) ? constants_1.M7_AVATAR_IDS : [];
            const siblings = family.map((pathId) => this.dataJson.avatar(pathId));
            const skills = Object.fromEntries(this.config.skillTreeOf(id)
                .filter((point) => point.DefaultUnlock && point.Level === 1)
                .map((point) => [point.PointID, 1]));
            this.dataJson.avatars[id] = loadFreeData_1.AvatarJson.fromJson({
                avatar_id: id,
                level: Math.max(1, ...siblings.map((path) => path?.level ?? 1)),
                promotion: Math.max(0, ...siblings.map((path) => path?.promotion ?? 0)),
                data: { skills },
            });
        }
    }
    loadDataInGame() {
        const file = (0, loadFreeData_1.resolveDataPath)('data-in-game.json');
        if (!fs.existsSync(file)) {
            this.logger.log(`no save file yet at ${file}; creating a default one`);
            this.dataInGame = this.seedDataInGame();
            void this.saveDataInGame();
            return;
        }
        this.dataInGame = loadDataInGame_1.DataInGame.fromJson(JSON.parse(fs.readFileSync(file, 'utf-8')));
        const { mcPathId, march7PathId } = this.dataInGame.player;
        if (mcPathId && constants_1.MC_AVATAR_IDS.includes(mcPathId) && this.dataJson.avatar(mcPathId)) {
            this.mainId = mcPathId;
        }
        if (march7PathId && constants_1.M7_AVATAR_IDS.includes(march7PathId) && this.dataJson.avatar(march7PathId)) {
            this.march7Id = march7PathId;
        }
    }
    seedDataInGame() {
        const save = new loadDataInGame_1.DataInGame();
        save.scene = new loadDataInGame_1.SceneJson(constants_1.DEFAULT_PLANE_ID, constants_1.DEFAULT_FLOOR_ID, constants_1.DEFAULT_ENTRY_ID);
        save.player.nickname = constants_1.DEFAULT_NICKNAME;
        const ids = this.dataJson.avatarIds();
        if (ids.length > 0) {
            const leader = this.dataJson.avatar(this.mainId) ? this.mainId : ids[0];
            const party = [leader, ...ids.filter((id) => id !== leader && !constants_1.MC_AVATAR_IDS.includes(id) && id !== 1224).slice(0, 3)];
            save.lineups = Object.fromEntries(party.map((id, slot) => [String(slot), id]));
        }
        else {
            this.logger.warn('the freesr profile owns no avatars; the party will be empty');
        }
        save.player.mcPathId = this.mainId;
        save.player.march7PathId = this.march7Id;
        return save;
    }
    getVersionData() {
        return this.dataVersion;
    }
    hasVersion(version) {
        return !!this.dataVersion[version];
    }
    saveVersion() {
        const file = (0, loadFreeData_1.resolveDataPath)('version.json');
        try {
            fs.writeFileSync(file, JSON.stringify(this.dataVersion, null, 2) + '\n', 'utf-8');
        }
        catch (err) {
            this.logger.error(`failed to persist version.json: ${err?.message ?? err}`);
        }
    }
    getDataJson() {
        return this.dataJson;
    }
    async updateDataJson() {
        this.dataJson = new loadFreeData_1.JsonData();
        this.loadFreeData();
    }
    getIdMain() {
        return this.mainId;
    }
    getIdM7() {
        return this.march7Id;
    }
    setMainId(id) {
        if (!constants_1.MC_AVATAR_IDS.includes(id)) {
            this.logger.warn(`ignoring invalid Trailblazer path id ${id}`);
            return;
        }
        this.mainId = id;
        this.dataInGame.player = { ...this.dataInGame.player, mcPathId: id };
    }
    setMarch7Id(id) {
        if (!constants_1.M7_AVATAR_IDS.includes(id)) {
            this.logger.warn(`ignoring invalid March 7th path id ${id}`);
            return;
        }
        this.march7Id = id;
        this.dataInGame.player = { ...this.dataInGame.player, march7PathId: id };
    }
    getDataInGame() {
        return this.dataInGame;
    }
    async updateDataInGame() {
        this.dataInGame = new loadDataInGame_1.DataInGame();
        this.loadDataInGame();
    }
    registerPlayerSaveProvider(provider) {
        this.playerSaveProvider = provider;
    }
    saveDataInGame() {
        if (this.playerSaveProvider) {
            try {
                this.dataInGame.player = {
                    ...this.dataInGame.player,
                    ...this.playerSaveProvider(),
                };
            }
            catch (err) {
                this.logger.warn(`could not snapshot player state: ${err?.message ?? err}`);
            }
        }
        this.dataInGame.player.mcPathId = this.mainId;
        this.dataInGame.player.march7PathId = this.march7Id;
        const snapshot = JSON.stringify(this.dataInGame.toJson(), null, 2);
        const file = (0, loadFreeData_1.resolveDataPath)('data-in-game.json');
        this.saveChain = this.saveChain
            .then(async () => {
            await fs.promises.mkdir(path.dirname(file), { recursive: true });
            await fs.promises.writeFile(file, snapshot, 'utf-8');
        })
            .catch((err) => {
            this.logger.error(`failed to persist data-in-game.json: ${err?.message ?? err}`);
        });
        return this.saveChain;
    }
    async saveLineups(lineups) {
        this.dataInGame.lineups = lineups;
        await this.saveDataInGame();
    }
};
exports.DataService = DataService;
exports.DataService = DataService = DataService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_mgr_1.ConfigManager])
], DataService);
