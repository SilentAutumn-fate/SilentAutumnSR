"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadGridCatalog = loadGridCatalog;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_v8_1 = require("node:v8");
const node_zlib_1 = require("node:zlib");
function loadGridCatalog(directory) {
    const raw = (0, node_fs_1.readFileSync)((0, node_path_1.join)(directory, 'grid-4851.bin'));
    const d = (0, node_v8_1.deserialize)((0, node_zlib_1.inflateSync)(raw, { maxOutputLength: 4 * 1024 * 1024 }));
    if (d.version !== '4.8.51' || d.profile?.active?.module !== 7110201 ||
        d.routes[1801]?.length !== 23 || d.routes[2801]?.length !== 16 || !d.divisions[20930] ||
        !d.trials || !d.unlocks || !d.portalDetails || !d.augmentDetails || !d.forges || !d.projections ||
        !d.camps.some(c => c.enabled) || !d.portals.length || !d.augments.length || !d.levels.length)
        throw Error('Invalid Currency Wars catalog: run python tools/import-grid.py');
    return d;
}
