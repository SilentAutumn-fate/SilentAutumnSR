"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMMAND_NAMES = exports.INVALID_COMMAND_REPLY = exports.MISSING_PREFIX_REPLY = void 0;
exports.handleCommand = handleCommand;
const challenge_1 = require("../../handler/challenge");
const seasons_1 = require("../../manager/seasons");
const help_1 = require("./help");
const refill_1 = require("./refill");
const sync_1 = require("./sync");
const tp_1 = require("./tp");
const unstuck_1 = require("./unstuck");
const value_1 = require("./value");
exports.MISSING_PREFIX_REPLY = "Commands must start with a '/'";
exports.INVALID_COMMAND_REPLY = 'Invalid command';
const commandList = [
    { name: 'season', run: challenge_1.runSeasonCommand },
    { name: '赛季', run: challenge_1.runSeasonCommand },
    { name: 'help', run: (session) => (0, help_1.helpCommand)(session) },
    { name: 'test', run: () => (0, value_1.testCommand)() },
    { name: 'node', run: seasons_1.nodeCommand },
    { name: 'half', run: seasons_1.nodeCommand },
    { name: '上半', run: (session) => (0, seasons_1.nodeCommand)(session, '1') },
    { name: '下半', run: (session) => (0, seasons_1.nodeCommand)(session, '2') },
    { name: '双半', run: (session) => (0, seasons_1.nodeCommand)(session, '0') },
    { name: 'set', run: (_session, args) => (0, value_1.setGachaCommand)(args) },
    { name: 'tp', run: (session, args) => (0, tp_1.tpCommand)(session, args) },
    { name: 'unstuck', run: (session) => (0, unstuck_1.unstuckCommand)(session) },
    { name: 'sync', run: (session) => (0, sync_1.syncCommand)(session) },
    { name: 'refill', run: (session) => (0, refill_1.refillCommand)(session) },
    { name: 'id', run: () => '请用 /season 选择赛季，在游戏内选择关卡与增益。' },
    { name: 'funmode', run: (session, args) => (0, value_1.funModeCommand)(session, args) },
];
const commands = new Map(commandList.map((command) => [command.name, command]));
exports.COMMAND_NAMES = commandList.map((command) => command.name);
function startsCommand(text) {
    if (text[0] === '/')
        return true;
    return text[0] === '!' && /^[A-Za-z]$/.test(text[1] ?? '');
}
function splitCommandInput(input) {
    let index = 0;
    while (index < input.length && input[index] === ' ')
        index++;
    if (index >= input.length)
        return { command: null, args: '' };
    const start = index;
    while (index < input.length && input[index] !== ' ')
        index++;
    const command = input.slice(start, index);
    while (index < input.length && input[index] === ' ')
        index++;
    return { command, args: input.slice(index) };
}
function logReply(text) {
    console.log(`[command] ${text}`);
    return text;
}
async function handleCommand(session, text) {
    const message = typeof text === 'string' ? text : '';
    if (!startsCommand(message)) {
        console.log(`Message Text 2: ${message}`);
        if (message.includes('/')) {
            return { handled: true, reply: logReply(exports.MISSING_PREFIX_REPLY) };
        }
        return { handled: false };
    }
    const { command, args } = splitCommandInput(message.slice(1));
    if (command === null)
        return { handled: true, reply: logReply(exports.INVALID_COMMAND_REPLY) };
    if ((session.battle || session.challengeId || session.challengePeakId || session.challengeTierceId) &&
        ['tp', 'unstuck', 'sync', 'funmode', 'refill'].includes(command)) {
        return { handled: true, reply: '请先退出当前战斗或挑战。' };
    }
    const definition = commands.get(command);
    if (!definition)
        return { handled: true, reply: logReply(exports.INVALID_COMMAND_REPLY) };
    let reply;
    try {
        reply = await definition.run(session, args);
    }
    catch (err) {
        console.error(`[command] /${command} failed: ${err?.stack ?? err}`);
        return { handled: true };
    }
    if (reply === undefined)
        return { handled: true };
    return { handled: true, reply: logReply(reply) };
}
//# sourceMappingURL=index.js.map