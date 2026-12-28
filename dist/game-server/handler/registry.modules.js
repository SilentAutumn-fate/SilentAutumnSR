"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.moduleHandlers = void 0;
const activity_1 = require("./activity");
const auth_1 = require("./auth");
const avatar_1 = require("./avatar");
const battle_1 = require("./battle");
const challenge_1 = require("./challenge");
const chat_1 = require("./chat");
const gacha_1 = require("./gacha");
const grid_fight_1 = require("./grid-fight");
const guide_1 = require("./guide");
const inventory_1 = require("./inventory");
const lineup_1 = require("./lineup");
const mail_1 = require("./mail");
const misc_1 = require("./misc");
const mission_1 = require("./mission");
const profile_1 = require("./profile");
const scene_1 = require("./scene");
exports.moduleHandlers = [
    ...activity_1.handlers,
    ...auth_1.handlers,
    ...avatar_1.handlers,
    ...battle_1.handlers,
    ...challenge_1.handlers,
    ...chat_1.handlers,
    ...gacha_1.handlers,
    ...grid_fight_1.handlers,
    ...guide_1.handlers,
    ...inventory_1.handlers,
    ...lineup_1.handlers,
    ...mail_1.handlers,
    ...misc_1.handlers,
    ...mission_1.handlers,
    ...profile_1.handlers,
    ...scene_1.handlers,
];
