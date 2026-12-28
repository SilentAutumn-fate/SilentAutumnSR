"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_RATE_UP_FOUR_STARS = exports.DEFAULT_RATE_UP = exports.DEFAULT_STANDARD_BANNER = exports.ReplyBuilder = void 0;
exports.parseU32 = parseU32;
exports.parseU8 = parseU8;
exports.parseIndex = parseIndex;
exports.parseI64 = parseI64;
exports.commandState = commandState;
exports.isFunMode = isFunMode;
exports.getFunModeHp = getFunModeHp;
exports.getFunModeAvatarIds = getFunModeAvatarIds;
exports.getStandardBanner = getStandardBanner;
exports.getRateUp = getRateUp;
exports.getRateUpFourStars = getRateUpFourStars;
exports.testCommand = testCommand;
exports.setGachaCommand = setGachaCommand;
exports.funModeCommand = funModeCommand;
const avatar_mgr_1 = require("../../manager/avatar_mgr");
function splitFields(input) {
    return input.split(' ');
}
function tokenizeSpaces(input) {
    return input.split(' ').filter((token) => token.length > 0);
}
function fieldCursor(fields) {
    let index = 0;
    return {
        next: () => (index < fields.length ? fields[index++] : null),
    };
}
function parseZigInteger(text, min, max) {
    let body = text ?? '';
    let negative = false;
    if (body.startsWith('+')) {
        body = body.slice(1);
    }
    else if (body.startsWith('-')) {
        negative = true;
        body = body.slice(1);
    }
    if (body.length === 0)
        return undefined;
    const limit = Math.abs(negative ? min : max);
    let value = 0;
    for (const char of body) {
        if (char === '_')
            continue;
        if (char < '0' || char > '9')
            return undefined;
        value = value * 10 + (char.charCodeAt(0) - 48);
        if (value > limit)
            return undefined;
    }
    return negative ? -value : value;
}
function parseU32(text) {
    return parseZigInteger(text, 0, 0xffffffff);
}
function parseU8(text) {
    return parseZigInteger(text, 0, 0xff);
}
function parseIndex(text) {
    return parseZigInteger(text, 0, Number.MAX_SAFE_INTEGER);
}
function parseI64(text) {
    return parseZigInteger(text, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
}
class ReplyBuilder {
    constructor() {
        this.parts = [];
    }
    add(text) {
        this.parts.push(text);
        return this;
    }
    addAll(texts) {
        for (const text of texts)
            this.parts.push(text);
        return this;
    }
    text() {
        let out = '';
        for (const part of this.parts) {
            if (out.length > 0 && !out.endsWith('\n'))
                out += '\n';
            out += part;
        }
        return this.parts.length === 0 ? undefined : out;
    }
}
exports.ReplyBuilder = ReplyBuilder;
const scratchBySession = new WeakMap();
function commandState(session) {
    let state = scratchBySession.get(session);
    if (!state) {
        state = {
            funMode: false,
            funModeHp: 0,
            funModeAvatarIds: [],
        };
        scratchBySession.set(session, state);
    }
    return state;
}
function isFunMode(session) {
    return commandState(session).funMode;
}
function getFunModeHp(session) {
    return commandState(session).funModeHp;
}
function getFunModeAvatarIds(session) {
    return commandState(session).funModeAvatarIds;
}
exports.DEFAULT_STANDARD_BANNER = [1003, 1004, 1101, 1104, 1209, 1211];
exports.DEFAULT_RATE_UP = [1503];
exports.DEFAULT_RATE_UP_FOUR_STARS = [1210, 1108, 1207];
let standardBannerPool = [...exports.DEFAULT_STANDARD_BANNER];
let rateUpPool = [...exports.DEFAULT_RATE_UP];
let rateUpFourStarPool = [...exports.DEFAULT_RATE_UP_FOUR_STARS];
function getStandardBanner() {
    return standardBannerPool;
}
function getRateUp() {
    return rateUpPool;
}
function getRateUpFourStars() {
    return rateUpFourStarPool;
}
function testCommand() {
    return 'Test Command for Chat\n';
}
function isValidAvatarId(id) {
    return id >= 1000 && id <= 9999;
}
const INVALID_AVATAR_ID = 'Error: Invalid avatar ID. Please provide a valid unsigned 32-bit integer.';
function setGachaCommand(args) {
    const cursor = fieldCursor(splitFields(args));
    const subCommand = cursor.next() ?? '';
    if (subCommand === 'standard')
        return setStandardBannerCommand(cursor);
    if (subCommand === 'rateup') {
        const number = cursor.next();
        if (number === null)
            return 'Error: Missing number for rateup. Usage: /set rateup <number>';
        if (number === '5')
            return setRateUpFiveStarCommand(cursor);
        if (number === '4')
            return setRateUpFourStarCommand(cursor);
        return 'Error: Invalid rateup number. Please use 4 (four stars) or 5 (5 stars).';
    }
    return 'Error: Unknown sub-command. Available: standard, rateup 5, rateup 4';
}
function setStandardBannerCommand(cursor) {
    const ids = [];
    while (ids.length < 6) {
        const text = cursor.next();
        if (text === null)
            break;
        const id = parseU32(text);
        if (id === undefined)
            return INVALID_AVATAR_ID;
        if (!isValidAvatarId(id))
            return 'Error: Invalid Avatar ID format.';
        ids.push(id);
    }
    if (cursor.next() !== null || ids.length !== 6) {
        return 'Error: You must provide exactly 6 avatar IDs.';
    }
    standardBannerPool = [...ids];
    return `Set standard banner ID to: ${ids.join(', ')}`;
}
function setRateUpFiveStarCommand(cursor) {
    const text = cursor.next();
    if (text === null)
        return 'Error: You must provide a rate-up avatar ID.';
    const id = parseU32(text);
    if (id === undefined)
        return INVALID_AVATAR_ID;
    if (!isValidAvatarId(id))
        return 'Error: Invalid Avatar ID format.';
    if (cursor.next() !== null)
        return 'Error: Only one rate-up avatar ID is allowed.';
    rateUpPool = [id];
    return `Set rate up ID to: ${id}`;
}
function setRateUpFourStarCommand(cursor) {
    const ids = [];
    while (ids.length < 3) {
        const text = cursor.next();
        if (text === null)
            break;
        const id = parseU32(text);
        if (id === undefined)
            return INVALID_AVATAR_ID;
        if (!isValidAvatarId(id))
            return 'Error: Invalid Avatar ID format.';
        ids.push(id);
    }
    if (cursor.next() !== null || ids.length !== 3) {
        return 'Error: You must provide exactly 3 avatar IDs.';
    }
    rateUpFourStarPool = [...ids];
    return `Set 4 star rate-up ID to: ${ids.join(', ')}`;
}
function funModeAvatarIds(session) {
    const ids = [];
    let pickedMc = false;
    let pickedM7th = false;
    for (const id of session.data.getDataJson().avatarIds()) {
        if ((0, avatar_mgr_1.isTrailblazer)(id)) {
            if (pickedMc)
                continue;
            pickedMc = true;
            ids.push(session.data.getIdMain());
            continue;
        }
        if ((0, avatar_mgr_1.isMarch7th)(id)) {
            if (pickedM7th)
                continue;
            pickedM7th = true;
            ids.push(session.data.getIdM7());
            continue;
        }
        ids.push(id);
    }
    return ids;
}
const FUN_MODE_MAX_HP = 2147483647;
const FUN_MODE_HP_HINT = 'Remember to set it back to 0 to use actual HP value\n';
function funModeCommand(session, input) {
    const tokens = tokenizeSpaces(input);
    const subCommand = tokens[0];
    if (subCommand === undefined)
        return 'Usage: /funmode <on|off|hp>\n';
    const state = commandState(session);
    if (subCommand === 'on') {
        state.funMode = true;
        state.funModeAvatarIds = funModeAvatarIds(session);
        return 'Fun mode ON\n';
    }
    if (subCommand === 'off') {
        state.funMode = false;
        return 'Fun mode OFF\n';
    }
    if (subCommand !== 'hp')
        return 'Unknown funmode subcommand\n';
    const value = tokens[1];
    if (value === undefined)
        return 'Usage: /funmode hp <max|number>\n';
    if (value === 'max') {
        state.funModeHp = FUN_MODE_MAX_HP;
        return new ReplyBuilder()
            .add('Set HP = MAX (2,147,483,647)\n')
            .add(FUN_MODE_HP_HINT)
            .text();
    }
    const parsed = parseI64(value);
    if (parsed === undefined) {
        return 'Error: Invalid HP value. Please provide a number.\n';
    }
    if (parsed < 0 || parsed > FUN_MODE_MAX_HP) {
        return 'Error: HP out of range (0 - 2147483647)\n';
    }
    state.funModeHp = parsed;
    return new ReplyBuilder().add(`Set HP = ${parsed}\n`).add(FUN_MODE_HP_HINT).text();
}
