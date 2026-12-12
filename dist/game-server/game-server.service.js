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
var GameServerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameServerService = void 0;
const common_1 = require("@nestjs/common");
const NetSession_1 = require("./NetSession");
const data_service_1 = require("../data/data.service");
const config_mgr_1 = require("./manager/config_mgr");
let GameServerService = GameServerService_1 = class GameServerService {
    constructor(dataService, config) {
        this.dataService = dataService;
        this.config = config;
        this.logger = new common_1.Logger(GameServerService_1.name);
    }
    handleConnection(socket) {
        socket.setNoDelay(true);
        const session = new NetSession_1.NetSession(socket, this.dataService, this.config);
        session.run().catch((err) => {
            this.logger.error(`session loop crashed: ${err?.stack ?? err}`);
        });
    }
};
exports.GameServerService = GameServerService;
exports.GameServerService = GameServerService = GameServerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [data_service_1.DataService,
        config_mgr_1.ConfigManager])
], GameServerService);
