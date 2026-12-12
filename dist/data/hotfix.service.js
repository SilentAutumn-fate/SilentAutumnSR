"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var HotfixService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotfixService = void 0;
const common_1 = require("@nestjs/common");
const data_service_1 = require("./data.service");
const hotfix_sources_1 = require("./hotfix-sources");
let HotfixService = HotfixService_1 = class HotfixService {
    constructor(dataService) {
        this.dataService = dataService;
        this.logger = new common_1.Logger(HotfixService_1.name);
        this.negativeCache = new Map();
        this.inflight = new Map();
        this.logged = new Set();
        this.refreshTimer = null;
    }
    onModuleDestroy() {
        if (this.refreshTimer)
            clearInterval(this.refreshTimer);
        this.refreshTimer = null;
    }
    async resolve(version, dispatchSeed = '') {
        const key = (version ?? '').trim();
        const cached = this.dataService.getVersionData()[key];
        if ((0, hotfix_sources_1.isUsableEntry)(cached)) {
            return { version: key, entry: cached, source: 'cache', fallback: false };
        }
        const fromFile = this.pullLocalFiles(key);
        if (fromFile)
            return fromFile;
        const until = this.negativeCache.get(key);
        if (until && until > Date.now()) {
            return this.fallback(key, 'negative-cache');
        }
        const pending = this.inflight.get(key);
        if (pending)
            return pending;
        const lookup = this.lookupRemote(key, dispatchSeed).finally(() => {
            this.inflight.delete(key);
        });
        this.inflight.set(key, lookup);
        return lookup;
    }
    async warmup() {
        const chain = this.dataService.getVersionData();
        const before = Object.keys(chain).length;
        const sources = [];
        for (const file of this.importFiles()) {
            const stats = this.merge((0, hotfix_sources_1.readChainFile)(file), chain);
            if (stats.added.length || stats.updated.length) {
                sources.push(`${file} (+${stats.added.length})`);
            }
        }
        for (const url of (0, hotfix_sources_1.splitList)(process.env.HOTFIX_REMOTE_URLS)) {
            try {
                const stats = this.merge(await (0, hotfix_sources_1.fetchRemoteChain)(url, this.networkOptions()), chain);
                if (stats.added.length || stats.updated.length) {
                    sources.push(`${url} (+${stats.added.length})`);
                }
            }
            catch (err) {
                this.logger.warn(`hotfix source ${url} unavailable: ${err?.message ?? err}`);
            }
        }
        const after = Object.keys(chain).length;
        if (after !== before || sources.length > 0)
            this.dataService.saveVersion();
        this.logger.log(`hotfix chain ready: ${after} version(s)` +
            (after !== before ? `, ${after - before} added` : '') +
            (sources.length > 0 ? ` [${sources.join(', ')}]` : ''));
        this.scheduleRefresh();
    }
    status() {
        const chain = this.dataService.getVersionData();
        const resolvable = [];
        const unusable = [];
        for (const [key, entry] of Object.entries(chain)) {
            ((0, hotfix_sources_1.isUsableEntry)(entry) ? resolvable : unusable).push(key);
        }
        return {
            versions: Object.keys(chain).length,
            resolvable,
            unusable,
            sources: {
                importFiles: this.importFiles(),
                remoteUrls: (0, hotfix_sources_1.splitList)(process.env.HOTFIX_REMOTE_URLS),
                official: this.officialEnabled(),
                fallback: this.fallbackMode(),
            },
        };
    }
    importFiles() {
        const configured = (0, hotfix_sources_1.splitList)(process.env.HOTFIX_IMPORT_FILES);
        if (configured.length > 0)
            return configured;
        return ['hotfix.json', '../pearl-sr/hotfix.json'];
    }
    officialEnabled() {
        return (process.env.HOTFIX_OFFICIAL ?? '1') !== '0';
    }
    fallbackMode() {
        return (process.env.HOTFIX_FALLBACK ?? 'nearest').toLowerCase();
    }
    negativeTtlMs() {
        const seconds = Number(process.env.HOTFIX_NEGATIVE_TTL_SECONDS ?? 60);
        return (Number.isFinite(seconds) ? seconds : 60) * 1000;
    }
    networkOptions() {
        const ms = Number(process.env.HOTFIX_TIMEOUT_MS ?? 8000);
        return { timeoutMs: Number.isFinite(ms) && ms > 0 ? ms : 8000 };
    }
    pullLocalFiles(key) {
        const chain = this.dataService.getVersionData();
        for (const file of this.importFiles()) {
            const loaded = (0, hotfix_sources_1.readChainFile)(file);
            if (!loaded[key])
                continue;
            this.merge(loaded, chain);
            if ((0, hotfix_sources_1.isUsableEntry)(chain[key])) {
                this.dataService.saveVersion();
                this.logOnce(key, 'file', `resolved ${key} from ${file}`);
                return { version: key, entry: chain[key], source: `file:${file}`, fallback: false };
            }
        }
        return null;
    }
    async lookupRemote(key, dispatchSeed) {
        const chain = this.dataService.getVersionData();
        const { timeoutMs } = this.networkOptions();
        for (const url of (0, hotfix_sources_1.splitList)(process.env.HOTFIX_REMOTE_URLS)) {
            try {
                const loaded = await (0, hotfix_sources_1.fetchRemoteChain)(url, { timeoutMs });
                if (!loaded[key])
                    continue;
                this.merge(loaded, chain);
                if ((0, hotfix_sources_1.isUsableEntry)(chain[key])) {
                    this.dataService.saveVersion();
                    this.logOnce(key, 'remote', `resolved ${key} from ${url}`);
                    return { version: key, entry: chain[key], source: `remote:${url}`, fallback: false };
                }
            }
            catch (err) {
                this.logger.warn(`hotfix source ${url} failed: ${err?.message ?? err}`);
            }
        }
        if (this.officialEnabled() && key) {
            const entry = await (0, hotfix_sources_1.fetchOfficialChain)(key, dispatchSeed, { timeoutMs });
            if ((0, hotfix_sources_1.isUsableEntry)(entry)) {
                chain[key] = entry;
                this.dataService.saveVersion();
                this.logOnce(key, 'official', `resolved ${key} from the official dispatch`);
                return { version: key, entry, source: 'official', fallback: false };
            }
        }
        this.negativeCache.set(key, Date.now() + this.negativeTtlMs());
        return this.fallback(key, 'no-source');
    }
    fallback(key, reason) {
        if (this.fallbackMode() !== 'off') {
            const near = (0, hotfix_sources_1.nearestVersion)(key, this.dataService.getVersionData());
            if (near) {
                this.logOnce(`nearest:${near}`, 'nearest', `no chain for ${key} (${reason}); serving ${near} as a fallback`, 'warn');
                return {
                    version: key,
                    entry: this.dataService.getVersionData()[near],
                    source: `nearest:${near}`,
                    fallback: true,
                };
            }
        }
        this.logOnce(`placeholder:${key}`, 'placeholder', `no chain for ${key} (${reason}); answering ${(0, hotfix_sources_1.placeholderEntry)(key).asset_bundle_url}`, 'error');
        return { version: key, entry: (0, hotfix_sources_1.placeholderEntry)(key), source: 'placeholder', fallback: true };
    }
    merge(incoming, chain) {
        return (0, hotfix_sources_1.mergeChain)(chain, incoming, {
            overwrite: process.env.HOTFIX_OVERWRITE === '1',
        });
    }
    logOnce(key, kind, message, level = 'log') {
        const id = `${key}|${kind}`;
        if (this.logged.has(id))
            return;
        this.logged.add(id);
        this.logger[level](message);
    }
    scheduleRefresh() {
        if (this.refreshTimer)
            return;
        const minutes = Number(process.env.HOTFIX_REFRESH_MINUTES ?? 0);
        if (!Number.isFinite(minutes) || minutes <= 0)
            return;
        this.refreshTimer = setInterval(() => {
            void this.warmup().catch((err) => this.logger.warn(`hotfix refresh failed: ${err?.message ?? err}`));
        }, minutes * 60_000);
        this.refreshTimer.unref?.();
    }
};
exports.HotfixService = HotfixService;
exports.HotfixService = HotfixService = HotfixService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [data_service_1.DataService])
], HotfixService);
