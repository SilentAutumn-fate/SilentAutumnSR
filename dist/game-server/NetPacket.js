"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PacketStreamReader = exports.NetPacket = void 0;
const constants_1 = require("../common/constants");
const EMPTY = Buffer.alloc(0);
class NetPacket {
    constructor(cmdId, head, body) {
        this.cmdId = cmdId;
        this.head = head;
        this.body = body;
    }
    encode() {
        return NetPacket.encodeFrame(this.cmdId, this.body, this.head);
    }
    static encodeFrame(cmdId, body, head = EMPTY) {
        const bodyStart = constants_1.PACKET_HEADER_SIZE + head.length;
        const out = Buffer.allocUnsafe(bodyStart + body.length + 4);
        out.writeUInt32BE(NetPacket.HEAD_MAGIC, 0);
        out.writeUInt16BE(cmdId & 0xffff, 4);
        out.writeUInt16BE(head.length, 6);
        out.writeUInt32BE(body.length, 8);
        if (head.length)
            out.set(head, constants_1.PACKET_HEADER_SIZE);
        out.set(body, bodyStart);
        out.writeUInt32BE(NetPacket.TAIL_MAGIC, bodyStart + body.length);
        return out;
    }
    static frameSize(buf) {
        if (buf.readUInt32BE(0) !== NetPacket.HEAD_MAGIC)
            throw new Error('NetPacket: head magic mismatch');
        const bodyLen = buf.readUInt32BE(8);
        if (bodyLen > constants_1.MAX_PACKET_BODY)
            throw new Error('NetPacket: body too large (' + bodyLen + ')');
        return constants_1.PACKET_HEADER_SIZE + buf.readUInt16BE(6) + bodyLen + 4;
    }
    static tryDecode(buf) {
        if (buf.length < constants_1.PACKET_HEADER_SIZE)
            return null;
        const total = NetPacket.frameSize(buf);
        if (buf.length < total)
            return null;
        if (buf.readUInt32BE(total - 4) !== NetPacket.TAIL_MAGIC) {
            throw new Error('NetPacket: tail magic mismatch');
        }
        const cmdId = buf.readUInt16BE(4);
        const bodyStart = constants_1.PACKET_HEADER_SIZE + buf.readUInt16BE(6);
        const head = bodyStart === constants_1.PACKET_HEADER_SIZE ? EMPTY : Buffer.from(buf.subarray(constants_1.PACKET_HEADER_SIZE, bodyStart));
        const body = Buffer.from(buf.subarray(bodyStart, total - 4));
        return { packet: new NetPacket(cmdId, head, body), consumed: total };
    }
    static build(cmdId, body) {
        return new NetPacket(cmdId, EMPTY, Buffer.from(body));
    }
}
exports.NetPacket = NetPacket;
NetPacket.HEAD_MAGIC = constants_1.PACKET_HEAD_MAGIC;
NetPacket.TAIL_MAGIC = constants_1.PACKET_TAIL_MAGIC;
class PacketStreamReader {
    constructor() {
        this.buffer = EMPTY;
        this.used = 0;
        this.target = constants_1.PACKET_HEADER_SIZE;
    }
    push(chunk) {
        const packets = [];
        while (chunk.length) {
            if (!this.used) {
                const decoded = NetPacket.tryDecode(chunk);
                if (decoded) {
                    packets.push(decoded.packet);
                    if (decoded.consumed === chunk.length)
                        break;
                    chunk = chunk.subarray(decoded.consumed);
                    continue;
                }
            }
            const n = Math.min(chunk.length, this.target - this.used);
            const next = this.used + n;
            if (next > this.buffer.length) {
                const grown = Buffer.allocUnsafe(Math.max(next, Math.min(this.target, this.buffer.length * 2)));
                if (this.used)
                    this.buffer.copy(grown, 0, 0, this.used);
                this.buffer = grown;
            }
            chunk.copy(this.buffer, this.used, 0, n);
            this.used = next;
            if (this.used === constants_1.PACKET_HEADER_SIZE)
                this.target = NetPacket.frameSize(this.buffer);
            if (this.used === this.target) {
                packets.push(NetPacket.tryDecode(this.buffer).packet);
                this.used = 0;
                this.target = constants_1.PACKET_HEADER_SIZE;
                if (this.buffer.length > 65536)
                    this.buffer = EMPTY;
            }
            if (n === chunk.length)
                break;
            chunk = chunk.subarray(n);
        }
        return packets;
    }
    get pending() {
        return this.used;
    }
}
exports.PacketStreamReader = PacketStreamReader;
