"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpServerModule = void 0;
const common_1 = require("@nestjs/common");
const http_server_service_1 = require("./http-server.service");
const http_server_controller_1 = require("./http-server.controller");
let HttpServerModule = class HttpServerModule {
};
exports.HttpServerModule = HttpServerModule;
exports.HttpServerModule = HttpServerModule = __decorate([
    (0, common_1.Module)({
        providers: [http_server_service_1.HttpServerService],
        controllers: [http_server_controller_1.HttpServerController],
    })
], HttpServerModule);
//# sourceMappingURL=http-server.module.js.map