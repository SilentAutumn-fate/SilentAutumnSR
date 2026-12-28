"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.finishGridBattle = finishGridBattle;
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const battle_mgr_1 = require("../manager/battle_mgr");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const model_1 = require("../manager/grid/model");
const store_1 = require("../manager/grid/store");
const board = __importStar(require("../manager/grid/board"));
const rules = __importStar(require("../manager/grid/run"));
const wire = __importStar(require("../manager/grid/wire"));
const spotlight = __importStar(require("../manager/grid/spotlight"));
const meta = __importStar(require("../manager/grid/meta"));
function entry(cmdId, rsp, fn, raw = false) {
    return { cmdId, action: async (req, s) => {
            let rc = 0;
            let result = {};
            try {
                result = fn(s, req, s.config.grid) || {};
            }
            catch (e) {
                if (!(e instanceof model_1.GridError))
                    throw e;
                rc = e.code;
            }
            const send = ([id, data]) => s.sendMessage(id, data);
            const ack = raw ? { JKCOAIGJMMM: rc } : { retcode: rc };
            if (rsp === cmdId_1.CmdID.CmdGridFightHandlePendingActionScRsp)
                result.body = { GBOIEBIGILE: req.queuePosition || 0 };
            await Promise.all([...(result.before || []).map(send), s.sendRsp(rsp, { ...ack, ...result.body }), ...(result.after || []).map(send)]);
        } };
}
const raw = (req, rsp, fn) => entry(req, rsp, fn, true);
const sync = (data) => data ? [[cmdId_1.CmdID.CmdGridFightSyncUpdateResultScNotify, data]] : [];
const tutorial = (d) => [cmdId_1.CmdID.CmdGridFightSyncTutorialProgressIdScNotify, { LJNGPCKPJLF: d.profile.active.season, MPJPLKKJNGE: 5 }];
function free(s) {
    (0, model_1.check)(!s.battle && !(0, challenge_mgr_1.currentRun)(s), 6933);
}
function resumeOK(s, r) {
    (0, model_1.check)(!(0, challenge_mgr_1.currentRun)(s) && (!s.battle || (s.battle.gridRunId === r.id && s.battle.battleId === r.battle?.battleId)), 6933);
}
function prepare(src, op) {
    return (s, req, d) => {
        free(s);
        const before = (0, model_1.preparable)((0, store_1.gridSave)(s));
        return (0, store_1.transact)(s, v => {
            const r = (0, model_1.preparable)(v);
            const body = op(d, r, req) || {};
            return { body, before: sync(wire.delta(d, before, r, src)) };
        });
    };
}
const getData = (s, _, d) => ({ body: wire.lobby(d, (0, store_1.gridSave)(s)), after: [tutorial(d)] });
const begin = (s, req, d) => {
    free(s);
    (0, model_1.check)(!req.LJNGPCKPJLF || req.LJNGPCKPJLF === d.profile.active.season, 6942);
    const r = (0, store_1.transact)(s, v => rules.start(d, v, req.divisionId, !!req.isOverlock, Math.floor(Math.random() * 0x100000000)));
    return { body: { DHFOFLFCLAH: wire.runInfo(d, r) } };
};
const resume = (s, req, d) => {
    const r = (0, model_1.active)((0, store_1.gridSave)(s));
    (0, model_1.check)(r.id === req.uniqueId, 6919);
    resumeOK(s, r);
    if (r.phase === 'battle')
        (0, battle_mgr_1.startBattle)(s, r.battle, r.id);
    if (r.phase === 'result') {
        const next = (0, store_1.transact)(s, v => { rules.advance(d, v.run); return v.run; });
        return { after: sync(wire.delta(d, r, next, 6)) };
    }
};
const enterBattle = (s, _, d) => {
    const before = (0, model_1.active)((0, store_1.gridSave)(s));
    resumeOK(s, before);
    if (before.phase === 'battle') {
        (0, battle_mgr_1.startBattle)(s, before.battle, before.id);
        return { body: { battleInfo: before.battle } };
    }
    const r = (0, store_1.transact)(s, v => {
        const run = (0, model_1.preparable)(v);
        (0, model_1.check)((0, model_1.node)(d, run).kind !== 5, 6908);
        (0, model_1.check)(!run.queue.length, 6933);
        board.validateBoard(d, run, true);
        run.battle = wire.battleSnapshot(s, run, v.nextBattle++);
        run.phase = 'battle';
        return run;
    });
    (0, battle_mgr_1.startBattle)(s, r.battle, r.id);
    return { body: { battleInfo: r.battle }, before: sync(wire.delta(d, before, r, 2)) };
};
const back = (s, _, d) => {
    free(s);
    const old = (0, model_1.active)((0, store_1.gridSave)(s));
    if (old.phase === 'prepare')
        return;
    const next = (0, store_1.transact)(s, v => {
        const r = (0, model_1.active)(v);
        if (r.phase === 'camp')
            rules.handleAction(d, r, {});
        rules.advance(d, r);
        return r;
    });
    return { before: sync(wire.delta(d, old, next, 6)) };
};
const choose = (s, req, d) => {
    free(s);
    const before = (0, model_1.active)((0, store_1.gridSave)(s));
    return (0, store_1.transact)(s, v => {
        const r = (0, model_1.active)(v), src = rules.handleAction(d, r, req);
        return { after: sync(wire.delta(d, before, r, src)) };
    });
};
const quit = (settle) => (s, _, d) => {
    const run = (0, model_1.active)((0, store_1.gridSave)(s));
    resumeOK(s, run);
    const after = (0, store_1.transact)(s, v => {
        if (settle)
            return [[cmdId_1.CmdID.CmdGridFightSettleNotify, meta.settle(d, v, 1)]];
        delete v.run;
        return [];
    });
    if (s.battle?.gridRunId === run.id)
        (0, battle_mgr_1.endBattle)(s);
    return { after };
};
async function finishGridBattle(s, status, progress) {
    const b = s.battle, d = s.config.grid;
    const old = (0, store_1.gridSave)(s).run;
    const ok = old?.phase === 'battle' && old.id === b.gridRunId && old.battle?.battleId === b.battleId && old.battle.stageId === b.stageId;
    const notifications = [];
    if (ok)
        (0, store_1.transact)(s, v => {
            const r = (0, model_1.active)(v);
            delete r.battle;
            if (status === 3) {
                r.phase = 'prepare';
                return;
            }
            const result = rules.finishNode(d, r, status === 1, progress);
            notifications.push([cmdId_1.CmdID.CmdGridFightEndBattleStageNotify, wire.endNode(d, r, result)]);
            if (r.streak !== result.before)
                notifications.push([cmdId_1.CmdID.CmdGridFightSyncKeepWinCntNotify, { EHBLJGIENPI: r.streak }]);
            if (result.terminal)
                notifications.push([cmdId_1.CmdID.CmdGridFightSettleNotify, meta.settle(d, v, result.terminal)]);
            else
                notifications.push(...sync(wire.delta(d, old, r, 6)));
        });
    (0, battle_mgr_1.endBattle)(s);
    await Promise.all([
        s.sendRsp(cmdId_1.CmdID.CmdPVEBattleResultScRsp, { retcode: ok ? 0 : starrail_1.starrail.Retcode.RET_BATTLE_STAGE_NOT_MATCH,
            battleId: b.battleId, stageId: b.stageId, endStatus: status }),
        ...notifications.map(([id, data]) => s.sendMessage(id, data)),
    ]);
}
const weekly = (grid, destroy = false) => (s, req, d) => ({
    body: (0, store_1.transact)(s, v => meta.weekly(d, v, (destroy ? req.GDCFLPLFJCI : req.JKCEBHFIENI) || [], grid, destroy))
});
const talent = (tree, reset = false) => (s, req, d) => ({
    body: (0, store_1.transact)(s, v => meta.talent(d, v, tree, reset ? undefined : Number(req.CKHCLKOALKE || 0)))
});
exports.handlers = [
    entry(cmdId_1.CmdID.CmdGridFightGetDataCsReq, cmdId_1.CmdID.CmdGridFightGetDataScRsp, getData),
    entry(cmdId_1.CmdID.CmdGridFightGetGamePlayCsReq, cmdId_1.CmdID.CmdGridFightGetGamePlayScRsp, (s, _, d) => ({ body: { DHFOFLFCLAH: wire.runInfo(d, (0, model_1.active)((0, store_1.gridSave)(s))) } })),
    raw(cmdId_1.CmdID.CmdGridFightFinishTutorialCsReq, cmdId_1.CmdID.CmdGridFightFinishTutorialScRsp, (_, __, d) => ({ after: [tutorial(d)] })),
    entry(cmdId_1.CmdID.CmdGridFightStartGamePlayCsReq, cmdId_1.CmdID.CmdGridFightStartGamePlayScRsp, begin),
    raw(cmdId_1.CmdID.CmdGridFightResumeGamePlayCsReq, cmdId_1.CmdID.CmdGridFightResumeGamePlayScRsp, resume),
    raw(cmdId_1.CmdID.CmdGridFightQuitSettleCsReq, cmdId_1.CmdID.CmdGridFightQuitSettleScRsp, quit(true)),
    raw(cmdId_1.CmdID.CmdGridFightQuitLeaveGamePlayCsReq, cmdId_1.CmdID.CmdGridFightQuitLeaveGamePlayScRsp, quit(false)),
    entry(cmdId_1.CmdID.CmdGridFightEnterBattleStageCsReq, cmdId_1.CmdID.CmdGridFightEnterBattleStageScRsp, enterBattle),
    raw(cmdId_1.CmdID.CmdGridFightBackToPrepareReq, cmdId_1.CmdID.CmdGridFightBackToPrepareScRsp, back),
    raw(cmdId_1.CmdID.CmdGridFightEnterBonfireCsReq, cmdId_1.CmdID.CmdGridFightEnterBonfireScRsp, (s, _, d) => {
        free(s);
        (0, store_1.transact)(s, v => rules.enterCamp(d, (0, model_1.active)(v)));
    }),
    raw(cmdId_1.CmdID.CmdGridFightHandleBonfireHealHpCsReq, cmdId_1.CmdID.CmdGridFightHandlePendingActionScRsp, choose),
    raw(cmdId_1.CmdID.CmdGridFightUpdateEliteBranchSelectCsReq, cmdId_1.CmdID.CmdGridFightUpdateEliteBranchSelectScRsp, prepare(6, (d, r, q) => rules.chooseBranch(d, r, q.MOADBALHMFD))),
    raw(cmdId_1.CmdID.CmdGridFightBuyExpCsReq, cmdId_1.CmdID.CmdGridFightBuyExpScRsp, prepare(28, board.buyExp)),
    raw(cmdId_1.CmdID.CmdGridFightRefreshShopCsReq, cmdId_1.CmdID.CmdGridFightRefreshShopScRsp, prepare(7, (d, r) => board.shopRoll(d, r, true))),
    raw(cmdId_1.CmdID.CmdGridFightLockShopCsReq, cmdId_1.CmdID.CmdGridFightLockShopScRsp, prepare(7, (_, r, q) => { r.locked = !!q.isLocked; })),
    entry(cmdId_1.CmdID.CmdGridFightBuyGoodsCsReq, cmdId_1.CmdID.CmdBuyGoodRsp, prepare(8, (d, r, q) => {
        board.buy(d, r, q.CGAFCMIAKLI || []);
        return { CGAFCMIAKLI: q.CGAFCMIAKLI };
    })),
    entry(cmdId_1.CmdID.CmdGridFightUpdatePosCsReq, cmdId_1.CmdID.CmdGridFightUpdatePosScRsp, prepare(10, (d, r, q) => {
        board.move(d, r, q.AAKDHMHCMLP || []);
        return { AAKDHMHCMLP: q.AAKDHMHCMLP };
    })),
    raw(cmdId_1.CmdID.CmdGridFightRecycleRoleCsReq, cmdId_1.CmdID.CmdGridFightRecycleRoleScRsp, prepare(25, (d, r, q) => board.sell(d, r, q.uniqueId))),
    raw(cmdId_1.CmdID.CmdGridFightEquipDressCsReq, cmdId_1.CmdID.CmdGridFightEquipDressScRsp, prepare(14, (d, r, q) => board.dress(d, r, q.PEBCBLBLMPH, q.MDNAGANGNKK))),
    raw(cmdId_1.CmdID.CmdGridFightEquipCraftCsReq, cmdId_1.CmdID.CmdGridFightEquipCraftScRsp, prepare(13, (d, r, q) => board.craft(d, r, q.EHDAKFEHPMF || [], [q.NNFECNICMOD, q.JCNLCNFHHDG]))),
    raw(cmdId_1.CmdID.CmdGridFightRecycleItemCsReq, cmdId_1.CmdID.CmdGridFightRecycleItemScRsp, prepare(25, (d, r, q) => board.recycle(d, r, q.PEBCBLBLMPH))),
    raw(cmdId_1.CmdID.CmdGridFightUseForgeCsReq, cmdId_1.CmdID.CmdGridFightUseForgeScRsp, prepare(15, (d, r, q) => board.useForge(d, r, q.uniqueId, q.PFIKCNFBGHE))),
    raw(cmdId_1.CmdID.CmdGridFightSummonProjectionCsReq, cmdId_1.CmdID.CmdGridFightSummonProjectionScRsp, prepare(10, (d, r, q) => {
        board.summonProjection(d, r, q.LKMEMKLGIIK);
    })),
    entry(cmdId_1.CmdID.CmdGridFightTrackTraitCsReq, cmdId_1.CmdID.CmdGridFightTrackTraitScRsp, prepare(4, (d, r, q) => board.trackTrait(d, r, q.traitId, !!q.BJDOINAHDLN))),
    entry(cmdId_1.CmdID.CmdGridFightUseConsumableCsReq, cmdId_1.CmdID.CmdGridFightUseConsumableScRsp, prepare(15, () => {
        (0, model_1.check)(false, 6906);
    })),
    raw(cmdId_1.CmdID.CmdGridFightTraitUpdateCsReq, cmdId_1.CmdID.CmdGridFightTraitUpdateScRsp, prepare(4, (d, r, q) => {
        (0, model_1.check)(d.traits[q.traitId]?.effects.includes(q.effectId) &&
            wire.traits(d, r).some(t => t.traitId === q.traitId && t.AFKKLDMAEDJ > 0));
        r.traits[q.traitId] = [q.effectId];
    })),
    raw(cmdId_1.CmdID.CmdGridFightUpdateEquipTrackCsReq, cmdId_1.CmdID.CmdGridFightUpdateEquipTrackScRsp, prepare(14, board.trackEquip)),
    raw(cmdId_1.CmdID.CmdGridFightUpdateEquipTrackPriorityCsReq, cmdId_1.CmdID.CmdGridFightUpdateEquipTrackPriorityScRsp, prepare(14, board.priority)),
    raw(cmdId_1.CmdID.CmdGridFightUpdateSpotLightTrackCsReq, cmdId_1.CmdID.CmdGridFightUpdateSpotLightTrackScRsp, prepare(4, spotlight.track)),
    raw(cmdId_1.CmdID.CmdGridFightSpotLightEnterCsReq, cmdId_1.CmdID.CmdGridFightSpotLightEnterScRsp, (s) => {
        free(s);
        const q = (0, model_1.preparable)((0, store_1.gridSave)(s)).queue[0];
        if (q?.type === 'spotlight')
            return { after: sync({ GCPNIHHBGGD: [{ gridUpdateSrc: 4, JKPJFKCBIEM: [{ FMIGOKIDKJL: wire.pending(q) }] }] }) };
    }),
    raw(cmdId_1.CmdID.CmdGridFightSpotLightReplaceCsReq, cmdId_1.CmdID.CmdGridFightSpotLightReplaceScRsp, prepare(4, (d, r, q) => spotlight.replaceLead(d, r, q.ONIAFLNBNPN))),
    entry(cmdId_1.CmdID.CmdGridFightGetArchiveCsReq, cmdId_1.CmdID.CmdGridFightGetArchiveScRsp, (s, q, d) => {
        const records = (0, store_1.gridSave)(s).archives;
        return { body: { type: q.type, MCGGPONOCKC: q.type === 2 ? records.filter(x => x.IECKKCHJMLP) : records.slice(0, d.rules.History_MaxNum) } };
    }),
    raw(cmdId_1.CmdID.CmdFavourArchiveCsReq, cmdId_1.CmdID.CmdFavourArchiveScRsp, (s, q, d) => ({ body: (0, store_1.transact)(s, v => meta.favorite(d, v, q)) })),
    entry(cmdId_1.CmdID.CmdGridFightTakeWeeklyRewardCsReq, cmdId_1.CmdID.CmdGridFightTakeWeeklyRewardScRsp, weekly(true)),
    entry(cmdId_1.CmdID.CmdGridFightDestroyWeeklyRewardCsReq, cmdId_1.CmdID.CmdGridFightDestroyWeeklyRewardScRsp, weekly(true, true)),
    entry(cmdId_1.CmdID.CmdCycleScoreRewardGetDataCsReq, cmdId_1.CmdID.CmdCycleScoreRewardGetDataScRsp, (s) => ({ body: meta.cycleData((0, store_1.gridSave)(s), false) })),
    entry(cmdId_1.CmdID.CmdCycleScoreRewardTakeRewardCsReq, cmdId_1.CmdID.CmdCycleScoreRewardTakeRewardScRsp, weekly(false)),
    entry(cmdId_1.CmdID.CmdCycleScoreRewardDestroyExceedRewardCsReq, cmdId_1.CmdID.CmdCycleScoreRewardDestroyExceedRewardScRsp, weekly(false, true)),
    entry(cmdId_1.CmdID.CmdGetOfferingInfoCsReq, cmdId_1.CmdID.CmdGetOfferingInfoScRsp, (s, q, d) => ({ body: meta.offerings(d, (0, store_1.gridSave)(s), q.offeringIdList || []) })),
    raw(cmdId_1.CmdID.CmdGridFightPermanentTalentEnableCsReq, cmdId_1.CmdID.CmdGridFightPermanentTalentEnableScRsp, talent('permanent')),
    raw(cmdId_1.CmdID.CmdGridFightSeasonTalentEnableCsReq, cmdId_1.CmdID.CmdGridFightSeasonTalentEnableScRsp, talent('seasonal')),
    entry(cmdId_1.CmdID.CmdGridFightPermanentTalentResetCsReq, cmdId_1.CmdID.CmdGridFightPermanentTalentResetScRsp, talent('permanent', true)),
    entry(cmdId_1.CmdID.CmdGridFightSeasonTalentResetCsReq, cmdId_1.CmdID.CmdGridFightSeasonTalentResetScRsp, talent('seasonal', true)),
    entry(cmdId_1.CmdID.CmdGetGameFormationCsReq, cmdId_1.CmdID.CmdGetGameFormation, (s, _, d) => ({
        body: { FEBFMFMLHPO: (0, store_1.gridSave)(s).formations, DACKJGDGMLN: d.rules.GameFormation_Slot_Num }
    })),
    raw(cmdId_1.CmdID.CmdCheckTextCsReq, cmdId_1.CmdID.CmdCheckTextRsp, (_, q) => meta.textOK(q.OHNAIHACIKH)),
    entry(cmdId_1.CmdID.CmdUpdateGameFormationCsReq, cmdId_1.CmdID.CmdUpdateGameFormation, (s, q, d) => ({ body: (0, store_1.transact)(s, v => meta.formation(d, v, q)) })),
    entry(cmdId_1.CmdID.CmdDeleteGameFormationCsReq, cmdId_1.CmdID.CmdDeleteGameFormationScRsp, (s, q, d) => ({ body: (0, store_1.transact)(s, v => meta.deleteFormation(d, v, q)) })),
    entry(cmdId_1.CmdID.CmdApplyGameFormationCsReq, cmdId_1.CmdID.CmdApplyGameFormationScRsp, (s, q, d) => ({ body: (0, store_1.transact)(s, v => meta.applyFormation(d, v, q)) })),
];
