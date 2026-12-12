-- Aha's skin is owned on the server; expose its normal fashion tab in beta.
-- Keep the existing detail panel, skin list, and DressSkin/TakeOffSkin flow.
if _G.__sasr_aha_skin_entry == 1 then return end
local ok, err = pcall(function()
    local skin = CS.RPG.GameCore.AvatarSkinExcelTable.GetData(1151101)
    -- Retry on a later heartbeat if design data is not loaded yet.
    if not skin then
        if not _G.__sasr_aha_skin_missing then
            CS.UnityEngine.Debug.Log('[SASRAHASKIN] No client AvatarSkin row for 1151101')
            _G.__sasr_aha_skin_missing = true
        end
        return
    end
    if skin.AvatarID ~= 1511 or skin.Type ~= CS.RPG.GameCore.AvatarSkinType.Normal then
        error('Unexpected Aha skin configuration')
    end
    local tab = require('Ui.AvatarEducation.AvatarSkin.AvatarSkinTabItem')
    local methods = {'_get_skin_type', '_check_is_show', '_check_is_available', '_is_skin_fixed'}
    for _, name in ipairs(methods) do
        if type(tab[name]) ~= 'function' then error('Missing fashion method: '..name) end
    end
    local function isAha(self)
        return self._avatar and self._avatar:GetAvatarID() == 1511
    end
    local getType = tab._get_skin_type
    local isShown = tab._check_is_show
    local isAvailable = tab._check_is_available
    local isFixed = tab._is_skin_fixed
    tab._get_skin_type = function(self, ...)
        if isAha(self) then return CS.RPG.GameCore.AvatarSkinType.Normal end
        return getType(self, ...)
    end
    tab._check_is_show = function(self, ...)
        if isAha(self) then return true end
        return isShown(self, ...)
    end
    tab._check_is_available = function(self, ...)
        if isAha(self) then return true end
        return isAvailable(self, ...)
    end
    tab._is_skin_fixed = function(self, ...)
        if isAha(self) then return false end
        return isFixed(self, ...)
    end
    _G.__sasr_aha_skin_entry = 1
    CS.UnityEngine.Debug.Log('[SASRAHASKIN] Aha fashion entry installed')
end)
if not ok then CS.UnityEngine.Debug.Log('[SASRAHASKIN] '..tostring(err)) end
