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
exports.OFFICIAL_HOSTS = exports.PLACEHOLDER_VERSION = void 0;
exports.normalizeEntry = normalizeEntry;
exports.isUsableEntry = isUsableEntry;
exports.extractChain = extractChain;
exports.readChainFile = readChainFile;
exports.parseVersionKey = parseVersionKey;
exports.nearestVersion = nearestVersion;
exports.mergeChain = mergeChain;
exports.placeholderEntry = placeholderEntry;
exports.officialHostFor = officialHostFor;
exports.buildOfficialUrl = buildOfficialUrl;
exports.fetchOfficialChain = fetchOfficialChain;
exports.fetchRemoteChain = fetchRemoteChain;
exports.splitList = splitList;
const fs = __importStar(require("fs"));
const starrail_1 = require("../proto/starrail");
const gateway47_1 = require("../proto/gateway47");
exports.PLACEHOLDER_VERSION = 'UNSUPPORTED_VERSION';
exports.OFFICIAL_HOSTS = [
    ['CNPROD', 'prod-gf-cn-dp01.bhsr.com'],
    ['CNBETA', 'beta-release01-cn.bhsr.com'],
    ['OSPROD', 'prod-official-asia-dp01.starrails.com'],
    ['OSBETA', 'beta-release01-asia.starrails.com'],
];
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function pickString(source, keys) {
    for (const key of keys) {
        const value = source?.[key];
        if (typeof value === 'string' && value.trim().length > 0)
            return value.trim();
    }
    return '';
}
function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return null;
    const source = raw;
    const asset = pickString(source, ['asset_bundle_url', 'assetBundleUrl', 'AssetBundleUrl']);
    const resource = pickString(source, ['ex_resource_url', 'exResourceUrl', 'ExResourceUrl']);
    const lua = pickString(source, ['lua_url', 'luaUrl', 'LuaUrl']);
    if (!asset || !resource || !lua)
        return null;
    return {
        asset_bundle_url: asset,
        ...(pickString(source, ['base_asset_bundle_url', 'baseAssetBundleUrl'])
            ? { base_asset_bundle_url: pickString(source, ['base_asset_bundle_url', 'baseAssetBundleUrl']) } : {}),
        ex_resource_url: resource,
        lua_url: lua,
        lua_version: pickString(source, ['lua_version', 'luaVersion']),
        ifixUrl: pickString(source, ['ifix_url', 'ifixUrl', 'iFixUrl']),
        ifix_version: pickString(source, ['ifix_version', 'ifixVersion']) || '0',
    };
}
function isUsableEntry(entry) {
    if (!entry)
        return false;
    const urls = [entry.asset_bundle_url, entry.ex_resource_url, entry.lua_url];
    return urls.every((url) => typeof url === 'string' && url.startsWith('http') && url !== exports.PLACEHOLDER_VERSION);
}
function extractChain(json) {
    if (!json || typeof json !== 'object' || Array.isArray(json))
        return {};
    const root = json;
    const table = root.versions && typeof root.versions === 'object' && !Array.isArray(root.versions)
        ? root.versions
        : root;
    const chain = {};
    for (const [key, value] of Object.entries(table)) {
        if (key === 'version' && typeof value === 'string' && root.asset_bundle_url) {
            const single = normalizeEntry(root);
            if (single)
                chain[value] = single;
            continue;
        }
        const entry = normalizeEntry(value);
        if (entry)
            chain[key] = entry;
    }
    return chain;
}
function readChainFile(file) {
    try {
        const text = fs.readFileSync(file, 'utf-8');
        return extractChain(JSON.parse(text));
    }
    catch {
        return {};
    }
}
function parseVersionKey(key) {
    const match = /^(.*?)(\d+)\.(\d+)\.(\d+)$/.exec(key ?? '');
    if (!match)
        return null;
    return {
        prefix: match[1],
        major: Number(match[2]),
        minor: Number(match[3]),
        patch: Number(match[4]),
    };
}
function versionScore(parts) {
    return parts.major * 1_000_000 + parts.minor * 1_000 + parts.patch;
}
function nearestVersion(version, chain) {
    const target = parseVersionKey(version);
    if (!target)
        return null;
    const targetScore = versionScore(target);
    let best = null;
    for (const [key, entry] of Object.entries(chain)) {
        if (!isUsableEntry(entry))
            continue;
        const candidate = parseVersionKey(key);
        if (!candidate || candidate.prefix !== target.prefix)
            continue;
        const distance = Math.abs(versionScore(candidate) - targetScore);
        if (!best || distance < best.distance || (distance === best.distance && key < best.key)) {
            best = { key, distance };
        }
    }
    return best?.key ?? null;
}
function mergeChain(target, incoming, options = {}) {
    const stats = { added: [], updated: [], kept: [] };
    for (const [key, entry] of Object.entries(incoming)) {
        if (!isUsableEntry(entry))
            continue;
        const existing = target[key];
        if (!existing || !isUsableEntry(existing)) {
            const same = JSON.stringify(existing) === JSON.stringify(entry);
            target[key] = entry;
            if (!same)
                stats.added.push(key);
            continue;
        }
        if (JSON.stringify(existing) === JSON.stringify(entry))
            continue;
        if (options.overwrite) {
            target[key] = entry;
            stats.updated.push(key);
        }
        else {
            stats.kept.push(key);
        }
    }
    return stats;
}
function placeholderEntry(_version) {
    return {
        asset_bundle_url: exports.PLACEHOLDER_VERSION,
        ex_resource_url: exports.PLACEHOLDER_VERSION,
        lua_url: exports.PLACEHOLDER_VERSION,
        lua_version: '',
        ifixUrl: exports.PLACEHOLDER_VERSION,
        ifix_version: '0',
    };
}
function officialHostFor(version) {
    return exports.OFFICIAL_HOSTS.find(([prefix]) => version.startsWith(prefix))?.[1] ?? null;
}
function buildOfficialUrl(host, version, dispatchSeed) {
    return (`https://${host}/query_gateway?version=${encodeURIComponent(version)}` +
        `&dispatch_seed=${encodeURIComponent(dispatchSeed)}` +
        `&language_type=1&platform_type=${(0, gateway47_1.usesGateway47)(version) ? 3 : 2}&channel_id=1&sub_channel_id=1` +
        '&is_need_url=1&account_type=1');
}
async function fetchOfficialChain(version, dispatchSeed, options = {}) {
    const host = officialHostFor(version);
    if (!host)
        return null;
    const attempts = options.attempts ?? 3;
    const timeoutMs = options.timeoutMs ?? 8000;
    const url = buildOfficialUrl(host, version, dispatchSeed);
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            const res = await fetch(url, {
                headers: { 'User-Agent': 'UnityPlayer/2021.3.21f1' },
                signal: AbortSignal.timeout(timeoutMs),
            });
            if (!res.ok)
                throw new Error(`HTTP ${res.status}`);
            const body = (await res.text()).trim();
            if (!body)
                throw new Error('empty body');
            const codec = (0, gateway47_1.usesGateway47)(version) ? gateway47_1.Gateway47 : starrail_1.starrail.GateServer;
            const decoded = codec.decode(Buffer.from(body, 'base64'));
            const entry = normalizeEntry({
                asset_bundle_url: decoded?.assetBundleUrl,
                base_asset_bundle_url: decoded?.baseAssetBundleUrl,
                ex_resource_url: decoded?.exResourceUrl,
                lua_url: decoded?.luaUrl,
                lua_version: decoded?.luaVersion,
                ifixUrl: decoded?.ifixUrl,
                ifix_version: decoded?.ifixVersion,
            });
            if (!entry)
                throw new Error('response is missing required hotfix urls');
            return entry;
        }
        catch {
            if (attempt < attempts)
                await sleep(100);
        }
    }
    return null;
}
async function fetchRemoteChain(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'User-Agent': 'SilentAutumnSR/hotfix-updater' },
        signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    });
    if (!res.ok)
        throw new Error(`HTTP ${res.status}`);
    return extractChain(await res.json());
}
function splitList(value) {
    return (value ?? '')
        .split(/[,\n]/)
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
}
//# sourceMappingURL=hotfix-sources.js.map