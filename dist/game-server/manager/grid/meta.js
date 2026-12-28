"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settle = settle;
exports.favorite = favorite;
exports.cycleData = cycleData;
exports.weekly = weekly;
exports.offerings = offerings;
exports.talent = talent;
exports.textOK = textOK;
exports.formation = formation;
exports.deleteFormation = deleteFormation;
exports.applyFormation = applyFormation;
const model_1 = require("./model");
const run_1 = require("./run");
const wire_1 = require("./wire");
function trim(d, v) {
    v.archives = v.archives.filter((x, i) => i < d.rules.History_MaxNum || x.IECKKCHJMLP);
}
function settle(d, v, reason) {
    const r = (0, model_1.active)(v), gain = (0, run_1.award)(d, r);
    const result = (0, wire_1.settleInfo)(d, r, reason);
    const previous = v.seasonExp;
    v.seasonExp = Math.min(d.profile.active.cap * d.profile.active.period, previous + gain.exp);
    v.cycle.score = Math.min(0xffffffff, v.cycle.score + gain.score);
    v.archives.unshift({
        OBNEAIPKGKL: Math.floor(Date.now() / 1000), BAAGDILLLME: r.id,
        LJNGPCKPJLF: v.season, GEGMHOMNBDG: v.period, IECKKCHJMLP: false, BFLLJJBHLDF: result,
    });
    trim(d, v);
    delete v.run;
    return { BFLLJJBHLDF: result, GEBGGMAGDJB: r.division, NMCKJPEMACM: v.seasonExp - previous,
        KEJGCDOGEDD: v.seasonExp, EDHKHJAPMKA: v.cycle.score };
}
function favorite(d, v, req) {
    const item = v.archives.find(row => row.BAAGDILLLME === req.BAAGDILLLME);
    (0, model_1.check)(item);
    if (req.IECKKCHJMLP && !item.IECKKCHJMLP)
        (0, model_1.check)(v.archives.filter(x => x.IECKKCHJMLP).length < d.rules.History_Collection_MaxNum, 6933);
    item.IECKKCHJMLP = !!req.IECKKCHJMLP;
    trim(d, v);
    return { BAAGDILLLME: item.BAAGDILLLME, IECKKCHJMLP: item.IECKKCHJMLP };
}
function cycleData(v, grid) {
    const c = v.cycle;
    const range = { IFEPJHGNCOI: c.begin, endTime: c.end, OPLNKCOLCKJ: c.claimed };
    return grid ? { MGBNEAHCDMA: { ...range, EDHKHJAPMKA: c.score } } : { NFEDANFBIBE: { ...range, PMJGAJGIFOA: c.score } };
}
function weekly(d, v, ids, grid, destroy = false) {
    (0, model_1.check)(ids.length <= d.weekly.length && new Set(ids).size === ids.length);
    if (!ids.length && !destroy)
        ids = d.weekly.filter(row => row.score <= v.cycle.score && !v.cycle.claimed.includes(row.id)).map(x => x.id);
    if (!destroy)
        (0, model_1.check)(ids.length, 6945);
    const items = new Map();
    for (const id of ids) {
        const row = d.weekly.find(x => x.id === id);
        (0, model_1.check)(row);
        (0, model_1.check)(!v.cycle.claimed.includes(id), 6944);
        (0, model_1.check)(v.cycle.score >= row.score, 6945);
        v.cycle.claimed.push(id);
        items.set(row.itemId, (items.get(row.itemId) || 0) + row.num);
    }
    return { ...cycleData(v, grid), ...(destroy ? {} : {
            NGKOFMBBGNL: ids, reward: { itemList: Array.from(items, ([itemId, num]) => ({ itemId, num })) }
        }) };
}
function offerings(d, v, ids) {
    const active = d.profile.active.offering;
    const list = ids.length ? [...new Set(ids)] : [11, active];
    return { offeringInfoList: list.filter(id => id === 11 || id === active).map(offeringId => {
            const totalExp = offeringId === 11 ? 136000 : v.seasonExp;
            return { offeringId, offeringLevel: Math.floor(totalExp / 800), levelExp: totalExp % 800, totalExp, offeringState: 2 };
        }) };
}
function talent(d, v, tree, id) {
    (0, model_1.check)(!v.run, 6933);
    if (id === undefined) {
        v[tree] = [];
        return {};
    }
    const row = d[tree].find(x => x.id === id);
    (0, model_1.check)(row, 6900);
    (0, model_1.check)(!v[tree].includes(id), 6939);
    (0, model_1.check)(!row.pre.length || row.pre.some(key => v[tree].includes(key)), 6941);
    v[tree].push(id);
    return { CKHCLKOALKE: id };
}
function textOK(name) {
    (0, model_1.check)(typeof name === 'string' && name.length <= 64 && !/[\x00-\x1f\x7f]/.test(name), 6962);
}
function formation(d, v, req) {
    const { diceSlotId, name } = req;
    (0, model_1.check)(diceSlotId >= 1 && diceSlotId <= d.rules.GameFormation_Slot_Num);
    textOK(name || '');
    (0, model_1.check)((req.JLFIAFKGCOJ?.length || 0) <= 16384 && (req.MILBDIPBJGP?.length || 0) <= 8192 &&
        (req.KFPMJKCOJAJ?.length || 0) <= 8192, 6962);
    const row = { diceSlotId, name: name || '', JLFIAFKGCOJ: Buffer.from(req.JLFIAFKGCOJ || []),
        MILBDIPBJGP: req.MILBDIPBJGP || '', KFPMJKCOJAJ: req.KFPMJKCOJAJ || '' };
    v.formations = v.formations.filter(x => x.diceSlotId !== diceSlotId);
    if (!req.KLLEKHPJGLE)
        v.formations.push(row);
    return { EFBDADNLCGL: row };
}
function deleteFormation(d, v, req) {
    const slot = Number(req.diceSlotId || 0);
    (0, model_1.check)(slot >= 1 && slot <= d.rules.GameFormation_Slot_Num);
    v.formations = v.formations.filter(x => x.diceSlotId !== slot);
    if (v.appliedFormation?.type === 1 && v.appliedFormation.id === slot)
        delete v.appliedFormation;
    return { retcode_7: d.rules.GameFormation_Slot_Num, JBDFEHDFKNO: slot };
}
function applyFormation(d, v, req) {
    const type = Number(req.relicSlot || 0), id = Number(req.IMJBFLJPMJB || 0);
    (0, model_1.check)(type === 0 || type === 1 || type === 2);
    if (type === 0) {
        delete v.appliedFormation;
    }
    else {
        if (type === 1)
            (0, model_1.check)(id >= 1 && id <= d.rules.GameFormation_Slot_Num);
        v.appliedFormation = { type, id };
    }
    return { retcode_11: d.rules.GameFormation_Slot_Num };
}
