"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HELP_LINES = void 0;
exports.chatWelcome = chatWelcome;
exports.languageReply = languageReply;
exports.helpCommand = helpCommand;
exports.HELP_LINES = [
    '/season 查看赛季；/season moc list 查看期数；/season moc 1039 切换。\n',
    '模式：moc 混沌、pf 虚构、as 末日、peak 仲裁、journey 奇旅。\n',
    '/node 1、2、3 单练星启对应路线；普通挑战 1 上半、2 下半、3 完整。/node 0 恢复完整挑战。\n',
    '/season leave 退出挑战；/season reset 恢复真实时间和自动赛季。\n',
    '/sync 重新读取角色；/refill 补充秘技点；/tp 传送；/unstuck 脱离卡死。\n',
    '/set 设置卡池；/funmode 自定义娱乐队伍。\n',
];
const languages = new WeakMap();
const prompt = '使用指令前，请先选择语言。回复 1 选择中文。\nBefore using commands, choose a language. Reply 2 for English.';
const intro = {
    zh: '已选择中文。发送 /help 查看指令，/season 查看赛季。发送 /lang 可切换语言。',
    en: 'English selected. Send /help for commands or /season for seasons. Send /lang to change language.',
};
function chatWelcome(session) {
    return intro[languages.get(session)] ?? prompt;
}
function languageReply(session, input) {
    const text = input.trim().toLowerCase();
    const explicit = /^\/lang(?:\s|$)/.test(text);
    if (!explicit && languages.has(session))
        return null;
    const choice = text.replace(/^\/lang\s*/, '');
    if (['1', '中文', 'zh'].includes(choice))
        languages.set(session, 'zh');
    else if (['2', '英文', 'english', 'en'].includes(choice))
        languages.set(session, 'en');
    else {
        if (text === '/lang')
            languages.delete(session);
        return prompt;
    }
    return chatWelcome(session);
}
function helpCommand(session) {
    if (languages.get(session) !== 'en')
        return exports.HELP_LINES.join('') + '/lang 切换语言。';
    return [
        '/season: current seasons. /season moc list: list IDs. /season moc 1039: switch.',
        'moc: Memory of Chaos; pf: Pure Fiction; as: Apocalyptic Shadow; peak: Anomaly Arbitration; journey: Journey.',
        '/node 1, 2 or 3: practice a route. Standard mode: first half, second half or full run. /node 0: full run.',
        '/season leave: exit challenge. /season reset: restore automatic seasons.',
        '/sync: reload characters. /refill: restore Technique Points. /tp: teleport. /unstuck: recover.',
        '/set: Warp banner. /funmode: custom team. /lang: change language.',
    ].join('\n');
}
//# sourceMappingURL=help.js.map