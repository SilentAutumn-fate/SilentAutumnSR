"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HELP_LINES = void 0;
exports.helpCommand = helpCommand;
exports.HELP_LINES = [
    '/tp to teleport, /sync to sync data from config\n',
    '/refill to refill technique point after battle\n',
    '/set to set gacha banner\n',
    '/node to chage node in PF, AS, MoC\n',
    '/id to turn ON custom mode for challenge mode. /id info to check current challenge id. /id off to turn OFF\n',
    '/funmode to Sillyism\n',
    'You can enter MoC, PF, AS via F4 menu\n',
    "(If your Castorice technique enabled, you must enter battle by using Castorice's technique)\n",
];
function helpCommand() {
    return exports.HELP_LINES.join('');
}
//# sourceMappingURL=help.js.map