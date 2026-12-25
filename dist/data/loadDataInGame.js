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
exports.DataInGame = exports.SceneJson = exports.PositionJson = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class PositionJson {
    constructor(x, y, z, rotY = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.rotY = rotY;
    }
    isEmpty() {
        return this.x === 0 && this.y === 0 && this.z === 0;
    }
    toMotion() {
        return {
            pos: { x: this.x, y: this.y, z: this.z },
            rot: { x: 0, y: this.rotY, z: 0 },
        };
    }
    toVector() {
        return { x: this.x, y: this.y, z: this.z };
    }
    static fromJson(json) {
        return new PositionJson(json?.x ?? 0, json?.y ?? 0, json?.z ?? 0, json?.rotY ?? 0);
    }
}
exports.PositionJson = PositionJson;
class SceneJson {
    constructor(plane_id, floor_id, entry_id) {
        this.plane_id = plane_id;
        this.floor_id = floor_id;
        this.entry_id = entry_id;
    }
    static fromJson(json) {
        return new SceneJson(json?.plane_id ?? 0, json?.floor_id ?? 0, json?.entry_id ?? 0);
    }
}
exports.SceneJson = SceneJson;
class DataInGame {
    constructor() {
        this.propStates = {};
        this.lineups = {};
        this.lineupTeams = {};
        this.currentLineupIndex = 0;
        this.position = new PositionJson(0, 0, 0, 0);
        this.scene = new SceneJson(0, 0, 0);
        this.player = {};
    }
    static fromJson(json) {
        const out = new DataInGame();
        out.lineups = json?.lineups ?? {};
        out.currentLineupIndex = Number.isInteger(json?.currentLineupIndex) && json.currentLineupIndex >= 0
            && json.currentLineupIndex < 100 ? json.currentLineupIndex : 0;
        for (const [index, team] of Object.entries(json?.lineupTeams ?? {})) {
            if (!/^\d+$/.test(index) || Number(index) >= 100 || !team?.slots)
                continue;
            out.lineupTeams[index] = { slots: { ...team.slots }, name: String(team.name ?? ''),
                leaderSlot: Number.isInteger(team.leaderSlot) ? team.leaderSlot : 0 };
        }
        if (out.lineupTeams[out.currentLineupIndex])
            out.lineups = { ...out.lineupTeams[out.currentLineupIndex].slots };
        out.position = PositionJson.fromJson(json?.position);
        out.scene = SceneJson.fromJson(json?.scene);
        out.player = json?.player ?? {};
        for (const [key, state] of Object.entries(json?.propStates ?? {})) {
            if (/^\d+:\d+:\d+$/.test(key) && Number.isInteger(state) && Number(state) >= 0 && Number(state) <= 109) {
                out.propStates[key] = Number(state);
            }
        }
        return out;
    }
    toJson() {
        return {
            lineups: this.lineups,
            currentLineupIndex: this.currentLineupIndex,
            lineupTeams: { ...this.lineupTeams, [this.currentLineupIndex]: {
                    ...this.team(this.currentLineupIndex), slots: { ...this.lineups },
                } },
            position: {
                x: this.position.x,
                y: this.position.y,
                z: this.position.z,
                rotY: this.position.rotY,
            },
            scene: {
                plane_id: this.scene.plane_id,
                floor_id: this.scene.floor_id,
                entry_id: this.scene.entry_id,
            },
            player: this.player,
            propStates: this.propStates,
        };
    }
    async loadJson(filePath) {
        if (!fs.existsSync(filePath))
            return this;
        const fileContent = await fs.promises.readFile(filePath, 'utf-8');
        return DataInGame.fromJson(JSON.parse(fileContent));
    }
    async saveJson(filePath) {
        await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
        await fs.promises.writeFile(filePath, JSON.stringify(this.toJson(), null, 2), 'utf-8');
    }
    team(index = this.currentLineupIndex) {
        const existing = this.lineupTeams[index];
        return { slots: index === this.currentLineupIndex ? { ...this.lineups } : { ...(existing?.slots ?? {}) },
            name: existing?.name ?? '', leaderSlot: existing?.leaderSlot ?? 0 };
    }
    setTeam(index, team) {
        this.lineupTeams[index] = { ...team, slots: { ...team.slots } };
        if (index === this.currentLineupIndex)
            this.lineups = { ...team.slots };
    }
    switchTeam(index) {
        this.setTeam(this.currentLineupIndex, this.team());
        this.lineups = { ...(this.lineupTeams[index]?.slots ?? {}) };
        this.currentLineupIndex = index;
    }
    lineupEntries(index = this.currentLineupIndex) {
        return Object.entries(this.team(index).slots)
            .map(([slot, id]) => [Number(slot), Number(id)])
            .filter(([, id]) => !!id)
            .sort((a, b) => a[0] - b[0]);
    }
}
exports.DataInGame = DataInGame;
//# sourceMappingURL=loadDataInGame.js.map