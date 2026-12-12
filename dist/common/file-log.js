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
exports.installFileLogging = installFileLogging;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const constants_1 = require("./constants");
const MAX_BYTES = 8 * 1024 * 1024;
let stream = null;
let bytesWritten = 0;
let installed = false;
function logPath() {
    return path.join(constants_1.LOGS_DIR, 'server.log');
}
function open() {
    const file = logPath();
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        if (fs.existsSync(file)) {
            const { size } = fs.statSync(file);
            if (size > MAX_BYTES) {
                fs.renameSync(file, `${file}.1`);
            }
            else {
                bytesWritten = size;
            }
        }
        stream = fs.createWriteStream(file, { flags: 'a' });
    }
    catch {
        stream = null;
    }
}
function write(line) {
    if (!stream)
        return;
    try {
        stream.write(`${new Date().toISOString()} ${line}\n`);
        bytesWritten += line.length + 1;
        if (bytesWritten > MAX_BYTES) {
            stream.end();
            stream = null;
            setTimeout(() => {
                try {
                    fs.renameSync(logPath(), `${logPath()}.1`);
                }
                catch {
                }
                bytesWritten = 0;
                open();
            }, 0);
        }
    }
    catch {
    }
}
function format(args) {
    return args
        .map((a) => {
        if (typeof a === 'string')
            return a;
        if (a instanceof Error)
            return a.stack ?? a.message;
        try {
            return JSON.stringify(a);
        }
        catch {
            return String(a);
        }
    })
        .join(' ');
}
function installFileLogging() {
    if (installed)
        return;
    installed = true;
    open();
    for (const level of ['log', 'info', 'warn', 'error']) {
        const original = console[level].bind(console);
        console[level] = (...args) => {
            original(...args);
            write(`[${level.toUpperCase()}] ${format(args)}`);
        };
    }
    write(`--- SilentAutumnSR starting (pid ${process.pid}, node ${process.version}) ---`);
    console.log(`[log] writing to ${logPath()}`);
}
