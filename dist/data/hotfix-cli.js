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
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const loadFreeData_1 = require("./loadFreeData");
const hotfix_sources_1 = require("./hotfix-sources");
const DEFAULT_IMPORT_FILES = ['hotfix.json', '../pearl-sr/hotfix.json'];
function usage() {
    console.log([
        'Usage: node dist/data/hotfix-cli.js [options]',
        '',
        '  --from-file <path>   import a version chain JSON (repeatable)',
        '  --from-url <url>     import a chain JSON over HTTP (repeatable)',
        '  --official <version> ask the official dispatch for one version',
        '  --version <key>      only import this version key',
        '  --file <path>        chain file to update (default src/data/version.json)',
        '  --dry-run            print the diff, write nothing',
        '  --json               machine-readable output',
        '  --list               print the current chain and exit',
        '  --help               this text',
        '',
        'Environment: HOTFIX_REMOTE_URLS, HOTFIX_IMPORT_FILES, HOTFIX_OFFICIAL,',
        '             HOTFIX_TIMEOUT_MS, HOTFIX_OVERWRITE',
    ].join('\n'));
}
function parseArgs(argv) {
    const options = {
        files: [],
        urls: [],
        official: [],
        version: null,
        dryRun: false,
        json: false,
        list: false,
        file: (0, loadFreeData_1.resolveDataPath)('version.json'),
    };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const next = () => {
            const value = argv[++i];
            if (value === undefined)
                throw new Error(`${arg} needs a value`);
            return value;
        };
        switch (arg) {
            case '--from-file':
                options.files.push(next());
                break;
            case '--from-url':
                options.urls.push(next());
                break;
            case '--official':
                options.official.push(next());
                break;
            case '--version':
                options.version = next();
                break;
            case '--file':
                options.file = path.resolve(process.cwd(), next());
                break;
            case '--dry-run':
                options.dryRun = true;
                break;
            case '--json':
                options.json = true;
                break;
            case '--list':
                options.list = true;
                break;
            case '--help':
            case '-h':
                usage();
                process.exit(0);
                break;
            default:
                throw new Error(`unknown option ${arg}`);
        }
    }
    if (options.files.length === 0 && options.urls.length === 0 && options.official.length === 0) {
        options.files = (0, hotfix_sources_1.splitList)(process.env.HOTFIX_IMPORT_FILES);
        if (options.files.length === 0)
            options.files = DEFAULT_IMPORT_FILES;
        options.urls = (0, hotfix_sources_1.splitList)(process.env.HOTFIX_REMOTE_URLS);
    }
    return options;
}
function readChain(file) {
    if (!fs.existsSync(file))
        return {};
    return (0, hotfix_sources_1.extractChain)(JSON.parse(fs.readFileSync(file, 'utf-8')));
}
function writeChain(file, chain) {
    fs.writeFileSync(file, JSON.stringify(chain, null, 2) + '\n', 'utf-8');
}
function intersect(chain, version) {
    if (!version)
        return chain;
    return chain[version] ? { [version]: chain[version] } : {};
}
async function main() {
    const options = parseArgs(process.argv.slice(2));
    const chain = readChain(options.file);
    const before = Object.keys(chain).length;
    const report = {
        file: options.file,
        versionsBefore: before,
        added: [],
        updated: [],
        kept: [],
        errors: [],
    };
    if (options.list) {
        if (options.json) {
            console.log(JSON.stringify(chain, null, 2));
        }
        else {
            for (const [key, entry] of Object.entries(chain)) {
                const state = (0, hotfix_sources_1.isUsableEntry)(entry) ? 'ok  ' : 'BAD ';
                console.log(`${state}${key}  ${entry.asset_bundle_url}`);
            }
            if (before === 0)
                console.log('(chain is empty)');
        }
        return 0;
    }
    const merge = (incoming, label) => {
        const stats = (0, hotfix_sources_1.mergeChain)(chain, intersect(incoming, options.version), {
            overwrite: process.env.HOTFIX_OVERWRITE === '1',
        });
        report.added.push(...stats.added);
        report.updated.push(...stats.updated);
        report.kept.push(...stats.kept);
        const total = stats.added.length + stats.updated.length;
        console.log(`  ${total > 0 ? 'merged' : 'no change'} ${label} (+${stats.added.length})`);
    };
    for (const file of options.files) {
        if (!fs.existsSync(file)) {
            report.errors.push(`missing file ${file}`);
            console.log(`  skip   ${file} (not found)`);
            continue;
        }
        merge((0, hotfix_sources_1.readChainFile)(file), file);
    }
    for (const url of options.urls) {
        try {
            merge(await (0, hotfix_sources_1.fetchRemoteChain)(url), url);
        }
        catch (err) {
            report.errors.push(`${url}: ${err?.message ?? err}`);
            console.log(`  failed ${url} (${err?.message ?? err})`);
        }
    }
    for (const version of options.official) {
        const entry = await (0, hotfix_sources_1.fetchOfficialChain)(version, '');
        if (!entry) {
            report.errors.push(`official: ${version} did not resolve`);
            console.log(`  failed official ${version} (no chain returned)`);
            continue;
        }
        console.log(`  official ${version} resolved`);
        merge({ [version]: entry }, `official ${version}`);
    }
    const after = Object.keys(chain).length;
    report.versionsAfter = after;
    if (!options.dryRun && after !== before)
        writeChain(options.file, chain);
    if (options.json) {
        console.log(JSON.stringify(report, null, 2));
    }
    else {
        console.log(`\nchain: ${before} -> ${after} version(s)` +
            `, added ${report.added.length}, updated ${report.updated.length}` +
            (options.dryRun ? ' (dry run, not written)' : ''));
        if (report.errors.length > 0) {
            console.log(`sources with errors: ${report.errors.join('; ')}`);
        }
    }
    return report.errors.length > 0 && after === before ? 1 : 0;
}
main()
    .then((code) => process.exit(code))
    .catch((err) => {
    console.error(`hotfix-cli failed: ${err?.message ?? err}`);
    process.exit(1);
});
//# sourceMappingURL=hotfix-cli.js.map