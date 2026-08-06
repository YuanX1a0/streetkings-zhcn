---@class SKPhoneMapPoint
---@field x number
---@field y number
---@field z number

local TYPE_ORDER = {
    CIRCUIT = 1,
    SPRINT = 2,
    DELIVERY = 3,
}

---@param point vector3|vector4
---@return SKPhoneMapPoint
local function toPoint(point)
    return {
        x = point.x,
        y = point.y,
        z = point.z,
    }
end

---@param def table
---@return string
local function getEventTypeLabel(def)
    if def.type == EventType.DELIVERY then
        return 'DELIVERY'
    end
    if def.scheme == CheckpointScheme.CIRCUIT then
        return 'CIRCUIT'
    end
    return 'SPRINT'
end

---@param def table
---@return string
local function getSchemeLabel(def)
    if def.type == EventType.DELIVERY then
        return '直达'
    end
    if def.scheme == CheckpointScheme.CIRCUIT then
        return '环形'
    end
    if def.scheme == CheckpointScheme.THEREANDBACK then
        return '往返'
    end
    if def.scheme == CheckpointScheme.UNORDERED then
        return '自由顺序'
    end
    return '点对点'
end

---@param def table
---@return string
local function getRouteDescription(def)
    if def.type == EventType.DELIVERY then
        return '从赛事起点开到送货点。'
    end
    if def.scheme == CheckpointScheme.CIRCUIT then
        return '跑完整条路线并再次越过起点线即可完成。'
    end
    if def.scheme == CheckpointScheme.THEREANDBACK then
        return '开到最远处的检查点，再沿原路返回起点。'
    end
    if def.scheme == CheckpointScheme.UNORDERED then
        return '以任意顺序通过各检查点，然后完成赛事。'
    end
    return '按检查点顺序从起点一路跑到终点。'
end

---@param def table
---@return string
local function getRouteColor(def)
    if def.type == EventType.DELIVERY then
        return '#4ade80'
    end
    if def.scheme == CheckpointScheme.CIRCUIT then
        return '#52a7ff'
    end
    return '#ffd147'
end

---@return table[]
local function buildPhoneMapEvents()
    local events = {}

    for id, def in pairs(SKEvents) do
        if type(def) ~= 'table' or type(def.start) ~= 'vector4' or type(def.name) ~= 'string' or type(def.id) ~= 'string' then
            goto continue
        end

        if def.type ~= EventType.DELIVERY and type(def.checkpoints) ~= 'table' then
            goto continue
        end

        local typeLabel = getEventTypeLabel(def)
        local route = {}
        for _, point in ipairs(SKEventRoute.buildPreviewRoute(def)) do
            route[#route + 1] = toPoint(point)
        end

        events[#events + 1] = {
            id = id,
            name = def.name,
            typeLabel = typeLabel,
            schemeLabel = getSchemeLabel(def),
            routeDescription = getRouteDescription(def),
            start = toPoint(def.start),
            route = route,
            stopCount = #route - 1,
            goalTime = def.goalTime,
            routeColor = getRouteColor(def),
            typeOrder = TYPE_ORDER[typeLabel] or 99,
            isDaily = SKEvents.getDailyEventState(id) ~= nil,
        }

        ::continue::
    end

    table.sort(events, function(a, b)
        if a.typeOrder ~= b.typeOrder then
            return a.typeOrder < b.typeOrder
        end
        return a.name < b.name
    end)

    return events
end

RegisterNUICallback('phone:map:getData', function(_, cb)
    cb({
        events = buildPhoneMapEvents(),
        mapStyles = { 'satellite', 'regular', 'atlas' },
    })
end)

RegisterNUICallback('phone:map:teleportToEventStart', function(data, cb)
    if not lib.callback.await('phone:settings:hasPermission', false) then
        cb({ ok = false })
        return
    end

    local eventId = data and data.eventId
    if type(eventId) ~= 'string' or eventId == '' then
        cb({ ok = false })
        return
    end

    local def = SKEvents[eventId]
    if not def then
        cb({ ok = false })
        return
    end

    local target = def.start

    cb({ ok = true })
    SKPhone.close()
    CreateThread(function()
        Wait(500)
        local ped = PlayerPedId()
        local vehicle = GetVehiclePedIsIn(ped, false)
        if vehicle ~= 0 and GetPedInVehicleSeat(vehicle, -1) == ped then
            SetEntityCoords(vehicle, target.x, target.y, target.z, false, false, false, false)
            SetEntityHeading(vehicle, target.w)
        else
            SetEntityCoords(ped, target.x, target.y, target.z, false, false, false, false)
            SetEntityHeading(ped, target.w)
        end
    end)
end)

RegisterNUICallback('phone:map:setWaypoint', function(data, cb)
    local eventId = data and data.eventId
    if type(eventId) ~= 'string' or eventId == '' then
        cb({ ok = false })
        return
    end

    local def = SKEvents[eventId]
    if not def then
        cb({ ok = false })
        return
    end

    SetNewWaypoint(def.start.x, def.start.y)
    SKNotify({ type = 'success', title = '赛事已标记' })
    cb({ ok = true })
end)