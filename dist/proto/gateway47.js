"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Gateway47 = void 0;
exports.usesGateway47 = usesGateway47;
const protobufjs_1 = require("protobufjs");
exports.Gateway47 = new protobufjs_1.Type('Gateway47');
for (const [name, id, type] of [
    ['retcode', 1, 'uint32'], ['port', 5, 'uint32'], ['unk1', 6, 'bool'],
    ['exResourceUrl', 8, 'string'], ['luaUrl', 9, 'string'], ['regionName', 10, 'string'],
    ['assetBundleUrl', 13, 'string'], ['unk2', 14, 'bool'], ['ip', 15, 'string'],
    ['unk3', 247, 'bool'], ['unk4', 410, 'bool'], ['unk5', 809, 'bool'],
    ['unk6', 984, 'bool'], ['unk7', 1293, 'bool'],
    ['unk8', 1140, 'bool'],
    ['baseAssetBundleUrl', 1507, 'string'],
    ['ifixUrl', 1895, 'string'], ['ifixVersion', 1988, 'string'], ['luaVersion', 2011, 'string'],
])
    exports.Gateway47.add(new protobufjs_1.Field(name, id, type));
function usesGateway47(version) {
    return /^(?:CN|OS)BETAWin4\.7\./.test(version);
}
//# sourceMappingURL=gateway47.js.map