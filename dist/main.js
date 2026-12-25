"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const express_1 = require("express");
const common_1 = require("@nestjs/common");
const app_module_1 = require("./app.module");
const data_service_1 = require("./data/data.service");
const hotfix_service_1 = require("./data/hotfix.service");
const request_logger_1 = require("./http-server/request-logger");
const file_log_1 = require("./common/file-log");
const constants_1 = require("./common/constants");
const settings_1 = require("./common/settings");
async function bootstrap() {
    (0, file_log_1.installFileLogging)();
    console.log(`[config] ${constants_1.SERVER_NAME}`);
    for (const line of (0, settings_1.describeSettings)())
        console.log(`[config]   ${line}`);
    if ((0, settings_1.needsRemoteHint)(settings_1.settings)) {
        console.warn('[config] the client is told to dial a loopback address while the server binds ' +
            'all interfaces: another device cannot reach it. Set http/game publicHost ' +
            '(or SASR_HTTP_PUBLIC_HOST / SASR_GAME_PUBLIC_HOST) to this machine\'s LAN ' +
            'address or host name.');
    }
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { cors: true });
    app.use((0, express_1.json)({ limit: '500mb' }));
    app.use((0, express_1.urlencoded)({ limit: '500mb', extended: true }));
    app.use((0, request_logger_1.requestLogger)());
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true }));
    app.get(data_service_1.DataService).loadAll();
    void app.get(hotfix_service_1.HotfixService).warmup();
    await app.listen(constants_1.HTTP_PORT, constants_1.HTTP_HOST);
    console.log(`${constants_1.SERVER_NAME} http/dispatch listening on ${constants_1.HTTP_HOST}:${constants_1.HTTP_PORT}`);
}
bootstrap().catch((err) => {
    const msg = String(err?.message ?? err);
    if (/EADDRINUSE/.test(msg)) {
        console.error(`\n[main] port already in use, server did not start: ${msg}\n` +
            '  A previous run is probably still alive. Kill the process holding ' +
            `${constants_1.HTTP_PORT} / the game port, then start again.\n`);
    }
    else {
        console.error(`\n[main] startup failed: ${msg}\n`, err?.stack ?? '');
    }
    process.exit(1);
});
