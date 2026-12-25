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
exports.parseActivitySchedules = parseActivitySchedules;
exports.loadActivitySchedules = loadActivitySchedules;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function uint32(value, field) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0 || value > 0xffffffff) {
        throw new Error(`activity-schedules.json: ${field} must be a positive uint32`);
    }
    return value;
}
function parseActivitySchedules(input) {
    const value = input;
    if (!value || typeof value.clientVersion !== 'string' || !value.clientVersion.trim()) {
        throw new Error('activity-schedules.json requires clientVersion');
    }
    if (!Array.isArray(value.schedules))
        throw new Error('activity-schedules.json: schedules must be an array');
    const seen = new Set();
    const schedules = [];
    for (const entry of value.schedules) {
        const row = entry;
        if (!row || typeof row !== 'object') {
            throw new Error('activity-schedules.json: schedules must only contain objects');
        }
        const activityId = uint32(row.activityId, 'schedules[].activityId');
        const panelId = uint32(row.panelId, `schedules[].panelId (${activityId})`);
        const key = `${activityId}:${panelId}`;
        if (seen.has(key))
            continue;
        seen.add(key);
        schedules.push({ activityId, panelId });
    }
    schedules.sort((a, b) => a.activityId - b.activityId);
    if (schedules.length === 0)
        throw new Error('activity-schedules.json: schedules must not be empty');
    return {
        clientVersion: value.clientVersion.trim(),
        source: value.source ?? {},
        schedules,
    };
}
function loadActivitySchedules(directory) {
    const file = path.join(directory, 'activity-schedules.json');
    if (!fs.existsSync(file))
        return null;
    try {
        return parseActivitySchedules(JSON.parse(fs.readFileSync(file, 'utf8')));
    }
    catch (error) {
        throw new Error(`Cannot load ${file}: ${error.message}`);
    }
}
//# sourceMappingURL=activity-schedules.js.map