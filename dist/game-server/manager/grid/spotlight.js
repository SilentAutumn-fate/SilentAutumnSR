"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offerLead = offerLead;
exports.replaceLead = replaceLead;
exports.assign = assign;
exports.track = track;
const model_1 = require("./model");
const board_1 = require("./board");
function options(d, r, omit, count) {
    const field = (0, board_1.deployed)(d, r);
    const preferred = new Set();
    for (const u of field) {
        const rec = d.recommendations.find(x => x.role === u.id && x.preset === (u.pos <= d.rules.Front_AvatarMaxNum ? 1 : 2));
        if (rec)
            for (const id of [...rec.first, ...rec.second])
                preferred.add(id);
    }
    const pool = Object.values(d.spotlights)
        .filter(x => (!r.overclock || x.oc) && !omit.includes(x.id) && !r.leads.some(l => l.id === x.id))
        .map(x => x.id);
    const choice = (0, model_1.sample)(r, pool.filter(id => preferred.has(id)), 1);
    choice.push(...(0, model_1.sample)(r, pool.filter(id => !choice.includes(id)), count - choice.length));
    (0, model_1.check)(choice.length === count, 6911);
    return choice;
}
function offerLead(d, r, replace) {
    const n = (0, model_1.node)(d, r);
    if (!replace && (n.kind !== 4 || n.chapter > 2))
        return;
    (0, model_1.check)(!r.queue.some(q => q.type === 'spotlight'), 6933);
    r.queue.push({ type: 'spotlight', seq: r.nextAction++, ids: options(d, r, [], 3), free: 1, replace });
}
function replaceLead(d, r, selection) {
    (0, model_1.check)(!r.queue.length, 6933);
    const lead = r.leads.find(x => x.uniqueId === selection || x.id === selection);
    (0, model_1.check)(lead);
    (0, model_1.check)(r.replaces > 0, 6957);
    r.replaces--;
    offerLead(d, r, lead.uniqueId);
}
function assign(d, r, q, req) {
    const field = (0, board_1.deployed)(d, r);
    const replaced = r.leads.find(x => x.uniqueId === q.replace);
    if (req.PBEJCFAJLGE) {
        const idx = q.ids.indexOf(req.PBEJCFAJLGE.IHHNLLAJAGB);
        (0, model_1.check)(idx >= 0);
        if (q.free)
            q.free--;
        else {
            (0, model_1.check)(r.coins >= d.rules.LotteryRefreshGold, 6905);
            r.coins -= d.rules.LotteryRefreshGold;
        }
        q.ids[idx] = options(d, r, q.ids, 1)[0];
        q.seq = r.nextAction++;
        return;
    }
    const pick = req.DKDFDGJGIHM;
    const id = pick?.IHHNLLAJAGB;
    (0, model_1.check)(q.ids.includes(id));
    const legal = field.filter(u => !r.leads.some(l => l !== replaced && l.unitId === u.uniqueId));
    const unit = legal.find(u => u.id === pick.roleId || u.uniqueId === pick.roleId);
    (0, model_1.check)(unit, 6901);
    if (replaced)
        r.leads.splice(r.leads.indexOf(replaced), 1);
    r.leads.push({ id, uniqueId: r.nextLead++, roleId: unit.id, unitId: unit.uniqueId });
    r.queue.shift();
}
function track(d, r, req) {
    const entries = req.ACCFJKBOJIJ || [];
    (0, model_1.check)(entries.length && entries.length <= d.rules.MaxTraitTrackNum * 2);
    for (const e of entries) {
        const item = e.LDLDLHBCFCF;
        (0, model_1.check)(item && d.roles[item.roleId], 6901);
        r.spotlightTracks = r.spotlightTracks.filter(x => x.roleId !== item.roleId);
        if (e.BJDOINAHDLN)
            continue;
        const selected = item.DKEIDONNDCJ || [];
        (0, model_1.check)(selected.length <= 2 && selected.every(x => x.JHGCJKCHNCO?.length <= d.rules.MaxTraitTrackNum * 2 &&
            x.JHGCJKCHNCO.every((id) => d.spotlights[id])));
        r.spotlightTracks.push({ roleId: item.roleId, NALMBOOCCIN: item.NALMBOOCCIN,
            DKEIDONNDCJ: selected.map(x => ({ source: x.source, JHGCJKCHNCO: [...x.JHGCJKCHNCO] })) });
    }
    (0, model_1.check)(r.spotlightTracks.length <= d.rules.MaxTraitTrackNum, 6952);
}
