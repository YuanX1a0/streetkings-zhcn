local DEVTOOLS_CONVAR = 'streetkings_enableDevtools'
if GetConvar(DEVTOOLS_CONVAR, 'false') ~= 'true' then
    return
end

Citizen.Trace(('[streetkings] race editor enabled (%s)\n'):format(DEVTOOLS_CONVAR))

local DEFAULT_EVENT_ID = 'track_sprint_editor'
local DEFAULT_EVENT_NAME = 'Editor Race'
local SCHEME_ORDER = {
    CheckpointScheme.ORDERED,
    CheckpointScheme.CIRCUIT,
    CheckpointScheme.THEREANDBACK,
    CheckpointScheme.UNORDERED,
}

local editorEnabled = false
local raycastHit = nil
local lastPreviewCheckpoint = nil
local lastPreviewBlip = nil
local lastPreviewBlipNext = nil
local previewRoute = {}

local draft = {
    id = DEFAULT_EVENT_ID,
    name = DEFAULT_EVENT_NAME,
    scheme = CheckpointScheme.ORDERED,
    start = nil,
    checkpoints = {},
}

---@param title string
---@param notifyType string
---@return nil
local function notify(title, notifyType)
    SKNotify({
        title = title,
        type = notifyType,
        duration = 2500,
    })
end

---@return integer
local function getStartEntity()
    local ped = PlayerPedId()
    local vehicle = GetVehiclePedIsIn(ped, false)
    if vehicle ~= 0 and GetPedInVehicleSeat(vehicle, -1) == ped then
        return vehicle
    end
    return ped
end

---@return vector4
local function captureStart()
    local entity = getStartEntity()
    local coords = GetEntityCoords(entity)
    return vector4(coords.x, coords.y, coords.z, GetEntityHeading(entity))
end

---@return table
local function buildDraftDefinition()
    return {
        id = draft.id,
        name = draft.name,
        type = EventType.RACE,
        mode = RaceMode.SINGLEPLAYER,
        scheme = draft.scheme,
        goalTime = nil,
        start = draft.start,
        checkpoints = draft.checkpoints,
    }
end

---@return nil
local function clearPreviewHandles()
    SKEventPreview.clearCheckpoint(lastPreviewCheckpoint, lastPreviewBlip, lastPreviewBlipNext)
    lastPreviewCheckpoint = nil
    lastPreviewBlip = nil
    lastPreviewBlipNext = nil
    SKEventPreview.clearGpsTrack()
    previewRoute = {}
end

