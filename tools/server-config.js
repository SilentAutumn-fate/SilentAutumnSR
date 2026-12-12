'use strict';
const { settings, resolvePublicHost } = require('../dist/common/settings');
module.exports = { settings };

if (require.main === module) {
    const { http, game } = settings;
    const host = http.bindHost === '0.0.0.0' ? '127.0.0.1' : http.bindHost === '::' ? '::1' : http.bindHost;
    process.stdout.write(JSON.stringify({
        http, game,
        logsDir: require('node:path').resolve(settings.paths.logs),
        httpPublicHost: resolvePublicHost(http.publicHost, http.bindHost),
        gamePublicHost: resolvePublicHost(game.publicHost, game.bindHost),
        healthUrl: 'http://' + (host.includes(':') ? '[' + host + ']' : host) + ':' + http.port + '/',
    }));
}
