"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataModule = void 0;
const common_1 = require("@nestjs/common");
const data_service_1 = require("./data.service");
const hotfix_service_1 = require("./hotfix.service");
const config_mgr_1 = require("../game-server/manager/config_mgr");
let DataModule = class DataModule {
};
exports.DataModule = DataModule;
exports.DataModule = DataModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            { provide: config_mgr_1.ConfigManager, useValue: config_mgr_1.configManager },
            data_service_1.DataService,
            hotfix_service_1.HotfixService,
        ],
        exports: [data_service_1.DataService, hotfix_service_1.HotfixService, config_mgr_1.ConfigManager],
    })
], DataModule);
