"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HELP_LINES = void 0;
exports.helpCommand = helpCommand;
exports.HELP_LINES = [
    '/season 查看赛季；/season moc list 查看期数；/season moc 1039 切换。\n',
    '模式：moc 混沌、pf 虚构、as 末日、peak 仲裁、journey 奇旅。\n',
    '/node 1、2、3 单练星启对应路线；普通挑战 1 上半、2 下半、3 完整。/node 0 恢复完整挑战。\n',
    '/season leave 退出挑战；/season reset 恢复真实时间和自动赛季。\n',
    '/sync 重新读取角色；/refill 补充秘技点；/tp 传送；/unstuck 脱离卡死。\n',
    '/set 设置卡池；/funmode 自定义娱乐队伍。\n',
];
function helpCommand() {
    return exports.HELP_LINES.join('');
}
