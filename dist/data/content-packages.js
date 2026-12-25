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
exports.parseContentPackages = parseContentPackages;
exports.loadContentPackages = loadContentPackages;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function uint32(value, field) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0 || value > 0xffffffff) {
        throw new Error(`content-packages.json: ${field} must be a positive uint32`);
    }
    return value;
}
function parseContentPackages(input) {
    const value = input;
    if (!value || typeof value.clientVersion !== 'string' || !value.clientVersion.trim()) {
        throw new Error('content-packages.json requires clientVersion');
    }
    if (!Array.isArray(value.packages))
        throw new Error('content-packages.json: packages must be an array');
    if (!Array.isArray(value.guideSubMissionIds)) {
        throw new Error('content-packages.json: guideSubMissionIds must be an array');
    }
    const seen = new Set();
    const packages = [];
    for (const entry of value.packages) {
        const row = entry;
        if (!row || typeof row !== 'object') {
            throw new Error('content-packages.json: packages must only contain objects');
        }
        const contentId = uint32(row.contentId, 'packages[].contentId');
        if (seen.has(contentId))
            continue;
        seen.add(contentId);
        packages.push({ contentId });
    }
    packages.sort((a, b) => a.contentId - b.contentId);
    if (packages.length === 0)
        throw new Error('content-packages.json: packages must not be empty');
    const guideIds = [];
    for (const id of value.guideSubMissionIds) {
        const subMissionId = uint32(id, 'guideSubMissionIds[]');
        if (!guideIds.includes(subMissionId))
            guideIds.push(subMissionId);
    }
    const curContentId = value.curContentId ?? 0;
    if (!Number.isInteger(curContentId) || curContentId < 0 || curContentId > 0xffffffff) {
        throw new Error('content-packages.json: curContentId must be a uint32');
    }
    return {
        clientVersion: value.clientVersion.trim(),
        source: value.source ?? {},
        curContentId,
        packages,
        guideSubMissionIds: guideIds,
    };
}
function loadContentPackages(directory) {
    const file = path.join(directory, 'content-packages.json');
    if (!fs.existsSync(file))
        return null;
    try {
        return parseContentPackages(JSON.parse(fs.readFileSync(file, 'utf8')));
    }
    catch (error) {
        throw new Error(`Cannot load ${file}: ${error.message}`);
    }
}
//# sourceMappingURL=content-packages.js.map