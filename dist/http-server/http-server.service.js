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
var HttpServerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpServerService = void 0;
exports.appendBoolFields = appendBoolFields;
const common_1 = require("@nestjs/common");
const hotfix_service_1 = require("../data/hotfix.service");
const starrail_1 = require("../proto/starrail");
const validate_1 = require("../proto/validate");
const gateway47_1 = require("../proto/gateway47");
const profile_1 = require("../proto/profile");
const constants_1 = require("../common/constants");
const LEGACY_GATE_SERVER_BOOL_FIELDS = [99, 497, 717, 1150, 1427, 1463];
const SDK_UID = String(constants_1.DEFAULT_UID);
const SDK_TOKEN = constants_1.DEFAULT_TOKEN;
let HttpServerService = HttpServerService_1 = class HttpServerService {
    constructor(hotfixService) {
        this.hotfixService = hotfixService;
        this.logger = new common_1.Logger(HttpServerService_1.name);
    }
    getDispatchService() {
        const proto = {
            retcode: 0,
            [profile_1.isProtocol47 ? 'topServerRegionName' : 'topSeverRegionName']: constants_1.SERVER_NAME,
            regionList: [
                {
                    name: constants_1.SERVER_NAME,
                    title: constants_1.SERVER_NAME,
                    displayName: constants_1.SERVER_NAME,
                    envType: profile_1.isProtocol47 ? '11' : '9',
                    dispatchUrl: `http://${constants_1.HTTP_PUBLIC_HOST}:${constants_1.HTTP_PORT}/query_gateway`,
                },
            ],
        };
        return this.encodeBase64('Dispatch', proto);
    }
    async getGatewayService(version, dispatchSeed = '') {
        if (!version)
            return '';
        const urls = (await this.hotfixService.resolve(version, dispatchSeed)).entry;
        if ((0, gateway47_1.usesGateway47)(version)) {
            const fields = {
                ip: constants_1.GATEWAY_HOST, port: constants_1.GAME_PORT, regionName: constants_1.SERVER_NAME,
                assetBundleUrl: urls.asset_bundle_url, exResourceUrl: urls.ex_resource_url,
                luaUrl: urls.lua_url, luaVersion: urls.lua_version,
                baseAssetBundleUrl: urls.base_asset_bundle_url ?? '',
                ifixUrl: urls.ifixUrl ?? '', ifixVersion: urls.ifix_version ?? '0',
                unk1: true, unk2: true, unk3: true, unk4: true,
                unk5: true, unk6: true, unk7: true, unk8: true,
            };
            return Buffer.from(gateway47_1.Gateway47.encode(gateway47_1.Gateway47.fromObject(fields)).finish()).toString('base64');
        }
        const proto = {
            ip: constants_1.GATEWAY_HOST,
            port: constants_1.GAME_PORT,
            regionName: constants_1.SERVER_NAME,
            assetBundleUrl: urls.asset_bundle_url,
            exResourceUrl: urls.ex_resource_url,
            luaUrl: urls.lua_url,
            ifixUrl: urls.ifixUrl ?? '',
            ifixVersion: urls.ifix_version ?? '0',
            mdkResVersion: '0',
            unk1: true,
            unk2: true,
            unk3: true,
            unk4: true,
            unk5: true,
            unk6: true,
            unk7: true,
            unk8: true,
            unk9: true,
            unk10: true,
            unk11: true,
            unk12: true,
            unk13: true,
            unk14: true,
            unk15: true,
            unk16: true,
        };
        const type = starrail_1.starrail.GateServer;
        (0, validate_1.assertFields)('GateServer', type, proto);
        const encoded = Buffer.from(type.encode(type.fromObject(proto)).finish());
        const legacy = /^(CN|OS)BETAWin4\.5\./.test(version);
        return (legacy ? appendBoolFields(encoded, LEGACY_GATE_SERVER_BOOL_FIELDS) : encoded)
            .toString('base64');
    }
    encodeBase64(messageName, fields) {
        const type = starrail_1.starrail[messageName];
        if (!type)
            throw new Error(`unknown protobuf type ${messageName}`);
        (0, validate_1.assertFields)(messageName, type, fields);
        const encoded = type.encode(type.fromObject(fields)).finish();
        return Buffer.from(encoded).toString('base64');
    }
    loginWithAnyService() {
        return {
            data: {
                account: {
                    area_code: '**',
                    email: `${constants_1.SERVER_NAME}@StarRail.com`,
                    country: 'RU',
                    is_email_verify: '1',
                    token: SDK_TOKEN,
                    uid: SDK_UID,
                },
                device_grant_required: false,
                reactivate_required: false,
                realperson_required: false,
                safe_mobilerequired: false,
            },
            message: 'OK',
            retcode: 0,
        };
    }
    riskyApiCheckService() {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                id: '06611ed14c3131a676b19c0d34c0644b',
                action: 'ACTION_NONE',
                geetest: null,
            },
        };
    }
    granterLoginVerificationService() {
        return {
            data: {
                account_type: 1,
                open_id: SDK_UID,
                combo_id: SDK_UID,
                combo_token: '9065ad8507d5a1991cb6fddacac5999b780bbd92',
                heartbeat: false,
                data: '{"guest": false, "protocol": false, "protocol_version": "3", "protocol_revision": 0}',
                protocol: false,
                protocol_version: '3',
                protocol_revision: 0,
            },
            message: 'OK',
            retcode: 0,
        };
    }
    granterCompareProtocolVersionService(body) {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                protocol: false,
                protocol_version: String(body?.major ?? '3'),
                protocol_revision: 0,
            },
        };
    }
    granterApiGetConfigService() {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                protocol: false,
                qr_enabled: false,
                log_level: 'INFO',
                announce_url: '',
                push_alias_type: 0,
                disable_ysdk_guard: true,
                enable_announce_pic_popup: false,
                app_name: '崩坏：星穹铁道',
                qr_enabled_apps: { bbs: false, cloud: false },
                qr_app_icons: { app: '', bbs: '', cloud: '' },
                qr_cloud_display_name: '',
                enable_user_center: true,
                functional_switch_configs: {},
            },
        };
    }
    shieldApiLoadConfigService() {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                id: 24,
                game_key: 'hkrpg_cn',
                client: 'PC',
                identity: 'I_IDENTITY',
                guest: false,
                ignore_versions: '',
                scene: 'S_NORMAL',
                name: '崩坏：星穹铁道',
                disable_regist: false,
                enable_email_captcha: false,
                thirdparty: ['fb', 'tw', 'gl', 'ap'],
                disable_mmt: false,
                server_guest: false,
                thirdparty_ignore: {},
                enable_ps_bind_account: false,
                thirdparty_login_configs: {
                    tw: { token_type: 'TK_GAME_TOKEN', game_token_expires_in: 2592000 },
                    ap: { token_type: 'TK_GAME_TOKEN', game_token_expires_in: 604800 },
                    fb: { token_type: 'TK_GAME_TOKEN', game_token_expires_in: 2592000 },
                    gl: { token_type: 'TK_GAME_TOKEN', game_token_expires_in: 604800 },
                },
                initialize_firebase: false,
                bbs_auth_login: false,
                bbs_auth_login_ignore: {},
                fetch_instance_id: false,
                enable_flash_login: false,
            },
        };
    }
    shieldApiVerifyService(body) {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                account: {
                    area_code: '**',
                    country: 'CN',
                    is_email_verify: '1',
                    email: `${constants_1.SERVER_NAME}@StarRail.com`,
                    token: typeof body?.token === 'string' ? body.token : SDK_TOKEN,
                    uid: typeof body?.uid === 'string' ? body.uid : SDK_UID,
                },
            },
        };
    }
    passportLoginService() {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                token: { token: SDK_TOKEN, token_type: '1' },
                user_info: {
                    aid: SDK_UID,
                    mid: SDK_UID,
                    area_code: '**',
                    country: 'RU',
                    email: `${constants_1.SERVER_NAME}@StarRail.com`,
                    is_email_verify: '1',
                    is_adult: '1',
                },
            },
        };
    }
    globalPassportLoginService() {
        const result = this.passportLoginService();
        return {
            ...result,
            data: {
                token: { token: SDK_TOKEN, token_type: 1 },
                user_info: { ...result.data.user_info, account_name: constants_1.SERVER_NAME, token: SDK_TOKEN, is_adult: 1 },
                bind_email_action_ticket: '',
                reactivate_action_token: '',
                ext_user_info: { birth: '0', guardian_email: '' },
            },
        };
    }
    passportVerifyService() {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                tokens: { token: SDK_TOKEN, token_type: '1' },
                user_info: {
                    aid: SDK_UID,
                    mid: SDK_UID,
                    area_code: '**',
                    country: 'RU',
                    email: `${constants_1.SERVER_NAME}@StarRail.com`,
                    is_email_verify: '1',
                    is_adult: '1',
                },
            },
        };
    }
    emptyOkService() {
        return { retcode: 0, message: 'OK', data: {} };
    }
    sessionExchangeService(body) {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                token: {
                    token_type: String(body?.dst_token_type ?? 4),
                    token: SDK_TOKEN,
                },
                user_info: this.userInfo(),
            },
        };
    }
    getTokenByGameTokenService(body) {
        return {
            retcode: 0,
            message: 'OK',
            data: {
                token: {
                    token_type: String(body?.dst_token_type ?? 4),
                    token: SDK_TOKEN,
                },
                user_info: this.userInfo(),
            },
        };
    }
    experimentListService() {
        return { retcode: 0, success: true, message: '', data: [] };
    }
    dataUploadService() {
        return { code: 0 };
    }
    agreementInfosService() {
        return {
            retcode: 0,
            message: 'OK',
            data: { marketing_agreements: [] },
        };
    }
    deviceExtListService() {
        return {
            retcode: 0,
            message: 'OK',
            data: { ext_list: [], device_id: SDK_TOKEN },
        };
    }
    comboBoxConfigService() {
        return {
            retcode: 0,
            message: 'OK',
            data: { vals: {} },
        };
    }
    fallbackService(method, url) {
        this.logger.warn(`unmodelled SDK request ${method} ${url} — answering a neutral 200`);
        return { retcode: 0, message: 'OK', data: {} };
    }
    userInfo() {
        return {
            aid: SDK_UID,
            mid: SDK_UID,
            area_code: '**',
            country: 'RU',
            email: `${constants_1.SERVER_NAME}@StarRail.com`,
            is_email_verify: '1',
            is_adult: '1',
        };
    }
};
exports.HttpServerService = HttpServerService;
exports.HttpServerService = HttpServerService = HttpServerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [hotfix_service_1.HotfixService])
], HttpServerService);
function appendBoolFields(encoded, fieldNumbers) {
    const extra = [];
    for (const field of fieldNumbers) {
        const tagBytes = [];
        let value = field << 3;
        do {
            let byte = value & 0x7f;
            value >>>= 7;
            if (value)
                byte |= 0x80;
            tagBytes.push(byte);
        } while (value);
        extra.push(...tagBytes, 1);
    }
    return extra.length ? Buffer.concat([encoded, Buffer.from(extra)]) : encoded;
}
