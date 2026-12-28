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
exports.NetSession = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const NetPacket_1 = require("./NetPacket");
const cmdId_1 = require("../proto/cmdId");
const starrail_1 = require("../proto/starrail");
const validate_1 = require("../proto/validate");
const registry_1 = require("./handler/registry");
const constants_1 = require("../common/constants");
const PlayerState_1 = require("./PlayerState");
const nameByCmdId = new Map();
const cmdIdByName = new Map();
function nameScore(name) {
    let score = 0;
    if (name in starrail_1.starrail)
        score += 2;
    if (!/^[A-Z0-9]{8,}$/.test(name))
        score += 1;
    return score;
}
for (const [key, value] of Object.entries(cmdId_1.CmdID)) {
    if (!key.startsWith('Cmd'))
        continue;
    cmdIdByName.set(key, value);
    const candidate = key.slice(3);
    const current = nameByCmdId.get(value);
    if (current === undefined || nameScore(candidate) > nameScore(current)) {
        nameByCmdId.set(value, candidate);
    }
}
const handlers = new Map(registry_1.handlerList.map(entry => [entry.cmdId, entry]));
const requestLabels = new Map();
for (const [key, id] of Object.entries(cmdId_1.CmdID)) {
    if (handlers.has(id) && key.endsWith('CsReq') && id > 0)
        requestLabels.set(id, key.slice(3));
}
const dummies = new Map(registry_1.dummyList.map(entry => [entry.req, entry.rsp]));
class NetSession {
    constructor(socket, data, config) {
        this.data = data;
        this.config = config;
        this.state = new PlayerState_1.PlayerState();
        this.scene = null;
        this.battle = null;
        this.challengeId = 0;
        this.challengePeakId = 0;
        this.challengeTierceId = 0;
        this.lineups = {};
        this.reader = new NetPacket_1.PacketStreamReader();
        this.closed = false;
        this.writeChain = Promise.resolve();
        this.packetLog = process.env.SASR_PACKET_LOG === '1';
        this.packetHexAll = process.env.SASR_PKT_HEX === 'all';
        this.packetHexIds = new Set((process.env.SASR_PKT_HEX ?? '')
            .split(',')
            .map((value) => Number(value.trim()))
            .filter((value) => Number.isFinite(value) && value > 0));
        this.packetHexFile = process.env.SASR_PKT_HEX_FILE || '';
        this.replyHead = Buffer.alloc(0);
        this.socket = socket;
        this.state.applySave(data.getDataInGame().player);
        data.registerPlayerSaveProvider(() => this.state.toSave());
    }
    async run() {
        const remote = `${this.socket.remoteAddress}:${this.socket.remotePort}`;
        console.log(`[session] connected ${remote}`);
        this.socket.on('error', (err) => {
            console.warn(`[session] socket error (${remote}): ${err.message}`);
        });
        if (process.env.SASR_REQUEST_LOG !== '0') {
            this.requestLog = fs.createWriteStream(path.join(constants_1.LOGS_DIR, 'requests.jsonl'), { flags: 'a' });
            this.requestLog.on('error', () => { this.requestLog = undefined; });
        }
        try {
            for await (const chunk of this.socket) {
                let packets;
                try {
                    packets = this.reader.push(chunk);
                }
                catch (err) {
                    console.warn(`[session] framing error (${remote}): ${err?.message ?? err}`);
                    break;
                }
                for (const packet of packets) {
                    await this.dispatch(packet);
                }
            }
        }
        catch (err) {
            if (!this.closed) {
                console.warn(`[session] read loop ended (${remote}): ${err?.message ?? err}`);
            }
        }
        finally {
            this.requestLog?.end();
            this.closed = true;
            console.log(`[session] disconnected ${remote}`);
        }
    }
    close() {
        this.closed = true;
        this.socket.destroy();
    }
    async dispatch(packet) {
        const previous = this.replyHead;
        this.replyHead = packet.head?.length ? packet.head : Buffer.alloc(0);
        try {
            await this.dispatchBody(packet);
        }
        finally {
            this.replyHead = previous;
        }
    }
    async dispatchBody(packet) {
        const name = nameByCmdId.get(packet.cmdId);
        if (this.packetLog) {
            console.log(`[pkt] <- ${this.cmdName(packet.cmdId)} (${packet.cmdId}, ${packet.body.length}B)`);
        }
        if (this.packetHexIds.has(packet.cmdId) || this.packetHexAll) {
            const hexLine = `[pkt] hex ${this.cmdName(packet.cmdId)} (${packet.cmdId}) `
                + packet.body.toString('hex');
            console.log(hexLine);
            if (this.packetHexFile) {
                void fs.promises
                    .appendFile(this.packetHexFile, `${new Date().toISOString()} ${hexLine.slice(11)}\n`)
                    .catch(() => undefined);
            }
        }
        const label = requestLabels.get(packet.cmdId) ?? name;
        if (this.requestLog && !this.requestLog.writableNeedDrain && (label?.endsWith('CsReq') || handlers.has(packet.cmdId) || dummies.has(packet.cmdId))) {
            this.requestLog.write(`${new Date().toISOString()} ${label} (${packet.cmdId}, ${packet.body.length}B)\n`);
        }
        const handler = handlers.get(packet.cmdId);
        if (handler) {
            const req = this.decode(packet.cmdId, packet.body);
            try {
                await handler.action(req, this);
            }
            catch (err) {
                console.error(`[session] handler ${this.cmdName(packet.cmdId)} failed: ${err?.stack ?? err}`);
            }
            return;
        }
        const dummy = dummies.get(packet.cmdId);
        if (dummy !== undefined) {
            await this.sendEmpty(dummy);
            return;
        }
        if (name && name.endsWith('CsReq')) {
            const rspName = name.slice(0, -'CsReq'.length) + 'ScRsp';
            const rspCmdId = cmdIdByName.get('Cmd' + rspName);
            if (rspCmdId !== undefined) {
                await this.sendEmpty(rspCmdId);
                return;
            }
        }
        console.debug(`[session] unhandled packet ${packet.cmdId} (${name ?? 'unknown'})`);
    }
    cmdName(cmdId) {
        return nameByCmdId.get(cmdId) ?? String(cmdId);
    }
    decode(cmdId, body) {
        const name = nameByCmdId.get(cmdId);
        if (!name)
            return {};
        const type = starrail_1.starrail[name];
        if (!type || typeof type.decode !== 'function')
            return {};
        try {
            return type.decode(body);
        }
        catch (err) {
            console.warn(`[session] failed to decode ${name}: ${err?.message ?? err}`);
            return {};
        }
    }
    send(cmdId, body, head) {
        const frame = NetPacket_1.NetPacket.encodeFrame(cmdId, body, head);
        return this.write(frame);
    }
    sendEmpty(cmdId, head = this.replyHead) {
        if (cmdId < 0)
            return Promise.resolve();
        return this.send(cmdId, new Uint8Array(0), head);
    }
    sendRsp(cmdId, fields = {}) {
        return this.sendMessage(cmdId, fields, this.replyHead);
    }
    sendMessage(cmdId, fields = {}, head) {
        if (cmdId < 0)
            return Promise.resolve();
        const name = nameByCmdId.get(cmdId);
        const type = name ? starrail_1.starrail[name] : undefined;
        if (!type) {
            console.warn(`[session] no protobuf type for cmdId ${cmdId}; sending empty`);
            return this.sendEmpty(cmdId, head ?? Buffer.alloc(0));
        }
        let body;
        try {
            (0, validate_1.assertFields)(name, type, fields);
            const msg = typeof type.fromObject === 'function' ? type.fromObject(fields) : fields;
            body = type.encode(msg).finish();
        }
        catch (err) {
            console.error(`[session] encode ${name} failed: ${err?.message ?? err}\n` +
                `          fields: ${JSON.stringify(fields)?.slice(0, 500)}`);
            return Promise.resolve();
        }
        return this.send(cmdId, body, head);
    }
    write(frame) {
        if (this.closed || this.socket.destroyed)
            return Promise.resolve();
        if (this.packetLog) {
            const cmdId = frame.readUInt16BE(4);
            console.log(`[pkt] -> ${this.cmdName(cmdId)} (${cmdId}, ${frame.length}B)`);
        }
        this.writeChain = this.writeChain.then(() => new Promise((resolve) => {
            this.socket.write(frame, () => resolve());
        }));
        return this.writeChain;
    }
    get cmdId() {
        return cmdId_1.CmdID;
    }
    get nickname() {
        return this.state.nickname;
    }
}
exports.NetSession = NetSession;
