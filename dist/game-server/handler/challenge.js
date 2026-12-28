"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.runSeasonCommand = runSeasonCommand;
exports.onGetChallengeCsReq = onGetChallengeCsReq;
exports.onGetChallengeGroupStatisticsCsReq = onGetChallengeGroupStatisticsCsReq;
exports.onStartChallengeCsReq = onStartChallengeCsReq;
exports.onGetCurChallengeCsReq = onGetCurChallengeCsReq;
exports.onLeaveChallengeCsReq = onLeaveChallengeCsReq;
exports.onLeaveChallengePeakCsReq = onLeaveChallengePeakCsReq;
exports.onLeaveChallengeTierceCsReq = onLeaveChallengeTierceCsReq;
exports.onGetChallengePeakDataCsReq = onGetChallengePeakDataCsReq;
exports.onGetCurChallengePeakCsReq = onGetCurChallengePeakCsReq;
exports.onSetChallengePeakMobLineupAvatarCsReq = onSetChallengePeakMobLineupAvatarCsReq;
exports.onSetChallengePeakBossHardModeCsReq = onSetChallengePeakBossHardModeCsReq;
exports.onStartChallengePeakCsReq = onStartChallengePeakCsReq;
exports.onSetChallengeTierceLineupCsReq = onSetChallengeTierceLineupCsReq;
exports.onStartChallengeTierceCsReq = onStartChallengeTierceCsReq;
exports.onGetChallengeTierceDataCsReq = onGetChallengeTierceDataCsReq;
exports.onGetChallengeTierceControllerCsReq = onGetChallengeTierceControllerCsReq;
exports.settleChallenge = settleChallenge;
const challenge_results_1 = require("../manager/challenge-results");
const challenge_equipment_1 = require("../manager/challenge-equipment");
const avatar_mgr_1 = require("../manager/avatar_mgr");
const cmdId_1 = require("../../proto/cmdId");
const starrail_1 = require("../../proto/starrail");
const scene_1 = require("./scene");
const lineup_mgr_1 = require("../manager/lineup_mgr");
const battle_mgr_1 = require("../manager/battle_mgr");
const challenge_mgr_1 = require("../manager/challenge_mgr");
const seasons_1 = require("../manager/seasons");
const journey_1 = require("./journey");
const E = starrail_1.starrail.Retcode;
const invalid = E.RET_CHALLENGE_NOT_EXIST;
const missing = E.RET_CHALLENGE_NOT_DOING;
const formal = (id) => ({ id, avatarType: 3 });
const key = (group, id) => 'maze:' + group + ':' + id;
const ack = (s, cmd, code = 0) => s.sendRsp(cmd, { JKCOAIGJMMM: code });
function canStart(s, run) {
    const current = (0, challenge_mgr_1.currentRun)(s);
    if (!run || s.battle || current?.status === 1 || current?.pendingRecord)
        return false;
    if (!(0, challenge_mgr_1.activate)(s, run))
        return false;
    (0, battle_mgr_1.clearTechniques)(s);
    return true;
}
async function enter(s, run) {
    await s.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, {
        reason: 0,
        lineup: (0, challenge_mgr_1.phaseLineup)(run),
        scene: run.scene,
    });
}
async function leave(s, cmd, kind) {
    const run = (0, challenge_mgr_1.currentRun)(s);
    if (!run || run.kind !== kind)
        return ack(s, cmd, missing);
    await restoreWorld(s);
    await ack(s, cmd);
}
async function restoreWorld(s) {
    (0, battle_mgr_1.endBattle)(s);
    (0, battle_mgr_1.clearTechniques)(s);
    (0, challenge_mgr_1.resetChallengeState)(s);
    const lineup = (0, lineup_mgr_1.createLineup)(s);
    const sceneInfo = (0, scene_1.worldScene)(s);
    await s.sendMessage(cmdId_1.CmdID.CmdEnterSceneByServerScNotify, { reason: 0, lineup, scene: sceneInfo });
}
async function runSeasonCommand(s, args) {
    const op = args.trim().toLowerCase();
    if (op === 'leave' || op === '退出') {
        if (s.battle)
            return '请先在战斗菜单退出战斗。';
        if (!(0, challenge_mgr_1.currentRun)(s))
            return '当前不在挑战中。';
        await restoreWorld(s);
        return '已退出挑战，恢复原队伍和场景。';
    }
    if (op === 'journey abandon' || op === '我见奇旅 放弃') {
        if (s.battle || (0, challenge_mgr_1.currentRun)(s))
            return '请先退出挑战。';
        const active = (0, seasons_1.progress)(s).journey;
        if (!active)
            return '当前没有进行中的奇旅路线。';
        (0, seasons_1.changeProgress)(s, (d) => {
            delete d.journey;
        });
        await (0, journey_1.emitJourneyFinished)(s, active);
        return '已放弃当前奇旅路线，保留最佳记录。';
    }
    const old = (0, seasons_1.selected)(s, 'peak');
    const text = (0, seasons_1.seasonCommand)(s, args);
    if (old !== (0, seasons_1.selected)(s, 'peak'))
        await updatePeak(s);
    return text;
}
function bossStage(teams, buffs, scores, reachedEnd = true) {
    const side = (i) => ({
        IMPIAHHCOLI: scores[i] || 0,
        MAGEFLCHECM: buffs[i] || 0,
        EKFDEEHCKDH: !!scores[i],
    });
    return {
        bossInfo: {
            CPHLJHKEKJH: reachedEnd,
            NJDLGCICLKE: (teams[0] ?? []).map(formal),
            GLDGCNLMLID: (teams[1] ?? []).map(formal),
            BINFNDNJHBF: side(0),
            ABDAHFLAPMF: side(1),
        },
    };
}
function starRewardMask(claimed) {
    let mask = 0n;
    for (const n of claimed ?? []) {
        if (Number.isInteger(n) && n >= 0 && n < 64)
            mask |= 1n << BigInt(n);
    }
    return mask.toString();
}
function statAvatarList(s, team) {
    return team.map((id, index) => ({
        id,
        index,
        level: s.data.getDataJson().avatar(id)?.level ?? 0,
        characterAvatarType: 3,
        CBHKFOEOMFF: (0, avatar_mgr_1.getSkinId)(s, id),
    }));
}
async function onGetChallengeCsReq(_, s) {
    const challengeList = [], groups = new Set(), tierceFlags = [], best = new Map();
    const { records, claims, tierceSpecialClaims, bossLineups } = (0, seasons_1.progress)(s);
    const meta = s.config.combat.rows.seasons;
    for (const row of s.config.challengeConfig.values()) {
        if (!(0, seasons_1.inSeason)(s, row.GroupID))
            continue;
        groups.add(row.GroupID);
        const k = key(row.GroupID, row.ID);
        const record = records.get(k);
        const current = bossLineups.get(k) ?? record;
        challengeList.push({
            challengeId: row.ID,
            star: record?.stars ?? 0,
            scoreId: record?.scores[0] ?? 0,
            scoreTwo: record?.scores[1] ?? 0,
            takenReward: record?.stars ?? 0,
            recordId: (0, challenge_results_1.attemptCount)(s, k),
            stageInfo_5: false,
            stageInfo: current?.teams.length === 2 && (0, seasons_1.modeOf)(row.GroupID) === 'as'
                ? bossStage(current.teams, current.buffs, current.scores)
                : undefined,
        });
    }
    for (const group of groups) {
        const season = meta.find((row) => row.ID === group);
        if (season?.Tierce) {
            tierceFlags.push({
                groupId: group,
                JFKMNBHOBCL: !!tierceSpecialClaims?.get(group),
                EGLLMGLLHDL: (0, challenge_results_1.hasTierceBadge)(s, group),
            });
        }
        if (!season?.ScheduleID)
            continue;
        const display = season.Type / 2;
        if (best.has(display))
            continue;
        const mode = (0, seasons_1.modeOf)(group);
        const level = (0, challenge_results_1.historyMaxLevel)(s, mode);
        const badge = (0, challenge_results_1.hasEverEarnedBadge)(s, mode);
        if (level > 0 || badge)
            best.set(display, { level, rewardDisplayType: display, HNHCFJJNJCE: badge });
    }
    await s.sendRsp(cmdId_1.CmdID.CmdGetChallengeScRsp, {
        retcode: 0,
        challengeList,
        challengeGroupList: [...groups].map((groupId) => ({
            groupId,
            takenStarsCountReward: starRewardMask(claims?.get(groupId)),
        })),
        KKIAFPFKLGE: tierceFlags,
        maxLevelList: [...best.values()],
    });
}
async function onGetChallengeGroupStatisticsCsReq(req, s) {
    const groupId = req.groupId;
    const state = (0, seasons_1.progress)(s);
    const groupRows = s.config.combat.rows.maze.filter((r) => r.GroupID === groupId);
    const normalTimes = (0, challenge_mgr_1.sum)(groupRows.map((r) => (0, challenge_results_1.attemptCount)(s, key(groupId, r.ID))));
    const cleared = groupRows.filter((r) => state.records.get(key(groupId, r.ID))?.passed);
    const levelOf = (r) => r.Floor || groupRows.indexOf(r) + 1;
    const best = cleared.sort((a, b) => levelOf(b) - levelOf(a))[0];
    const rsp = { retcode: 0, groupId };
    const display = (0, seasons_1.modeOf)(groupId);
    const field = display === 'pf' ? 'GKIJIPKJEAP' : display === 'as' ? 'OCMLBBNGPFH' : 'COPNGLCJONF';
    if (display !== 'journey')
        rsp[field] = { recordId: normalTimes };
    if (best) {
        const rec = state.records.get(key(groupId, best.ID));
        const stat = display === 'moc'
            ? { roundCount: rec.rounds }
            : { scoreId: (0, challenge_mgr_1.sum)(rec.scores), buffOne: rec.buffs[0], buffTwo: rec.buffs[1] };
        const lineupList = rec.teams.map((team) => ({ avatarList: statAvatarList(s, team) }));
        rsp[field] = {
            recordId: normalTimes,
            PPBHLLOJNEK: { level: levelOf(best), EEJCPNAEKLJ: (0, challenge_results_1.stars)(rec.stars), lineupList, ...stat },
        };
    }
    const season = s.config.combat.rows.seasons.find((r) => r.ID === groupId);
    if (season?.Tierce) {
        const tk = 'tierce:' + groupId + ':' + season.Tierce;
        const trec = state.records.get(tk);
        const ttimes = (0, challenge_results_1.attemptCount)(s, tk);
        if (ttimes > 0 || trec?.passed) {
            rsp.MEGBIPBAFBP = {
                EGLLMGLLHDL: (0, challenge_results_1.hasTierceBadge)(s, groupId),
                recordId: ttimes,
                GBMBAHHDONN: trec?.passed
                    ? trec.teams.map((team, stageIndex) => ({
                        stageIndex,
                        buffId: trec.buffs[stageIndex] ?? 0,
                        lineup: { avatarList: statAvatarList(s, team) },
                    }))
                    : [],
                EJEDODFFABI: trec?.passed ? trec.rounds : 0,
                DJEIMGGHMGM: trec?.passed ? (0, challenge_mgr_1.sum)(trec.scores) : 0,
                finishedTargetList: trec?.targets ?? [],
            };
        }
    }
    await s.sendRsp(cmdId_1.CmdID.CmdGetChallengeGroupStatisticsScRsp, rsp);
}
async function takeStars(req, s) {
    const groupId = req.groupId, rows = s.config.combat.rows;
    const group = rows.seasons.find((r) => r.ID === groupId);
    const state = (0, seasons_1.progress)(s);
    if (!group || !(0, seasons_1.inSeason)(s, groupId))
        return s.sendRsp(cmdId_1.CmdID.CmdTakeChallengeRewardScRsp, { retcode: invalid, groupId });
    const total = (0, challenge_mgr_1.sum)(rows.maze
        .filter((r) => r.GroupID === groupId)
        .map((r) => (0, challenge_results_1.stars)(state.records.get(key(groupId, r.ID))?.stars ?? 0)));
    const taken = state.claims?.get(groupId) ?? [];
    const earned = rows.thresholds.filter((t) => t.Category === group.RewardGroup && t.Stars <= total);
    const available = earned.filter((t) => !taken.includes(t.Stars));
    const tierceRow = group.Tierce ? s.config.getChallengeTierce(group.Tierce) : undefined;
    const tierceEarned = !!tierceRow && (0, challenge_results_1.hasTierceBadge)(s, groupId);
    const tierceTaken = !!state.tierceSpecialClaims?.get(groupId);
    const tierceAvailable = tierceEarned && !tierceTaken;
    if (!available.length && !tierceAvailable)
        return s.sendRsp(cmdId_1.CmdID.CmdTakeChallengeRewardScRsp, {
            groupId,
            retcode: earned.length || tierceTaken
                ? E.RET_CHALLENGE_STARS_REWARD_TAKEN
                : E.RET_CHALLENGE_STARS_COUNT_NOT_MEET,
        });
    const takenRewardList = available.map((t) => ({
        starCount: t.Stars,
        reward: { itemList: rows.rewards[t.RewardID] },
    }));
    (0, seasons_1.changeProgress)(s, (d) => {
        if (available.length)
            d.claims.set(groupId, [...taken, ...available.map((t) => t.Stars)]);
        if (tierceAvailable)
            d.tierceSpecialClaims.set(groupId, true);
    });
    await s.sendRsp(cmdId_1.CmdID.CmdTakeChallengeRewardScRsp, {
        groupId,
        retcode: 0,
        takenRewardList,
        ...(tierceAvailable ? { OAKNHADPLJD: { itemList: rows.rewards[tierceRow.RewardID] } } : {}),
    });
}
async function onStartChallengeCsReq(req, s) {
    const id = req.challengeId;
    const row = s.config.getChallenge(id);
    const stage = req.stageInfo;
    const buffs = (0, seasons_1.modeOf)(row?.GroupID) === 'pf' ? stage?.storyInfo : stage?.bossInfo;
    const first = (0, challenge_mgr_1.teamIds)(req.avatarLineupFirst?.length ? req.avatarLineupFirst : req.firstLineup);
    const second = (0, challenge_mgr_1.teamIds)(req.avatarLineupSecond?.length ? req.avatarLineupSecond : req.secondLineup);
    const teams = [
        { lineup: first, buffId: buffs?.buff_1Id ?? buffs?.buffOne ?? 0 },
        { lineup: second, buffId: buffs?.buff_2Id ?? buffs?.buffTwo ?? 0 },
    ].slice(0, row?.StageNum ?? 2);
    let index = 0;
    let single = false;
    let practice = false;
    if (row?.StageNum === 2) {
        if (first.length > 0 && second.length === 0) {
            index = 0;
            single = true;
            practice = true;
        }
        else if (first.length === 0 && second.length > 0) {
            index = 1;
            single = true;
            practice = true;
        }
        else if ((0, seasons_1.progress)(s).abyssHalf === 1) {
            index = 0;
            single = true;
            practice = true;
        }
        else if ((0, seasons_1.progress)(s).abyssHalf === 2) {
            index = 1;
            single = true;
            practice = true;
        }
    }
    const run = (0, challenge_mgr_1.mazeRun)(s, id, teams, false, index, single, practice);
    if (!canStart(s, run))
        return s.sendRsp(cmdId_1.CmdID.CmdStartChallengeScRsp, { retcode: invalid });
    await s.sendRsp(cmdId_1.CmdID.CmdStartChallengeScRsp, {
        retcode: 0,
        scene: run.scene,
        curChallenge: (0, challenge_mgr_1.snapshot)(run),
        lineupList: (0, challenge_mgr_1.lineups)(run),
        stageInfo: run.mode === 'as'
            ? bossStage([first, second], teams.map((t) => t.buffId), [], false)
            : undefined,
    });
    if (run.index > 0) {
        const active = (0, challenge_mgr_1.phaseLineup)(run);
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeLineupChangeScNotify, { OAPJMIBCLPP: active.extraLineupType });
        await s.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: active });
    }
}
async function partial(req, s) {
    const id = req.challengeId, group = s.config.getChallenge(id)?.GroupID;
    const state = (0, seasons_1.progress)(s);
    const prev = state.bossLineups.get(key(group, id)) ?? state.records.get(key(group, id));
    const i = req.isFirstHalf ? 0 : 1;
    const run = prev?.teams.length === 2 &&
        (0, seasons_1.modeOf)(group) === 'as' &&
        (0, challenge_mgr_1.mazeRun)(s, id, prev.teams.map((lineup, j) => ({
            lineup,
            buffId: j === i && req.buffId ? req.buffId : prev.buffs[j],
        })), false, i, true);
    if (run) {
        for (const [j, phase] of run.phases.entries()) {
            phase.lineup = prev.teams[j].slice();
            if (prev.gear?.[j])
                phase.gear = prev.gear[j];
        }
        if (!run.phases.every(p => p.lineup.every(a => s.data.getDataJson().avatar(a))))
            return s.sendRsp(cmdId_1.CmdID.CmdStartPartialChallengeScRsp, { retcode: invalid });
        const other = 1 - i;
        const kept = prev.stageResults?.find(stage => stage.stageIndex === other);
        run.stageResults = kept ? [kept] : [{ stageIndex: other, endStatus: 1, scoreId: prev.scores[other], lineup: {
                    MNABNJOEHLF: prev.teams[other].map((avatarId, slot) => ({ avatarId, slot, avatarType: 3, level: s.data.getDataJson().avatar(avatarId)?.level ?? 0 }))
                }, battleTargetList: [] }];
    }
    if (!canStart(s, run))
        return s.sendRsp(cmdId_1.CmdID.CmdStartPartialChallengeScRsp, { retcode: invalid });
    run.scores[1 - i] = prev.scores[1 - i];
    await s.sendRsp(cmdId_1.CmdID.CmdStartPartialChallengeScRsp, {
        retcode: 0,
        scene: run.scene,
        lineup: (0, challenge_mgr_1.phaseLineup)(run),
        curChallenge: (0, challenge_mgr_1.snapshot)(run),
    });
}
async function onGetCurChallengeCsReq(_, s) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    await s.sendRsp(cmdId_1.CmdID.CmdGetCurChallengeScRsp, {
        retcode: 0,
        ...(r?.kind === 'maze' ? { curChallenge: (0, challenge_mgr_1.snapshot)(r), lineupList: (0, challenge_mgr_1.lineups)(r) } : {}),
    });
}
async function onLeaveChallengeCsReq(_, s) {
    return leave(s, cmdId_1.CmdID.CmdLeaveChallengeScRsp, 'maze');
}
async function onLeaveChallengePeakCsReq(_, s) {
    return leave(s, cmdId_1.CmdID.CmdLeaveChallengePeakScRsp, 'peak');
}
async function onLeaveChallengeTierceCsReq(_, s) {
    return leave(s, cmdId_1.CmdID.CmdLeaveChallengeTierceScRsp, 'tierce');
}
function peakGroup(s) {
    const group = s.config.challengePeakGroupConfig.get((0, seasons_1.selected)(s, 'peak'));
    const state = (0, seasons_1.progress)(s);
    const rec = (id, hard = false) => state.records.get('peak:' + group.ID + ':' + id + (hard ? ':hard' : ''));
    const easy = rec(group.BossLevelID), hard = rec(group.BossLevelID, true);
    const best = (0, challenge_results_1.bestKnights)(state, group);
    const running = (0, challenge_mgr_1.currentRun)(s), pending = running?.pendingRecord;
    const peaks = group.PreLevelIDList.map((peakId) => {
        const record = rec(peakId);
        return {
            peakId,
            peakAvatarIdList: (0, seasons_1.progress)(s).peakTeams.get(peakId) ?? record?.teams[0] ?? [],
            hasPassed: !!record?.passed || !!hard?.passed,
            cyclesUsed: record?.rounds ?? 0,
            peakBuildList: (0, challenge_equipment_1.buildView)(record?.gear?.[0]),
            finishedTargetList: hard?.passed ? s.config.getChallengePeak(peakId).NormalTargetList : record?.targets ?? [],
        };
    });
    const summary = (r) => r && { KHBJOAHCCCE: r.teams[0], HCOFMFKFMDK: r.passed, MAGEFLCHECM: r.buffs[0], CDOLEHMHLPP: r.rounds };
    const targets = [...new Set([...(easy?.targets ?? []), ...(hard?.targets ?? [])])];
    const bossStars = s.config.getChallengePeak(group.BossLevelID).NormalTargetList.filter((id) => targets.includes(id)).length;
    const monsterStars = hard?.passed
        ? group.PreLevelIDList.length * 3
        : (0, challenge_mgr_1.sum)([...best.values()].map((record) => (0, challenge_results_1.stars)(record.stars)));
    return {
        peakGroupId: group.ID,
        OJKBHBINKAL: peaks,
        peaks: { peaks: Array.from(best, ([peakId, record]) => ({
                peakId, cyclesUsed: record.rounds, finishedTargetList: record.targets,
                avatarList: record.teams[0].map(avatarId => ({ avatarId }))
            })) },
        waitConfirmData: pending && running.group === group.ID ? {
            peakId: running.id, isWaitConfirm: true, cyclesUsed: pending.rounds,
            finishedTargetList: pending.targets
        } : undefined,
        takenStarRewards: state.peakClaims.get(group.ID) ?? [],
        countOfPeaks: group.PreLevelIDList.length,
        disableHardMode: !(0, challenge_mgr_1.kingIsHard)(s, group),
        obtainedStars: monsterStars,
        peakBoss: {
            OMABGBCAGDO: summary(easy),
            FPECGEALNHM: summary(hard),
            FNALBALJJNC: targets,
            EFCDGLKAJDF: !!hard?.passed,
            BFBHCKEJDIG: bossStars,
        },
    };
}
async function takePeakRewards(req, s) {
    const groupId = Number(req.DBLOEEMDNME);
    const ids = req.IPHEPJPODMI ?? [];
    const group = s.config.challengePeakGroupConfig.get(groupId);
    const fail = (retcode) => s.sendRsp(cmdId_1.CmdID.CmdTakeChallengePeakRewardScRsp, { peakGroupId: groupId, retcode });
    if (!group || groupId !== (0, seasons_1.selected)(s, 'peak'))
        return fail(invalid);
    const view = peakGroup(s);
    const claimed = view.takenStarRewards;
    const rows = s.config.combat.rows;
    const thresholds = rows.peakRewards.filter((r) => r.Group === group.RewardGroupID);
    const boss = s.config.getChallengePeak(group.BossLevelID);
    const bossStars = boss.NormalTargetList.filter((id) => view.peakBoss.FNALBALJJNC.includes(id)).length;
    const achieved = {
        2: Math.max(view.OJKBHBINKAL.filter(row => row.hasPassed).length, view.peaks.peaks.length),
        4: view.obtainedStars,
        6: bossStars, 8: bossStars, 10: Number(view.peakBoss.EFCDGLKAJDF),
    };
    const earned = thresholds.filter((r) => achieved[r.Type] >= (r.Need ?? 1));
    const wanted = ids.length ? ids : earned.map((r) => r.ID).filter((id) => !claimed.includes(id));
    if (new Set(wanted).size !== wanted.length || wanted.some((id) => !thresholds.some((r) => r.ID === id)))
        return fail(E.RET_CHALLENGE_STARS_NOT_EXIST);
    if (wanted.some((id) => claimed.includes(id)) || (!wanted.length && earned.length))
        return fail(E.RET_CHALLENGE_STARS_REWARD_TAKEN);
    if (!wanted.length || wanted.some((id) => !earned.some((r) => r.ID === id)))
        return fail(E.RET_CHALLENGE_STARS_COUNT_NOT_MEET);
    const peakRewardGroupList = wanted.map((id) => ({
        starCount: id,
        rewardCahce: { itemList: rows.rewards[earned.find((r) => r.ID === id).RewardID] },
    }));
    (0, seasons_1.changeProgress)(s, (d) => d.peakClaims.set(groupId, [...claimed, ...wanted]));
    await s.sendRsp(cmdId_1.CmdID.CmdTakeChallengePeakRewardScRsp, { retcode: 0, peakGroupId: groupId, peakRewardGroupList });
    await updatePeak(s);
}
async function onGetChallengePeakDataCsReq(_, s) {
    const g = peakGroup(s);
    await s.sendRsp(cmdId_1.CmdID.CmdGetChallengePeakDataScRsp, {
        retcode: 0,
        currentPeakGroupId: g.peakGroupId,
        challengePeakGroups: [g],
    });
}
async function updatePeak(s) {
    await s.sendMessage(cmdId_1.CmdID.CmdChallengePeakGroupDataUpdateScNotify, { challengePeakGroup: peakGroup(s) });
}
async function onGetCurChallengePeakCsReq(_, s) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    await s.sendRsp(cmdId_1.CmdID.CmdGetCurChallengePeakScRsp, {
        retcode: 0,
        ...(r?.kind === 'peak'
            ? { peakId: r.id, bossBuffId: r.phases[0].buffId, hasPassed: r.status === 2 }
            : {}),
    });
}
async function onSetChallengePeakMobLineupAvatarCsReq(req, s) {
    const group = s.config.challengePeakGroupConfig.get((0, seasons_1.selected)(s, 'peak'));
    const saved = (0, seasons_1.progress)(s).peakTeams;
    const next = new Map(saved);
    if (req.peakGroupId !== group.ID || (0, challenge_mgr_1.currentRun)(s)?.status === 1 || (0, challenge_mgr_1.currentRun)(s)?.pendingRecord || s.battle)
        return ack(s, cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarScRsp, invalid);
    const mentioned = new Set();
    for (const row of req.lineupList ?? []) {
        if (!group.PreLevelIDList.includes(row.peakId) || mentioned.has(row.peakId))
            return ack(s, cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarScRsp, invalid);
        mentioned.add(row.peakId);
        next.set(row.peakId, (0, challenge_mgr_1.teamIds)(row.peakAvatarIdList));
    }
    const teams = group.PreLevelIDList.map((id) => ({ lineup: next.get(id), buffId: 0 })).filter((t) => t.lineup?.length);
    if (teams.length && !(0, challenge_mgr_1.validTeams)(s, teams))
        return ack(s, cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarScRsp, invalid);
    (0, challenge_results_1.updateKnightTeams)(s, group, next);
    await updatePeak(s);
    await ack(s, cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarScRsp);
}
async function onSetChallengePeakBossHardModeCsReq(req, s) {
    const peakGroupId = req.peakGroupId, isHardMode = !!req.isHardMode;
    const group = s.config.challengePeakGroupConfig.get(peakGroupId);
    const ok = !!group && peakGroupId === (0, seasons_1.selected)(s, 'peak') && !s.battle &&
        (0, challenge_mgr_1.currentRun)(s)?.status !== 1 && (isHardMode || (0, challenge_mgr_1.regularKingAvailable)(s, group));
    if (ok)
        (0, seasons_1.changeProgress)(s, (d) => d.peakHard.set(peakGroupId, isHardMode));
    await s.sendRsp(cmdId_1.CmdID.CmdSetChallengePeakBossHardModeScRsp, {
        retcode: ok ? 0 : invalid,
        peakGroupId,
        isHardMode: ok ? isHardMode : !!group && (0, challenge_mgr_1.kingIsHard)(s, group),
    });
    if (ok)
        await updatePeak(s);
}
async function onStartChallengePeakCsReq(req, s) {
    const r = (0, challenge_mgr_1.peakRun)(s, req.peakId, (0, challenge_mgr_1.teamIds)(req.peakAvatarIdList), req.bossBuffId ?? 0);
    if (!canStart(s, r))
        return ack(s, cmdId_1.CmdID.CmdStartChallengePeakScRsp, invalid);
    const group = s.config.challengePeakGroupConfig.get(r.group);
    if (group.PreLevelIDList.includes(r.id)) {
        const next = new Map((0, seasons_1.progress)(s).peakTeams);
        next.set(r.id, r.phases[0].lineup.slice());
        if ((0, challenge_results_1.updateKnightTeams)(s, group, next, r))
            await updatePeak(s);
    }
    await enter(s, r);
    await ack(s, cmdId_1.CmdID.CmdStartChallengePeakScRsp);
}
async function confirmPeak(req, s) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    const ok = r?.kind === 'peak' && r.status !== 1 && (!req.KMKGAEKLAPP || req.KMKGAEKLAPP === r.id);
    if (ok && r.pendingRecord) {
        if (req.IOBCIMIPEOM)
            (0, challenge_results_1.acceptKnight)(s, r, r.pendingRecord);
        delete r.pendingRecord;
        await updatePeak(s);
    }
    await s.sendRsp(cmdId_1.CmdID.CmdConfirmChallengePeakSettleScRsp, {
        retcode: ok ? 0 : missing,
        peakId: r?.id ?? 0,
        IOBCIMIPEOM: !!req.IOBCIMIPEOM,
    });
    if (ok)
        await restoreWorld(s);
}
function stageTeams(req) {
    return (req.stageInfoList ?? []).map((t) => ({
        lineup: (0, challenge_mgr_1.teamIds)(t.lineup ?? t.tierceAvatarIdList),
        buffId: t.buffId ?? 0,
    }));
}
async function onSetChallengeTierceLineupCsReq(req, s) {
    const teams = stageTeams(req);
    if (s.config &&
        (!s.config.getChallengeTierce(req.challengeId) ||
            teams.length > 3 ||
            (teams.some((t) => t.lineup.length) &&
                !(0, challenge_mgr_1.validTeams)(s, teams.filter((t) => t.lineup.length)))))
        return ack(s, cmdId_1.CmdID.CmdSetChallengeTierceLineupScRsp, invalid);
    (0, seasons_1.changeProgress)(s, (d) => d.stageMap.set(req.challengeId, teams));
    await ack(s, cmdId_1.CmdID.CmdSetChallengeTierceLineupScRsp);
}
async function onStartChallengeTierceCsReq(req, s) {
    const id = req.challengeId;
    const state = (0, seasons_1.progress)(s);
    const selectedNode = req.isSingleStage ? 0 : state.abyssHalf ?? 0;
    const single = !!req.isSingleStage || selectedNode !== 0;
    const i = selectedNode ? selectedNode - 1 : single ? req.stageIndex ?? 0 : 0;
    const supplied = stageTeams(req);
    const saved = state.stageMap.get(id) ?? [];
    let teams = supplied.length ? supplied : saved;
    if (single && teams.length <= 3) {
        teams = Array.from({ length: 3 }, (_, j) => {
            const team = supplied.length === 1 ? (j === i ? supplied[0] : undefined) : supplied[j];
            return team ?? saved[j] ?? { lineup: [], buffId: 0 };
        });
    }
    const r = (0, challenge_mgr_1.mazeRun)(s, id, teams, true, i, single);
    if (!canStart(s, r))
        return s.sendRsp(cmdId_1.CmdID.CmdStartChallengeTierceScRsp, { retcode: invalid });
    if (!single)
        (0, seasons_1.changeProgress)(s, (d) => d.stageMap.set(id, teams));
    await s.sendRsp(cmdId_1.CmdID.CmdStartChallengeTierceScRsp, {
        retcode: 0,
        scene: r.scene,
        curTierceChallenge: (0, challenge_mgr_1.tierceView)(r),
    });
    if (selectedNode) {
        const active = (0, challenge_mgr_1.phaseLineup)(r);
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeLineupChangeScNotify, { OAPJMIBCLPP: active.extraLineupType });
        await s.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: active });
    }
}
async function onGetChallengeTierceDataCsReq(_, s) {
    const challengeInfoList = [];
    for (const row of s.config.challengeTierceConfig.values()) {
        const group = s.config.getChallenge(row.PreChallengeMazeID)?.GroupID;
        if (!group || !(0, seasons_1.inSeason)(s, group))
            continue;
        const record = (0, seasons_1.progress)(s).records.get('tierce:' + group + ':' + row.ID);
        const normal = (0, seasons_1.progress)(s).records.get(key(group, row.PreChallengeMazeID));
        const shared = row.ChallengeTargetID.filter((_, i) => (normal?.stars ?? 0) & (1 << i));
        const teams = (0, seasons_1.progress)(s).stageMap.get(row.ID) ??
            record?.teams.map((lineup, i) => ({ lineup, buffId: record.buffs[i] })) ??
            [];
        challengeInfoList.push({
            challengeId: row.ID,
            isPassed: !!record?.passed,
            finishedTargetList: [...new Set([...(record?.targets ?? []), ...shared])],
            stageInfoList: teams.map((t, stageIndex) => ({
                stageIndex,
                lineup: t.lineup.map(formal),
                buffId: t.buffId,
            })),
            resultList: record?.stageResults ?? record?.scores.map((scoreId, stageIndex) => ({ stageIndex, scoreId, endStatus: 1 })) ?? [],
            record: record?.passed
                ? { EJEDODFFABI: record.rounds, DJEIMGGHMGM: (0, challenge_mgr_1.sum)(record.scores) }
                : undefined,
        });
    }
    await s.sendRsp(cmdId_1.CmdID.CmdGetChallengeTierceDataScRsp, { retcode: 0, challengeInfoList });
}
async function onGetChallengeTierceControllerCsReq(_, s) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    await s.sendRsp(cmdId_1.CmdID.CmdGetChallengeTierceControllerScRsp, {
        retcode: 0,
        curTierceChallenge: r?.kind === 'tierce' ? (0, challenge_mgr_1.tierceView)(r) : undefined,
        OHPGEHKFABM: r?.kind === 'tierce' && r.stageResults.length ? {
            challengeId: r.id, isPassed: r.status === 2 && !r.single, finishedTargetList: r.finalTargets ?? [],
            resultList: r.stageResults.map(({ stageIndex, scoreId, INLLMKEDGLC, IBECKONIICF }) => ({
                stageIndex, scoreId, INLLMKEDGLC: INLLMKEDGLC ?? 0, IBECKONIICF: IBECKONIICF ?? 0
            }))
        } : undefined,
    });
}
async function restart(s, kind) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    const ok = r?.kind === kind && !r.pendingRecord && (0, challenge_mgr_1.retry)(s, r);
    if (ok)
        (0, battle_mgr_1.clearTechniques)(s);
    if (kind === 'peak') {
        if (ok)
            await enter(s, r);
        return ack(s, cmdId_1.CmdID.CmdReStartChallengePeakScRsp, ok ? 0 : missing);
    }
    const tierce = kind === 'tierce';
    await s.sendRsp(tierce ? cmdId_1.CmdID.CmdRestartChallengeTierceScRsp : cmdId_1.CmdID.CmdRestartChallengePhaseScRsp, {
        retcode: ok ? 0 : missing,
        [tierce ? 'sceneInfo' : 'scene']: ok ? r.scene : undefined,
    });
}
async function advance(s, r, transfer) {
    if (r.index + 1 >= r.phases.length || s.battle || r.single || r.status !== 1)
        return false;
    const prev = r.cleared;
    r.index++;
    r.cleared = [];
    if (!(0, challenge_mgr_1.activate)(s, r)) {
        r.index--;
        r.cleared = prev;
        return false;
    }
    delete r.waitingNext;
    delete r.confirmed;
    (0, battle_mgr_1.clearTechniques)(s);
    if (r.kind === 'maze')
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeLineupChangeScNotify, { OAPJMIBCLPP: (0, challenge_mgr_1.phaseLineup)(r).extraLineupType });
    await s.sendMessage(cmdId_1.CmdID.CmdSyncLineupNotify, { lineup: (0, challenge_mgr_1.phaseLineup)(r) });
    if (transfer)
        await enter(s, r);
    return true;
}
async function confirmTierce(req, s) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    if (!r || r.kind !== 'tierce' || s.battle || (!r.waitingNext && r.status === 1))
        return ack(s, cmdId_1.CmdID.CmdConfirmChallengeTierceSettleScRsp, missing);
    r.confirmed = !!req.IOBCIMIPEOM;
    await ack(s, cmdId_1.CmdID.CmdConfirmChallengeTierceSettleScRsp);
}
async function nextScene(s, tierce) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    let ok = r?.kind === (tierce ? 'tierce' : 'maze') && !s.battle && !r.single && r.status === 1;
    if (ok && r.waitingNext)
        ok = await advance(s, r, false);
    else
        ok = ok && r.index > 0;
    await s.sendRsp(tierce ? cmdId_1.CmdID.CmdEnterChallengeTierceNextPhaseScRsp : cmdId_1.CmdID.CmdEnterChallengeNextPhaseScRsp, {
        retcode: ok ? 0 : missing,
        [tierce ? 'sceneInfo' : 'scene']: ok ? r.scene : undefined,
        ...(tierce && ok ? { curTierceChallenge: (0, challenge_mgr_1.tierceView)(r) } : {}),
    });
}
async function settleChallenge(s, req) {
    const r = (0, challenge_mgr_1.currentRun)(s);
    if (!r || r.status !== 1)
        return;
    const st = req.stt ?? {}, i = r.index, win = req.endStatus === 1;
    const actual = (0, challenge_results_1.reportedTargets)(st);
    const phase = r.phases[i];
    if (req.endStatus === 3) {
        (0, battle_mgr_1.clearTechniques)(s);
        return;
    }
    r.rounds[i] += Math.max(0, Number(st.roundCnt ?? 0));
    r.deaths[i] += (0, challenge_results_1.defeated)(r, st.battleAvatarList ?? []);
    r.scores[i] = (0, challenge_results_1.phaseScore)(s, r, st, win, actual);
    let passed = win || r.mode === 'pf' || (r.mode === 'as' && r.scores[i] > 0);
    if ((r.mode === 'moc' || r.mode === 'peak') && (0, challenge_mgr_1.sum)(r.rounds) > r.limit)
        passed = false;
    if (passed)
        r.cleared.push(r.currentEvent);
    if (passed && phase.events.some((e) => !r.cleared.includes(e))) {
        (0, challenge_mgr_1.carryVitals)(phase, st.battleAvatarList ?? []);
        const group = r.scene.entityGroupList.find((g) => g.groupId === phase.group);
        const defeated = group.entityList.find((e) => e.npcMonster?.eventId === r.currentEvent);
        group.entityList = group.entityList.filter((e) => e !== defeated);
        r.currentEvent = phase.events.find((e) => !r.cleared.includes(e));
        (0, challenge_mgr_1.trackScene)(s, r.scene);
        await s.sendMessage(cmdId_1.CmdID.CmdSceneGroupRefreshScNotify, {
            floorId: r.scene.floorId,
            groupRefreshList: [
                { groupId: phase.group, state: 1, refreshEntity: [{ deleteEntity: defeated.entityId }] },
            ],
        });
        return;
    }
    if (r.kind === 'journey') {
        r.status = passed ? 2 : 3;
        await (0, journey_1.finishJourneyNode)(s, r, req);
        return;
    }
    const stage = (0, challenge_results_1.stageResult)(s, r, req.endStatus, actual);
    r.stageResults = [...r.stageResults.filter(x => x.stageIndex !== i), stage].sort((a, b) => a.stageIndex - b.stageIndex);
    const more = passed && !r.single && i + 1 < r.phases.length;
    if (!more && r.clearScore && !r.single && (0, challenge_mgr_1.sum)(r.scores) < r.clearScore)
        passed = false;
    if (!more)
        r.status = passed ? 2 : 3;
    const rec = (0, challenge_results_1.winRecord)(s, r);
    const first = !(0, seasons_1.progress)(s).records.get((0, challenge_mgr_1.recordKey)(r))?.passed;
    if (r.mode === 'as' && r.kind === 'maze') {
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeBossPhaseSettleNotify, {
            challengeId_9: r.id, phase: i + 1, isWin: win, isSecondHalf: i === 1,
            challengeScore: r.scores[0], scoreTwo: r.scores[1], star: rec.stars, battleTargetList: actual
        });
    }
    if (r.kind === 'tierce' && (more || r.single)) {
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeTierceSettleScNotify, {
            IANBCDJPDJF: { isPassed: passed, PAIAEPJIDPE: stage, finishedTargetList: [] }
        });
        if (r.single)
            return;
    }
    if (more) {
        if (r.mode === 'as' || r.kind === 'tierce')
            r.waitingNext = true;
        else
            await advance(s, r, true);
        return;
    }
    r.finalTargets = rec.targets;
    const peak = r.kind === 'peak' ? s.config.challengePeakGroupConfig.get(r.group) : undefined;
    const wasUnlocked = peak && (0, challenge_mgr_1.regularKingAvailable)(s, peak);
    const { better, extraFloors, colorReward, mergedStars } = (0, challenge_results_1.saveRecord)(s, r, rec);
    if (r.kind === 'peak') {
        await s.sendMessage(cmdId_1.CmdID.CmdChallengePeakSettleScNotify, {
            peakId: r.id,
            isWin: passed,
            isFirstPass: first && passed,
            isWaitConfirm: !!r.pendingRecord,
            isBossTargetBetter: better && s.config.challengePeakBossConfig.has(r.id),
            isUnlockEasyBoss: passed && !wasUnlocked && (0, challenge_mgr_1.regularKingAvailable)(s, peak),
            cyclesUsed: rec.rounds,
            finishedTargetList: rec.targets,
            turnLeft: Math.max(0, r.limit - rec.rounds),
            hardModeHasPassed: peakGroup(s).peakBoss.EFCDGLKAJDF,
        });
        await updatePeak(s);
    }
    else if (r.kind === 'tierce') {
        const third = s.config.getChallengeTierce(r.id);
        const savedTierce = (0, seasons_1.progress)(s).records.get((0, challenge_mgr_1.recordKey)(r));
        const rewards = extraFloors.map(id => ({ HEJANCCDGAP: id, reward: { itemList: s.config.combat.rows.rewards[s.config.getChallenge(id).RewardID] } }));
        if (colorReward)
            rewards.push({ HEJANCCDGAP: third.ChallengeTierceTargetID,
                reward: { itemList: s.config.combat.rows.rewards[third.RewardID] } });
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeTierceSettleScNotify, {
            DFNNKENBOEN: { challengeId: r.id, isPassed: passed, finishedTargetList: rec.targets,
                GBMBAHHDONN: r.stageResults, DJOBNPIAEJP: rewards,
                EGEHLOPFELK: savedTierce?.passed ? { EJEDODFFABI: savedTierce.rounds, DJEIMGGHMGM: (0, challenge_mgr_1.sum)(savedTierce.scores) } : undefined }
        });
    }
    else {
        const row = s.config.getChallenge(r.id);
        const display = s.config.combat.rows.seasons.find(x => x.ID === r.group)?.Type;
        const rewardIds = [...extraFloors, ...first && passed ? [row.ID] : []];
        const items = new Map();
        for (const id of rewardIds)
            for (const item of s.config.combat.rows.rewards[s.config.getChallenge(id).RewardID])
                items.set(item.itemId, (items.get(item.itemId) ?? 0) + item.num);
        await s.sendMessage(cmdId_1.CmdID.CmdChallengeSettleNotify, {
            KDIDCCOOJJC: extraFloors,
            maxLevel: mergedStars === 7 && display && row.Floor ? {
                level: (0, challenge_results_1.historyMaxLevel)(s, r.mode),
                rewardDisplayType: display / 2,
                HNHCFJJNJCE: (0, challenge_results_1.hasEverEarnedBadge)(s, r.mode),
            } : undefined,
            challengeId: r.id,
            curChallenge: (0, challenge_mgr_1.snapshot)(r),
            isWin: passed,
            star: rec.stars,
            challengeScore: r.scores[0],
            scoreTwo: r.scores[1] ?? 0,
            reward: items.size ? { itemList: Array.from(items, ([itemId, num]) => ({ itemId, num })) } : undefined,
        });
    }
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetChallengeCsReq, action: onGetChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeGroupStatisticsCsReq, action: onGetChallengeGroupStatisticsCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeCsReq, action: onStartChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdPartialChallengeCsReq, action: partial },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengeCsReq, action: onLeaveChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetCurChallengeCsReq, action: onGetCurChallengeCsReq },
    { cmdId: cmdId_1.CmdID.CmdRestartChallengePhaseCsReq, action: (_, s) => restart(s, 'maze') },
    { cmdId: cmdId_1.CmdID.CmdEnterChallengeNextPhaseCsReq, action: (_, s) => nextScene(s, false) },
    { cmdId: cmdId_1.CmdID.CmdTakeChallengePeakRewardCsReq, action: takePeakRewards },
    { cmdId: cmdId_1.CmdID.CmdGetChallengePeakDataCsReq, action: onGetChallengePeakDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengePeakCsReq, action: onLeaveChallengePeakCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetCurChallengePeakCsReq, action: onGetCurChallengePeakCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartChallengePeakCsReq, action: onStartChallengePeakCsReq },
    { cmdId: cmdId_1.CmdID.CmdReStartChallengePeakCsReq, action: (_, s) => restart(s, 'peak') },
    { cmdId: cmdId_1.CmdID.CmdSetChallengePeakMobLineupAvatarCsReq, action: onSetChallengePeakMobLineupAvatarCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetChallengePeakBossHardModeCsReq, action: onSetChallengePeakBossHardModeCsReq },
    { cmdId: cmdId_1.CmdID.CmdConfirmChallengePeakSettleCsReq, action: confirmPeak },
    { cmdId: cmdId_1.CmdID.CmdConfirmChallengeTierceSettleCsReq, action: confirmTierce },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeTierceControllerCsReq, action: onGetChallengeTierceControllerCsReq },
    { cmdId: cmdId_1.CmdID.CmdStartChallengeTierceCsReq, action: onStartChallengeTierceCsReq },
    { cmdId: cmdId_1.CmdID.CmdLeaveChallengeTierceCsReq, action: onLeaveChallengeTierceCsReq },
    { cmdId: cmdId_1.CmdID.CmdSetChallengeTierceLineupCsReq, action: onSetChallengeTierceLineupCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetChallengeTierceDataCsReq, action: onGetChallengeTierceDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdRestartChallengeTierceCsReq, action: (_, s) => restart(s, 'tierce') },
    { cmdId: cmdId_1.CmdID.CmdEnterChallengeTierceNextPhaseCsReq, action: (_, s) => nextScene(s, true) },
    {
        cmdId: cmdId_1.CmdID.CmdGetFriendBattleRecordDetailCsReq,
        action: (req, s) => s.sendRsp(cmdId_1.CmdID.CmdGetFriendBattleRecordDetailScRsp, { retcode: 0, uid: req.uid }),
    },
    { cmdId: cmdId_1.CmdID.CmdTakeChallengeCumulativeRewardCsReq, action: takeStars },
    ...(0, journey_1.journeyHandlers)(restoreWorld),
];
