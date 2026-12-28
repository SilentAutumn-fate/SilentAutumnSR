"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CombatCatalog = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_v8_1 = require("node:v8");
const node_zlib_1 = require("node:zlib");
class CombatCatalog {
    constructor(dir) {
        this.events = new Map();
        const bytes = (0, node_fs_1.readFileSync)((0, node_path_1.join)(dir, 'battle-4851.bin'));
        const rows = (0, node_v8_1.deserialize)((0, node_zlib_1.inflateSync)(bytes, { maxOutputLength: 32 * 1024 * 1024 }));
        if (rows.version !== '4.8.51' ||
            !rows.stages.length ||
            !rows.maze.length ||
            !rows.seasons?.length ||
            !rows.autoSettle?.length ||
            !rows.thresholds?.length ||
            !rows.peakTargets?.[3007] || !rows.journeyTargets?.[5008] || !rows.journeyRewards?.length ||
            !rows.journeyBuffs?.length || !rows.journeyEnhance?.length || !rows.journeyDuties ||
            !rows.rooms ||
            rows.portals?.filter((p) => p.goTo).length !== 6 ||
            !rows.portalObjects?.length ||
            !rows.rules?.journeyMission)
            throw new Error('Invalid combat catalog; run python tools/import-battle.py');
        this.rows = rows;
        for (const [event, level, stage] of rows.events)
            this.events.set(event * 16 + level, stage);
    }
    room(entry, group) {
        return this.rows.rooms[entry + ':' + group];
    }
    stageForEvent(event, level) {
        return this.events.get(event * 16 + level) ?? this.events.get(event * 16) ?? event;
    }
    task(kind, id, level, waves) {
        if (!Number.isInteger(level) || level < 0 || level > 6 || !Number.isInteger(waves) || waves < 1)
            return [];
        const row = this.rows[kind].find((r) => r.ID === id && (kind === 'college' || (r.WorldLevel ?? 0) === level));
        if (!row || waves > (row.Max ?? 1))
            return [];
        const stages = row.Stages?.length ? row.Stages : row.StageID ? [row.StageID] : [];
        if (!stages.length)
            return [];
        return Array.from({ length: waves }, () => stages[Math.floor(Math.random() * stages.length)]);
    }
}
exports.CombatCatalog = CombatCatalog;
