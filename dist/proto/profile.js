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
exports.isProtocol47 = exports.protocolVersion = void 0;
exports.protocolNamespace = protocolNamespace;
exports.protocolCommands = protocolCommands;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const protobufjs_1 = require("protobufjs");
function selectedVersion() {
    if (process.env.SASR_PROTOCOL_VERSION)
        return process.env.SASR_PROTOCOL_VERSION;
    try {
        return JSON.parse(fs.readFileSync(path.resolve(process.env.SASR_CONFIG || 'server.config.json'), 'utf8')).protocolVersion || '4.8.51';
    }
    catch {
        return '4.8.51';
    }
}
exports.protocolVersion = selectedVersion();
if (exports.protocolVersion !== '4.8.51')
    throw new Error('The primary protocol files target 4.8.51. Restore the matching files before selecting another version.');
exports.isProtocol47 = exports.protocolVersion === '4.8.51';
const profileDir = path.resolve(process.cwd(), 'src/proto/4.8.51');
function protocolNamespace() {
    const root = protobufjs_1.Root.fromJSON(JSON.parse(fs.readFileSync(path.join(profileDir, 'schema.json'), 'utf8')));
    const types = Object.create(null);
    for (const child of root.nestedArray) {
        if (child instanceof protobufjs_1.Type) {
            Object.defineProperty(types, child.name, { enumerable: true, get: () => child.ctor });
        }
        else if (child instanceof protobufjs_1.Enum) {
            types[child.name] = child.values;
        }
    }
    return types;
}
function protocolCommands(legacy) {
    const known = JSON.parse(fs.readFileSync(path.join(profileDir, 'CmdId.json'), 'utf8'));
    const result = {};
    let unsupported = -1;
    for (const name of Object.keys(legacy))
        result[name] = known[name.slice(3)] ?? unsupported--;
    for (const name of JSON.parse(fs.readFileSync(path.join(profileDir, 'handler-commands.json'), 'utf8'))) {
        if (result[name] === undefined)
            result[name] = known[name.slice(3)] ?? unsupported--;
    }
    for (const [name, id] of Object.entries(known))
        result['Cmd' + name] = id;
    return result;
}
//# sourceMappingURL=profile.js.map