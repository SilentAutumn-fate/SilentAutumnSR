"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.starrail = void 0;
exports.lookupType = lookupType;
const profile_1 = require("./profile");
exports.starrail = (0, profile_1.protocolNamespace)();
function lookupType(name) {
    return exports.starrail[name];
}
//# sourceMappingURL=starrail.js.map