"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.completedPropState = completedPropState;
exports.propStateKey = propStateKey;
exports.applySavedPropStates = applySavedPropStates;
function completedPropState(state) {
    switch (state) {
        case 0:
        case 2:
            return 1;
        case 7: return 8;
        case 9: return 10;
        case 11:
        case 12:
            return 13;
        case 18: return 19;
        default: return state;
    }
}
function propStateKey(floorId, groupId, instId) {
    return `${floorId}:${groupId}:${instId}`;
}
function applySavedPropStates(scene, states = {}, portals) {
    if (scene.gameModeType !== 1)
        return;
    for (const entity of [...(scene.entityList ?? []),
        ...(scene.entityGroupList ?? []).flatMap((group) => group.entityList ?? [])]) {
        if (!entity.prop || portals?.objects.get(scene.floorId)?.some((p) => p.group === entity.groupId && p.inst === entity.instId))
            continue;
        const value = states[propStateKey(scene.floorId, entity.groupId, entity.instId)];
        if (value !== undefined)
            entity.prop.propState = value;
    }
}
