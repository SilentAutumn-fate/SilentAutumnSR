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
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_RATE_UP_FOUR_STARS = exports.DEFAULT_RATE_UP = exports.DEFAULT_STANDARD_BANNER = exports.ReplyBuilder = void 0;
exports.parseU32 = parseU32;
exports.parseU8 = parseU8;
exports.parseIndex = parseIndex;
exports.parseI64 = parseI64;
exports.commandState = commandState;
exports.isCustomMode = isCustomMode;
exports.isFirstChallengeNode = isFirstChallengeNode;
exports.getChallengeNode = getChallengeNode;
exports.getCustomChallengeId = getCustomChallengeId;
exports.getCustomBuffId = getCustomBuffId;
exports.setCustomMode = setCustomMode;
exports.isFunMode = isFunMode;
exports.getFunModeHp = getFunModeHp;
exports.getFunModeAvatarIds = getFunModeAvatarIds;
exports.getStandardBanner = getStandardBanner;
exports.getRateUp = getRateUp;
exports.getRateUpFourStars = getRateUpFourStars;
exports.testCommand = testCommand;
exports.challengeNodeCommand = challengeNodeCommand;
exports.setGachaCommand = setGachaCommand;
exports.buffIdCommand = buffIdCommand;
exports.funModeCommand = funModeCommand;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const avatar_mgr_1 = require("../../manager/avatar_mgr");
const config_mgr_1 = require("../../manager/config_mgr");
function splitFields(input) {
    return input.split(' ');
}
function tokenizeSpaces(input) {
    return input.split(' ').filter((token) => token.length > 0);
}
function trimSpaces(input) {
    return input.replace(/^ +/, '').replace(/ +$/, '');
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
            challengeNode: 0,
            customMode: false,
            customChallengeId: 0,
            customBuffId: 0,
            funMode: false,
            funModeHp: 0,
            funModeAvatarIds: [],
        };
        scratchBySession.set(session, state);
    }
    return state;
}
function isCustomMode(session) {
    return commandState(session).customMode;
}
function isFirstChallengeNode(session) {
    return commandState(session).challengeNode === 0;
}
function getChallengeNode(session) {
    return commandState(session).challengeNode;
}
function getCustomChallengeId(session) {
    return commandState(session).customChallengeId;
}
function getCustomBuffId(session) {
    return commandState(session).customBuffId;
}
function setCustomMode(session, on) {
    commandState(session).customMode = on;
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
function challengeNodeCommand(session) {
    const state = commandState(session);
    if (state.challengeNode === 0) {
        state.challengeNode = 1;
        return 'Change Challenge Node 2\n';
    }
    state.challengeNode = 0;
    return 'Change Challenge Node 1\n';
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
function challengeModeName(groupId) {
    switch (Math.trunc(groupId / 1000)) {
        case 1:
            return 'MoC';
        case 2:
            return 'PF';
        case 3:
            return 'AS';
        default:
            return 'Unknown';
    }
}
function challengeRows(session) {
    return [...session.config.challengeConfig.values()];
}
function findChallenge(session, groupId, floor) {
    return challengeRows(session).find((row) => row.GroupID === groupId && row.Floor === floor);
}
function buffIdCommand(session, input) {
    if (trimSpaces(input).toLowerCase() === 'info')
        return buffInfoCommand(session);
    const tokens = tokenizeSpaces(input);
    if (tokens.length === 0)
        return 'Error: Missing command arguments.';
    const state = commandState(session);
    if (tokens[0].toLowerCase() === 'off') {
        state.customMode = false;
        return 'Custom mode OFF.';
    }
    if (tokens.length < 6)
        return 'Error: Usage: /id <group_id> floor <n> node <1|2>';
    const groupId = parseU32(tokens[0]);
    if (groupId === undefined)
        return 'Error: Invalid group ID.';
    if (tokens[1].toLowerCase() !== 'floor')
        return "Error: Expected 'floor' keyword.";
    const floor = parseU32(tokens[2]);
    if (floor === undefined)
        return 'Error: Invalid floor number.';
    if (tokens[3].toLowerCase() !== 'node')
        return "Error: Expected 'node' keyword.";
    const node = parseU8(tokens[4]);
    if (node === undefined)
        return 'Error: Invalid node number.';
    if (node !== 1 && node !== 2)
        return 'Error: Node must be 1 or 2.';
    state.challengeNode = node - 1;
    const reply = new ReplyBuilder().add(`Challenge mode: ${challengeModeName(groupId)}`);
    const challenge = findChallenge(session, groupId, floor);
    if (!challenge)
        return reply.add('Error: Could not find matching challenge ID.').text();
    if (tokens.length > 5) {
        const keyword = tokens[5].toLowerCase();
        if (keyword === 'buff') {
            if (tokens.length < 7) {
                return reply.add('Error: Missing buff sub-command (info/set <index>).').text();
            }
            const sub = tokens[6].toLowerCase();
            if (sub === 'info')
                return reply.addAll(buffInfoLines(groupId, node)).text();
            if (sub === 'set')
                return reply.add("Error: Missing buff index for 'set' command.").text();
            const buffIndex = parseIndex(tokens[6]);
            if (buffIndex === undefined)
                return reply.add('Error: Invalid buff index.').text();
            if (tokens.length < 8 || tokens[7].toLowerCase() !== 'set') {
                return reply.add("Error: Expected 'set' after buff index.").text();
            }
            return reply.add(selectBuff(session, groupId, node, buffIndex, challenge.ID)).text();
        }
        if (keyword === 'set') {
            if (Math.trunc(groupId / 1000) !== 1) {
                return reply
                    .add("Error: Unexpected 'set' command. Did you mean 'buff <index> set' ?")
                    .text();
            }
            return reply.add(selectMoCChallenge(session, challenge.ID)).text();
        }
    }
    const nodeList = node === 1 ? challenge.EventIDList1 : challenge.EventIDList2;
    const eventId = nodeList && nodeList.length > 0 ? nodeList[0] : null;
    if (eventId === null)
        return reply.add('Error: Could not find matching EventID.').text();
    if (Math.trunc(groupId / 1000) === 1) {
        return reply.add(selectMoCChallenge(session, challenge.ID)).text();
    }
    const stage = session.config.getStage(eventId);
    if (!stage)
        return reply.add('Error: Stage not found for given EventID.').text();
    return reply.addAll(stageInfoLines(groupId, floor, node, stage)).text();
}
function selectMoCChallenge(session, challengeId) {
    const state = commandState(session);
    state.customChallengeId = challengeId;
    state.customBuffId = 0;
    state.customMode = true;
    return `Selected MoC Challenge ID: ${challengeId}`;
}
function selectBuff(session, groupId, node, buffIndex, challengeId) {
    const list = buffsForNode(groupId, node);
    if (list === undefined)
        return 'Error: Buff group ID not found.';
    if (buffIndex === 0 || buffIndex > list.length)
        return 'Error: Buff index out of range.';
    const buff = list[buffIndex - 1];
    const state = commandState(session);
    state.customChallengeId = challengeId;
    state.customBuffId = buff.id;
    state.customMode = true;
    return `Selected Challenge ID: ${challengeId}, Buff ID: ${buff.id} - ${buff.name}`;
}
function buffInfoLines(groupId, node) {
    const list = buffsForNode(groupId, node);
    if (list === undefined)
        return ['Error: Buff group ID not found.'];
    return list.map((buff) => `id: ${buff.id} - ${buff.name}`);
}
function buffsForNode(groupId, node) {
    const row = buffInfoRows().find((entry) => entry.GroupID === groupId);
    if (row)
        return (node === 1 ? row.BuffList1 : row.BuffList2) ?? [];
}
function buffInfoCommand(session) {
    let maxMoc = 0;
    let maxPf = 0;
    let maxAs = 0;
    for (const row of challengeRows(session)) {
        const id = row.GroupID;
        if (id >= 1000 && id < 2000) {
            if (id > maxMoc)
                maxMoc = id;
        }
        else if (id >= 2000 && id < 3000) {
            if (id > maxPf)
                maxPf = id;
        }
        else if (id >= 3000 && id < 4000) {
            if (id > maxAs)
                maxAs = id;
        }
    }
    return `Current Challenge IDs: MoC: ${maxMoc}, PF: ${maxPf}, AS: ${maxAs}`;
}
function stageInfoLines(groupId, floor, node, stage) {
    const lines = [`GroupID: ${groupId}, Floor: ${floor}, Node: ${node}, StageID: ${stage.StageID}`];
    const waves = (stage.MonsterList ?? []);
    waves.forEach((wave, index) => {
        let line = `wave ${index + 1}:`;
        for (const monsterId of wave)
            line += ` ${monsterId},`;
        lines.push(line);
    });
    return lines;
}
let buffInfoCache = null;
function buffInfoRows() {
    if (buffInfoCache)
        return buffInfoCache;
    buffInfoCache = [];
    try {
        const file = path.join((0, config_mgr_1.resourcesDir)(), 'BuffInfoConfig.json');
        const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
        if (Array.isArray(json?.text_map_config))
            buffInfoCache = json.text_map_config;
    }
    catch (err) {
        console.warn(`[command] could not read BuffInfoConfig.json: ${err?.message ?? err}`);
    }
    return buffInfoCache;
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
//# sourceMappingURL=value.js.map