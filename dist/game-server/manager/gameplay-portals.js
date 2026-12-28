"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameplayPortals = void 0;
exports.emittedProps = emittedProps;
function motion([x, y, z, heading]) {
    return { pos: { x, y, z }, rot: { x: 0, y: heading, z: 0 } };
}
class GameplayPortals {
    constructor(entries, objects) {
        this.byEntry = new Map();
        this.byMap = new Map();
        this.objects = new Map();
        for (const entry of entries) {
            this.byEntry.set(entry.entry, entry);
            if (entry.mapping)
                this.byMap.set(entry.mapping, entry);
        }
        for (const obj of objects) {
            const list = this.objects.get(obj.floor) ?? [];
            list.push(obj);
            this.objects.set(obj.floor, list);
        }
    }
    install(entrances, scenes) {
        for (const p of this.byEntry.values()) {
            const existing = entrances.get(p.entry);
            entrances.set(p.entry, {
                EntranceType: 'Town', BeginMainMissionList: [], FinishMainMissionList: [], FinishSubMissionList: [],
                ...existing,
                ID: p.entry, PlaneID: p.plane, FloorID: p.floor,
                StartGroupID: p.group, StartAnchorID: p.anchor,
            });
            if (!scenes.has(p.entry))
                scenes.set(p.entry, {
                    entryID: p.entry, planeID: p.plane, monsters: [], props: [], teleports: [],
                });
        }
        for (const scene of scenes.values()) {
            const floor = entrances.get(scene.entryID)?.FloorID;
            const objects = this.objects.get(floor);
            if (!objects)
                continue;
            scene.npcs = [];
            for (const obj of objects) {
                const item = { groupId: obj.group, instId: obj.inst, ...motion(obj.spawn) };
                if (obj.npc) {
                    scene.npcs.push({ ...item, npcId: obj.model });
                    continue;
                }
                const prop = { ...item, propId: obj.model, propState: obj.state, portal: true };
                const pos = scene.props.findIndex((p) => p.groupId === obj.group && p.instId === obj.inst);
                if (pos < 0)
                    scene.props.push(prop);
                else
                    scene.props[pos] = prop;
            }
        }
    }
    destination(floor, key, includeEntry = false) {
        const p = this.byMap.get(key) ?? (includeEntry ? this.byEntry.get(key) : undefined);
        if (!p || p.floor !== floor)
            return;
        return {
            groupId: p.group, anchorId: p.anchor, instId: 300001, teleportId: p.mapping,
            ...motion(p.spawn),
        };
    }
}
exports.GameplayPortals = GameplayPortals;
function emittedProps(scene) {
    return scene?.planeID === 10000 ? scene.props.filter((p) => p.portal) : scene?.props;
}
