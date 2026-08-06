local MONEY_PATHS = {
    cash = 'economy.cash',
}

lib.addCommand('tp', {
    help = '传送到指定坐标',
    restricted = 'group.admin',
}, function(source, _, raw)
    local values = {}

    for value in raw:gmatch('[%-]?%d+%.?%d*') do
        values[#values + 1] = tonumber(value)
    end

    local x = values[1]
    local y = values[2]
    local z = values[3]

    if not x or not y or not z then return end
    TriggerClientEvent('streetkings:admin:teleport', source, x, y, z)
end)

lib.addCommand({'tpm', 'warp'}, {
    help = '传送到目的地标记',
    restricted = 'group.admin',
}, function(source)
    TriggerClientEvent('streetkings:admin:teleportMarker', source)
end)

lib.addCommand('logout', {
    help = '保存并返回主菜单',
    restricted = 'group.admin',
}, function(source)
    if SKSaves.hasActiveSave(source) then
        SKSaves.persist(source)
        SKSaves.clearActive(source)
    end
    TriggerClientEvent('streetkings:admin:logout', source)
end)

lib.addCommand('givemoney', {
    help = '给玩家金钱',
    params = {
        { name = 'id',     help = '玩家服务器ID',  type = 'playerId' },
        { name = 'type',   help = '现金 (cash)',    type = 'string'   },
        { name = 'amount', help = '给予的金额',    type = 'number'   },
    },
    restricted = 'group.admin',
}, function(_, args)
    local path = MONEY_PATHS[args.type]
    if not path or not SKSaves.hasActiveSave(args.id) then return end
    SKSaves.write(args.id, path, SKSaves.read(args.id, path) + args.amount)
end)

lib.addCommand('setmoney', {
    help = '设置玩家的金钱',
    params = {
        { name = 'id',     help = '玩家服务器ID',  type = 'playerId' },
        { name = 'type',   help = '现金 (cash)',    type = 'string'   },
        { name = 'amount', help = '设置的金额',     type = 'number'   },
    },
    restricted = 'group.admin',
}, function(_, args)
    local path = MONEY_PATHS[args.type]
    if not path or not SKSaves.hasActiveSave(args.id) then return end
    SKSaves.write(args.id, path, args.amount)
end)

lib.addCommand('v3', {
    help = '复制当前坐标（vector3）到剪贴板',
    restricted = 'group.admin',
}, function(source)
    local coords = GetEntityCoords(GetPlayerPed(source))
    TriggerClientEvent('streetkings:admin:copyCoords', source, coords)
end)

lib.addCommand('v4', {
    help = '复制当前坐标与朝向（vector4）到剪贴板',
    restricted = 'group.admin',
}, function(source)
    local ped    = GetPlayerPed(source)
    local coords = GetEntityCoords(ped)
    local heading = GetEntityHeading(ped)
    TriggerClientEvent('streetkings:admin:copyCoords4', source, coords, heading)
end)

lib.addCommand('time', {
    help = '设置服务器时间',
    params = {
        { name = 'hour', help = '小时（0–23）', type = 'number' },
    },
    restricted = 'group.admin',
}, function(_, args)
    SKEnvironment.SetHour(args.hour)
end)

local VALID_WEATHERS = {
    CLEAR = true, EXTRASUNNY = true, CLOUDS = true, OVERCAST = true,
    RAIN = true, CLEARING = true, THUNDER = true, SMOG = true,
    FOGGY = true, XMAS = true, SNOWLIGHT = true, BLIZZARD = true,
    NEUTRAL = true,
}

lib.addCommand('weather', {
    help = '设置服务器天气',
    params = {
        { name = 'weather', help = '天气类型（例如 CLEAR、RAIN、FOGGY）', type = 'string' },
    },
    restricted = 'group.admin',
}, function(_, args)
    local weather = args.weather:upper()
    if not VALID_WEATHERS[weather] then return end
    SKEnvironment.SetWeather(weather)
end)
