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
exports.settingsFile = exports.settings = exports.CONFIG_PATH_ENV = exports.CONFIG_FILE_NAME = void 0;
exports.defaultSettings = defaultSettings;
exports.configFilePath = configFilePath;
exports.readConfigFile = readConfigFile;
exports.buildSettings = buildSettings;
exports.isLoopback = isLoopback;
exports.detectLanAddress = detectLanAddress;
exports.resolvePublicHost = resolvePublicHost;
exports.needsRemoteHint = needsRemoteHint;
exports.resolveDir = resolveDir;
exports.describeSettings = describeSettings;
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
exports.CONFIG_FILE_NAME = 'server.config.json';
exports.CONFIG_PATH_ENV = 'SASR_CONFIG';
const DEFAULT_UID = 1337;
const DEFAULT_TOKEN = 'aa';
const VIRTUAL_INTERFACE = /(loopback|vethernet|hyper-?v|vmware|virtualbox|vbox|docker|wsl|tailscale|zerotier|radmin|hamachi|npcap|bluetooth|\btap\b|\btun\b|wireguard|openvpn|nordlynx|utun)/i;
const PRIVATE_PREFIX_SCORE = [
    [/^192\.168\./, 30],
    [/^10\./, 20],
    [/^172\.(1[6-9]|2\d|3[01])\./, 10],
];
const PHYSICAL_INTERFACE = /(wi-?fi|wlan|wireless|ethernet|以太网|无线)/i;
function defaultSettings() {
    return {
        serverName: 'SilentAutumnSR',
        http: { bindHost: '0.0.0.0', port: 21000, publicHost: 'auto' },
        game: { bindHost: '0.0.0.0', port: 23301, publicHost: 'auto' },
        account: { uid: DEFAULT_UID, token: DEFAULT_TOKEN, nickname: 'SilentAutumnSR' },
        paths: { data: 'src/data', logs: 'logs' },
    };
}
function configFilePath(env = process.env) {
    const configured = env[exports.CONFIG_PATH_ENV];
    if (configured && configured.trim() !== '') {
        return path.resolve(process.cwd(), configured.trim());
    }
    return path.resolve(process.cwd(), exports.CONFIG_FILE_NAME);
}
function readConfigFile(file = configFilePath()) {
    if (!fs.existsSync(file))
        return {};
    const raw = fs.readFileSync(file, 'utf-8');
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('root value must be an object');
        }
        return parsed;
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`cannot parse ${file}: ${msg}`);
    }
}
function section(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
function text(value, fallback) {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}
function port(value, fallback, label) {
    if (value === undefined || value === null || value === '')
        return fallback;
    const parsed = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
        throw new Error(`invalid ${label}: ${String(value)} (expected 1-65535)`);
    }
    return parsed;
}
function uid(value, fallback) {
    if (value === undefined || value === null || value === '')
        return fallback;
    const parsed = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 0xffffffff) {
        throw new Error(`invalid account uid: ${String(value)} (expected 0-4294967295)`);
    }
    return parsed === 0 ? fallback : parsed;
}
function buildSettings(fileConfig = {}, env = process.env) {
    const base = defaultSettings();
    const http = section(fileConfig.http);
    const game = section(fileConfig.game);
    const account = section(fileConfig.account);
    const paths = section(fileConfig.paths);
    return {
        serverName: text(env.SASR_SERVER_NAME ?? fileConfig.serverName, base.serverName),
        http: {
            bindHost: text(env.SASR_HTTP_HOST ?? http.bindHost, base.http.bindHost),
            port: port(env.SASR_HTTP_PORT ?? http.port, base.http.port, 'http port'),
            publicHost: text(env.SASR_HTTP_PUBLIC_HOST ?? http.publicHost, base.http.publicHost),
        },
        game: {
            bindHost: text(env.SASR_GAME_HOST ?? game.bindHost, base.game.bindHost),
            port: port(env.SASR_GAME_PORT ?? game.port, base.game.port, 'game port'),
            publicHost: text(env.SASR_GAME_PUBLIC_HOST ?? game.publicHost, base.game.publicHost),
        },
        account: {
            uid: uid(env.SASR_UID ?? account.uid, base.account.uid),
            token: text(env.SASR_TOKEN ?? account.token, base.account.token),
            nickname: text(env.SASR_NICKNAME ?? account.nickname, base.account.nickname),
        },
        paths: {
            data: text(env.SASR_DATA_DIR ?? paths.data, base.paths.data),
            logs: text(env.SASR_LOGS_DIR ?? paths.logs, base.paths.logs),
        },
    };
}
function isLoopback(host) {
    return host === 'localhost' || host === '::1' || /^127\./.test(host);
}
function detectLanAddress(interfaces = os.networkInterfaces()) {
    let best;
    for (const [name, entries] of Object.entries(interfaces)) {
        if (!entries)
            continue;
        for (const entry of entries) {
            if (entry.internal)
                continue;
            const family = String(entry.family);
            if (family !== 'IPv4' && family !== '4')
                continue;
            if (!/^\d+\.\d+\.\d+\.\d+$/.test(entry.address))
                continue;
            let score = 0;
            if (VIRTUAL_INTERFACE.test(name))
                score -= 100;
            if (PHYSICAL_INTERFACE.test(name))
                score += 5;
            for (const [pattern, weight] of PRIVATE_PREFIX_SCORE) {
                if (pattern.test(entry.address)) {
                    score += weight;
                    break;
                }
            }
            if (!best || score > best.score)
                best = { address: entry.address, score };
        }
    }
    return best?.address;
}
function resolvePublicHost(publicHost, bindHost, detect = detectLanAddress) {
    const wanted = publicHost.trim();
    if (wanted === '' || wanted.toLowerCase() === 'auto') {
        if (isLoopback(bindHost))
            return bindHost;
        return detect() ?? '127.0.0.1';
    }
    return wanted;
}
function needsRemoteHint(settings) {
    return (!isLoopback(settings.game.bindHost) &&
        isLoopback(resolvePublicHost(settings.game.publicHost, settings.game.bindHost)));
}
function resolveDir(dir) {
    return path.resolve(process.cwd(), dir);
}
exports.settings = buildSettings(readConfigFile(), process.env);
exports.settingsFile = configFilePath();
function describeSettings(current = exports.settings) {
    const httpHost = resolvePublicHost(current.http.publicHost, current.http.bindHost);
    const gameHost = resolvePublicHost(current.game.publicHost, current.game.bindHost);
    return [
        `name=${current.serverName}`,
        `http=${current.http.bindHost}:${current.http.port} (advertises ${httpHost})`,
        `game=${current.game.bindHost}:${current.game.port} (advertises ${gameHost})`,
        `account=${current.account.uid}/${current.account.nickname}`,
        `data=${resolveDir(current.paths.data)}`,
        `logs=${resolveDir(current.paths.logs)}`,
        `config=${fs.existsSync(exports.settingsFile) ? exports.settingsFile : '(built-in defaults)'}`,
    ];
}
//# sourceMappingURL=settings.js.map