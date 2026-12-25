"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetGachaInfoCsReq = onGetGachaInfoCsReq;
exports.onBuyGoodsCsReq = onBuyGoodsCsReq;
exports.onExchangeHcoinCsReq = onExchangeHcoinCsReq;
exports.onDoGachaCsReq = onDoGachaCsReq;
const crypto_1 = require("crypto");
const cmdId_1 = require("../../proto/cmdId");
const STANDARD_BANNER = [1003, 1004, 1101, 1104, 1209, 1211];
const RATE_UP_BANNER = [1503];
const RATE_UP_FOUR_STAR_BANNER = [1210, 1108, 1207];
const LIGHTCONE_LIST_3 = Array.from({ length: 23 }, (_, i) => 20000 + i);
const LIGHTCONE_LIST_4 = [
    ...Array.from({ length: 49 }, (_, i) => 21000 + i),
    21050, 21051, 21052,
    22000, 22001, 22002, 22003, 22004,
];
const GACHA_ID = 1001;
const GACHA_END_TIME = 2524608000;
const CEILING_NUM = 200;
const CEILING_REPEATED_CNT = 300;
const FIVE_STAR_HARD_PITY = 89;
const FOUR_STAR_HARD_PITY = 9;
const MAX_GACHA_NUM = 100;
let fiveStarPity = 0;
let fourStarPity = 0;
let guaranteedFiveStarRateUp = false;
let guaranteedFourStarRateUp = false;
function makeSeededRng(seed) {
    let state = seed >>> 0 || 0x9e3779b9;
    return () => {
        state ^= state << 13;
        state >>>= 0;
        state ^= state >>> 17;
        state ^= state << 5;
        state >>>= 0;
        return state;
    };
}
const seedEnv = process.env.SASR_GACHA_SEED;
const seededRng = seedEnv ? makeSeededRng(Number(seedEnv) >>> 0) : null;
function nextUint32() {
    if (seededRng)
        return seededRng();
    return (0, crypto_1.randomBytes)(4).readUInt32BE(0);
}
function randomFloat() {
    return nextUint32() / 4294967296;
}
function randomBoolean() {
    return (nextUint32() & 1) === 1;
}
function randomIntBelow(n) {
    if (n <= 0)
        return 0;
    const limit = Math.floor(4294967296 / n) * n;
    let value = nextUint32();
    while (value >= limit)
        value = nextUint32();
    return value % n;
}
function pickRandomId(banner) {
    if (banner.length === 0) {
        console.warn('[gacha] picked from an empty banner pool; returning 0');
        return 0;
    }
    return banner[randomIntBelow(banner.length)];
}
function pow(base, exp) {
    return Math.exp(exp * Math.log(base));
}
function getFiveStarRate(gachaCount) {
    if (gachaCount < 21)
        return 0.02;
    if (gachaCount < 72)
        return 0.008;
    const excessPulls = gachaCount - 71;
    return 0.008 + (1.0 - 0.008) * pow(excessPulls / 18.0, 2.8);
}
function getFourStarRate(gachaCount) {
    if (gachaCount < 6)
        return 0.055;
    const excessPulls = gachaCount - 5;
    return 0.055 + (1.0 - 0.055) * pow(excessPulls / 3.5, 2.2);
}
let fourStarCharacterPoolCache = null;
function fourStarCharacterPool(session) {
    if (fourStarCharacterPoolCache)
        return fourStarCharacterPoolCache;
    const pool = [];
    for (const cfg of session.config.avatarConfig.values()) {
        if (cfg.AvatarID !== cfg.AdventurePlayerID)
            continue;
        if (cfg.AvatarID > 8001 || cfg.AvatarID === 1224)
            continue;
        if (cfg.Rarity === 'CombatPowerAvatarRarityType4')
            pool.push(cfg.AvatarID);
    }
    if (pool.length === 0) {
        console.warn('[gacha] derived 4-star character pool is empty; gacha will return itemId 0');
    }
    fourStarCharacterPoolCache = pool;
    return pool;
}
function gachaInfo() {
    return {
        gachaId: GACHA_ID,
        beginTime: 0,
        endTime: GACHA_END_TIME,
        gachaCeiling: {
            ceilingNum: CEILING_NUM,
            isClaimed: false,
            avatarList: STANDARD_BANNER.map((avatarId) => ({
                repeatedCnt: CEILING_REPEATED_CNT,
                avatarId,
            })),
        },
    };
}
async function onGetGachaInfoCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetGachaInfoScRsp, {
        retcode: 0,
        gachaRandom: 0,
        gachaInfoList: [gachaInfo()],
    });
}
async function onBuyGoodsCsReq(req, session) {
    const returnItemList = { itemList: [{ itemId: 101, num: 100 }] };
    await session.sendRsp(cmdId_1.CmdID.CmdBuyGoodsScRsp, {
        retcode: 0,
        goodsId: req?.goodsId ?? 0,
        goodsBuyTimes: req?.goodsNum ?? 0,
        shopId: 0,
        returnItemList,
    });
}
async function onExchangeHcoinCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdExchangeHcoinScRsp, {
        retcode: 0,
        num: req?.num ?? 0,
    });
}
function makeGachaItem(id) {
    let transferItemList = { itemList: [] };
    if (id < 10000) {
        if (RATE_UP_BANNER.includes(id) || STANDARD_BANNER.includes(id)) {
            transferItemList = {
                itemList: [
                    { itemId: id + 10000, num: 1 },
                    { itemId: 252, num: 20 },
                ],
            };
        }
        else {
            transferItemList = { itemList: [{ itemId: 252, num: 20 }] };
        }
    }
    return {
        gachaItem: { itemId: id },
        isNew: false,
        transferItemList,
        tokenItem: { itemList: [{ itemId: 252, num: 20 }] },
    };
}
async function onDoGachaCsReq(req, session) {
    const requested = Math.max(0, Math.floor(Number(req?.gachaNum ?? 0) || 0));
    const gachaNum = Math.min(requested, MAX_GACHA_NUM);
    if (requested > gachaNum) {
        console.warn(`[gacha] gacha_num ${requested} clamped to ${MAX_GACHA_NUM}`);
    }
    const rateUpBanner = RATE_UP_BANNER;
    const standardBanner = STANDARD_BANNER;
    const rateUpFourStarBanner = RATE_UP_FOUR_STAR_BANNER;
    const characterPool = fourStarCharacterPool(session);
    const selectedIds = [];
    let gotFourStar = false;
    for (let i = 0; i < gachaNum; i++) {
        const fiveStarRate = getFiveStarRate(fiveStarPity);
        const fourStarRate = getFourStarRate(fourStarPity);
        const randomValue = randomFloat();
        let selectedBanner = LIGHTCONE_LIST_3;
        if (randomValue < fiveStarRate || fiveStarPity === FIVE_STAR_HARD_PITY) {
            fiveStarPity = 0;
            if (guaranteedFiveStarRateUp) {
                selectedBanner = rateUpBanner;
                guaranteedFiveStarRateUp = false;
            }
            else if (randomBoolean()) {
                selectedBanner = rateUpBanner;
            }
            else {
                selectedBanner = standardBanner;
                guaranteedFiveStarRateUp = true;
            }
        }
        else if (fourStarPity === FOUR_STAR_HARD_PITY ||
            randomValue < fiveStarRate + fourStarRate) {
            fourStarPity = 0;
            gotFourStar = true;
            if (guaranteedFourStarRateUp || randomFloat() < 0.7) {
                selectedBanner = rateUpFourStarBanner;
                guaranteedFourStarRateUp = false;
            }
            else {
                selectedBanner = randomBoolean() ? characterPool : LIGHTCONE_LIST_4;
                guaranteedFourStarRateUp = true;
            }
        }
        else {
            fourStarPity += 1;
        }
        fiveStarPity += 1;
        selectedIds.push(pickRandomId(selectedBanner));
    }
    if (gachaNum > 1 && !gotFourStar && selectedIds.length > 0) {
        selectedIds[randomIntBelow(selectedIds.length)] = pickRandomId(rateUpFourStarBanner);
    }
    await session.sendRsp(cmdId_1.CmdID.CmdDoGachaScRsp, {
        retcode: 0,
        gachaNum: req?.gachaNum ?? 0,
        gachaId: req?.gachaId ?? 0,
        ceilingNum: CEILING_NUM,
        gachaItemList: selectedIds.map(makeGachaItem),
    });
    console.debug(`FIVE STAR PITY: ${fiveStarPity}, (RATE: ${(getFiveStarRate(fiveStarPity) * 100).toFixed(4)}%)`);
    console.debug(`FOUR STAR PITY: ${fourStarPity}, (RATE: ${(getFourStarRate(fourStarPity) * 100).toFixed(4)}%)`);
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetGachaInfoCsReq, action: onGetGachaInfoCsReq },
    { cmdId: cmdId_1.CmdID.CmdBuyGoodsCsReq, action: onBuyGoodsCsReq },
    { cmdId: cmdId_1.CmdID.CmdExchangeHcoinCsReq, action: onExchangeHcoinCsReq },
    { cmdId: cmdId_1.CmdID.CmdDoGachaCsReq, action: onDoGachaCsReq },
];
//# sourceMappingURL=gacha.js.map