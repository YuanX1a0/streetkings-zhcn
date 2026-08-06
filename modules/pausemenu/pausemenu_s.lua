if SKConfig.DisablePauseMenu then return end

RegisterNetEvent('streetkings:pausemenu:exitGame', function()
    local src = source
    DropPlayer(src, '感谢游玩 Street Kings！')
end)