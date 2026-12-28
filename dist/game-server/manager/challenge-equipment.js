"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.captureEquipment = captureEquipment;
exports.battleEquipment = battleEquipment;
exports.gearKeys = gearKeys;
exports.sameBuild = sameBuild;
exports.buildView = buildView;
function captureEquipment(s, team) {
    const data = s.data.getDataJson();
    return team.map(id => ({
        id,
        cone: structuredClone(data.lightconeOf(id)),
        relics: structuredClone(data.relicsOf(id))
    }));
}
function battleEquipment(data, id, record) {
    const remembered = record?.find(row => row.id === id);
    if (!remembered)
        return { cone: data.lightconeOf(id), relics: data.relicsOf(id) };
    const saved = remembered.cone;
    const cone = saved && (data.lightcones.find(c => c.internal_uid === saved.internal_uid && c.item_id === saved.item_id) ?? saved);
    const relics = remembered.relics.map(r => data.relics.find(x => x.internal_uid === r.internal_uid && x.relic_id === r.relic_id) ?? r);
    return { cone, relics };
}
function gearKeys(team = []) {
    return new Set(team.flatMap(m => [
        ...(m.cone ? [m.cone.internal_uid].map(id => 'c:' + id) : []),
        ...m.relics.map(x => 'r:' + x.internal_uid)
    ]));
}
function sameBuild(a, b) {
    if (!a || !b)
        return true;
    const signature = (items) => items.map(m => [m.id, m.cone?.internal_uid ?? '-', ...m.relics.map(r => r.internal_uid)].join(':')).sort().join(';');
    return signature(a) === signature(b);
}
function buildView(team = []) {
    return team.map(m => ({
        avatarId: m.id,
        equipmentUniqueId: m.cone ? 2000 + m.cone.internal_uid : 0,
        relicList: m.relics.map(r => ({ type: r.relic_id % 10, relicUniqueId: 1 + r.internal_uid }))
    }));
}