---@return nil
local function refreshPreview()
    clearPreviewHandles()

    if not editorEnabled or not draft.start then
        return
    end

    local definition = buildDraftDefinition()
    previewRoute = SKEventRoute.buildPreviewRoute(definition)
    if #previewRoute > 1 then
        SKEventPreview.renderGpsTrack(previewRoute)
    end

    if #draft.checkpoints == 0 then
        return
    end

    if draft.scheme == CheckpointScheme.UNORDERED then
        lastPreviewCheckpoint, lastPreviewBlip = SKEventPreview.createStaticCheckpoint(
            draft.checkpoints[#draft.checkpoints],
            false
        )
        return
    end

    local expandedCheckpoints = SKEventRoute.buildCheckpointList(definition)
    local authoredIndex = #draft.checkpoints
    local current = expandedCheckpoints[authoredIndex]
    local nextCheckpoint = expandedCheckpoints[authoredIndex + 1]
    local isLast = authoredIndex == #expandedCheckpoints
    lastPreviewCheckpoint, lastPreviewBlip, lastPreviewBlipNext =
        SKEventPreview.createCheckpoint(current, nextCheckpoint, isLast, false)
end

---@return vector3|nil
local function getPlacementOrigin()
    if #draft.checkpoints > 0 then
        return draft.checkpoints[#draft.checkpoints]
    end
    if not draft.start then
        return nil
    end
    return SKEventRoute.toVector3(draft.start)
end

---@param coords vector3
---@return string
local function formatExportVec3(coords)
    return ('vec3(%.4f, %.4f, %.4f)'):format(coords.x, coords.y, coords.z)
end

---@param coords vector4
---@return string
local function formatExportVec4(coords)
    return ('vector4(%.4f, %.4f, %.4f, %.4f)'):format(coords.x, coords.y, coords.z, coords.w)
end

---@param scheme string
---@return string
local function formatSchemeExport(scheme)
    if scheme == CheckpointScheme.CIRCUIT then
        return 'CheckpointScheme.CIRCUIT'
    end
    if scheme == CheckpointScheme.THEREANDBACK then
        return 'CheckpointScheme.THEREANDBACK'
    end
    if scheme == CheckpointScheme.UNORDERED then
        return 'CheckpointScheme.UNORDERED'
    end
    return 'CheckpointScheme.ORDERED'
end

---@return string
local function buildEventExport()
    local lines = {
        '    {',
        ("        id          = '%s',"):format(draft.id),
        ('        name        = "%s",'):format(draft.name),
        '        type        = EventType.RACE,',
        '        mode        = RaceMode.SINGLEPLAYER,',
        ('        scheme      = %s,'):format(formatSchemeExport(draft.scheme)),
        '        goalTime    = nil,',
        ('        start       = %s,'):format(formatExportVec4(draft.start)),
        '        checkpoints = {',
    }

    for index, checkpoint in ipairs(draft.checkpoints) do
        local suffix = index < #draft.checkpoints and ',' or ''
        lines[#lines + 1] = ('            %s%s'):format(formatExportVec3(checkpoint), suffix)
    end

    lines[#lines + 1] = '        },'
    lines[#lines + 1] = '    },'
    return table.concat(lines, '\n')
end

---@return nil
local function copyDraft()
    if not draft.start then
        notify('未设置起始位置', 'error')
        return
    end
    if #draft.checkpoints == 0 then
        notify('没有可复制的检查点', 'error')
        return
    end

    lib.setClipboard(buildEventExport())
    notify(('已复制 %d 个检查点'):format(#draft.checkpoints), 'success')
end

---@return integer|nil
local function getSchemeIndex()
    for index, scheme in ipairs(SCHEME_ORDER) do
        if scheme == draft.scheme then
            return index
        end
    end
    return nil
end

---@param scheme string
---@return nil
local function setScheme(scheme)
    draft.scheme = scheme
    refreshPreview()
    notify(('模式：%s'):format(string.upper(scheme)), 'success')
end

---@return nil
local function cycleScheme()
    local currentIndex = getSchemeIndex() or 1
    local nextIndex = currentIndex + 1
    if nextIndex > #SCHEME_ORDER then
        nextIndex = 1
    end
    setScheme(SCHEME_ORDER[nextIndex])
end

---@return nil
local function setStartFromPlayer()
    draft.start = captureStart()
    refreshPreview()
    notify('已更新比赛起点', 'success')
end

---@param checkpoint vector3
---@return nil
local function addCheckpoint(checkpoint)
    draft.checkpoints[#draft.checkpoints + 1] = checkpoint
    refreshPreview()
    notify(('已添加检查点 %d'):format(#draft.checkpoints), 'success')
end

---@return nil
local function placeCheckpointAtRaycast()
    if not editorEnabled then
        notify('编辑器模式已关闭', 'error')
        return
    end
    if not raycastHit then
        notify('未检测到有效地面', 'error')
        return
    end

    addCheckpoint(vec3(raycastHit.x, raycastHit.y, raycastHit.z))
end

---@return nil
local function moveLastCheckpoint()
    if not editorEnabled then
        notify('编辑器模式已关闭', 'error')
        return
    end
    if #draft.checkpoints == 0 then
        notify('没有可移动的检查点', 'error')
        return
    end
    if not raycastHit then
        notify('未检测到有效地面', 'error')
        return
    end

    draft.checkpoints[#draft.checkpoints] = vec3(raycastHit.x, raycastHit.y, raycastHit.z)
    refreshPreview()
    notify('最后一个检查点已移动', 'success')
end

---@return nil
local function popCheckpoint()
    if #draft.checkpoints == 0 then
        notify('没有可删除的检查点', 'error')
        return
    end

    table.remove(draft.checkpoints, #draft.checkpoints)
    refreshPreview()
    notify(('已删除最后一个检查点（剩余 %d 个）'):format(#draft.checkpoints), 'warning')
end

---@return nil
local function clearCheckpointStack()
    if #draft.checkpoints == 0 then
        notify('检查点列表已为空', 'warning')
        return
    end

    draft.checkpoints = {}
    refreshPreview()
    notify('检查点列表已清空', 'warning')
end

---@return nil
local function stopEditor()
    if not editorEnabled then
        return
    end

    editorEnabled = false
    raycastHit = nil
    SKRaceEditorFreecam.stop()
    clearPreviewHandles()
    notify('比赛编辑器已禁用', 'warning')
end

---@return nil
local function startEditor()
    if editorEnabled then
        return
    end

    if not draft.start then
        draft.start = captureStart()
    end

    editorEnabled = true
    SKRaceEditorFreecam.start()
    refreshPreview()
    notify('比赛编辑器已启用', 'success')

    CreateThread(function()
        while editorEnabled do
            raycastHit = SKRaceEditorFreecam.raycast()
            Wait(16)
        end
    end)
end

---@return nil
local function toggleEditor()
    if editorEnabled then
        stopEditor()
        return
    end
    startEditor()
end

---@param text string
---@param x number
---@param y number
---@param scale number
---@param r integer
---@param g integer
---@param b integer
---@return nil
local function drawTextLine(text, x, y, scale, r, g, b)
    SetTextFont(0)
    SetTextProportional(true)
    SetTextScale(0.0, scale)
    SetTextColour(r, g, b, 255)
    SetTextDropshadow(0, 0, 0, 0, 200)
    SetTextEntry('STRING')
    AddTextComponentSubstringPlayerName(text)
    DrawText(x, y)
end

---@param coords vector3
---@param text string
---@return nil
local function drawWorldLabel(coords, text)
    local onScreen, screenX, screenY = World3dToScreen2d(coords.x, coords.y, coords.z + 1.0)
    if not onScreen then
        return
    end

    SetTextScale(0.28, 0.28)
    SetTextFont(4)
    SetTextProportional(true)
    SetTextColour(255, 255, 255, 220)
    SetTextEntry('STRING')
    SetTextCentre(true)
    AddTextComponentString(text)
    DrawText(screenX, screenY)
end

---@param coords vector3
---@param size number
---@param r integer
---@param g integer
---@param b integer
---@param a integer
---@return nil
local function drawSphereMarker(coords, size, r, g, b, a)
    DrawMarker(
        28,
        coords.x, coords.y, coords.z,
        0.0, 0.0, 0.0,
        0.0, 0.0, 0.0,
        size, size, size,
        r, g, b, a,
        false, true, 2, false, nil, nil, false
    )
end

---@param coords vector3
---@param r integer
---@param g integer
---@param b integer
---@param a integer
---@return nil
local function drawCheckpointMarker(coords, r, g, b, a)
    DrawMarker(
        1,
        coords.x, coords.y, coords.z,
        0.0, 0.0, 0.0,
        0.0, 0.0, 0.0,
        3.0, 3.0, 1.5,
        r, g, b, a,
        false, true, 2, false, nil, nil, false
    )
end

---@return nil
local function drawOverlay()
    local lines = {
        '比赛编辑器模式',
        ('模式   %s'):format(string.upper(draft.scheme)),
        ('数量    %d'):format(#draft.checkpoints),
        ('起点    %s'):format(draft.start and ('%.2f, %.2f, %.2f'):format(draft.start.x, draft.start.y, draft.start.z) or '未设置'),
        ('命中    %s'):format(raycastHit and ('%.2f, %.2f, %.2f'):format(raycastHit.x, raycastHit.y, raycastHit.z) or '无'),
        'WASD 移动  Q/E 高度  Alt 慢速  Shift 快速',
        '鼠标左键放置  R 移动最后一个  Backspace 撤销',
        'Delete 清空  Space 模式  Enter 复制',
        'Esc 退出  /racestart 设置起点',
    }

    local centerX = 0.17
    local topY = 0.06
    local boxWidth = 0.34
    local boxHeight = 0.030 * #lines + 0.012
    DrawRect(centerX, topY + boxHeight * 0.5 - 0.010, boxWidth, boxHeight, 0, 0, 0, 175)

    for index, line in ipairs(lines) do
        local textY = topY + (index - 1) * 0.024
        local scale = index == 1 and 0.34 or 0.28
        local r, g, b = 220, 220, 220
        if index == 1 then
            r, g, b = 255, 210, 71
        end
        drawTextLine(line, centerX - 0.155, textY, scale, r, g, b)
    end
end

---@return nil
local function drawWorldPreview()
    if draft.start then
        local startPoint = SKEventRoute.toVector3(draft.start)
        drawCheckpointMarker(startPoint, 82, 167, 255, 110)
        drawSphereMarker(startPoint, 1.0, 82, 167, 255, 180)
        drawWorldLabel(startPoint, '起点')
    end

    for index, checkpoint in ipairs(draft.checkpoints) do
        if index < #draft.checkpoints then
            drawCheckpointMarker(checkpoint, 255, 210, 0, 120)
        end
        drawWorldLabel(checkpoint, tostring(index))
    end

    for index = 2, #previewRoute do
        local previous = previewRoute[index - 1]
        local current = previewRoute[index]
        DrawLine(previous.x, previous.y, previous.z, current.x, current.y, current.z, 255, 210, 0, 200)
    end

    if raycastHit then
        drawSphereMarker(raycastHit, 1.0, 52, 152, 219, 220)
        local placementOrigin = getPlacementOrigin()
        if placementOrigin then
            DrawLine(
                placementOrigin.x, placementOrigin.y, placementOrigin.z,
                raycastHit.x, raycastHit.y, raycastHit.z,
                52, 152, 219, 220
            )
        end
    end
end

---@return nil
local function handleEditorControls()
    if IsDisabledControlJustPressed(0, 24) then
        placeCheckpointAtRaycast()
        return
    end
    if IsDisabledControlJustPressed(0, 140) then
        moveLastCheckpoint()
        return
    end
    if IsDisabledControlJustPressed(0, 177) then
        popCheckpoint()
        return
    end
    if IsDisabledControlJustPressed(0, 179) then
        clearCheckpointStack()
        return
    end
    if IsDisabledControlJustPressed(0, 22) then
        cycleScheme()
        return
    end
    if IsDisabledControlJustPressed(0, 191) then
        copyDraft()
        return
    end
    if IsDisabledControlJustPressed(0, 200) then
        stopEditor()
    end
end

RegisterCommand('raceedit', function()
    toggleEditor()
end)

RegisterCommand('racecp', function()
    placeCheckpointAtRaycast()
end)

RegisterCommand('racemove', function()
    moveLastCheckpoint()
end)

RegisterCommand('racecopy', function()
    copyDraft()
end)

RegisterCommand('raceclear', function()
    clearCheckpointStack()
end)

RegisterCommand('racepop', function()
    popCheckpoint()
end)

RegisterCommand('racestart', function()
    setStartFromPlayer()
end)

RegisterCommand('racescheme', function(_, args)
    local value = args[1]
    if not value or value == '' then
        cycleScheme()
        return
    end

    value = string.lower(value)
    if value ~= CheckpointScheme.ORDERED
        and value ~= CheckpointScheme.CIRCUIT
        and value ~= CheckpointScheme.THEREANDBACK
        and value ~= CheckpointScheme.UNORDERED then
        notify('无效的模式', 'error')
        return
    end

    setScheme(value)
end)

RegisterKeyMapping('raceedit', '比赛编辑器开关', 'keyboard', 'F6')
RegisterKeyMapping('racecp', '比赛编辑器放置检查点', 'keyboard', 'F7')
RegisterKeyMapping('racecopy', '比赛编辑器复制比赛', 'keyboard', 'F9')
RegisterKeyMapping('raceclear', '比赛编辑器清空检查点', 'keyboard', 'F10')
RegisterKeyMapping('racescheme', '比赛编辑器切换模式', 'keyboard', 'F11')
RegisterKeyMapping('racepop', '比赛编辑器删除最后一个检查点', 'keyboard', 'F12')

CreateThread(function()
    while true do
        if editorEnabled then
            handleEditorControls()
            drawOverlay()
            drawWorldPreview()
            Wait(0)
        else
            Wait(500)
        end
    end
end)
