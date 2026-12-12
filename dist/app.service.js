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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppService = void 0;
const common_1 = require("@nestjs/common");
const constants_1 = require("./common/constants");
const data_service_1 = require("./data/data.service");
let AppService = class AppService {
    constructor(dataService) {
        this.dataService = dataService;
    }
    getStatus() {
        const versions = Object.keys(this.dataService.getVersionData());
        return (`${constants_1.SERVER_NAME} is running.\n` +
            `dispatch/http : ${constants_1.HTTP_PORT}\n` +
            `game (tcp)    : ${constants_1.GAME_PORT}\n` +
            `versions      : ${versions.join(', ') || '(none)'}\n`);
    }
};
exports.AppService = AppService;
exports.AppService = AppService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [data_service_1.DataService])
], AppService);
