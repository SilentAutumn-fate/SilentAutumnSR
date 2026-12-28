-- Mark local-only UserPrefs first-enter/hint flags as seen so client-local
-- mode popups do not appear on fresh profiles. Does not hook UI or help dialogs.
local fixVersion = 1
if _G.__sasr_suppress_tutorial == fixVersion then return end
local ok, err = pcall(function()
    local user = CS.RPG.Client.Prefs.User
    if not user then return end
    local flags = {
        IsRogueSelectAeonPageSeen = true,
        ChessRogueMainPageSeen = true,
        ChessRogueMainPageStageThreeSeen = true,
        IsRogueNousSelectAeonPageSeen = true,
        RogueNousMainPageSeenSwitchEndGameAnim = true,
        GachaNormalTrialBtnSeen = true,
        MuseumShowNewTurnHint = false,
        MuseumNewTargetHint = false,
    }
    for key, val in pairs(flags) do
        pcall(function() user[key] = val end)
    end
    _G.__sasr_suppress_tutorial = fixVersion
end)
if not ok then CS.UnityEngine.Debug.Log('[SASRTUTORIAL] '..tostring(err)) end
