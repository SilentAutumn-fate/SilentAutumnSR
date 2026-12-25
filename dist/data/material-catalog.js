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
exports.parseMaterialCatalog = parseMaterialCatalog;
exports.loadMaterialCatalog = loadMaterialCatalog;
exports.catalogMaterials = catalogMaterials;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function positiveUint32(value) {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 0xffffffff;
}
function parseMaterialCatalog(input) {
    const value = input;
    if (!value || typeof value.clientVersion !== 'string' || !value.clientVersion.trim() ||
        typeof value.source !== 'string' || !value.source.trim() ||
        !Array.isArray(value.materials) || value.materials.length === 0) {
        throw new Error('sandbox-materials.json requires clientVersion, source and non-empty materials');
    }
    const ids = new Set();
    const materials = value.materials.map((row, index) => {
        if (!row || !positiveUint32(row.itemId) || !positiveUint32(row.stackLimit)) {
            throw new Error(`sandbox-materials.json row ${index}: itemId and stackLimit must be positive uint32`);
        }
        if (ids.has(row.itemId))
            throw new Error(`sandbox-materials.json duplicate itemId ${row.itemId}`);
        ids.add(row.itemId);
        return { itemId: row.itemId, stackLimit: row.stackLimit };
    });
    return { clientVersion: value.clientVersion.trim(), source: value.source.trim(), materials };
}
function loadMaterialCatalog(directory) {
    const file = path.join(directory, 'sandbox-materials.json');
    if (!fs.existsSync(file))
        return null;
    try {
        return parseMaterialCatalog(JSON.parse(fs.readFileSync(file, 'utf8')));
    }
    catch (error) {
        throw new Error(`Cannot load ${file}: ${error.message}`);
    }
}
function catalogMaterials(catalog, fallback, outfits) {
    const result = catalog
        ? catalog.materials.map((row) => ({ tid: row.itemId, num: row.stackLimit }))
        : fallback.map((row) => ({ ...row }));
    const ids = new Set(result.map((row) => row.tid));
    for (const tid of outfits) {
        if (ids.has(tid))
            continue;
        result.push({ tid, num: 1 });
        ids.add(tid);
    }
    return result;
}
//# sourceMappingURL=material-catalog.js.map