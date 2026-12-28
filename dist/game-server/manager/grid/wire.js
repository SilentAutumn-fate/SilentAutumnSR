"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pending = pending;
exports.shop = shop;
exports.activeLayer = activeLayer;
exports.traits = traits;
exports.runInfo = runInfo;
exports.lobby = lobby;
exports.battleRole = battleRole;
exports.battleSnapshot = battleSnapshot;
exports.endNode = endNode;
exports.settleInfo = settleInfo;
exports.delta = delta;
const node_util_1 = require("node:util");
const battle_mgr_1 = require("../battle_mgr");
const board_1 = require("./board");
const model_1 = require("./model");
const run_1 = require("./run");
const location = (n) => ({ DCAHJELNJNP: n.chapter, sectionId: n.section });
const monsterIcon = ({ monsterId, roleStar }) => ({ monsterId, roleStar });
const gear = ({ gridFightEquipmentId, uniqueId, owner }) => ({
    gridFightEquipmentId, uniqueId, convertPropertyToFixpoint_9: !!owner,
});
const battleGear = ({ gridFightEquipmentId, uniqueId }) => ({ gridFightEquipmentId, uniqueId });
const allGear = (r) => r.equipment.map(gear);
const roleWire = (r, u) => ({
    ...u,
    PNJIPHJJONG: r.equipment.filter(x => x.owner === u.uniqueId).map(x => x.uniqueId),
});
const forgeWire = (fg) => ({
    uniqueId: fg.uniqueId, pos: fg.pos, LCLPEJHEAID: fg.id, source: fg.source || 0,
    uniqueId_10: fg.awards.map(gridFightEquipmentId => ({ GGMPEGMEHPD: { gridFightEquipmentId } })),
});
const projWire = (p) => ({ uniqueId: p.uniqueId, LKMEMKLGIIK: p.id, pos: p.pos });
const augmentList = (r) => r.augments.map(augmentId => ({ augmentId }));
const portalList = (r) => r.portal ? [{ portalBuffId: r.portal }] : [];
const pets = () => [{ NDAHDHKGNBG: 2, OKGGFNJJLNG: 102001 }];
const leadInfo = (lead) => ({
    uniqueId: lead.uniqueId, roleId: lead.roleId, MDNAGANGNKK: lead.unitId,
    IHHNLLAJAGB: lead.id, ELBPNDIENDL: true,
});
function leadBattle(r, uid) {
    const lead = r.leads.find(x => x.unitId === uid);
    return lead ? { GLHDCCPOGHL: { IHHNLLAJAGB: lead.id, ENHJCNJFDFI: lead.uniqueId } } : undefined;
}
function pending(q) {
    if (!q)
        return;
    const base = { queuePosition: q.seq, reason: {} };
    if (q.type === 'spotlight')
        return { ...base, EEKMIAMGHFL: {
                HPKFKBKOADP: q.ids.map(IHHNLLAJAGB => ({ IHHNLLAJAGB })), GFGJOKJGGCO: q.free,
                GFJDGNKAOFK: q.replace || 0, ACKOKJBBPKH: !!q.replace,
            } };
    if (q.type === 'supply')
        return { ...base, FIKAGBAEOAP: {
                MFBAKLCBPCJ: q.ids.map((roleId, i) => ({ roleId, gridFightItemList: [q.materials[i]] })),
                IONLFBNMOFP: q.pick, DAEMEBCKHIK: q.pick, PLPJNCDKMAD: q.pick,
            } };
    if (q.type === 'portal')
        return { ...base, MFFCPLBNHCF: { NPHOIMEEDHM: q.ids } };
    return { ...base, IBCHMBNIPLK: { CEBFFDFMKGK: q.ids.map(augmentId => ({ augmentId })) } };
}
function shop(d, r) {
    return {
        ABBNGCPECAI: { FIJPICNPKIG: d.levels[r.level - 1].weights.map((APAKCBFMCAB, i) => ({ APAKCBFMCAB, CKKDAEMFDPA: i + 1 })) },
        NFGMOPCCPIC: r.refreshes, ABGEKPJHHIA: r.locked,
        OGDKJPDFFAI: r.shop.map((x, i) => ({ KDKPDJNMMCM: i + 1, LHGIFDNPIDE: x.sold, BDPIMPJOJBK: { roleId: x.id, roleStar: 1 } })),
    };
}
function preview(r) {
    const plan = r.plan[r.index];
    if (!plan.options.length)
        return {};
    return { MPOBBIPMNNJ: { MOADBALHMFD: plan.branch, BPDABHGFBFO: plan.options.map(o => ({
                CJADMFDOBAI: o.id, BOAMLLHPNEC: {}, monsterWaveList: [{ OCPEPEMNNEK: 1, PBLBBDBDLEK: o.monsters.map(monsterIcon) }],
            })) } };
}
function chapterRows(d, r) {
    return d.routes[r.route].filter(n => n.chapter === (0, model_1.node)(d, r).chapter).map(n => ({ ...location(n),
        displayValue: { stageId: n.stage, CJCCMAACJDB: n.kind, PICMDONCKCO: n.gold, PFEMDGNFHNH: Number(n.augment) } }));
}
function bossInfo(d, r) {
    return { NCGHKPEMPDP: d.routes[r.route].flatMap((n, i) => n.kind === 4 ? [monsterIcon(r.plan[i].options[0].monsters[0])] : []) };
}
function activeLayer(d, id, count) {
    const trait = d.traits[id];
    if (!trait)
        return 0;
    let layer = 0;
    for (const row of trait.layers) {
        if (trait.activation === 3 ? count === row.layer : trait.activation === 2 ? count > row.layer : count >= row.layer)
            layer = row.layer;
    }
    return layer;
}
function traits(d, r, battle = false) {
    const group = new Map();
    for (const u of (0, board_1.deployed)(d, r)) {
        const roleTraits = new Set(d.roles[u.id].traits);
        const lead = r.leads.find(l => l.unitId === u.uniqueId);
        const trait = lead && d.spotlights[lead.id].trait;
        if (trait)
            roleTraits.add(trait);
        for (const id of roleTraits) {
            if (!group.has(id))
                group.set(id, []);
            group.get(id).push(u.uniqueId);
        }
    }
    return Array.from(group, ([traitId, ids]) => {
        const layer = activeLayer(d, traitId, ids.length);
        const effects = layer ? r.traits[traitId] || d.traits[traitId].effects : [];
        return { traitId, KOJFHFAKKFO: ids.length, AFKKLDMAEDJ: layer, ...(battle ? {} : { OLPPMEAMFFO: ids }),
            traitEffectList: effects.map(id => battle ? { id } : { effectId: id }) };
    });
}
function runInfo(d, r) {
    if (!r)
        return;
    return {
        uniqueId: r.id, divisionId: d.profile.active.season, divisionId_14: r.division, isOverlock: r.overclock,
        JLDDDLDNFEF: {}, FMIGOKIDKJL: pending(r.queue[0]),
        NAGDJGMMCBE: [
            { KFBIEANENKJ: {} }, { CKLNMDAMJCB: {} }, { OGKMAKNOPOD: { BBEEGMDAMIB: pets() } },
            { EJIPINIKNCK: {
                    gridGameRoleList: r.units.map(u => roleWire(r, u)),
                    PMEOPPDAMLM: r.forges.map(forgeWire),
                    KCOMPKMJCMC: r.projections.map(projWire),
                    PLEIPHJGFIE: r.unlockedProjections,
                } },
            { GCKLIONKMJC: { gridFightEquipmentList: allGear(r), IPMKOMEHBMP: [] } },
            { FAOCFBOFCJP: { MIIDIMOCPEB: r.tracks, ONHDKLIMLNM: r.traitTracks, gold: (0, model_1.interestCap)(d, r), gold_8: r.coins, gridFightCurLevelExp: r.xp,
                    GDAKCOICIDA: r.streak, KNFOCCPOJEA: r.level, gridFightLineupHp: r.hp, MICEOJBAKGN: d.rules.InitGlobalPlayerHP,
                    H_4a14c5ec: r.level, AFFCFLFIFPH: d.rules.LotteryShopStartLevel, BHJFJEEGGMC: {}, GAJGBBFELEL: {} } },
            { EBHDIOGALIE: shop(d, r) },
            { KLCPAAHDPJF: { EMOHLJHPOPC: r.route, ...location((0, model_1.node)(d, r)), bossInfo: bossInfo(d, r), sectionId_11: {},
                    COEBCNGCNOO: { NKBIDLBLONC: {} }, gridFightPortalBuffList: portalList(r),
                    IMPNAHBCADN: preview(r), OOMMIIKPHBC: chapterRows(d, r) } },
            { LLDBOIANGDN: { syncAugmentInfo: augmentList(r) } },
            { OAHOAPCIDMK: { gridFightTraitInfo: traits(d, r) } },
            { LEGMAJLHBLA: { hasReturnPreparation: r.phase === 'result', DKEIDONNDCJ: r.spotlightTracks, FNNEPMAPOOF: r.leads.map(leadInfo), GOIIFKKGGBJ: r.replaces } },
        ],
    };
}
function lobby(d, v) {
    const divisionId = Math.max(...Object.keys(d.divisions).map(Number));
    const handbook = {
        DNEGDNEBJMB: { gridFightAvatarList: Object.values(d.roles).filter(c => c.book).map(c => c.id) },
        PJBIPMKACOF: { gridFightItemList: d.items },
        JLFANEOAHOC: { JICIBCFDHIH: d.augments, DDIFKADGIBO: d.augments },
        EJHDGLHCNLH: { DJJBKIGBGJA: d.portals.filter(id => d.portalDetails[id].book), NPHOIMEEDHM: d.portals.filter(id => d.portalDetails[id].book) },
        NIOAIKLPACM: { HEKMEJLMGFF: Array.from(new Set(d.camps.flatMap(c => c.monsters))) },
        KJIJEGAHLGB: {}, EECJFCNKKMB: {},
    };
    return { DHFOFLFCLAH: runInfo(d, v.run), LFLCDNGALME: {
            PKELAIPIHMF: {
                MHFHLBHFIBC: { BDGMNPIJDDL: v.permanent }, isOldPlayer: true,
                FBJMBJKMAJA: { 1: { MPJPLKKJNGE: 3, divisionId: 10950 }, 2: { MPJPLKKJNGE: 5, divisionId } },
            },
            HFPEJIDDDJG: {
                ADFEKPNIFOJ: v.season, GEGMHOMNBDG: v.period, divisionId, exp: { KEJGCDOGEDD: v.seasonExp },
                MHFHLBHFIBC: { BDGMNPIJDDL: v.seasonal }, NLENPEPIHAC: handbook,
            },
        } };
}
function battleRole(s, roleId, index) {
    const d = s.config.grid;
    const role = d.roles[roleId], trial = d.trials[role.special], id = role.avatar;
    const owned = (0, battle_mgr_1.createBattleAvatar)(s, id);
    const boost = !owned || owned.level < trial.level;
    const useTrial = boost || !owned.skilltreeList.length;
    const points = useTrial ? s.config.skillTreeOf(id)
        .filter(row => Math.floor(row.PointID / 1000) === id)
        .map(row => ({ pointId: row.PointID, level: row.MaxLevel || 1 })) : owned.skilltreeList;
    return {
        id, index, avatarType: 7, level: Math.max(owned?.level || 0, trial.level),
        promotion: Math.max(owned?.promotion || 0, trial.promotion),
        rank: Math.max(owned?.rank || 0, trial.rank),
        enhancedId: boost ? trial.enhancedId : owned.enhancedId,
        hp: 10000, spBar: owned?.spBar ?? { curSp: 5000, maxSp: 10000 },
        skilltreeList: points,
        equipmentList: !owned?.equipmentList?.length || (boost && owned.equipmentList[0].level < trial.equipmentList[0].level)
            ? trial.equipmentList : owned.equipmentList,
        relicList: boost || !owned.relicList.length ? trial.relicList : owned.relicList,
    };
}
function battleSnapshot(s, r, battleId) {
    const d = s.config.grid, n = (0, model_1.node)(d, r), stage = d.strength[n.stage], enc = r.plan[r.index];
    const option = enc.options[enc.branch - 1], roles = (0, board_1.deployed)(d, r);
    const avatar = (u, index) => battleRole(s, u.id, index);
    const front = d.rules.Front_AvatarMaxNum;
    return { battleId, stageId: n.stage, worldLevel: d.rules.SpecialAvatarWorldLevel, logicRandomSeed: 1 + (0, model_1.random)(r, 0x7ffffffe),
        roundsLimit: Math.ceil(d.penalties[n.penalty].rounds), monsterWaveLength: 1,
        monsterWaveList: [{ battleStageId: n.stage, battleWaveId: 1,
                monsterParam: { level: stage.level, hardLevelGroup: stage.hardLevelGroup, eliteGroup: 0 },
                monsterList: option.monsters.map(({ monsterId, roleStar, maxHp }) => ({
                    monsterId, maxHp, extraInfo: { EIGMKOJOEEI: { roleStar } },
                })) }],
        battleAvatarList: roles.filter(u => u.pos <= front).map(avatar),
        EIGMKOJOEEI: {
            OPHONCKPNMG: roles.filter(u => u.pos > front).map(avatar), LJNGPCKPJLF: d.profile.active.season,
            AACGBEBGDPE: r.division, HHEPCDMBJFI: (0, run_1.difficulty)(d, r), battleWaveId: 1, gridFightLineupHp: r.hp,
            gridGameRoleList: roles.map(u => ({
                roleId: u.id, avatarId: d.roles[u.id].avatar, roleStar: u.roleStar, pos: u.pos, uniqueId: u.uniqueId,
                DCEOLAAMGOO: leadBattle(r, u.uniqueId),
                CNIJIJMEPEF: r.equipment.filter(x => x.owner === u.uniqueId).map(battleGear),
            })),
            KCOMPKMJCMC: r.projections.filter(p => p.pos <= (0, board_1.fieldEnd)(d)).map(projWire),
            IOCKDJCDMAH: { EMOHLJHPOPC: r.route, ...location(n), CJCCMAACJDB: n.kind },
            gridFightTraitInfo: traits(d, r, true), gridFightPortalBuffList: portalList(r),
            syncAugmentInfo: augmentList(r), isOverlock: r.overclock,
        },
    };
}
function endNode(d, r, result) {
    return { ...location((0, model_1.node)(d, r)), EMOHLJHPOPC: r.route, CBHJKFNCDAD: result.won, HFLPDCJDIAC: result.progress,
        CLFNPMGHMFC: result.payout, DMNILJEGICO: result.interest, OGLOCDMNNIM: result.bonus,
        JPKHBELGHCG: r.streak, OCCOHKIMGCN: result.before, ODJEBDNBLLC: r.hp, LKCJAPIGEND: d.rules.InitGlobalPlayerHP,
        NKBIDLBLONC: {}, reason: {},
        AEOCOGHMEBG: { LHIAODNJIIC: result.previous, EDCLIPCEHAO: (0, run_1.expState)(d, r), PBMAHOJBAGG: result.exp } };
}
function settleInfo(d, r, reason) {
    return {
        reason, isOverlock: r.overclock, FNNEPMAPOOF: r.leads.map(leadInfo),
        gridGameRoleList: r.units.map(u => roleWire(r, u)),
        KCOMPKMJCMC: r.projections.map(projWire),
        gridFightEquipmentList: allGear(r),
        JLDDDLDNFEF: {}, H_9f60ad73: { EMOHLJHPOPC: r.route, ...location((0, model_1.node)(d, r)), AACGBEBGDPE: r.division, LKCJAPIGEND: r.coins },
        gridFightTraitInfo: traits(d, r), OAIGAGABCMK: portalList(r), syncAugmentInfo: augmentList(r),
        bossInfo: bossInfo(d, r), BBEEGMDAMIB: pets(),
    };
}
function delta(d, before, r, src, extra = []) {
    const ops = [];
    const entering = before.index !== r.index;
    if (entering || before.coins !== r.coins)
        ops.push({ itemValue: r.coins });
    if (entering || before.hp !== r.hp || r.phase === 'result' && (0, model_1.node)(d, r).kind === 5)
        ops.push({ gridFightLineupHp: { gridFightLineupHp: r.hp, PPKKHHNEOHB: d.rules.InitGlobalPlayerHP } });
    if (entering || before.level !== r.level || before.xp !== r.xp)
        ops.push({ PLPHEIBLPDL: { level: r.level, exp: r.xp, HFMKLAPEKFA: d.rules.DefaultPlayerLevelMax } });
    for (const old of before.units)
        if (!r.units.some(u => u.uniqueId === old.uniqueId))
            ops.push({ HFCBOIOAECK: old.uniqueId });
    for (const u of r.units) {
        const old = before.units.find(x => x.uniqueId === u.uniqueId);
        const cur = roleWire(r, u);
        if (!old)
            ops.push({ PIDDDHKPDDM: cur });
        else if (!(0, node_util_1.isDeepStrictEqual)(roleWire(before, old), cur))
            ops.push({ CFOCDALNCBP: cur });
    }
    const prev = allGear(before), now = allGear(r);
    const gone = prev.filter(x => !now.some(y => y.uniqueId === x.uniqueId));
    const added = now.filter(x => !prev.some(y => y.uniqueId === x.uniqueId));
    const changed = now.filter(x => {
        const old = prev.find(y => y.uniqueId === x.uniqueId);
        return old && !(0, node_util_1.isDeepStrictEqual)(old, x);
    });
    if (gone.length)
        ops.push({ PENGEDECBNF: { gridFightEquipmentList: gone } });
    if (added.length)
        ops.push({ LMOLELDIKMA: { gridFightEquipmentList: added } });
    if (changed.length)
        ops.push({ DDBKEOPKPFI: { gridFightEquipmentList: changed } });
    if (entering || before.level !== r.level || before.locked !== r.locked || before.refreshes !== r.refreshes ||
        r.shop.some((x, i) => before.shop[i]?.sold !== x.sold || before.shop[i]?.id !== x.id))
        ops.push({ MOFNIOJHBBL: shop(d, r) });
    if (entering)
        ops.push({ KKHHIEKJAGE: { OJOHFAHBKGE: chapterRows(d, r) } });
    if (entering || before.plan[before.index].branch !== r.plan[r.index].branch)
        ops.push({ OOICHLAMNIG: { ...location((0, model_1.node)(d, r)), IMPNAHBCADN: preview(r) } });
    if (r.portal && r.portal !== before.portal)
        ops.push({ HPIIGHOELBH: { portalBuffId: r.portal } });
    for (const augmentId of r.augments.slice(before.augments.length))
        ops.push({ LEADDFOJFKD: { MCPIKEHDMND: { augmentId } } });
    if (r.queue.length && r.queue[0].seq !== before.queue[0]?.seq)
        ops.push({ FMIGOKIDKJL: pending(r.queue[0]) });
    if (!(0, node_util_1.isDeepStrictEqual)(before.tracks, r.tracks))
        ops.push({ BMGFDIKDOBE: { MIIDIMOCPEB: r.tracks } });
    if (!(0, node_util_1.isDeepStrictEqual)(before.traitTracks, r.traitTracks))
        ops.push({ HGNDMOODNKF: { ONHDKLIMLNM: r.traitTracks, GHJLDDEDJLI: false } });
    if (!(0, node_util_1.isDeepStrictEqual)(before.spotlightTracks, r.spotlightTracks))
        ops.push({ POLBMPCKFDO: { DKEIDONNDCJ: r.spotlightTracks } });
    if (before.replaces !== r.replaces)
        ops.push({ DPJKDMKADCD: { GOIIFKKGGBJ: r.replaces } });
    for (const lead of before.leads)
        if (!r.leads.some(x => x.uniqueId === lead.uniqueId))
            ops.push({ OHHBBOGFDON: leadInfo(lead) });
    for (const lead of r.leads) {
        const old = before.leads.find(l => l.uniqueId === lead.uniqueId);
        if (!old)
            ops.push({ DEHEDLNDGND: leadInfo(lead) });
        else if (!(0, node_util_1.isDeepStrictEqual)(old, lead))
            ops.push({ PHNKDPMDONM: leadInfo(lead) });
    }
    const oldForges = before.forges.map(forgeWire), newForges = r.forges.map(forgeWire);
    for (const row of oldForges)
        if (!newForges.some(x => x.uniqueId === row.uniqueId))
            ops.push({ OACCGHIHLBA: row.uniqueId });
    for (const row of newForges) {
        const old = oldForges.find(x => x.uniqueId === row.uniqueId);
        if (!old)
            ops.push({ OLCKALFILKK: row });
        else if (!(0, node_util_1.isDeepStrictEqual)(old, row))
            ops.push({ FEKCPKAPHHO: row });
    }
    for (const id of r.unlockedProjections)
        if (!before.unlockedProjections.includes(id))
            ops.push({ CDKJHJNFDIH: id });
    const oldProj = before.projections.map(projWire), newProj = r.projections.map(projWire);
    for (const row of oldProj)
        if (!newProj.some(x => x.uniqueId === row.uniqueId))
            ops.push({ DEKGKLGIDGI: row.uniqueId });
    for (const row of newProj) {
        const old = oldProj.find(x => x.uniqueId === row.uniqueId);
        if (!old)
            ops.push({ GOJINGMMAIL: row });
        else if (!(0, node_util_1.isDeepStrictEqual)(old, row))
            ops.push({ CPCJGHCGLIJ: row });
    }
    for (const [id, selected] of Object.entries(r.traits)) {
        if ((0, node_util_1.isDeepStrictEqual)(before.traits[id], selected))
            continue;
        for (const effectId of selected)
            ops.push({ HKHJJCMKKJE: { traitId: { effectId }, traitId_8: Number(id), JKMLJAIHDCD: true } });
    }
    ops.push(...extra);
    if (!ops.length)
        return;
    if (src === 8 && ops.some(x => x.HFCBOIOAECK))
        src = 9;
    return { GCPNIHHBGGD: [{ gridUpdateSrc: src, JKPJFKCBIEM: ops }] };
}
