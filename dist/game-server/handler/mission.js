"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlers = void 0;
exports.onGetMissionStatusCsReq = onGetMissionStatusCsReq;
exports.onGetMissionDataCsReq = onGetMissionDataCsReq;
exports.onGetTutorialGuideCsReq = onGetTutorialGuideCsReq;
exports.onGetTutorialCsReq = onGetTutorialCsReq;
exports.onUnlockTutorialGuideCsReq = onUnlockTutorialGuideCsReq;
exports.onUnlockTutorialCsReq = onUnlockTutorialCsReq;
exports.onFinishTalkMissionCsReq = onFinishTalkMissionCsReq;
exports.onGetQuestDataCsReq = onGetQuestDataCsReq;
const cmdId_1 = require("../../proto/cmdId");
const seasons_1 = require("../manager/seasons");
const MISSION_FINISH = 2;
const TUTORIAL_FINISH = 2;
const QUEST_FINISH = 2;
const MISSION_PROGRESS = 1;
const CLIENT_ONLY_TUTORIALS = [4062, 7019, 7021, 9530, 9680, 9681, 10051, 10052, 10053, 10054, 10055, 10056, 10057, 10058, 10059, 10060, 10061, 10062, 10063, 10064, 10065, 10100, 10101, 10102, 10103, 10104, 10105, 10106, 10107, 10108, 10109, 46001, 46002, 46003, 105208, 315020, 315060, 315100, 315110, 10441060, 10441217, 20431070, 20431080, 20451080, 20481070, 20481075, 20481080, 20521075, 20521080, 20531080, 20541090, 20561080, 20571085, 20601070, 83005471];
const GUIDE_SUB_MISSIONS = [
    802640102, 802640103, 802640104, 802640105,
    802640106, 802640107, 802640108, 802640109,
    803710003, 803710005,
];
function finishedSubMissions(ids) {
    return [...new Set(ids)].map((id) => ({
        id,
        status: MISSION_FINISH,
        progress: MISSION_PROGRESS,
    }));
}
function guideSubMissionIds(session) {
    return [
        ...GUIDE_SUB_MISSIONS, ...(session.config.contentPackages?.guideSubMissionIds ?? []),
        ...(session.config.combat?.rows.rules.entrySteps ?? []),
    ];
}
const QUEST_PROGRESS = 200;
function allMainMissionIds(session) {
    const ids = [...session.config.mainMissionConfig.values()].map((mission) => mission.MainMissionID);
    ids.push(...(session.config.combat?.rows.rules.entryMissions ?? []));
    const preMission = session.config.combat?.rows.rules.journeyMission;
    if (preMission)
        ids.push(preMission);
    return [...new Set(ids)];
}
async function onGetMissionStatusCsReq(req, session) {
    const mainMissionIds = allMainMissionIds(session);
    await session.sendRsp(cmdId_1.CmdID.CmdGetMissionStatusScRsp, {
        retcode: 0,
        subMissionStatusList: finishedSubMissions([...guideSubMissionIds(session), ...(req?.subMissionIdList ?? [])]),
        finishedMainMissionIdList: mainMissionIds,
        curversionFinishedMainMissionIdList: mainMissionIds,
    });
}
async function onGetMissionDataCsReq(_req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdGetMissionDataScRsp, {
        retcode: 0,
        missionList_11: finishedSubMissions(guideSubMissionIds(session)),
        trackMissionId: (0, seasons_1.progress)(session).trackMissionId ?? 0,
        finishedMainMissionIdList: allMainMissionIds(session),
    });
}
const GUIDE_TYPES = [0, 1];
const CLIENT_ONLY_GUIDE_GROUPS = [1107, 2101, 2104, 2239, 2240, 2241, 2248, 2250, 2255, 2256, 3220, 4108, 5001, 6016, 6017, 6115, 6313, 6344, 7505, 9001, 9333, 9334, 9977, 10501];
async function onGetTutorialGuideCsReq(_req, session) {
    const groupIds = [
        ...new Set([
            ...[...session.config.tutorialGuideConfig.values()].map((guide) => guide.GroupID),
            ...[...(session.config.tutorialSubGuideConfig?.values() ?? [])].map((guide) => guide.GroupID),
            ...CLIENT_ONLY_GUIDE_GROUPS,
            ...(session.config.combat?.rows.rules.entryGuides ?? []),
        ]),
    ];
    const tutorialGuideList = groupIds.flatMap((id) => GUIDE_TYPES.map((type) => ({ id, type, status: TUTORIAL_FINISH })));
    await session.sendRsp(cmdId_1.CmdID.CmdGetTutorialGuideScRsp, {
        retcode: 0,
        tutorialGuideList,
    });
}
async function onGetTutorialCsReq(_req, session) {
    const ids = [...session.config.tutorialConfig.values()].map((tutorial) => tutorial.TutorialID);
    const tutorialList = [...new Set([...ids, ...CLIENT_ONLY_TUTORIALS])]
        .map((id) => ({ id, status: TUTORIAL_FINISH }));
    await session.sendRsp(cmdId_1.CmdID.CmdGetTutorialScRsp, {
        retcode: 0,
        tutorialList,
    });
}
async function onUnlockTutorialGuideCsReq(req, session) {
    const groupId = req?.groupId ?? 0;
    console.debug(`UNLOCK TUTORIAL GUIDE ID: ${groupId}`);
    const type = (req?.type ?? 0);
    const tutorialGuide = { id: groupId, type, status: TUTORIAL_FINISH };
    await session.sendRsp(cmdId_1.CmdID.CmdUnlockTutorialGuideScRsp, { retcode: 0, tutorialGuide });
}
async function onUnlockTutorialCsReq(req, session) {
    console.debug(`UNLOCK TUTORIAL ID: ${req?.tutorialId ?? 0}`);
    const tutorial = { id: req?.tutorialId ?? 0, status: TUTORIAL_FINISH };
    await session.sendRsp(cmdId_1.CmdID.CmdUnlockTutorialScRsp, { retcode: 0, tutorial });
}
async function onFinishTalkMissionCsReq(req, session) {
    await session.sendRsp(cmdId_1.CmdID.CmdFinishTalkMissionScRsp, {
        retcode: 0,
        subMissionId: req?.subMissionId ?? 0,
        talkStr: req?.talkStr ?? '',
        customValueList: (req?.customValueList ?? []).map((value) => ({
            index: value?.index ?? 0,
            customValue: value?.customValue ?? 0,
            BGDFHBAANLB: value?.BGDFHBAANLB ?? '',
        })),
    });
}
async function onGetQuestDataCsReq(_req, session) {
    const questList = [...session.config.questConfig.values()].map((quest) => ({
        id: quest.QuestID,
        progress: QUEST_PROGRESS,
        status: QUEST_FINISH,
    }));
    const grid = session.config.grid;
    for (const id of [
        ...(session.config.combat?.rows.rules.entryQuests ?? []),
        ...(grid?.profile.quests ?? []), ...(grid?.rules.OC_UnlockQuest ? [grid.rules.OC_UnlockQuest] : []), ...(grid?.rules.S1_Tutorial_Quest_List ?? []),
        ...(grid?.rules.NewTutorial_Quest_List ?? []),
    ]) {
        if (!questList.some(q => q.id === id))
            questList.push({ id, progress: QUEST_PROGRESS, status: QUEST_FINISH });
    }
    await session.sendRsp(cmdId_1.CmdID.CmdGetQuestDataScRsp, {
        retcode: 0,
        questList,
    });
}
exports.handlers = [
    { cmdId: cmdId_1.CmdID.CmdGetMissionDataCsReq, action: onGetMissionDataCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetTutorialGuideCsReq, action: onGetTutorialGuideCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetMissionStatusCsReq, action: onGetMissionStatusCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetTutorialCsReq, action: onGetTutorialCsReq },
    { cmdId: cmdId_1.CmdID.CmdUnlockTutorialGuideCsReq, action: onUnlockTutorialGuideCsReq },
    { cmdId: cmdId_1.CmdID.CmdUnlockTutorialCsReq, action: onUnlockTutorialCsReq },
    {
        cmdId: cmdId_1.CmdID.CmdFinishTutorialCsReq,
        action: (req, session) => {
            const tutorial = { id: req?.tutorialId ?? 0, status: TUTORIAL_FINISH };
            return session.sendRsp(cmdId_1.CmdID.CmdFinishTutorialScRsp, { retcode: 0, tutorial });
        },
    },
    {
        cmdId: cmdId_1.CmdID.CmdFinishTutorialGuideCsReq,
        action: (req, session) => {
            const groupId = req?.groupId ?? 0;
            const tutorialGuide = {
                id: groupId, type: (req?.type ?? 0), status: TUTORIAL_FINISH,
            };
            return session.sendRsp(cmdId_1.CmdID.CmdFinishTutorialGuideScRsp, { retcode: 0, tutorialGuide });
        },
    },
    { cmdId: cmdId_1.CmdID.CmdFinishTalkMissionCsReq, action: onFinishTalkMissionCsReq },
    { cmdId: cmdId_1.CmdID.CmdGetQuestDataCsReq, action: onGetQuestDataCsReq },
];
