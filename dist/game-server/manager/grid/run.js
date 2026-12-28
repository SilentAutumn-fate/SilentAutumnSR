"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.difficulty = difficulty;
exports.start = start;
exports.chooseBranch = chooseBranch;
exports.enterCamp = enterCamp;
exports.handleAction = handleAction;
exports.advance = advance;
exports.expState = expState;
exports.finishNode = finishNode;
exports.award = award;
const model_1 = require("./model");
const board_1 = require("./board");
const spotlight_1 = require("./spotlight");
function encounters(d, r) {
    const tier = (id) => d.monsters[id]?.tier || 0;
    const viable = d.camps.filter(c => c.enabled && c.monsters.some(id => tier(id) === 5) &&
        c.monsters.some(id => tier(id) === 6) && c.monsters.filter(id => tier(id) >= 1 && tier(id) <= 3).length >= 3);
    const codes = [...new Set(viable.map(c => c.code))];
    const camps = (0, model_1.sample)(r, codes, 3).map(code => (0, model_1.sample)(r, viable.filter(c => c.code === code), 1)[0]);
    (0, model_1.check)(camps.length === 3, 6900);
    return d.routes[r.route].map(n => {
        const camp = camps[n.chapter - 1];
        const options = n.kind === 5 ? [] : n.kind === 3 ?
            (0, model_1.sample)(r, d.branches.filter(x => Math.floor(x.id / 100) === n.params[0]), 2).sort((a, b) => a.quality - b.quality)
            : [{ id: 0, quality: 1 }];
        (0, model_1.check)(options.length === (n.kind === 5 ? 0 : n.kind === 3 ? 2 : 1), 6900);
        const pool = camp.monsters.filter(id => n.kind === 4 ? tier(id) === 5 : n.kind === 3 ? tier(id) === 6 : tier(id) >= 1 && tier(id) <= 3);
        return { camp: camp.id, branch: 1, options: options.map(({ id, quality }) => {
                const chosen = (0, model_1.sample)(r, pool, [0, 2, 3, 2, 1][n.kind]);
                (0, model_1.check)(chosen.length, 6911);
                const hp = Math.max(chosen.length, Math.round(d.strength[n.stage].hp * d.divisions[r.division].hp));
                return { id, quality, monsters: chosen.map((monsterId, i) => ({
                        monsterId, roleStar: n.kind, maxHp: Math.floor(hp / chosen.length) + Number(i < hp % chosen.length),
                    })) };
            }) };
    });
}
function difficulty(d, r) {
    const stage = d.divisions[r.division], plan = r.plan[r.index];
    const quality = plan.options[plan.branch - 1].quality;
    const spotlight = r.leads.reduce((n, l) => n + (d.spotlights[l.id]?.diff || 0), 0);
    return stage.difficulty + spotlight + (d.adds.find(x => x.rule === stage.add && x.quality === quality)?.add || 0);
}
function material(d, r) {
    const pool = d.pools[d.rules.InitRandomBonusPoolList[1]];
    return pool.items[(0, model_1.weighted)(r, pool.weights)];
}
function offerNode(d, r) {
    const n = (0, model_1.node)(d, r);
    (0, spotlight_1.offerLead)(d, r);
    if (!n.augment)
        return;
    const pool = Object.values(d.augmentDetails).filter(x => !r.augments.includes(x.id) && (!r.overclock || x.oc) && (!x.chapters.length || x.chapters.includes(n.chapter)));
    const quality = (0, model_1.sample)(r, [...new Set(pool.map(x => x.quality))], 1)[0];
    const candidates = pool.filter(x => x.quality === quality);
    const categories = (0, model_1.sample)(r, [...new Set(candidates.map(x => x.category))], 3);
    const ids = categories.map(category => (0, model_1.sample)(r, candidates.filter(x => x.category === category), 1)[0].id);
    (0, model_1.check)(ids.length === 3, 6911);
    r.queue.push({ type: 'augment', seq: r.nextAction++, ids });
}
function supplyOffer(d, r) {
    const available = Object.values(d.roles).filter(c => (0, board_1.unlocked)(d, r, c.id) &&
        d.levels[r.level - 1].weights[c.rarity - 1] > 0 &&
        !r.units.some(u => u.id === c.id && (u.roleStar === 3 || d.rules.Aha_No_Star_Role_IDList.includes(u.id))));
    const ids = (0, model_1.sample)(r, available, d.rules.BaseSupplyRoleNum).map(c => c.id);
    (0, model_1.check)(ids.length, 6911);
    r.queue.push({ type: 'supply', seq: r.nextAction++, ids, materials: ids.map(() => material(d, r)), pick: 1 });
}
function start(d, save, division, overclock, seed) {
    (0, model_1.check)(!save.run, 6915);
    if (!division || division === save.season)
        division = Math.max(...Object.keys(d.divisions).map(Number));
    (0, model_1.check)(d.divisions[division], 6942);
    const r = { id: save.nextRun++, division, overclock, route: overclock ? 2801 : 1801,
        seed: seed >>> 0, index: 0, plan: [], phase: 'prepare', nextUnit: 1, nextGear: 100000,
        units: [], equipment: [], forges: [], projections: [], unlockedProjections: [],
        level: d.rules.LotteryShopStartLevel, xp: 0, hp: d.rules.InitGlobalPlayerHP,
        coins: 0, streak: 0, shop: [], refreshes: 0, locked: false, portal: 0, augments: [], experts: [], traits: {},
        traitTracks: [], queue: [], nextAction: 1, tracks: [], spotlightTracks: [], leads: [], nextLead: 1, replaces: 0, cleared: 0 };
    r.plan = encounters(d, r);
    const cards = Object.values(d.roles).filter(c => (0, board_1.unlocked)(d, r, c.id) && c.rarity === 1 && !d.rules.InitialExceptRoleIdList.includes(c.id));
    const starters = (0, model_1.sample)(r, cards.filter(c => c.side !== 2), 2);
    starters.push(...(0, model_1.sample)(r, cards.filter(c => !starters.includes(c)), 1));
    (0, model_1.check)(starters.length === 3, 6911);
    for (const c of starters)
        (0, board_1.recruit)(d, r, c.id, true);
    (0, board_1.giveItem)(d, r, material(d, r));
    const portals = d.portals.filter(id => d.portalDetails[id].book && (!overclock || d.portalDetails[id].oc));
    (0, model_1.check)(portals.length >= 3, 6911);
    r.queue.push({ type: 'portal', seq: r.nextAction++, ids: (0, model_1.sample)(r, portals, 3) });
    offerNode(d, r);
    (0, board_1.shopRoll)(d, r);
    save.run = r;
    return r;
}
function chooseBranch(d, r, n) {
    const p = r.plan[r.index];
    (0, model_1.check)((0, model_1.node)(d, r).kind === 3 && n >= 1 && n <= p.options.length);
    p.branch = n;
}
function enterCamp(d, r) {
    (0, model_1.check)((0, model_1.node)(d, r).kind === 5 && ['prepare', 'camp'].includes(r.phase), 6933);
    r.phase = 'camp';
}
function handleAction(d, r, req) {
    const q = r.queue[0];
    const keys = Object.keys(req).filter(k => k !== 'queuePosition' && req[k] != null);
    const slot = Number(req.queuePosition || 0);
    if (!q) {
        (0, model_1.check)(!slot && (r.phase === 'camp' || r.phase === 'result') && (0, model_1.node)(d, r).kind === 5);
        const camp = req.IIDBLCFAAPC;
        const heal = keys.length === 0 || !!req.NNDGEJFLGGF || camp?.NCGOOEMOBIC?.LGAJNMNOAEM === true;
        const supply = !!req.LGNPHHBGKFH || !!camp?.ECDACDNDHGO;
        (0, model_1.check)(keys.length <= 1 && heal !== supply);
        if (r.phase === 'result')
            return 6;
        if (heal)
            r.hp = Math.min(d.rules.InitGlobalPlayerHP, r.hp + d.heal[(0, model_1.node)(d, r).chapter]);
        else {
            supplyOffer(d, r);
            return 17;
        }
        r.phase = 'result';
        r.cleared = r.index + 1;
        return 6;
    }
    (0, model_1.check)((q.type === 'supply' ? r.phase === 'camp' : r.phase === 'prepare') && keys.length === 1 && (!slot || slot === q.seq));
    if (q.type === 'spotlight') {
        (0, spotlight_1.assign)(d, r, q, req);
        return 4;
    }
    if (q.type === 'supply') {
        const choice = req.FIKAGBAEOAP?.LOAFKKAFBOK;
        (0, model_1.check)(choice?.length === q.pick && new Set(choice).size === q.pick);
        for (const id of choice) {
            const i = q.ids.includes(id) ? q.ids.indexOf(id) : id === 0 ? 0 : id - 1;
            (0, model_1.check)(q.ids[i]);
            (0, board_1.recruit)(d, r, q.ids[i]);
            (0, board_1.giveItem)(d, r, q.materials[i]);
        }
        r.phase = 'result';
        r.cleared = r.index + 1;
    }
    else {
        const id = q.type === 'portal' ? req.MFFCPLBNHCF?.JCAPCNLJGFC : req.IBCHMBNIPLK?.augmentId;
        (0, model_1.check)(q.ids.includes(id));
        if (q.type === 'portal')
            r.portal = id;
        else
            r.augments.push(id);
    }
    r.queue.shift();
    return q.type === 'portal' ? 3 : q.type === 'augment' ? 4 : 17;
}
function advance(d, r) {
    (0, model_1.check)(r.phase === 'result' && r.index + 1 < d.routes[r.route].length, 6933);
    r.phase = 'prepare';
    r.index++;
    delete r.lastWon;
    if (r.locked)
        r.locked = false;
    else
        (0, board_1.shopRoll)(d, r);
    offerNode(d, r);
}
function expState(d, r) {
    return { level: r.level, exp: r.xp, KDBMPKJKAKI: d.levels[r.level - 1].exp || 0 };
}
function finishNode(d, r, won, reported) {
    const n = (0, model_1.node)(d, r);
    const payout = n.gold;
    const progress = won ? 100 : Number.isInteger(reported) && reported >= 0 && reported <= 100 ? reported : 0;
    const interest = Math.min((0, model_1.interestCap)(d, r), Math.floor(r.coins / d.rules.DepositPerInterest));
    const before = r.streak, previous = expState(d, r);
    r.streak = won ? r.streak + 1 : 0;
    const bonus = won ? d.victory[Math.min(r.streak, Object.keys(d.victory).length - 1)] || 0 : 0;
    const exp = r.overclock ?
        (n.kind === 4 ? d.rules.OCGainExpWhenBossWaveEndList : d.rules.OCGainExpWhenWaveEndList)[n.chapter - 1] :
        n.kind === 4 ? d.rules.GainExpWhenBossWaveEnd : d.rules.GainExpWhenWaveEnd;
    (0, board_1.addExp)(d, r, exp);
    r.coins += payout + interest + bonus;
    if (!won) {
        const p = d.penalties[n.penalty];
        const loss = p.threshold && progress < p.threshold ? p.fail :
            (p.base || 0) + Math.ceil((p.factor || 0) * (100 - progress) / 100);
        r.hp = Math.max(0, r.hp - loss);
    }
    if (won && (n.kind === 3 || n.kind === 4 || n.kind === 1))
        (0, board_1.giveItem)(d, r, material(d, r));
    r.lastWon = won;
    r.phase = 'result';
    const final = r.index + 1 === d.routes[r.route].length;
    const defeated = !r.hp || (!won && final);
    r.cleared = r.index + Number(!defeated);
    return { won, progress, payout, interest, bonus, exp, before, previous, terminal: defeated ? 2 : final ? 3 : 0 };
}
function award(d, r) {
    const div = d.divisions[r.division];
    const rule = r.overclock ? div.ocRule : div.rule;
    const cleared = d.routes[r.route][r.cleared - 1];
    if (!cleared)
        return { exp: 0, score: 0 };
    const row = d.scores.find(x => x.rule === rule && x.chapter === cleared.chapter && x.section === cleared.section);
    (0, model_1.check)(row, 6900);
    return {
        exp: Math.floor(row.exp * div.expRatio * (r.overclock ? d.rules.OCSeasonExpRatio : 100) / 10000),
        score: Math.floor(row.score * div.scoreRatio * (r.overclock ? d.rules.OCSeasonWeeklyScoreRatio : 100) / 10000)
    };
}
