"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.journeyHandlers = void 0;
exports.emitJourneyFinished = emitJourneyFinished;
exports.journeyOutcome = journeyOutcome;
exports.finishJourneyNode = finishJourneyNode;
const cmdId_1 = require("../../proto/cmdId");
const seasons_1 = require("../manager/seasons");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const avatar_mgr_1 = require("../manager/avatar_mgr");
const scene_mgr_1 = require("../manager/scene_mgr");
const battle_mgr_1 = require("../manager/battle_mgr");
const challenge_equipment_1 = require("../manager/challenge-equipment");
const MAX_AVATAR_BUFF_LEVEL = 15;
const lastEnded = new WeakMap();
function normalizeMember(raw) {
    if (typeof raw === 'number')
        return { id: raw, avatarType: 3, assistUid: 0 };
    if (raw && typeof raw === 'object') {
        const id = Number(raw.id ?? raw.avatarId ?? 0);
        const avatarType = Number(raw.avatarType ?? 3) || 3;
        const assistUid = Number(raw.assistUid ?? 0);
        return { id, avatarType, assistUid };
    }
    return { id: 0, avatarType: 3, assistUid: 0 };
}
function sameMember(a, b) {
    return (a.id === b.id &&
        a.avatarType === b.avatarType &&
        (a.assistUid || 0) === (b.assistUid || 0));
}
function memberKey(raw) {
    const m = normalizeMember(raw);
    return `${m.id}:${m.avatarType}:${m.assistUid || 0}`;
}
function toProtoMember(raw) {
    const m = normalizeMember(raw);
    const out = { id: m.id, avatarType: m.avatarType };
    if (m.assistUid)
        out.assistUid = m.assistUid;
    return out;
}
function resolveBattleAvatarId(s, raw) {
    const m = normalizeMember(raw);
    if (!Number.isInteger(m.id) || m.id <= 0)
        return 0;
    let id = m.id;
    if ((m.avatarType === 1 || m.avatarType === 9) && id >= 3000000)
        id = s.config.combat.rows.journeyTrials[id]?.id ?? 0;
    return (0, avatar_mgr_1.currentPathId)(s, id);
}
function memberBaseId(s, raw) {
    const battleId = resolveBattleAvatarId(s, raw);
    return battleId > 0 ? (0, scene_mgr_1.getBaseAvatarId)(battleId) : 0;
}
function toLineupAvatar(s, raw, slot, savedGear) {
    const m = normalizeMember(raw);
    const battleId = resolveBattleAvatarId(s, m);
    const trial = (m.avatarType === 1 || m.avatarType === 9)
        ? s.config.combat.rows.journeyTrials[m.id]
        : undefined;
    const json = s.data.getDataJson();
    const avatar = trial ? undefined : json.avatar(battleId);
    const level = trial?.level ?? avatar?.level ?? 80;
    const promotion = trial?.promotion ?? avatar?.promotion ?? 0;
    const out = {
        avatarId: m.id,
        avatarType: m.avatarType,
        slot,
        level,
        MDOJNENGCFE: promotion,
    };
    if (!trial && avatar) {
        const { cone, relics } = (0, challenge_equipment_1.battleEquipment)(json, battleId, savedGear);
        if (cone && cone.item_id > 0) {
            out.PAGPNOKLNOM = {
                ONIAFLNBNPN: 2000 + cone.internal_uid,
                JECHNDBEJCA: cone.item_id,
                AAGKEBFHLMC: cone.level,
                KPAHFGEFKEB: cone.promotion,
                GBJLLAJJEOL: cone.rank,
            };
        }
        if (relics.length) {
            const relicMap = {};
            for (const r of relics) {
                if (!r || r.relic_id <= 0)
                    continue;
                const rSlot = r.relic_id % 10;
                relicMap[rSlot] = {
                    ONIAFLNBNPN: 1 + r.internal_uid,
                    JECHNDBEJCA: r.relic_id,
                    AAGKEBFHLMC: r.level,
                    FEHAHIBPBDC: r.main_affix_id,
                    ELPGAFCJBAH: (r.sub_affixes ?? []).map((a) => ({
                        affixId: a.sub_affix_id,
                        cnt: a.count,
                        step: a.step,
                    })),
                };
            }
            if (Object.keys(relicMap).length)
                out.OKCGHKDMFAM = { MHKBNLPCNCD: relicMap };
        }
    }
    return out;
}
function routeOf(s, routeIdOrMap) {
    return s.config.combat.rows.routes.find((r) => r.ID === routeIdOrMap || r.Map === routeIdOrMap);
}
function resolveNode(route, raw) {
    if (!route)
        return undefined;
    const n = Number(raw);
    if (!Number.isInteger(n) || n <= 0)
        return undefined;
    if (n >= 1 && n <= route.Nodes.length)
        return { nodeId: n, challengeId: route.Nodes[n - 1] };
    const idx = route.Nodes.indexOf(n);
    if (idx >= 0)
        return { nodeId: idx + 1, challengeId: n };
    return undefined;
}
function nodeIdOf(route, challengeOrNodeId) {
    return resolveNode(route, challengeOrNodeId)?.nodeId ?? Number(challengeOrNodeId ?? 0);
}
function isFreeMember(s, group, raw) {
    const free = s.config.combat.rows.horiz.find((r) => r.ID === group)?.FreeAvatars ?? [];
    const m = normalizeMember(raw);
    const battleId = resolveBattleAvatarId(s, m);
    const baseId = battleId > 0 ? (0, scene_mgr_1.getBaseAvatarId)(battleId) : 0;
    return free.includes(m.id) || free.includes(battleId) || free.includes(baseId);
}
function avatarDuty(s, battleId) {
    const duties = s.config.combat.rows.journeyDuties;
    const direct = duties[String(battleId)] ?? duties[String((0, scene_mgr_1.getBaseAvatarId)(battleId))];
    if (direct === 1 || direct === 2 || direct === 3)
        return direct;
    const baseType = s.config.getAvatar(battleId)?.AvatarBaseType;
    if (baseType === 'Priest' || baseType === 'Knight')
        return 3;
    if (baseType === 'Shaman' || baseType === 'Warlock')
        return 2;
    return 1;
}
function avatarBuffLevelMap(j) {
    const levels = new Map();
    const bump = (raw) => {
        const m = normalizeMember(raw);
        if (m.id <= 0)
            return;
        const k = memberKey(m);
        levels.set(k, Math.min(MAX_AVATAR_BUFF_LEVEL, (levels.get(k) ?? 0) + 1));
    };
    for (const m of j.initBuffs ?? [])
        bump(m);
    for (const res of j.results.values()) {
        if (res?.MGCDMBNCNFK && res.GMIOEGOKAFB)
            bump(res.GMIOEGOKAFB);
    }
    return levels;
}
function buildJourneyAvatarBuffs(s, j, members, battleIds) {
    const rows = s.config.combat.rows;
    const season = rows.horiz.find((r) => r.ID === j.group);
    const bonusMap = new Map();
    for (const pair of season?.Bonus ?? []) {
        if (Array.isArray(pair) && pair.length >= 2)
            bonusMap.set(pair[0], pair[1]);
    }
    const levels = avatarBuffLevelMap(j);
    const out = [];
    for (let slot = 0; slot < members.length; slot++) {
        const m = members[slot];
        const battleId = battleIds[slot];
        if (!battleId)
            continue;
        const duty = avatarDuty(s, battleId);
        const enhanceLv = bonusMap.get(battleId) ?? bonusMap.get((0, scene_mgr_1.getBaseAvatarId)(battleId)) ?? 0;
        if (enhanceLv > 0) {
            const enh = rows.journeyEnhance.find((e) => e.Tag === duty && e.Level === enhanceLv);
            if (enh?.BuffID)
                out.push([slot, enh.BuffID]);
        }
        const inGameLv = Math.min(MAX_AVATAR_BUFF_LEVEL, levels.get(memberKey(m)) ?? 0);
        if (inGameLv > 0) {
            const buf = rows.journeyBuffs.find((b) => b.Tag === duty && b.Level === inGameLv);
            if (buf?.BuffID)
                out.push([slot, buf.BuffID]);
        }
    }
    return out;
}
function rollBuffCandidates(s, j, preferred = [], excludeKeys = new Set()) {
    const rows = s.config.combat.rows;
    const count = Math.max(1, rows.rules.journeyBuffCandidates || 4);
    const levels = avatarBuffLevelMap(j);
    const eligible = j.pool.filter((m) => (levels.get(memberKey(m)) ?? 0) < MAX_AVATAR_BUFF_LEVEL);
    if (!eligible.length)
        return [];
    const target = Math.min(count, eligible.length);
    const prefSet = new Set(preferred.map(memberKey));
    const bonusIds = new Set((rows.horiz.find((r) => r.ID === j.group)?.Bonus ?? []).map((p) => p[0]));
    const weightOf = (m) => {
        if (prefSet.has(memberKey(m)))
            return 60;
        const bid = resolveBattleAvatarId(s, m);
        return bonusIds.has(bid) || bonusIds.has((0, scene_mgr_1.getBaseAvatarId)(bid)) ? 60 : 50;
    };
    const draw = (bucket, need) => {
        const pool = bucket.slice();
        const picked = [];
        while (picked.length < need && pool.length) {
            const total = pool.reduce((acc, m) => acc + weightOf(m), 0);
            let roll = Math.random() * total;
            let idx = 0;
            for (let i = 0; i < pool.length; i++) {
                roll -= weightOf(pool[i]);
                if (roll <= 0) {
                    idx = i;
                    break;
                }
            }
            picked.push(pool.splice(idx, 1)[0]);
        }
        return picked;
    };
    const fresh = eligible.filter((m) => !excludeKeys.has(memberKey(m)));
    if (fresh.length >= target)
        return draw(fresh, target);
    const picked = draw(fresh, fresh.length);
    const pickedKeys = new Set(picked.map(memberKey));
    const rest = eligible.filter((m) => !pickedKeys.has(memberKey(m)));
    return [...picked, ...draw(rest, target - picked.length)];
}
function normalizeJourney(s, run) {
    if (!run)
        return undefined;
    const route = routeOf(s, run.route ?? run.map);
    const pool = (run.pool ?? []).map(normalizeMember);
    const teams = new Map();
    if (run.teams instanceof Map) {
        for (const [k, list] of run.teams) {
            const nid = nodeIdOf(route, k);
            if (nid > 0)
                teams.set(nid, (list ?? []).map(normalizeMember));
        }
    }
    const results = new Map();
    if (run.results instanceof Map) {
        for (const [k, res] of run.results) {
            const nid = nodeIdOf(route, k);
            if (nid > 0 && res)
                results.set(nid, { ...res, CDMFHNGEFCN: nid });
        }
    }
    const initBuffs = (run.initBuffs ?? []).map(normalizeMember);
    const pendingBuffs = (run.pendingBuffs ?? [])
        .filter((p) => p && Array.isArray(p.candidates) && p.candidates.length > 0)
        .map((p) => ({
        nodeId: Number(p.nodeId) || 0,
        candidates: p.candidates.map(normalizeMember),
    }));
    const updated = {
        ...run,
        route: route?.ID ?? run.route,
        pool,
        teams,
        results,
        used: new Map(),
        initBuffs,
        pendingBuffs,
        buffRefresh: Number(run.buffRefresh ?? 0) || 0,
        startBest: run.startBest ? { regular: run.startBest.regular || 0, color: run.startBest.color || 0 } : undefined,
    };
    updated.used = recomputeUsed(s, updated);
    return updated;
}
function recomputeUsed(s, j) {
    const used = new Map();
    for (const res of j.results.values()) {
        if (!res?.MGCDMBNCNFK)
            continue;
        const lineup = res.OADDJIHHFLD?.MNABNJOEHLF ?? [];
        for (const unit of lineup) {
            const m = normalizeMember(unit);
            const base = memberBaseId(s, m);
            if (base > 0)
                used.set(base, (used.get(base) ?? 0) + 1);
        }
    }
    return used;
}
function get(s) {
    const run = (0, seasons_1.progress)(s).journey;
    if (run?.group !== (0, seasons_1.selected)(s, 'journey'))
        return undefined;
    return normalizeJourney(s, run);
}
function pendingBuffProto(j) {
    const head = j.pendingBuffs?.[0];
    if (!head?.candidates?.length)
        return undefined;
    return {
        LNFJMBABGGH: head.candidates.map(toProtoMember),
        PAHPDBKIBBK: j.buffRefresh ?? 0,
    };
}
function view(s, j) {
    if (!j)
        return;
    const out = {
        IMNGBHHAKAN: j.group,
        NECCJMBJNEN: j.map,
        OLNPADIMCEO: j.pool.map(toProtoMember),
        EDMACDEKJIC: (j.initBuffs ?? []).map(toProtoMember),
        MJOLCFJJJFH: [...j.teams].map(([nodeId, members]) => ({
            CDMFHNGEFCN: nodeId,
            KHBJOAHCCCE: members.map(toProtoMember),
        })),
        NPMDIFGMOOD: [...j.results.values()],
        PAHPDBKIBBK: j.buffRefresh ?? 0,
    };
    if (j.startBest) {
        out.LGOLKJKCNAF = {
            DNFNGHJDOKD: j.startBest.regular,
            JMFAMMBGICA: j.startBest.color,
        };
    }
    const pending = pendingBuffProto(j);
    if (pending)
        out.GKOJIOBCJLA = pending;
    return out;
}
function history(s, targetGroup) {
    const rows = s.config.combat.rows;
    const group = targetGroup || (0, seasons_1.selected)(s, 'journey');
    const season = rows.horiz.find((r) => r.ID === group);
    const groupRoutes = season ? rows.routes.filter((r) => season.Groups.includes(r.ID)) : rows.routes;
    const saved = (0, seasons_1.progress)(s);
    const completed = groupRoutes
        .map((route) => {
        const results = route.Nodes.flatMap((challengeId, idx) => {
            const nodeId = idx + 1;
            const rec = saved.records.get('journey:' + group + ':' + challengeId);
            if (!rec)
                return [];
            const nodeRow = rows.nodes.find((n) => n.ID === challengeId);
            const stat = nodeRow ? rows.journeyTargets[nodeRow.Target1]?.stat : undefined;
            const regularProgress = stat === 'Unlimited'
                ? (rec.passed ? 1 : 0)
                : (rec.metric ?? (stat === 'Fiction' ? (rec.scores?.[0] ?? 0) : rec.rounds));
            const colorProgress = rec.colorMetric
                ?? (stat === 'Unlimited' ? rec.rounds : regularProgress);
            const members = rec.members?.[0]
                ?? (rec.teams?.[0] ?? []).map((id) => ({ id, avatarType: 3, assistUid: 0 }));
            const lineup = members.length
                ? { MNABNJOEHLF: members.map((m, slot) => toLineupAvatar(s, m, slot, rec.gear?.[0])) }
                : undefined;
            const entry = {
                CDMFHNGEFCN: nodeId,
                MGCDMBNCNFK: rec.passed,
                FLLAGKNOAPO: regularProgress,
                MEANKLMFIFM: colorProgress,
                PMDOKHGAEKC: !!rec.colorPassed,
                OADDJIHHFLD: lineup,
            };
            if (rec.journeyBuffLevels?.length) {
                entry.CKCNKDCMPAH = rec.journeyBuffLevels.map(([id, lv]) => ({
                    ILHPFNCIOJN: id,
                    EEMHFHHKNEF: lv,
                }));
            }
            return [entry];
        });
        const savedTimes = saved.journeyMapTimes?.get(group + ':' + route.ID) ?? 0;
        const challengeTimes = Math.max(savedTimes, results.length ? 1 : 0);
        return { NECCJMBJNEN: route.ID, PMMCAGHMBNN: results, ONKANHIJFFH: challengeTimes };
    })
        .filter((m) => m.PMMCAGHMBNN.length);
    const claimed = saved.journeyClaims.get(group) ?? [];
    const byPool = (pool) => rows.journeyRewards
        .filter((x) => x.Pool === pool && claimed.includes(x.RewardID))
        .map((x) => x.Stars);
    const count = (color) => Math.max(0, ...completed.map((row) => {
        const route = routeOf(s, row.NECCJMBJNEN);
        const cleared = new Set(row.PMMCAGHMBNN
            .filter((x) => (color ? x.PMDOKHGAEKC : x.MGCDMBNCNFK))
            .map((x) => route.Nodes[x.CDMFHNGEFCN - 1]));
        const redundant = route.Branches.reduce((n, branch) => n + Math.max(0, branch.filter((id) => cleared.has(id)).length - 1), 0);
        return cleared.size - redundant;
    }));
    const stars = count(false), color = count(true);
    return {
        IMNGBHHAKAN: group,
        LKCLJIAEGGG: completed,
        AECBNIPHAFK: stars,
        KDBDDJIFCFC: color,
        EKAFFBBEFGB: byPool(season?.RegularReward),
        JNKFIGIPOLK: byPool(season?.ColorReward),
        GIBCKJEKFLD: stars >= rows.rules.journeyMaxStars,
        MPJPPCACMCD: color >= rows.rules.journeyMaxColor,
    };
}
function controller(s) {
    const r = (0, challenge_mgr_1.currentRun)(s), j = get(s);
    if (r?.kind !== 'journey' || !j)
        return;
    const route = routeOf(s, j.route);
    const nodeId = nodeIdOf(route, r.id);
    const out = {
        IMNGBHHAKAN: j.group,
        NECCJMBJNEN: j.map,
        CDMFHNGEFCN: nodeId,
        DGAJAEMIAAI: r.id,
    };
    if (r.journeySettlement?.BPIKCFAJEPL && r.journeySettlement?.HDJKGFKPBGN)
        out.CGMCKBGFDMJ = r.journeySettlement;
    return out;
}
function validPool(s, j, pool) {
    const rows = s.config.combat.rows;
    const route = routeOf(s, j.route);
    const rule = rows.difficulty.find((d) => d.ID === route?.Difficulty);
    if (!rule || pool.length < rule.Min || pool.length > rule.Max)
        return false;
    const season = rows.horiz.find((x) => x.ID === j.group);
    if (!season)
        return false;
    const paths = ['', 'Warrior', 'Rogue', 'Mage', 'Shaman', 'Warlock', 'Knight', 'Priest', 'Memory', 'Elation', 'Finality'];
    const types = ['Physical', 'Fire', 'Ice', 'Thunder', 'Wind', 'Quantum', 'Imaginary'];
    const seen = new Set();
    for (const m of pool) {
        const battleId = resolveBattleAvatarId(s, m);
        const baseId = battleId > 0 ? (0, scene_mgr_1.getBaseAvatarId)(battleId) : 0;
        if (battleId <= 0 || seen.has(baseId))
            return false;
        const cfg = s.config.getAvatar(battleId);
        const trial = season.TrialAvatars.includes(m.id) && (m.avatarType === 1 || m.avatarType === 9);
        if (!trial && (![3, 4, 8, 9].includes(m.avatarType) || !s.data.getDataJson().avatar(battleId)))
            return false;
        const pathIdx = cfg ? paths.indexOf(cfg.AvatarBaseType) : -1;
        const typeIdx = cfg ? types.indexOf(cfg.DamageType) : -1;
        if (!cfg ||
            (!trial &&
                !isFreeMember(s, j.group, m) &&
                ((pathIdx > 0 && season.ExcludePaths.includes(pathIdx * 2)) ||
                    (typeIdx >= 0 && season.ExcludeTypes.includes(2 * (1 << typeIdx))))))
            return false;
        seen.add(baseId);
    }
    return true;
}
function collectRollbackNodes(route, requestedNodeIds) {
    const target = new Set();
    for (const raw of requestedNodeIds ?? []) {
        const res = resolveNode(route, raw);
        if (res)
            target.add(res.nodeId);
    }
    let grew = true;
    while (grew) {
        grew = false;
        for (const [idx, cid] of route.Nodes.entries()) {
            const nid = idx + 1;
            if (target.has(nid))
                continue;
            const reqs = route.Requires[cid] ?? [];
            if (reqs.some((prevCid) => target.has(nodeIdOf(route, prevCid)))) {
                target.add(nid);
                grew = true;
            }
        }
    }
    return [...target].sort((a, b) => a - b);
}
function validateLineupMembers(s, j, members) {
    if (!j || !members?.length)
        return undefined;
    const battleIds = members.map((m) => resolveBattleAvatarId(s, m));
    const trialIds = new Set();
    members.forEach((m, i) => {
        if ((m.avatarType === 1 || m.avatarType === 9) && s.config.combat.rows.journeyTrials[m.id]?.id === battleIds[i])
            trialIds.add(battleIds[i]);
    });
    if (!(0, challenge_mgr_1.validTeams)(s, [{ lineup: battleIds, buffId: 0 }], trialIds))
        return undefined;
    const inPool = members.every((m) => {
        const baseId = memberBaseId(s, m);
        return j.pool.some((pm) => memberBaseId(s, pm) === baseId && sameMember(pm, m));
    });
    if (!inPool)
        return undefined;
    return { battleIds, trialIds };
}
function hasPrecondition(j, route, challengeId, excluded) {
    const pre = route.Requires[challengeId];
    if (!pre)
        return false;
    if (!pre.length)
        return true;
    return pre.some((cid) => {
        const nid = nodeIdOf(route, cid);
        return !excluded.has(nid) && !!j.results.get(nid)?.MGCDMBNCNFK;
    });
}
function energyAvailable(s, j, members, freedNodes) {
    const maxEnergy = s.config.combat.rows.rules.journeyEnergy;
    const used = new Map();
    for (const [nid, res] of j.results) {
        if (freedNodes.has(nid) || !res?.MGCDMBNCNFK)
            continue;
        for (const unit of res.OADDJIHHFLD?.MNABNJOEHLF ?? []) {
            const base = memberBaseId(s, unit);
            if (base > 0)
                used.set(base, (used.get(base) ?? 0) + 1);
        }
    }
    return members.every((m) => (used.get(memberBaseId(s, m)) ?? 0) < maxEnergy);
}
function planStart(s, j, rawNode, members) {
    if (!j)
        return undefined;
    const route = routeOf(s, j.route);
    const resolved = resolveNode(route, rawNode);
    if (!resolved)
        return undefined;
    const teamCheck = validateLineupMembers(s, j, members);
    if (!teamCheck)
        return undefined;
    const { nodeId, challengeId } = resolved;
    const conflicts = new Set();
    for (const branch of route.Branches) {
        if (!branch.includes(challengeId))
            continue;
        for (const siblingCid of branch) {
            if (siblingCid === challengeId)
                continue;
            const siblingNid = nodeIdOf(route, siblingCid);
            if (j.results.get(siblingNid)?.MGCDMBNCNFK) {
                for (const nid of collectRollbackNodes(route, [siblingNid])) {
                    if (j.results.has(nid))
                        conflicts.add(nid);
                }
            }
        }
    }
    if (!hasPrecondition(j, route, challengeId, conflicts))
        return undefined;
    const freed = new Set(conflicts);
    if (j.results.has(nodeId))
        freed.add(nodeId);
    if (!energyAvailable(s, j, members, freed)) {
        const descendants = collectRollbackNodes(route, [nodeId])
            .filter((nid) => nid !== nodeId && j.results.has(nid));
        if (!descendants.length)
            return undefined;
        for (const nid of descendants) {
            conflicts.add(nid);
            freed.add(nid);
        }
        if (!hasPrecondition(j, route, challengeId, conflicts) || !energyAvailable(s, j, members, freed))
            return undefined;
    }
    return {
        route,
        nodeId,
        challengeId,
        members,
        battleIds: teamCheck.battleIds,
        trialIds: teamCheck.trialIds,
        conflicts: [...conflicts].sort((a, b) => a - b),
    };
}
function canSaveTeam(s, j, rawNode, members) {
    if (!j)
        return undefined;
    const route = routeOf(s, j.route);
    const resolved = resolveNode(route, rawNode);
    if (!resolved)
        return undefined;
    const teamCheck = validateLineupMembers(s, j, members);
    if (!teamCheck)
        return undefined;
    const freed = new Set();
    if (j.results.has(resolved.nodeId))
        freed.add(resolved.nodeId);
    if (!energyAvailable(s, j, members, freed)) {
        const descendants = collectRollbackNodes(route, [resolved.nodeId])
            .filter((nid) => nid !== resolved.nodeId && j.results.has(nid));
        for (const nid of descendants)
            freed.add(nid);
        if (!energyAvailable(s, j, members, freed))
            return undefined;
    }
    return { route, ...resolved, members, ...teamCheck };
}
const ok = (s, cmd, fields = {}) => s.sendRsp(cmd, { JKCOAIGJMMM: 0, ...fields });
const fail = (s, cmd) => s.sendRsp(cmd, { JKCOAIGJMMM: 2801 });
async function emitJourneyFinished(s, ended) {
    if (!ended)
        return;
    lastEnded.set(s, { group: ended.group, map: ended.map });
    await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { IIJLEGHAGGD: history(s) });
    await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, {
        ELIDOKIECMG: { IMNGBHHAKAN: ended.group, NECCJMBJNEN: ended.map },
    });
}
async function start(req, s) {
    const group = (0, seasons_1.selected)(s, 'journey'), map = req.NECCJMBJNEN;
    const rows = s.config.combat.rows;
    const route = routeOf(s, map);
    const season = rows.horiz.find((r) => r.ID === group);
    if (s.battle ||
        (0, challenge_mgr_1.currentRun)(s) ||
        get(s) ||
        req.IMNGBHHAKAN !== group ||
        !route ||
        !season?.Groups.includes(route.ID))
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizScRsp);
    const pool = (req.OBGCLMAALOF ?? []).map((a) => normalizeMember(a?.MLFLPFMLKNF ?? a));
    const before = history(s, group);
    const j = {
        group,
        route: route.ID,
        map,
        pool,
        teams: new Map(),
        results: new Map(),
        used: new Map(),
        initBuffs: [],
        pendingBuffs: [],
        buffRefresh: 0,
        startBest: { regular: before.AECBNIPHAFK, color: before.KDBDDJIFCFC },
    };
    if (!validPool(s, j, pool))
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizScRsp);
    const initCount = Math.max(0, rows.rules.journeyInitBuff ?? 1);
    for (let i = 0; i < initCount; i++) {
        const candidates = rollBuffCandidates(s, j);
        if (candidates.length)
            j.pendingBuffs.push({ nodeId: 0, candidates });
    }
    lastEnded.delete(s);
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = j;
    });
    await ok(s, cmdId_1.CmdID.CmdStartChallengeHorizScRsp, { KHFHNDEBGDH: view(s, j) });
}
async function saveTeam(req, s) {
    const j = get(s), rawNode = req.KGOLCEDGCLA?.CDMFHNGEFCN;
    const members = (req.KGOLCEDGCLA?.KHBJOAHCCCE ?? []).map(normalizeMember);
    const active = (0, challenge_mgr_1.currentRun)(s);
    const check = !s.battle && (!active || (active.kind === 'journey' && active.status !== 1))
        && canSaveTeam(s, j, rawNode, members);
    if (!check)
        return fail(s, cmdId_1.CmdID.CmdSetChallengeHorizLineupScRsp);
    const teams = new Map(j.teams);
    teams.set(check.nodeId, check.members);
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = { ...j, teams };
    });
    await ok(s, cmdId_1.CmdID.CmdSetChallengeHorizLineupScRsp);
}
async function startNode(req, s) {
    let j = get(s);
    const lineup = req.KGOLCEDGCLA;
    const rawNode = req.CDMFHNGEFCN || lineup?.CDMFHNGEFCN;
    const route = j ? routeOf(s, j.route) : undefined;
    const preResolved = resolveNode(route, rawNode);
    if (lineup?.CDMFHNGEFCN && nodeIdOf(route, lineup.CDMFHNGEFCN) !== preResolved?.nodeId)
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizNodeScRsp);
    const members = lineup?.KHBJOAHCCCE?.length
        ? lineup.KHBJOAHCCCE.map(normalizeMember)
        : (preResolved ? j?.teams.get(preResolved.nodeId) : undefined) ?? [];
    const active = (0, challenge_mgr_1.currentRun)(s);
    const check = !s.battle && (!active || (active.kind === 'journey' && active.status !== 1))
        && planStart(s, j, rawNode, members);
    if (!check)
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizNodeScRsp);
    if (check.conflicts.length) {
        const results = new Map(j.results);
        const clearedSet = new Set(check.conflicts);
        for (const nid of check.conflicts)
            results.delete(nid);
        const pendingBuffs = (j.pendingBuffs ?? []).filter((p) => !clearedSet.has(p.nodeId));
        j = { ...j, results, pendingBuffs };
        j.used = recomputeUsed(s, j);
        (0, seasons_1.changeProgress)(s, (d) => {
            d.journey = j;
        });
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, {
            BDDHIMKCNNK: { CPOCNHJAPOP: check.conflicts },
        });
    }
    const run = (0, challenge_mgr_1.journeyRun)(s, j.group, check.challengeId, check.battleIds, check.trialIds);
    if (!run)
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizNodeScRsp);
    run.journeyNodeId = check.nodeId;
    run.journeyMembers = check.members;
    run.journeyOldNode = j.results.get(check.nodeId);
    run.journeyAvatarBuffs = buildJourneyAvatarBuffs(s, j, check.members, check.battleIds);
    if (!(0, challenge_mgr_1.activate)(s, run))
        return fail(s, cmdId_1.CmdID.CmdStartChallengeHorizNodeScRsp);
    (0, battle_mgr_1.clearTechniques)(s);
    const teams = new Map(j.teams);
    teams.set(check.nodeId, check.members);
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = { ...j, teams };
    });
    await s.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        lineup: (0, challenge_mgr_1.phaseLineup)(run),
        scene: run.scene,
        reason: 0,
    });
    await ok(s, cmdId_1.CmdID.CmdStartChallengeHorizNodeScRsp, { AAAHKPNPMIF: controller(s) });
}
function journeyOutcome(s, r, req) {
    const stats = req.stt ?? {};
    const rows = s.config.combat.rows.journeyTargets;
    const ids = r.phases[0].targets;
    const won = req.endStatus === 1;
    const counters = new Map();
    for (const t of Object.values(stats.battleTargetInfo ?? {}).flatMap((x) => x.battleTargetList ?? [])) {
        if (t && Object.hasOwn(t, 'progress') && Number.isInteger(t.progress) && t.progress >= 0)
            counters.set(t.id, Math.max(counters.get(t.id) ?? 0, t.progress));
    }
    const rounds = Object.hasOwn(stats, 'roundCnt') ? stats.roundCnt : undefined;
    const waves = Math.max(stats.cocoonDeadWave || 0, counters.get(ids[0]) || 0, counters.get(ids[1]) || 0);
    const score = Math.min(40000, Math.max(stats.challengeScore || 0, counters.get(10003) || 0, rows[ids[0]].stat === 'Fiction' ? Math.max(...ids.map((id) => counters.get(id) || 0)) : 0));
    function reached(id) {
        const t = rows[id];
        let value;
        switch (t.stat) {
            case 'Turnlimit':
                if (!won)
                    return false;
                value = rounds ?? counters.get(id) ?? counters.get(ids[0]);
                break;
            case 'Wave':
                value = waves || undefined;
                break;
            case 'Fiction':
                value = score;
                break;
            case 'Unlimited':
                if (t.passTarget)
                    value = counters.get(id) || Number(won);
                else {
                    if (!won)
                        return false;
                    value = counters.get(id) || rounds;
                }
        }
        if (value === undefined)
            return won && t.passTarget;
        return t.op === 'gte' ? value >= t.value : value <= t.value;
    }
    const passed = req.endStatus !== 3 && reached(ids[0]);
    const color = passed && reached(ids[1]);
    const stat = rows[ids[0]].stat;
    const regularProgress = stat === 'Fiction'
        ? score
        : stat === 'Wave'
            ? waves
            : stat === 'Unlimited'
                ? (counters.get(ids[0]) ?? (passed ? 1 : 0))
                : (rounds ?? counters.get(ids[0]) ?? 0);
    const colorProgress = stat === 'Fiction'
        ? score
        : stat === 'Wave'
            ? waves
            : stat === 'Unlimited'
                ? (counters.get(ids[1]) ?? rounds ?? 0)
                : (rounds ?? counters.get(ids[1]) ?? 0);
    const metric = stat === 'Fiction' ? score : stat === 'Wave' ? waves : (rounds ?? 0);
    return { passed, color, metric, regularProgress, colorProgress, score };
}
function commitNodeResult(s, j, r, nodeId, result, members, battleIds, metric, colorProgress, score, triggerBuff) {
    const results = new Map(j.results);
    results.set(nodeId, result);
    const pendingBuffs = (j.pendingBuffs ?? []).slice();
    const updated = { ...j, results, pendingBuffs };
    updated.used = recomputeUsed(s, updated);
    if (triggerBuff && !result.GMIOEGOKAFB && !pendingBuffs.some((p) => p.nodeId === nodeId)) {
        const candidates = rollBuffCandidates(s, updated, members);
        if (candidates.length)
            pendingBuffs.push({ nodeId, candidates });
    }
    const levels = avatarBuffLevelMap(updated);
    const buffPairs = [];
    for (let i = 0; i < members.length; i++) {
        const lv = levels.get(memberKey(members[i])) ?? 0;
        if (lv > 0 && battleIds[i] > 0)
            buffPairs.push([battleIds[i], lv]);
    }
    const gear = (0, challenge_equipment_1.captureEquipment)(s, battleIds);
    const key = (0, challenge_mgr_1.recordKey)(r);
    const color = !!result.PMDOKHGAEKC;
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = updated;
        const old = d.records.get(key);
        const stat = s.config.combat.rows.journeyTargets[r.targets[0]].stat;
        const countUp = stat === 'Wave' || stat === 'Fiction';
        const betterMetric = old && (countUp ? metric > (old.metric ?? 0) : metric < (old.metric ?? old.rounds));
        if (!old ||
            (old.metric == null && !old.targets?.length) ||
            (color && !old.colorPassed) ||
            (color === !!old.colorPassed &&
                (betterMetric || (old.metric === metric && r.rounds[0] < old.rounds)))) {
            d.records.set(key, {
                passed: true,
                colorPassed: color,
                rounds: r.rounds[0],
                teams: [battleIds],
                members: [members],
                gear: [gear],
                scores: [score],
                stars: 0,
                targets: r.targets.slice(0, color ? 2 : 1),
                buffs: [],
                deaths: r.deaths[0],
                metric,
                colorMetric: colorProgress,
                journeyBuffLevels: buffPairs,
            });
        }
    });
    return updated;
}
async function finishJourneyNode(s, r, req) {
    const j = get(s);
    if (!j)
        return;
    const route = routeOf(s, j.route);
    const nodeId = r.journeyNodeId ?? nodeIdOf(route, r.id);
    const battleIds = r.phases[0].lineup;
    const members = (r.journeyMembers?.length
        ? r.journeyMembers
        : (j.teams.get(nodeId) ?? battleIds.map((id) => ({ id, avatarType: 3 })))).map(normalizeMember);
    const { passed, color, metric, regularProgress, colorProgress, score } = journeyOutcome(s, r, req);
    r.status = passed ? 2 : 3;
    r.scores[0] = score;
    const oldNode = r.journeyOldNode ?? j.results.get(nodeId);
    const result = {
        CDMFHNGEFCN: nodeId,
        FLLAGKNOAPO: regularProgress,
        MEANKLMFIFM: colorProgress,
        JPPKLEIPKAN: req.endStatus,
        MGCDMBNCNFK: passed,
        PMDOKHGAEKC: color,
        OADDJIHHFLD: { MNABNJOEHLF: members.map((m, slot) => toLineupAvatar(s, m, slot)) },
    };
    if (oldNode && passed) {
        if (oldNode.GMIOEGOKAFB)
            result.GMIOEGOKAFB = toProtoMember(oldNode.GMIOEGOKAFB);
        r.journeyFirstClear = false;
        r.journeySettlement = {
            CDMFHNGEFCN: nodeId,
            BPIKCFAJEPL: result,
            HDJKGFKPBGN: oldNode,
        };
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { CGMCKBGFDMJ: r.journeySettlement });
        return;
    }
    delete r.journeySettlement;
    if (passed) {
        r.journeyFirstClear = true;
        const updated = commitNodeResult(s, j, r, nodeId, result, members, battleIds, metric, colorProgress, score, true);
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { FOPPJGIPOLF: { ABNAJKNENOJ: result } });
        const pending = pendingBuffProto(updated);
        if (pending)
            await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { GKOJIOBCJLA: pending });
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { IIJLEGHAGGD: history(s) });
    }
    else {
        r.journeyFirstClear = false;
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { FOPPJGIPOLF: { ABNAJKNENOJ: result } });
    }
}
function checkNode(req, s) {
    const j = get(s);
    const route = j && routeOf(s, j.route);
    const position = resolveNode(route, req.CDMFHNGEFCN || req.KGOLCEDGCLA?.CDMFHNGEFCN);
    const current = (0, challenge_mgr_1.currentRun)(s);
    if (req.KGOLCEDGCLA?.CDMFHNGEFCN && nodeIdOf(route, req.KGOLCEDGCLA.CDMFHNGEFCN) !== position?.nodeId)
        return fail(s, cmdId_1.CmdID.CmdCheckChallengeHorizNodeScRsp);
    if (!j || !position || s.battle || (current && (current.kind !== 'journey' || current.status === 1)))
        return fail(s, cmdId_1.CmdID.CmdCheckChallengeHorizNodeScRsp);
    const list = req.KGOLCEDGCLA?.KHBJOAHCCCE;
    const lineup = list?.length ? list.map(normalizeMember) : (j.teams.get(position.nodeId) ?? []);
    const check = planStart(s, j, position.nodeId, lineup);
    if (!check)
        return fail(s, cmdId_1.CmdID.CmdCheckChallengeHorizNodeScRsp);
    return ok(s, cmdId_1.CmdID.CmdCheckChallengeHorizNodeScRsp, { AGOCDNJGJBG: check.conflicts });
}
async function claimJourney(req, s) {
    const rows = s.config.combat.rows;
    const group = (0, seasons_1.selected)(s, 'journey');
    const season = rows.horiz.find((x) => x.ID === group);
    const id = req.JBFGHGAHEIK || 0;
    if (!season || (req.IMNGBHHAKAN && req.IMNGBHHAKAN !== group))
        return fail(s, cmdId_1.CmdID.CmdTakeChallengeHorizRewardScRsp);
    const stats = history(s, group);
    const claimed = new Set((0, seasons_1.progress)(s).journeyClaims.get(group) ?? []);
    const rewards = rows.journeyRewards.filter((x) => {
        const color = x.Pool === season.ColorReward;
        if (x.Pool !== season.RegularReward && !color)
            return false;
        const match = !id || id === x.RewardID || id === x.Pool || id === (color ? 2 : 1);
        return match && !claimed.has(x.RewardID) && x.Stars <= (color ? stats.KDBDDJIFCFC : stats.AECBNIPHAFK);
    });
    if (!rewards.length)
        return fail(s, cmdId_1.CmdID.CmdTakeChallengeHorizRewardScRsp);
    for (const row of rewards)
        claimed.add(row.RewardID);
    (0, seasons_1.changeProgress)(s, (d) => d.journeyClaims.set(group, [...claimed]));
    await ok(s, cmdId_1.CmdID.CmdTakeChallengeHorizRewardScRsp, {
        DJOBNPIAEJP: rewards.map((x) => ({
            AEPNOLALLCB: x.Stars,
            ENGHMIAMPLG: { itemList: rows.rewards[x.RewardID] },
        })),
    });
    await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { IIJLEGHAGGD: history(s, group) });
}
async function chooseAvatarBuff(req, s) {
    const j = get(s);
    const head = j?.pendingBuffs?.[0];
    if (!j || !head || s.battle || !req?.GMIOEGOKAFB)
        return fail(s, cmdId_1.CmdID.CmdSelectChallengeHorizHelperScRsp);
    const chosen = normalizeMember(req.GMIOEGOKAFB);
    const valid = head.candidates.find((c) => sameMember(c, chosen));
    if (!valid)
        return fail(s, cmdId_1.CmdID.CmdSelectChallengeHorizHelperScRsp);
    const initBuffs = (j.initBuffs ?? []).slice();
    const results = new Map(j.results);
    if (head.nodeId === 0) {
        initBuffs.push(valid);
    }
    else {
        const nodeRes = results.get(head.nodeId);
        if (nodeRes)
            results.set(head.nodeId, { ...nodeRes, GMIOEGOKAFB: toProtoMember(valid) });
        else
            initBuffs.push(valid);
    }
    const pendingBuffs = (j.pendingBuffs ?? []).slice(1);
    const updated = { ...j, initBuffs, results, pendingBuffs };
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = updated;
    });
    return ok(s, cmdId_1.CmdID.CmdSelectChallengeHorizHelperScRsp, { KHFHNDEBGDH: view(s, updated) });
}
async function refreshAvatarBuff(_req, s) {
    const j = get(s);
    const head = j?.pendingBuffs?.[0];
    const maxRefresh = Math.max(0, s.config.combat.rows.rules.journeyBuffRefreshMax ?? 3);
    const usedRefresh = j?.buffRefresh ?? 0;
    if (!j || !head || s.battle || usedRefresh >= maxRefresh)
        return fail(s, cmdId_1.CmdID.CmdGetChallengeHorizHelpScRsp);
    const prevKeys = new Set(head.candidates.map(memberKey));
    const preferred = head.nodeId > 0 ? (j.teams.get(head.nodeId) ?? []) : [];
    const candidates = rollBuffCandidates(s, j, preferred, prevKeys);
    if (!candidates.length)
        return fail(s, cmdId_1.CmdID.CmdGetChallengeHorizHelpScRsp);
    const nextRefresh = usedRefresh + 1;
    const pendingBuffs = [{ nodeId: head.nodeId, candidates }, ...(j.pendingBuffs ?? []).slice(1)];
    const updated = { ...j, pendingBuffs, buffRefresh: nextRefresh };
    (0, seasons_1.changeProgress)(s, (d) => {
        d.journey = updated;
    });
    const pending = {
        LNFJMBABGGH: candidates.map(toProtoMember),
        PAHPDBKIBBK: nextRefresh,
    };
    return ok(s, cmdId_1.CmdID.CmdGetChallengeHorizHelpScRsp, {
        PAHPDBKIBBK: nextRefresh,
        GKOJIOBCJLA: pending,
    });
}
const journeyHandlers = (restoreWorld) => [
    {
        cmdId: cmdId_1.CmdID.CmdLeaveChallengeHorizNodeCsReq,
        action: async (_, s) => {
            if (!(0, challenge_mgr_1.currentRun)(s) && get(s))
                return ok(s, cmdId_1.CmdID.CmdLeaveChallengeHorizNodeScRsp);
            const run = (0, challenge_mgr_1.currentRun)(s);
            if (run?.kind !== 'journey')
                return fail(s, cmdId_1.CmdID.CmdLeaveChallengeHorizNodeScRsp);
            delete run.journeySettlement;
            await restoreWorld(s);
            return ok(s, cmdId_1.CmdID.CmdLeaveChallengeHorizNodeScRsp);
        },
    },
    {
        cmdId: cmdId_1.CmdID.CmdConfirmChallengeHorizSettleCsReq,
        action: async (req, s) => {
            const j = get(s);
            const run = (0, challenge_mgr_1.currentRun)(s);
            if (!j || s.battle || (run && (run.kind !== 'journey' || run.status === 1)))
                return fail(s, cmdId_1.CmdID.CmdConfirmChallengeHorizSettleScRsp);
            const pending = run?.journeySettlement;
            if (run && pending?.BPIKCFAJEPL && pending?.HDJKGFKPBGN) {
                const isOverride = !!req?.IOBCIMIPEOM;
                delete run.journeySettlement;
                if (isOverride) {
                    const res = pending.BPIKCFAJEPL;
                    const nodeId = pending.CDMFHNGEFCN;
                    const battleIds = run.phases[0].lineup;
                    const members = (run.journeyMembers?.length
                        ? run.journeyMembers
                        : (j.teams.get(nodeId) ?? battleIds.map((id) => ({ id, avatarType: 3 })))).map(normalizeMember);
                    const stat = s.config.combat.rows.journeyTargets[run.targets[0]].stat;
                    const metric = stat === 'Fiction' || stat === 'Wave'
                        ? (res.FLLAGKNOAPO ?? 0)
                        : run.rounds[0];
                    commitNodeResult(s, j, run, nodeId, res, members, battleIds, metric, res.MEANKLMFIFM ?? run.rounds[0], run.scores[0] ?? 0, false);
                    run.journeyOldNode = res;
                    await ok(s, cmdId_1.CmdID.CmdConfirmChallengeHorizSettleScRsp);
                    await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, {
                        FOPPJGIPOLF: { ABNAJKNENOJ: res },
                    });
                    await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, {
                        IIJLEGHAGGD: history(s),
                    });
                    return;
                }
                return ok(s, cmdId_1.CmdID.CmdConfirmChallengeHorizSettleScRsp);
            }
            return ok(s, cmdId_1.CmdID.CmdConfirmChallengeHorizSettleScRsp);
        },
    },
    {
        cmdId: cmdId_1.CmdID.CmdGetChallengeHorizDataCsReq,
        action: (_, s) => {
            const summary = history(s);
            const allGroups = s.config.combat.rows.horiz.map((g) => {
                const h = g.ID === summary.IMNGBHHAKAN ? summary : history(s, g.ID);
                return {
                    IMNGBHHAKAN: h.IMNGBHHAKAN,
                    AECBNIPHAFK: h.AECBNIPHAFK,
                    KDBDDJIFCFC: h.KDBDDJIFCFC,
                    GIBCKJEKFLD: h.GIBCKJEKFLD,
                    MPJPPCACMCD: h.MPJPPCACMCD,
                };
            });
            return ok(s, cmdId_1.CmdID.CmdGetChallengeHorizDataScRsp, {
                LNGLLPJFMJA: summary,
                KHFHNDEBGDH: view(s, get(s)),
                ADAMNMFBEDF: allGroups,
            });
        },
    },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeHorizCsReq, action: start },
    { cmdId: cmdId_1.CmdID.CmdSetChallengeHorizLineupCsReq, action: saveTeam },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeHorizNodeCsReq, action: startNode },
    {
        cmdId: cmdId_1.CmdID.CmdGetCurChallengeHorizCsReq,
        action: (_, s) => ok(s, cmdId_1.CmdID.CmdGetCurChallengeHorizScRsp, { AAAHKPNPMIF: controller(s) }),
    },
    {
        cmdId: cmdId_1.CmdID.CmdRestartChallengeHorizNodeCsReq,
        action: async (_, s) => {
            let j = get(s);
            const r = (0, challenge_mgr_1.currentRun)(s);
            if (!j || r?.kind !== 'journey' || s.battle)
                return fail(s, cmdId_1.CmdID.CmdRestartChallengeHorizNodeScRsp);
            const route = routeOf(s, j.route);
            const nodeId = r.journeyNodeId ?? nodeIdOf(route, r.id);
            const preservedOld = r.journeyOldNode;
            if (r.journeyFirstClear && j.results.has(nodeId)) {
                const results = new Map(j.results);
                results.delete(nodeId);
                const pendingBuffs = (j.pendingBuffs ?? []).filter((p) => p.nodeId !== nodeId);
                j = { ...j, results, pendingBuffs };
                j.used = recomputeUsed(s, j);
                (0, seasons_1.changeProgress)(s, (d) => {
                    d.journey = j;
                });
            }
            if ((0, challenge_mgr_1.retry)(s, r)) {
                r.journeyOldNode = preservedOld;
                const members = (r.journeyMembers?.length
                    ? r.journeyMembers
                    : (j.teams.get(nodeId) ?? r.phases[0].lineup.map((id) => ({ id, avatarType: 3 })))).map(normalizeMember);
                r.journeyAvatarBuffs = buildJourneyAvatarBuffs(s, j, members, r.phases[0].lineup);
                (0, battle_mgr_1.clearTechniques)(s);
                await s.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
                    lineup: (0, challenge_mgr_1.phaseLineup)(r),
                    scene: r.scene,
                    reason: 0,
                });
            }
            return ok(s, cmdId_1.CmdID.CmdRestartChallengeHorizNodeScRsp, { KHFHNDEBGDH: view(s, get(s)) });
        },
    },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeHorizRecommendationCsReq, action: (_, s) => ok(s, cmdId_1.CmdID.CmdGetChallengeHorizRecommendationScRsp) },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeHorizSupportCsReq, action: (_, s) => ok(s, cmdId_1.CmdID.CmdGetChallengeHorizSupportScRsp) },
    { cmdId: cmdId_1.CmdID.CmdUpdateChallengeHorizHintCsReq, action: (_, s) => ok(s, cmdId_1.CmdID.CmdUpdateChallengeHorizHintScRsp) },
    { cmdId: cmdId_1.CmdID.CmdCheckChallengeHorizNodeCsReq, action: checkNode },
    {
        cmdId: cmdId_1.CmdID.CmdRollbackChallengeHorizCsReq,
        action: async (req, s) => {
            const j = get(s);
            const route = j ? routeOf(s, j.route) : undefined;
            if (!j ||
                !route ||
                (0, challenge_mgr_1.currentRun)(s) ||
                s.battle ||
                !req?.MKPJMHHJEDP?.length ||
                req.MKPJMHHJEDP.some((n) => !resolveNode(route, n)))
                return fail(s, cmdId_1.CmdID.CmdRollbackChallengeHorizScRsp);
            const cleared = collectRollbackNodes(route, req.MKPJMHHJEDP).filter((nid) => j.results.has(nid));
            if (cleared.length) {
                const results = new Map(j.results);
                const clearedSet = new Set(cleared);
                for (const nid of cleared)
                    results.delete(nid);
                const pendingBuffs = (j.pendingBuffs ?? []).filter((p) => !clearedSet.has(p.nodeId));
                const updated = { ...j, results, pendingBuffs };
                updated.used = recomputeUsed(s, updated);
                (0, seasons_1.changeProgress)(s, (d) => {
                    d.journey = updated;
                });
                await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { BDDHIMKCNNK: { CPOCNHJAPOP: cleared } });
                await s.sendMessage(cmdId_1.CmdID.CmdChallengeHorizSyncScNotify, { KHFHNDEBGDH: view(s, updated) });
            }
            return ok(s, cmdId_1.CmdID.CmdRollbackChallengeHorizScRsp);
        },
    },
    { cmdId: cmdId_1.CmdID.CmdTakeChallengeHorizRewardCsReq, action: claimJourney },
    { cmdId: cmdId_1.CmdID.CmdSelectChallengeHorizHelperCsReq, action: chooseAvatarBuff },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeHorizHelpCsReq, action: refreshAvatarBuff },
    {
        cmdId: cmdId_1.CmdID.CmdGetChallengeHorizHistoryCsReq,
        action: (req, s) => {
            const group = req?.IMNGBHHAKAN || (0, seasons_1.selected)(s, 'journey');
            return ok(s, cmdId_1.CmdID.CmdGetChallengeHorizHistoryScRsp, {
                LJMNNBMALLL: req?.LJMNNBMALLL ?? 0,
                NJHMPCBIHNK: history(s, group),
            });
        },
    },
    {
        cmdId: cmdId_1.CmdID.CmdChangeChallengeHorizPoolCsReq,
        action: (req, s) => {
            const j = get(s);
            const pool = (req.OBGCLMAALOF ?? []).map((a) => normalizeMember(a?.MLFLPFMLKNF ?? a));
            if (!j || (0, challenge_mgr_1.currentRun)(s) || s.battle || j.results.size || !validPool(s, j, pool))
                return fail(s, cmdId_1.CmdID.CmdChangeChallengeHorizPoolScRsp);
            const initBuffs = (j.initBuffs ?? []).filter((b) => pool.some((m) => sameMember(m, b)));
            const initCount = Math.max(0, s.config.combat.rows.rules.journeyInitBuff ?? 1);
            const nextDraft = { ...j, pool, teams: new Map(), initBuffs, pendingBuffs: [] };
            const needed = Math.max(0, initCount - initBuffs.length);
            for (let i = 0; i < needed; i++) {
                const candidates = rollBuffCandidates(s, nextDraft);
                if (candidates.length)
                    nextDraft.pendingBuffs.push({ nodeId: 0, candidates });
            }
            (0, seasons_1.changeProgress)(s, (d) => {
                d.journey = nextDraft;
            });
            return ok(s, cmdId_1.CmdID.CmdChangeChallengeHorizPoolScRsp, { KHFHNDEBGDH: view(s, nextDraft) });
        },
    },
    {
        cmdId: cmdId_1.CmdID.CmdFinishChallengeHorizCsReq,
        action: async (_, s) => {
            const cur = (0, challenge_mgr_1.currentRun)(s);
            if (s.battle || (cur && cur.kind !== 'journey'))
                return fail(s, cmdId_1.CmdID.CmdFinishChallengeHorizScRsp);
            if (cur?.kind === 'journey')
                await restoreWorld(s);
            const j = get(s);
            const ended = j ? { group: j.group, map: j.map } : lastEnded.get(s);
            if (j) {
                (0, seasons_1.changeProgress)(s, (d) => {
                    const key = j.group + ':' + j.route;
                    d.journeyMapTimes.set(key, (d.journeyMapTimes.get(key) ?? 0) + 1);
                    delete d.journey;
                });
            }
            if (ended)
                await emitJourneyFinished(s, ended);
            return ok(s, cmdId_1.CmdID.CmdFinishChallengeHorizScRsp);
        },
    },
];
exports.journeyHandlers = journeyHandlers;
