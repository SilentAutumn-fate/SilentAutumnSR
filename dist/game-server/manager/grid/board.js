"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deployed = exports.fieldEnd = void 0;
exports.unlocked = unlocked;
exports.inviteExpert = inviteExpert;
exports.validateBoard = validateBoard;
exports.move = move;
exports.addExp = addExp;
exports.buyExp = buyExp;
exports.shopRoll = shopRoll;
exports.recruit = recruit;
exports.buy = buy;
exports.sell = sell;
exports.giveItem = giveItem;
exports.dress = dress;
exports.craft = craft;
exports.recycle = recycle;
exports.trackEquip = trackEquip;
exports.priority = priority;
exports.giveForge = giveForge;
exports.useForge = useForge;
exports.summonProjection = summonProjection;
exports.trackTrait = trackTrait;
const model_1 = require("./model");
const fieldEnd = (d) => d.rules.Front_AvatarMaxNum + d.rules.Back_AvatarMaxNum;
exports.fieldEnd = fieldEnd;
const deployed = (d, r) => r.units.filter(x => x.pos <= (0, exports.fieldEnd)(d)).sort((a, b) => a.pos - b.pos);
exports.deployed = deployed;
const capacity = (d, r) => d.levels[r.level - 1].capacity;
const unitPrice = (d, id) => d.prices[d.roles[id].price || d.roles[id].rarity];
const starCap = (d, id) => d.rules.Aha_No_Star_Role_IDList.includes(id) ? 1 : 3;
const gridMembers = (r) => [...r.units, ...r.projections, ...r.forges];
function unlocked(d, r, id) {
    const role = d.roles[id];
    return !!role?.pool && !role.fake && (!role.expert || r.experts.includes(id));
}
function inviteExpert(d, r, id) {
    (0, model_1.check)(d.roles[id]?.expert && !r.experts.includes(id), 6901);
    const n = (0, model_1.node)(d, r), u = d.unlocks.find(row => row.cost === d.roles[id].rarity);
    (0, model_1.check)(u, 6900);
    const chapter = r.overclock ? u.ocChapter : u.chapter;
    const section = r.overclock ? u.ocSection : u.section;
    (0, model_1.check)(n.chapter > chapter || (n.chapter === chapter && n.section >= section), 6933);
    r.experts.push(id);
}
function canStand(d, pos) {
    if (!Number.isInteger(pos) || pos < 1 || pos > (0, exports.fieldEnd)(d) + 9)
        return false;
    return pos > (0, exports.fieldEnd)(d) || pos <= d.rules.Front_AvatarMaxNum + d.rules.Back_AvatarInitialNum;
}
function empty(d, r, id, preferField) {
    const first = d.rules.Front_AvatarMaxNum, end = (0, exports.fieldEnd)(d);
    const free = (i) => canStand(d, i) && !gridMembers(r).some(u => u.pos === i);
    const field = (0, exports.deployed)(d, r);
    if (preferField && field.length < capacity(d, r) && !field.some(x => x.id === id)) {
        const back = d.roles[id]?.side === 2;
        for (let i = back ? first + 1 : 1; i <= (back ? end : first); i++)
            if (free(i))
                return i;
        for (let i = 1; i <= end; i++)
            if (free(i))
                return i;
    }
    for (let i = end + 1; i <= end + 9; i++)
        if (free(i))
            return i;
    return 0;
}
function emptySlot(d, r, preferField) {
    const end = (0, exports.fieldEnd)(d);
    const free = (i) => canStand(d, i) && !gridMembers(r).some(u => u.pos === i);
    if (preferField)
        for (let i = 1; i <= end; i++)
            if (free(i))
                return i;
    for (let i = end + 1; i <= end + 9; i++)
        if (free(i))
            return i;
    if (!preferField)
        for (let i = 1; i <= end; i++)
            if (free(i))
                return i;
    return 0;
}
function validateBoard(d, r, launch = false) {
    const field = (0, exports.deployed)(d, r);
    const all = gridMembers(r);
    (0, model_1.check)(r.units.every(u => d.roles[u.id] && canStand(d, u.pos)), 6904);
    (0, model_1.check)(r.projections.every(p => d.projections[p.id] && canStand(d, p.pos)), 6904);
    (0, model_1.check)(r.forges.every(f => d.forges[f.id] && canStand(d, f.pos)), 6904);
    (0, model_1.check)(new Set(all.map(u => u.pos)).size === all.length, 6903);
    (0, model_1.check)(new Set(field.map(u => u.id)).size === field.length, 6934);
    (0, model_1.check)(field.length <= capacity(d, r), 6917);
    if (launch)
        (0, model_1.check)(field.filter(u => u.pos <= d.rules.Front_AvatarMaxNum).length >= d.rules.Front_AvatarMinNum, 6901);
}
function move(d, r, positions) {
    const all = gridMembers(r);
    (0, model_1.check)(positions.length && positions.length <= all.length && new Set(positions.map(p => p.uniqueId)).size === positions.length);
    for (const p of positions) {
        const role = all.find(u => u.uniqueId === p.uniqueId);
        (0, model_1.check)(role, 6901);
        if (positions.length === 1) {
            const occupant = all.find(u => u.pos === p.pos);
            if (occupant)
                occupant.pos = role.pos;
        }
        role.pos = p.pos;
    }
    validateBoard(d, r);
}
function addExp(d, r, n) {
    r.xp += n;
    while (r.level < d.rules.DefaultPlayerLevelMax && r.xp >= d.levels[r.level - 1].exp) {
        r.xp -= d.levels[r.level - 1].exp;
        r.level++;
    }
    if (r.level >= d.rules.DefaultPlayerLevelMax)
        r.xp = 0;
}
function buyExp(d, r) {
    (0, model_1.check)(r.level < d.rules.DefaultPlayerLevelMax, 6914);
    (0, model_1.check)(r.coins >= d.rules.LevelUpGold, 6905);
    r.coins -= d.rules.LevelUpGold;
    addExp(d, r, d.rules.LevelUpExp);
}
function shopRoll(d, r, paid = false) {
    if (paid) {
        (0, model_1.check)(r.coins >= d.rules.LotteryRefreshGold, 6905);
        r.coins -= d.rules.LotteryRefreshGold;
        r.refreshes++;
    }
    r.locked = false;
    r.shop = [];
    const cards = Object.values(d.roles).filter(c => unlocked(d, r, c.id));
    const count = new Map();
    for (const c of cards)
        count.set(c.id, d.rules.CardPoolNumber[c.rarity - 1]);
    for (const u of r.units) {
        const left = (count.get(u.id) || 0) - 3 ** (u.roleStar - 1);
        count.set(u.id, u.roleStar >= starCap(d, u.id) ? 0 : Math.max(0, left));
    }
    const tiers = d.levels[r.level - 1].weights.map((_, i) => cards.filter(c => c.rarity === i + 1));
    for (let slot = 0; slot < d.rules.CardNumberPerRefresh; slot++) {
        const tier = (0, model_1.weighted)(r, d.levels[r.level - 1].weights.map((n, i) => tiers[i].some(c => count.get(c.id) > 0) ? n : 0));
        const pool = tiers[tier];
        const id = pool[(0, model_1.weighted)(r, pool.map(c => Math.max(0, count.get(c.id))))].id;
        count.set(id, count.get(id) - 1);
        r.shop.push({ id, sold: false });
    }
}
function removeUnit(r, unit) {
    r.units.splice(r.units.indexOf(unit), 1);
    for (const lead of r.leads.filter(l => l.unitId === unit.uniqueId)) {
        const next = r.units.find(u => u.id === unit.id && u.pos > 0);
        if (next)
            lead.unitId = next.uniqueId;
        else
            r.leads.splice(r.leads.indexOf(lead), 1);
    }
    for (const item of r.equipment)
        if (item.owner === unit.uniqueId)
            delete item.owner;
}
function recruit(d, r, id, initial = false) {
    (0, model_1.check)(d.roles[id], 6901);
    const max = starCap(d, id);
    (0, model_1.check)(!r.units.some(x => x.id === id && x.roleStar >= max), 6923);
    const u = { id, uniqueId: r.nextUnit++, roleStar: 1, pos: empty(d, r, id, initial) };
    r.units.push(u);
    for (let star = 1; star < max; star++) {
        const copies = r.units.filter(x => x.id === id && x.roleStar === star)
            .sort((a, b) => (a.pos || 99) - (b.pos || 99));
        if (copies.length < 3)
            break;
        copies[0].roleStar++;
        removeUnit(r, copies[1]);
        removeUnit(r, copies[2]);
    }
    (0, model_1.check)(!r.units.some(x => !x.pos), 6924);
}
function buy(d, r, slots) {
    (0, model_1.check)(slots.length && slots.length <= r.shop.length && new Set(slots).size === slots.length);
    for (const slot of slots) {
        const offer = r.shop[slot - 1];
        (0, model_1.check)(offer);
        (0, model_1.check)(!offer.sold, 6912);
        const cost = unitPrice(d, offer.id).buy[0];
        (0, model_1.check)(r.coins >= cost, 6905);
        recruit(d, r, offer.id);
        offer.sold = true;
        r.coins -= cost;
    }
}
function sell(d, r, id) {
    const proj = r.projections.find(x => x.uniqueId === id);
    if (proj) {
        r.projections.splice(r.projections.indexOf(proj), 1);
        return;
    }
    const u = r.units.find(x => x.uniqueId === id);
    (0, model_1.check)(u, 6901);
    r.coins += unitPrice(d, u.id).sell[u.roleStar - 1];
    removeUnit(r, u);
}
function giveItem(d, r, id) {
    (0, model_1.check)(d.items.includes(id), 6906);
    const item = { uniqueId: r.nextGear++, gridFightEquipmentId: id };
    r.equipment.push(item);
    return item;
}
function gear(r, uid) {
    const item = r.equipment.find(x => x.uniqueId === uid);
    (0, model_1.check)(item, 6906);
    return item;
}
function dress(d, r, a, b) {
    const firstIsRole = r.units.some(u => u.uniqueId === a);
    const item = gear(r, firstIsRole ? b : a);
    const owner = firstIsRole ? a : b;
    if (!owner) {
        (0, model_1.check)(item.owner, 6907);
        delete item.owner;
        return;
    }
    (0, model_1.check)(r.units.some(u => u.uniqueId === owner), 6901);
    (0, model_1.check)(item.owner !== owner, 6909);
    const attached = r.equipment.filter(x => x.owner === owner);
    (0, model_1.check)(attached.length < d.rules.AvatarDressEquipNum, 6907);
    item.owner = owner;
}
function craft(d, r, ids, targets) {
    (0, model_1.check)(ids.length === 2 && ids[0] !== ids[1]);
    const items = ids.map(id => gear(r, id));
    (0, model_1.check)(items.every(item => !item.owner), 6946);
    const materials = items.map(x => x.gridFightEquipmentId).sort().join(',');
    const target = targets.find(id => id && d.items.includes(id));
    (0, model_1.check)(!targets.some(id => id) || targets.some(id => d.recipes.some(x => x.craft === id || x.target === id)), 6920);
    const recipe = d.recipes.find(row => (!target || row.target === target || row.craft === target) &&
        row.cost.slice().sort().join(',') === materials);
    (0, model_1.check)(recipe, 6920);
    r.equipment = r.equipment.filter(item => !ids.includes(item.uniqueId));
    giveItem(d, r, recipe.target);
}
function recycle(d, r, uid) {
    const item = gear(r, uid);
    if (item.owner) {
        delete item.owner;
        return;
    }
    const recipe = d.recipes.find(x => x.target === item.gridFightEquipmentId);
    (0, model_1.check)(recipe, 6920);
    r.equipment = r.equipment.filter(x => x !== item);
    for (const id of recipe.cost)
        giveItem(d, r, id);
}
function trackEquip(d, r, q) {
    const updates = q.DKEIDONNDCJ || [];
    (0, model_1.check)(updates.length && updates.length <= d.rules.MaxEquipTrackNum * 2);
    for (const item of updates) {
        const id = item.BGFFICLCKHE;
        (0, model_1.check)(d.items.includes(id), 6906);
        r.tracks = r.tracks.filter(x => x.BGFFICLCKHE !== id);
        if (item.BJDOINAHDLN)
            continue;
        const list = item.gridFightItemList || [];
        const refs = item.MCJMHBIECMN || [];
        (0, model_1.check)(list.length <= d.rules.AvatarDressEquipNum && list.every(x => d.items.includes(x)) && refs.length <= 16);
        r.tracks.push({ BGFFICLCKHE: id, NALMBOOCCIN: item.NALMBOOCCIN || r.tracks.length + 1,
            gridFightItemList: [...list], MCJMHBIECMN: [...refs], source: item.source || q.source || 0 });
    }
    (0, model_1.check)(r.tracks.length <= d.rules.MaxEquipTrackNum, 6952);
    r.tracks.sort((a, b) => a.NALMBOOCCIN - b.NALMBOOCCIN);
}
function priority(_, r, q) {
    const list = q.BFCMLCJMLOL || [];
    (0, model_1.check)(list.length && list.length <= r.tracks.length);
    (0, model_1.check)(new Set(list.map(x => x.BGFFICLCKHE)).size === list.length);
    (0, model_1.check)(new Set(list.map(x => x.NALMBOOCCIN)).size === list.length);
    for (const x of list) {
        const known = r.tracks.find(row => row.BGFFICLCKHE === x.BGFFICLCKHE);
        (0, model_1.check)(known, 6906);
        known.NALMBOOCCIN = x.NALMBOOCCIN;
    }
    r.tracks.sort((a, b) => a.NALMBOOCCIN - b.NALMBOOCCIN);
}
function forgeCandidates(d, r, cfg) {
    if (cfg.func === 1) {
        const basic = d.pools[d.rules.InitRandomBonusPoolList[1]]?.items || [];
        const craftable = [...new Set(d.recipes.map(x => x.target))];
        const radiant = [...new Set(Object.values(d.upgrades))];
        const emblem = d.items.filter(id => id >= 355000000);
        const byCat = { 1: basic, 2: craftable, 3: emblem, 7: radiant };
        const pool = (byCat[cfg.cat] || basic).filter(id => d.items.includes(id));
        return pool.length ? pool : d.items.filter(id => !d.forges[id]);
    }
    if (cfg.func === 2) {
        const rarity = cfg.params[0] || 1;
        return Object.values(d.roles).filter(c => unlocked(d, r, c.id) && c.rarity === rarity).map(c => c.id);
    }
    return Object.values(d.roles).filter(c => !!c.expert && !c.fake).map(c => c.id);
}
function giveForge(d, r, id, source = 0) {
    const cfg = d.forges[id];
    (0, model_1.check)(cfg, 6900);
    const pos = emptySlot(d, r, false);
    (0, model_1.check)(pos, 6924);
    const awards = (0, model_1.sample)(r, forgeCandidates(d, r, cfg), cfg.equipNum || 3);
    (0, model_1.check)(awards.length, 6911);
    const forge = { id, uniqueId: r.nextUnit++, pos, awards, source };
    r.forges.push(forge);
    return forge;
}
function useForge(d, r, uniqueId, choice) {
    const idx = r.forges.findIndex(x => x.uniqueId === uniqueId);
    (0, model_1.check)(idx >= 0, 6925);
    const forge = r.forges[idx], cfg = d.forges[forge.id];
    (0, model_1.check)(cfg, 6900);
    (0, model_1.check)(forge.awards.includes(choice), 6908);
    r.forges.splice(idx, 1);
    if (cfg.func === 1)
        giveItem(d, r, choice);
    else if (cfg.func === 2)
        recruit(d, r, choice);
    else if (cfg.func === 3) {
        if (!r.experts.includes(choice))
            r.experts.push(choice);
        recruit(d, r, choice);
    }
    else
        throw new Error('Unsupported forge func ' + cfg.func);
}
function summonProjection(d, r, id) {
    const cfg = d.projections[id];
    (0, model_1.check)(cfg, 6900);
    (0, model_1.check)(!r.projections.some(p => p.id === id), 6902);
    (0, model_1.check)(r.unlockedProjections.includes(id), 6933);
    const pos = emptySlot(d, r, true);
    (0, model_1.check)(pos, 6924);
    const proj = { id, uniqueId: r.nextUnit++, pos };
    r.projections.push(proj);
    return proj;
}
function trackTrait(d, r, traitId, track) {
    (0, model_1.check)(d.traits[traitId], 6908);
    if (!track) {
        r.traitTracks = r.traitTracks.filter(id => id !== traitId);
        return;
    }
    if (r.traitTracks.includes(traitId))
        return;
    (0, model_1.check)(r.traitTracks.length < d.rules.MaxTraitTrackNum, 6952);
    r.traitTracks.push(traitId);
}
