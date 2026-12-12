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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameServerModule = void 0;
const common_1 = require("@nestjs/common");
const net = __importStar(require("net"));
const game_server_service_1 = require("./game-server.service");
const constants_1 = require("../common/constants");
const kcp_transport_1 = require("./kcp-transport");
let GameServerModule = class GameServerModule {
};
exports.GameServerModule = GameServerModule;
exports.GameServerModule = GameServerModule = __decorate([
    (0, common_1.Module)({
        providers: [
            game_server_service_1.GameServerService,
            {
                provide: 'TcpServerService',
                useFactory: (gameServerService) => {
                    const server = net.createServer((socket) => {
                        gameServerService.handleConnection(socket);
                    });
                    server.on('error', (err) => {
                        console.error(`[game-server] fatal: ${err.message}`);
                        process.exit(1);
                    });
                    server.listen(constants_1.GAME_PORT, constants_1.GAME_HOST, () => {
                        (0, kcp_transport_1.startKcpTransport)(constants_1.GAME_HOST, constants_1.GAME_PORT);
                        console.log(`Game server listening on ${constants_1.GAME_HOST}:${constants_1.GAME_PORT} ` +
                            `(client is told ${constants_1.GATEWAY_HOST}:${constants_1.GAME_PORT})`);
                    });
                    return server;
                },
                inject: [game_server_service_1.GameServerService],
            },
        ],
    })
], GameServerModule);
