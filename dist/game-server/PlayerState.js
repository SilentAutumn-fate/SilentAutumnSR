"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerState = void 0;
const starrail_1 = require("../proto/starrail");
const constants_1 = require("../common/constants");
class PlayerState {
    constructor() {
        this.uid = constants_1.DEFAULT_UID;
        this.nickname = constants_1.DEFAULT_NICKNAME;
        this.signature = '';
        this.level = constants_1.DEFAULT_PLAYER_LEVEL;
        this.worldLevel = constants_1.DEFAULT_WORLD_LEVEL;
        this.stamina = constants_1.DEFAULT_STAMINA;
        this.maxStamina = constants_1.MAX_STAMINA;
        this.exp = 0;
        this.birthday = 0;
        this.mcoin = 99999990;
        this.hcoin = 99999990;
        this.scoin = 99999990;
        this.talentPoints = 99999990;
        this.mcPathId = 8006;
        this.march7PathId = 1224;
        this.headIcon = 208001;
        this.phoneTheme = 221000;
        this.chatBubble = 220000;
        this.phoneCase = 254000;
        this.personalCard = 253000;
        this.displayAvatarList = [];
        this.loggedIn = false;
        this.loginRandom = 0;
        this.lastHeartbeat = 0;
        this.clientPaused = false;
        this.battleEntered = false;
        this.currentChallengeId = 0;
        this.challengePeakActive = false;
        this.itemList = [];
    }
    toBasicInfo() {
        return new starrail_1.starrail.PlayerBasicInfo({
            nickname: this.nickname,
            level: this.level,
            exp: this.exp,
            stamina: this.stamina,
            mcoin: this.mcoin,
            hcoin: this.hcoin,
            scoin: this.scoin,
            worldLevel: this.worldLevel,
        });
    }
    toSave() {
        return {
            uid: this.uid,
            nickname: this.nickname,
            signature: this.signature,
            birthday: this.birthday,
            level: this.level,
            worldLevel: this.worldLevel,
            headIcon: this.headIcon,
            phoneTheme: this.phoneTheme,
            chatBubble: this.chatBubble,
            phoneCase: this.phoneCase,
            personalCard: this.personalCard,
            displayAvatarList: this.displayAvatarList,
            mcPathId: this.mcPathId,
            march7PathId: this.march7PathId,
        };
    }
    applySave(save) {
        if (!save || typeof save !== 'object')
            return;
        const take = (key, fallback) => {
            const value = save[key];
            return value === undefined || value === null ? fallback : value;
        };
        this.uid = take('uid', this.uid);
        this.nickname = take('nickname', this.nickname);
        this.signature = take('signature', this.signature);
        this.birthday = take('birthday', this.birthday);
        this.level = take('level', this.level);
        this.worldLevel = take('worldLevel', this.worldLevel);
        this.headIcon = take('headIcon', this.headIcon);
        this.phoneTheme = take('phoneTheme', this.phoneTheme);
        this.chatBubble = take('chatBubble', this.chatBubble);
        this.phoneCase = take('phoneCase', this.phoneCase);
        this.personalCard = take('personalCard', this.personalCard);
        this.displayAvatarList = take('displayAvatarList', this.displayAvatarList);
        this.mcPathId = take('mcPathId', this.mcPathId);
        this.march7PathId = take('march7PathId', this.march7PathId);
    }
}
exports.PlayerState = PlayerState;
