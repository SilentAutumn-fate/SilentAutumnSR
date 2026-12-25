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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpServerController = void 0;
const common_1 = require("@nestjs/common");
const http_server_service_1 = require("./http-server.service");
let HttpServerController = class HttpServerController {
    constructor(httpServerService) {
        this.httpServerService = httpServerService;
    }
    async getDispatch() {
        return this.httpServerService.getDispatchService();
    }
    async getGateway(version, dispatchSeed) {
        return this.httpServerService.getGatewayService(version, dispatchSeed ?? '');
    }
    async riskyApiCheck() {
        return this.httpServerService.riskyApiCheckService();
    }
    async shieldApiLogin() {
        return this.httpServerService.loginWithAnyService();
    }
    async shieldApiVerify(body) {
        return this.httpServerService.shieldApiVerifyService(body);
    }
    async granterLoginVerification() {
        return this.httpServerService.granterLoginVerificationService();
    }
    async loginByPassword() {
        return this.httpServerService.passportLoginService();
    }
    async globalLoginByPassword() {
        return this.httpServerService.globalPassportLoginService();
    }
    async globalVerifySToken() {
        return this.httpServerService.globalPassportLoginService();
    }
    async passportVerify() {
        return this.httpServerService.passportVerifyService();
    }
    async granterApiGetConfig() {
        return this.httpServerService.granterApiGetConfigService();
    }
    async shieldApiLoadConfig() {
        return this.httpServerService.shieldApiLoadConfigService();
    }
    async granterCompareProtocolVersion(body) {
        return this.httpServerService.granterCompareProtocolVersionService(body);
    }
    async sessionExchange(body) {
        return this.httpServerService.sessionExchangeService(body);
    }
    async getTokenByGameToken(body) {
        return this.httpServerService.getTokenByGameTokenService(body);
    }
    async experimentList() {
        return this.httpServerService.experimentListService();
    }
    async agreementInfos() {
        return this.httpServerService.agreementInfosService();
    }
    async deviceExtList() {
        return this.httpServerService.deviceExtListService();
    }
    async comboBoxConfig() {
        return this.httpServerService.comboBoxConfigService();
    }
    async dataUpload() {
        return this.httpServerService.dataUploadService();
    }
    async fallback(req) {
        return this.httpServerService.fallbackService(req.method, req.originalUrl ?? req.url);
    }
};
exports.HttpServerController = HttpServerController;
__decorate([
    (0, common_1.Get)('/query_dispatch'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "getDispatch", null);
__decorate([
    (0, common_1.Get)('/query_gateway'),
    __param(0, (0, common_1.Query)('version')),
    __param(1, (0, common_1.Query)('dispatch_seed')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "getGateway", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/account/risky/api/check'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "riskyApiCheck", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/:productName/mdk/shield/api/login'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "shieldApiLogin", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/:productName/mdk/shield/api/verify'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "shieldApiVerify", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/:productName/combo/granter/login/v2/login'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "granterLoginVerification", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/account/ma-cn-passport/app/loginByPassword'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "loginByPassword", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/hkrpg_global/account/ma-passport/api/appLoginByPassword'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "globalLoginByPassword", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/hkrpg_global/account/ma-passport/token/verifySToken'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "globalVerifySToken", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/account/ma-cn-session/app/verify'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "passportVerify", null);
__decorate([
    (0, common_1.Get)('/:productName/combo/granter/api/getConfig'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "granterApiGetConfig", null);
__decorate([
    (0, common_1.Get)('/:productName/mdk/shield/api/loadConfig'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "shieldApiLoadConfig", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/:productName/combo/granter/api/compareProtocolVersion'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "granterCompareProtocolVersion", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/account/ma-cn-session/app/exchange'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "sessionExchange", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/account/ma-cn-session/app/getTokenByGameToken'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "getTokenByGameToken", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('/data_abtest_api/config/experiment/list'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "experimentList", null);
__decorate([
    (0, common_1.Get)('/:productName/mdk/agreement/api/getAgreementInfos'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "agreementInfos", null);
__decorate([
    (0, common_1.Get)('/device-fp/api/getExtList'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "deviceExtList", null);
__decorate([
    (0, common_1.Get)('/combo/box/api/config/:name'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "comboBoxConfig", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)(['/sdk/dataUpload', '/loginsdk/dataUpload', '/hkrpg/dataUpload', '/crash/dataUpload']),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "dataUpload", null);
__decorate([
    (0, common_1.All)('*'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HttpServerController.prototype, "fallback", null);
exports.HttpServerController = HttpServerController = __decorate([
    (0, common_1.Controller)(''),
    __metadata("design:paramtypes", [http_server_service_1.HttpServerService])
], HttpServerController);
//# sourceMappingURL=http-server.controller.js.map