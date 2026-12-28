'use strict';

/**
 * Conflict-free local proxy router for SilentAutumnSR.
 *
 * Routes HoYoverse / StarRail domains to the bundled FireFly MITM proxy
 * (which terminates TLS with the trusted local CA and forwards to 127.0.0.1:21000)
 * while forwarding all other traffic transparently to the user's pre-existing
 * system proxy (e.g. SakuraCat / Clash / v2ray on 127.0.0.1:12450) or direct.
 *
 * This prevents FireFly and a VPN/system proxy from fighting over Windows
 * Internet Settings or causing "Network Proxy Error" in StarRail.exe.
 */

const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const FIREFLY_CONFIG = path.join(ROOT, 'FireFly.Proxy.v2', 'config.json');
const STATE_FILE = path.join(ROOT, 'logs', 'proxy-state.json');
const ROUTER_HOST = '127.0.0.1';
const ROUTER_PORT = Number(process.env.SASR_PROXY_ROUTER_PORT || 21080);
const DEFAULT_OVERRIDE =
    'localhost;127.*;10.*;172.16.*;172.17.*;172.18.*;172.19.*;172.20.*;172.21.*;172.22.*;172.23.*;172.24.*;172.25.*;172.26.*;172.27.*;172.28.*;172.29.*;172.30.*;172.31.*;192.168.*;<local>';

function runPs(script) {
    return execFileSync(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { encoding: 'utf8', windowsHide: true, timeout: 10000 },
    ).trim();
}

function readSystemProxy() {
    try {
        const out = runPs(`
            $k = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
            $p = Get-ItemProperty -Path $k -ErrorAction SilentlyContinue
            [pscustomobject]@{
                ProxyEnable = [int]($p.ProxyEnable)
                ProxyServer = [string]($p.ProxyServer)
                ProxyOverride = [string]($p.ProxyOverride)
                AutoConfigURL = [string]($p.AutoConfigURL)
            } | ConvertTo-Json -Compress
        `);
        return out ? JSON.parse(out) : { ProxyEnable: 0, ProxyServer: '', ProxyOverride: '', AutoConfigURL: '' };
    } catch {
        return { ProxyEnable: 0, ProxyServer: '', ProxyOverride: '', AutoConfigURL: '' };
    }
}

