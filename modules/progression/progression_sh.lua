SKProgression = SKProgression or {}

local function requireProgressionInt(key, minimum)
    local value = SKProgressionConfig[key]
    assert(type(value) == 'number' and value % 1 == 0 and value >= minimum, ('streetkings: invalid SKProgressionConfig.%s'):format(key))
    return value
end

SKProgression.PLAYER_MAX_LEVEL = requireProgressionInt('PLAYER_MAX_LEVEL', 1)
SKProgression.VEHICLE_MAX_LEVEL = requireProgressionInt('VEHICLE_MAX_LEVEL', 1)
SKProgression.SINGLE_OPTION_UNLOCK_LEVEL = requireProgressionInt('SINGLE_OPTION_UNLOCK_LEVEL', 1)
SKProgression.WHEEL_PACK_COUNT = requireProgressionInt('WHEEL_PACK_COUNT', 1)
local PLAYER_XP_CURVE_BASE = requireProgressionInt('PLAYER_XP_CURVE_BASE', 0)
local PLAYER_XP_CURVE_LINEAR = requireProgressionInt('PLAYER_XP_CURVE_LINEAR', 0)
local PLAYER_XP_CURVE_QUADRATIC = requireProgressionInt('PLAYER_XP_CURVE_QUADRATIC', 0)
local VEHICLE_XP_CURVE_BASE = requireProgressionInt('VEHICLE_XP_CURVE_BASE', 0)
local VEHICLE_XP_CURVE_LINEAR = requireProgressionInt('VEHICLE_XP_CURVE_LINEAR', 0)
local VEHICLE_XP_CURVE_QUADRATIC = requireProgressionInt('VEHICLE_XP_CURVE_QUADRATIC', 0)

SKProgression.MOD_TYPE_NAMES = {
    [0] = '尾翼',
    [1] = '前保险杠',
    [2] = '后保险杠',
    [3] = '侧裙',
    [4] = '排气',
    [5] = '车架',
    [6] = '中网',
    [7] = '引擎盖',
    [8] = '翼子板',
    [9] = '右翼子板',
    [10] = '车顶',
    [11] = '发动机',
    [12] = '刹车',
    [13] = '变速箱',
    [15] = '悬挂',
    [18] = '涡轮',
    [22] = '氙气大灯',
    [23] = '轮毂',
    [24] = '后轮毂',
    [25] = '牌照架',
    [26] = '个性牌照',
    [27] = '饰条设计',
    [28] = '装饰件',
    [29] = '仪表台',
    [30] = '仪表盘设计',
    [31] = '车门喇叭',
    [32] = '座椅',
    [33] = '方向盘',
    [34] = '换挡杆',
    [35] = '铭牌',
    [36] = '车载音响',
    [37] = '后备箱喇叭',
    [38] = '液压',
    [39] = '发动机缸体',
    [40] = '空气滤芯',
    [41] = '顶吧',
    [42] = '轮拱罩',
    [43] = '天线',
    [44] = '内饰',
    [45] = '油箱',
    [46] = '车窗',
    [47] = '后视镜',
    [48] = '涂装',
    [50] = '霓虹灯',
    [51] = '氮气',
}

---@param maxLevel integer
---@param xpForCurrentLevel fun(n: integer): integer
---@return integer[]
local function buildThresholds(maxLevel, xpForCurrentLevel)
    local thresholds = { [1] = 0 }
    local totalXp = 0

    for level = 2, maxLevel do
        local n = level - 2
        totalXp = totalXp + xpForCurrentLevel(n)
        thresholds[level] = totalXp
    end

    return thresholds
end

SKProgression.PLAYER_LEVEL_THRESHOLDS = buildThresholds(SKProgression.PLAYER_MAX_LEVEL, function(n)
    return PLAYER_XP_CURVE_BASE + (PLAYER_XP_CURVE_LINEAR * n) + (PLAYER_XP_CURVE_QUADRATIC * n * n)
end)

SKProgression.VEHICLE_LEVEL_THRESHOLDS = buildThresholds(SKProgression.VEHICLE_MAX_LEVEL, function(n)
    return VEHICLE_XP_CURVE_BASE + (VEHICLE_XP_CURVE_LINEAR * n) + (VEHICLE_XP_CURVE_QUADRATIC * n * n)
end)

---@param xp integer
---@param thresholds integer[]
---@param maxLevel integer
---@return integer
function SKProgression.resolveLevelFromXp(xp, thresholds, maxLevel)
    for level = maxLevel, 1, -1 do
        if xp >= thresholds[level] then
            return level
        end
    end

    return 1
end

---@param xp integer
---@return integer
function SKProgression.getPlayerLevelFromXp(xp)
    return SKProgression.resolveLevelFromXp(xp, SKProgression.PLAYER_LEVEL_THRESHOLDS, SKProgression.PLAYER_MAX_LEVEL)
end

---@param xp integer
---@return integer
function SKProgression.getVehicleLevelFromXp(xp)
    return SKProgression.resolveLevelFromXp(xp, SKProgression.VEHICLE_LEVEL_THRESHOLDS, SKProgression.VEHICLE_MAX_LEVEL)
end

---@param level integer
---@param thresholds integer[]
---@param maxLevel integer
---@return integer|nil
function SKProgression.getXpForNextLevel(level, thresholds, maxLevel)
    if level >= maxLevel then
        return nil
    end

    return thresholds[level + 1]
end

---@param modType integer
---@param modIndex integer
---@return string
function SKProgression.getModOptionKey(modType, modIndex)
    return tostring(modType) .. ':' .. tostring(modIndex)
end

---@param unlockIndex integer
---@param unlockCount integer
---@return integer
function SKProgression.getVehicleUnlockLevel(unlockIndex, unlockCount)
    if unlockCount <= 0 then
        return SKProgression.VEHICLE_MAX_LEVEL
    end
    if unlockCount == 1 then
        return SKProgression.SINGLE_OPTION_UNLOCK_LEVEL
    end

    local clampedIndex = math.max(1, math.min(unlockIndex, unlockCount))
    local span = SKProgression.VEHICLE_MAX_LEVEL - 2
    return 2 + math.floor(((clampedIndex - 1) * span) / (unlockCount - 1))
end

---@param modType integer
---@return boolean
function SKProgression.isWheelModType(modType)
    return modType == 23 or modType == 24
end

---@param unlockIndex integer
---@param unlockCount integer
---@return integer
function SKProgression.getWheelPackIndex(unlockIndex, unlockCount)
    if unlockCount <= 1 then
        return 1
    end

    local clampedIndex = math.max(1, math.min(unlockIndex, unlockCount))
    local packIndex = math.floor(((clampedIndex - 1) * SKProgression.WHEEL_PACK_COUNT) / unlockCount) + 1
    return math.max(1, math.min(packIndex, SKProgression.WHEEL_PACK_COUNT))
end

---@param packIndex integer
---@return integer
function SKProgression.getWheelPackUnlockLevel(packIndex)
    local clampedPack = math.max(1, math.min(packIndex, SKProgression.WHEEL_PACK_COUNT))
    return SKProgression.getVehicleUnlockLevel(clampedPack, SKProgression.WHEEL_PACK_COUNT)
end

---@param packIndex integer
---@return string
function SKProgression.getWheelPackName(packIndex)
    return '轮毂包 ' .. tostring(packIndex)
end