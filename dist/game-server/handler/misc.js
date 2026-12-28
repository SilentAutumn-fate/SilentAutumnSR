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
exports.handlers = void 0;
exports.onPlayerHeartBeatCsReq = onPlayerHeartBeatCsReq;
const seasons_1 = require("../manager/seasons");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const cmdId_1 = require("../../proto/cmdId");
const WELCOME_LUA = `local function setTextComponent(path, newText)
    local obj = CS.UnityEngine.GameObject.Find(path)
    if obj then
        local textComponent = obj:GetComponentInChildren(typeof(CS.RPG.Client.LocalizedText))
        if textComponent then
            textComponent.text = newText
        end
    end
end

setTextComponent("UIRoot/AboveDialog/BetaHintDialog(Clone)", "<color=#21BCEB>SilentAutumnSR - A free sever</color>")
setTextComponent("VersionText", "<color=#21BCEB>Feel free to open an issue on my GitHub！</color>")
`;
const DOWNLOAD_DATA_VERSION = 52;
const DIAG_LUA_FILE = process.env.SASR_DIAG_LUA ??
    path.join(path.resolve(__dirname, '..', '..', '..'), 'runtime', 'client', 'activity-diag.lua');
const CHAT_ENTRY_LUA_FILE = path.resolve('runtime/client/chat-entry.lua');
const AHA_SKIN_ENTRY_LUA_FILE = path.resolve('runtime/client/aha-skin-entry.lua');
function wrapScript(name, script) {
    return script ? `\ndo\nlocal function ${name}()\n${script}\nend\n${name}()\nend\n` : '';
}
function tagOf(text) {
    let hash = 5381;
    for (let index = 0; index < text.length; index += 1) {
        hash = (((hash * 33) >>> 0) ^ text.charCodeAt(index)) >>> 0;
    }
    return hash;
}
let cached;
function heartbeatPayload() {
    const files = [CHAT_ENTRY_LUA_FILE, AHA_SKIN_ENTRY_LUA_FILE];
    if (process.env.SASR_DIAG_ACTIVITY === '1')
        files.push(DIAG_LUA_FILE);
    let cacheable = true;
    const key = files.map(file => {
        try {
            const stat = fs.statSync(file, { throwIfNoEntry: false });
            return stat ? [stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(':') : '-';
        }
        catch {
            cacheable = false;
            return '-';
        }
    }).join('|');
    if (cacheable && cached?.key === key)
        return cached;
    const [chat, skin, diag] = files.map(file => {
        try {
            return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
        }
        catch (err) {
            if (err.code !== 'ENOENT')
                cacheable = false;
            return '';
        }
    });
    const lua = [
        WELCOME_LUA, wrapScript('applyChatEntryFix', chat), wrapScript('applyAhaSkinEntryFix', skin),
        diag ? `local SASR_DIAG_TAG = ${tagOf(diag)}\n${diag}\n` : '',
    ].join('\n');
    const result = { key, data: Buffer.from(lua), version: DOWNLOAD_DATA_VERSION + 1000 + (tagOf(lua) % 1000000) };
    if (cacheable)
        cached = result;
    return result;
}
async function onPlayerHeartBeatCsReq(req, session) {
    const now = Date.now();
    session.state.lastHeartbeat = now;
    const { data, version } = heartbeatPayload();
    await session.sendRsp(cmdId_1.CmdID.CmdPlayerHeartBeatScRsp, {
        retcode: 0,
        clientTimeMs: req?.clientTimeMs ?? 0,
        serverTimeMs: (0, seasons_1.gameTime)(session),
        downloadData: { version, time: now, data },
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdPlayerHeartBeatCsReq, action: onPlayerHeartBeatCsReq },
];