function writeSystemProxy({ ProxyEnable, ProxyServer, ProxyOverride, AutoConfigURL }) {
    const enable = ProxyEnable ? 1 : 0;
    const server = String(ProxyServer || '').replace(/'/g, "''");
    const override = String(ProxyOverride || DEFAULT_OVERRIDE).replace(/'/g, "''");
    const autoUrl = String(AutoConfigURL || '').replace(/'/g, "''");
    runPs(`
        $k = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
        Set-ItemProperty -Path $k -Name ProxyEnable -Value ${enable} -Type DWord
        Set-ItemProperty -Path $k -Name ProxyServer -Value '${server}' -Type String
        Set-ItemProperty -Path $k -Name ProxyOverride -Value '${override}' -Type String
        if ('${autoUrl}' -ne '') {
            Set-ItemProperty -Path $k -Name AutoConfigURL -Value '${autoUrl}' -Type String
        } else {
            Remove-ItemProperty -Path $k -Name AutoConfigURL -ErrorAction SilentlyContinue
        }
        $sig = @'
        [DllImport("wininet.dll", SetLastError = true)]
        public static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);
'@
        $wininet = Add-Type -MemberDefinition $sig -Name 'SasrWinInet' -Namespace 'Win32' -PassThru
        [void]$wininet::InternetSetOption([IntPtr]::Zero, 39, [IntPtr]::Zero, 0)
        [void]$wininet::InternetSetOption([IntPtr]::Zero, 37, [IntPtr]::Zero, 0)
    `);
}

function parseProxyEndpoint(proxyServer) {
    if (!proxyServer || typeof proxyServer !== 'string') return null;
    const raw = proxyServer.trim();
    if (!raw) return null;
    let candidate = raw;
    if (raw.includes('=')) {
        const parts = raw.split(';').map((x) => x.trim()).filter(Boolean);
        const preferred =
            parts.find((x) => /^https=/i.test(x)) ||
            parts.find((x) => /^http=/i.test(x)) ||
            parts[0];
        candidate = preferred ? preferred.replace(/^[a-z0-9]+=/i, '') : '';
    }
    candidate = candidate.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
    const idx = candidate.lastIndexOf(':');
    if (idx <= 0) return null;
    const host = candidate.slice(0, idx).replace(/^\[|\]$/g, '');
    const port = Number(candidate.slice(idx + 1));
    if (!host || !Number.isInteger(port) || port <= 0 || port > 65535) return null;
    return { host, port };
}

function findFireflyEndpoint() {
    try {
        const out = runPs(`
            $procs = Get-Process -Name 'FireflySR.Tool.Proxy' -ErrorAction SilentlyContinue
            if (-not $procs) { '' ; exit 0 }
            $pids = $procs | ForEach-Object { $_.Id }
            $conns = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
                Where-Object { $pids -contains $_.OwningProcess } |
                Sort-Object LocalPort |
                Select-Object -First 1
            if ($conns) { "$($conns.OwningProcess):$($conns.LocalPort)" } else { '' }
        `);
        if (!out) return null;
        const [pidStr, portStr] = out.split(':');
        const pid = Number(pidStr), port = Number(portStr);
        if (pid > 0 && port > 0 && port <= 65535) return { pid, host: '127.0.0.1', port };
    } catch { }
    return null;
}

function loadFireflyRules() {
    try {
        const cfg = JSON.parse(fs.readFileSync(FIREFLY_CONFIG, 'utf8'));
        return {
            redirectDomains: (cfg.RedirectDomains || []).map((d) => d.toLowerCase()),
            ignoreDomains: (cfg.AlwaysIgnoreDomains || []).map((d) => d.toLowerCase()),
            forceUrls: (cfg.ForceRedirectOnUrlContains || []).map((s) => s.toLowerCase()),
        };
    } catch {
        return {
            redirectDomains: ['.hoyoverse.com', '.mihoyo.com', '.bhsr.com', '.starrails.com'],
            ignoreDomains: ['autopatchcn.bhsr.com', 'autopatchos.starrails.com'],
            forceUrls: ['query_dispatch', 'query_gateway', 'query_region_list', 'query_cur_region'],
        };
    }
}

function shouldRouteToFirefly(rules, host, target) {
    const h = String(host || '').toLowerCase();
    const t = String(target || '').toLowerCase();
    if (!h) return false;
    if (rules.forceUrls.some((needle) => needle && t.includes(needle))) return true;
    if (rules.ignoreDomains.some((dom) => h === dom || h.endsWith('.' + dom))) return false;
    return rules.redirectDomains.some((dom) => {
        if (!dom) return false;
        const clean = dom.startsWith('.') ? dom.slice(1) : dom;
        return h === clean || h.endsWith('.' + clean);
    });
}

function loadSavedState() {
    try {
        if (fs.existsSync(STATE_FILE)) return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    } catch { }
    return null;
}

function saveState(state) {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function restoreSystemProxy() {
    const saved = loadSavedState();
    const current = readSystemProxy();
    const curEp = parseProxyEndpoint(current.ProxyServer);
    const ff = findFireflyEndpoint();
    const isOurProxy =
        curEp &&
        (curEp.host === '127.0.0.1' || curEp.host === 'localhost') &&
        (curEp.port === ROUTER_PORT || (ff && curEp.port === ff.port));

    if (saved && saved.original) {
        const origEp = parseProxyEndpoint(saved.original.ProxyServer);
        const origIsOur =
            origEp &&
            (origEp.host === '127.0.0.1' || origEp.host === 'localhost') &&
            (origEp.port === ROUTER_PORT || (ff && origEp.port === ff.port));
        if (!origIsOur && (isOurProxy || !current.ProxyEnable)) {
            writeSystemProxy(saved.original);
            console.log(
                `[proxy-router] restored system proxy: enable=${saved.original.ProxyEnable} server=${saved.original.ProxyServer || '(none)'}`,
            );
        }
        try {
            fs.unlinkSync(STATE_FILE);
        } catch { }
        return;
    }
    if (isOurProxy) {
        writeSystemProxy({ ProxyEnable: 0, ProxyServer: '', ProxyOverride: current.ProxyOverride, AutoConfigURL: '' });
        console.log('[proxy-router] cleared router system proxy');
    }
}

function parseArgs(argv) {
    const opts = { restore: false, fireflyPort: 0, upstream: '', port: ROUTER_PORT };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--restore') opts.restore = true;
        else if (a === '--firefly-port' && argv[i + 1]) opts.fireflyPort = Number(argv[++i]) || 0;
        else if (a === '--upstream' && argv[i + 1]) opts.upstream = argv[++i];
        else if (a === '--port' && argv[i + 1]) opts.port = Number(argv[++i]) || ROUTER_PORT;
    }
    return opts;
}

function parseFirstHeader(buf) {
    const sep = buf.indexOf('\r\n\r\n');
    if (sep === -1) return null;
    const headerText = buf.slice(0, sep).toString('latin1');
    const lines = headerText.split('\r\n');
    const first = lines[0] || '';
    const m = /^([A-Z]+)\s+(\S+)\s+HTTP\/(\d\.\d)$/i.exec(first);
    if (!m) return { invalid: true };
    const method = m[1].toUpperCase();
    const target = m[2];
    const httpVer = m[3];
    let hostHeader = '';
    for (let i = 1; i < lines.length; i++) {
        const idx = lines[i].indexOf(':');
        if (idx > 0 && lines[i].slice(0, idx).trim().toLowerCase() === 'host') {
            hostHeader = lines[i].slice(idx + 1).trim();
            break;
        }
    }
    let host = '';
    let port = method === 'CONNECT' ? 443 : 80;
    if (method === 'CONNECT') {
        const colon = target.lastIndexOf(':');
        if (colon > 0) {
            host = target.slice(0, colon).replace(/^\[|\]$/g, '');
            port = Number(target.slice(colon + 1)) || 443;
        } else {
            host = target;
        }
    } else if (/^https?:\/\//i.test(target)) {
        try {
            const u = new URL(target);
            host = u.hostname;
            port = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
        } catch { }
    }
    if (!host && hostHeader) {
        const colon = hostHeader.lastIndexOf(':');
        if (colon > 0 && !hostHeader.endsWith(']')) {
            host = hostHeader.slice(0, colon).replace(/^\[|\]$/g, '');
            port = Number(hostHeader.slice(colon + 1)) || port;
        } else {
            host = hostHeader.replace(/^\[|\]$/g, '');
        }
    }
    return { method, target, httpVer, host, port, headerEnd: sep + 4, lines };
}

function buildDirectHttpRequest(parsed, rawBuf) {
    let reqPath = parsed.target;
    if (/^https?:\/\//i.test(reqPath)) {
        try {
            const u = new URL(reqPath);
            reqPath = (u.pathname || '/') + (u.search || '');
        } catch { }
    }
    const outLines = [`${parsed.method} ${reqPath} HTTP/${parsed.httpVer}`];
    let hasConnection = false;
    for (let i = 1; i < parsed.lines.length; i++) {
        const line = parsed.lines[i];
        if (/^proxy-connection:/i.test(line)) continue;
        if (/^connection:/i.test(line)) {
            outLines.push('Connection: close');
            hasConnection = true;
            continue;
        }
        outLines.push(line);
    }
    if (!hasConnection) outLines.push('Connection: close');
    const head = Buffer.from(outLines.join('\r\n') + '\r\n\r\n', 'latin1');
    const rest = rawBuf.slice(parsed.headerEnd);
    return rest.length ? Buffer.concat([head, rest]) : head;
}

function main() {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.restore) {
        restoreSystemProxy();
        return;
    }

    const listenPort = opts.port;
    const rules = loadFireflyRules();
    let cachedFirefly = opts.fireflyPort > 0 ? { pid: 0, host: '127.0.0.1', port: opts.fireflyPort, at: Date.now() } : null;

    function getFirefly(force = false) {
        if (!force && cachedFirefly && Date.now() - cachedFirefly.at < 3000) return cachedFirefly;
        const found = findFireflyEndpoint();
        if (found) {
            cachedFirefly = { ...found, at: Date.now() };
            return cachedFirefly;
        }
        return force ? null : cachedFirefly;
    }

    const ffInit = getFirefly(true);
    const savedBefore = loadSavedState();
    const curSys = readSystemProxy();
    const curEp = parseProxyEndpoint(curSys.ProxyServer);
    const isSelfOrFirefly = (ep) =>
        ep &&
        (ep.host === '127.0.0.1' || ep.host === 'localhost') &&
        (ep.port === listenPort || (ffInit && ep.port === ffInit.port));

    let original = savedBefore?.original;
    if (!original) {
        if (!isSelfOrFirefly(curEp)) {
            original = curSys;
        } else if (opts.upstream) {
            original = {
                ProxyEnable: 1,
                ProxyServer: opts.upstream,
                ProxyOverride: curSys.ProxyOverride || DEFAULT_OVERRIDE,
                AutoConfigURL: '',
            };
        } else {
            original = {
                ProxyEnable: 0,
                ProxyServer: '',
                ProxyOverride: curSys.ProxyOverride || DEFAULT_OVERRIDE,
                AutoConfigURL: '',
            };
        }
    } else if (curSys.ProxyEnable && curEp && !isSelfOrFirefly(curEp)) {
        // User changed their VPN/upstream proxy since last run; capture the fresh upstream.
        original = curSys;
    }

    let upstream = parseProxyEndpoint(opts.upstream);
    if (!upstream && original.ProxyEnable && original.ProxyServer) {
        const ep = parseProxyEndpoint(original.ProxyServer);
        if (ep && !isSelfOrFirefly(ep)) upstream = ep;
    }

    saveState({
        pid: process.pid,
        routerPort: listenPort,
        fireflyPort: ffInit?.port || 0,
        upstream: upstream ? `${upstream.host}:${upstream.port}` : '',
        original,
    });

    function forwardToProxy(client, ep, rawBuf, onFallback) {
        let settled = false;
        const remote = net.createConnection({ host: ep.host, port: ep.port });
        remote.setNoDelay(true);
        client.setNoDelay(true);
        remote.on('connect', () => {
            settled = true;
            remote.write(rawBuf);
            client.pipe(remote);
            remote.pipe(client);
        });
        remote.on('error', () => {
            if (!settled && onFallback) {
                settled = true;
                onFallback();
                return;
            }
            if (!client.destroyed) client.destroy();
        });
        client.on('error', () => {
            if (!remote.destroyed) remote.destroy();
        });
        client.on('close', () => {
            if (!remote.destroyed) remote.destroy();
        });
        remote.on('close', () => {
            if (!client.destroyed) client.destroy();
        });
    }

    function forwardDirect(client, parsed, rawBuf) {
        const remote = net.createConnection({ host: parsed.host, port: parsed.port });
        remote.setNoDelay(true);
        client.setNoDelay(true);
        remote.on('connect', () => {
            if (parsed.method === 'CONNECT') {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
                const rest = rawBuf.slice(parsed.headerEnd);
                if (rest.length) remote.write(rest);
            } else {
                remote.write(buildDirectHttpRequest(parsed, rawBuf));
            }
            client.pipe(remote);
            remote.pipe(client);
        });
        remote.on('error', () => {
            if (!client.destroyed) {
                try {
                    client.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
                } catch {
                    client.destroy();
                }
            }
        });
        client.on('error', () => {
            if (!remote.destroyed) remote.destroy();
        });
        client.on('close', () => {
            if (!remote.destroyed) remote.destroy();
        });
        remote.on('close', () => {
            if (!client.destroyed) client.destroy();
        });
    }

    const server = net.createServer((client) => {
        const chunks = [];
        let total = 0;
        let handled = false;

        const cleanupInit = () => {
            client.removeListener('data', onData);
        };

        const onData = (chunk) => {
            if (handled) return;
            chunks.push(chunk);
            total += chunk.length;
            if (total > 65536) {
                handled = true;
                cleanupInit();
                client.destroy();
                return;
            }
            const buf = Buffer.concat(chunks, total);
            const parsed = parseFirstHeader(buf);
            if (!parsed) return;
            handled = true;
            cleanupInit();
            if (parsed.invalid || !parsed.host) {
                client.end('HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n');
                return;
            }

            if (shouldRouteToFirefly(rules, parsed.host, parsed.target)) {
                const ff = getFirefly(false);
                if (ff) {
                    forwardToProxy(client, ff, buf, () => {
                        const fresh = getFirefly(true);
                        if (fresh && fresh.port !== ff.port) {
                            forwardToProxy(client, fresh, buf, () => {
                                if (!client.destroyed)
                                    client.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
                            });
                        } else if (!client.destroyed) {
                            client.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
                        }
                    });
                    return;
                }
            }

            if (upstream) {
                forwardToProxy(client, upstream, buf, () => forwardDirect(client, parsed, buf));
            } else {
                forwardDirect(client, parsed, buf);
            }
        };

        client.on('data', onData);
        client.on('error', () => {
            if (!client.destroyed) client.destroy();
        });
    });

    let shuttingDown = false;
    function shutdown(reason) {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`[proxy-router] stopping (${reason})`);
        try {
            server.close();
        } catch { }
        try {
            restoreSystemProxy();
        } catch { }
        process.exit(0);
    }

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('exit', () => {
        if (!shuttingDown) {
            try {
                restoreSystemProxy();
            } catch { }
        }
    });

    server.on('error', (err) => {
        console.error(`[proxy-router] listen error on ${ROUTER_HOST}:${listenPort}: ${err.message}`);
        process.exit(1);
    });

    server.listen(listenPort, ROUTER_HOST, () => {
        const override = original.ProxyOverride || DEFAULT_OVERRIDE;
        writeSystemProxy({
            ProxyEnable: 1,
            ProxyServer: `${ROUTER_HOST}:${listenPort}`,
            ProxyOverride: override,
            AutoConfigURL: '',
        });
        console.log(
            `[proxy-router] listening on ${ROUTER_HOST}:${listenPort} (game -> 127.0.0.1:${ffInit?.port || 'auto'}, other -> ${upstream ? `${upstream.host}:${upstream.port}` : 'direct'})`,
        );

        // Watch FireFly lifetime; also guard against FireFly's delayed startup SetAsSystemProxy overwrite.
        let missCount = 0;
        const startedAt = Date.now();
        const timer = setInterval(() => {
            const ff = findFireflyEndpoint();
            if (!ff) {
                missCount++;
                if (missCount >= 2) {
                    clearInterval(timer);
                    shutdown('FireFly proxy exited');
                }
                return;
            }
            missCount = 0;
            cachedFirefly = { ...ff, at: Date.now() };
            if (Date.now() - startedAt < 15000) {
                const nowSys = readSystemProxy();
                const nowEp = parseProxyEndpoint(nowSys.ProxyServer);
                if (nowEp && (nowEp.host === '127.0.0.1' || nowEp.host === 'localhost') && nowEp.port === ff.port) {
                    writeSystemProxy({
                        ProxyEnable: 1,
                        ProxyServer: `${ROUTER_HOST}:${listenPort}`,
                        ProxyOverride: override,
                        AutoConfigURL: '',
                    });
                }
            }
        }, 2500);
        timer.unref();
    });
}

main();
