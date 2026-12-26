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
exports.startKcpTransport = startKcpTransport;
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
function startKcpTransport(host, port) {
    const target = host === '0.0.0.0' ? '127.0.0.1' : host === '::' ? '::1' : host;
    const child = (0, child_process_1.spawn)(process.env.SASR_PYTHON || (require('node:fs').existsSync(path.resolve('runtime/python/python.exe')) ? path.resolve('runtime/python/python.exe') : 'python'), [
        path.resolve('runtime/kcp/bridge.py'), '--host', host, '--port', String(port),
        '--target', target, '--parent-pipe',
    ], { cwd: process.cwd(), stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
    let stopping = false;
    process.once('exit', () => { stopping = true; child.stdin?.end(); child.kill(); });
    child.once('error', err => { console.error(`[kcp] cannot start Python adapter: ${err.message}`); process.exit(1); });
    child.once('exit', (code, signal) => {
        if (!stopping) {
            console.error(`[kcp] adapter exited unexpectedly (${code ?? signal})`);
            process.exit(1);
        }
    });
    return child;
}
//# sourceMappingURL=kcp-transport.js.map