---@class SKMessageTriggerDelayMinutes
---@field min number
---@field max number

---@class SKMessageTrigger
---@field kind string
---@field delayMinutes SKMessageTriggerDelayMinutes
---@field conditions table|nil

---@class SKMessageAction
---@field kind string
---@field lobbyId string|nil
---@field label string|nil

---@class SKMessageDef
---@field sender string
---@field avatar string
---@field once boolean
---@field body string
---@field trigger SKMessageTrigger|nil
---@field action SKMessageAction|nil

---@type table<string, SKMessageDef>
SKMessageDefs = {
    hector_welcome = {
        sender = 'Hector',
        avatar = 'hector',
        once   = true,
        trigger = {
            kind = 'saveSessionBound',
            delayMinutes = { min = 0.25, max = 0.25 },
            conditions = { isNew = true },
        },
        body   = [[欢迎来到 Street Kings。在这里你真正的对手是时间——每天都有新的赛道轮换。刷出你的成绩，攒下现金和经验值。

付出努力，你就能往上爬。偷懒摸鱼，你就永远是个无名小卒。别给我丢脸。]],
    },
    hector_welcome_followup_one = {
        sender = 'Hector',
        avatar = 'hector',
        once   = true,
        trigger = {
            kind = 'saveSessionBound',
            delayMinutes = { min = 2, max = 5 },
            conditions = { isNew = true },
        },
        body   = [[还有一件事——别漫无目的地瞎转悠。

打开手机，看看有什么活动，把你的名字挂上排行榜。现金能让你继续跑，但在这里真正有分量的是声望。]],
    },
    hector_welcome_followup_two = {
        sender = 'Hector',
        avatar = 'hector',
        once   = true,
        trigger = {
            kind = 'saveSessionBound',
            delayMinutes = { min = 7, max = 10 },
            conditions = { isNew = true },
        },
        body   = [[这是大多数新手都会忽略的一点。

选一辆你真正喜欢的车。熟悉它的操控，把车开得干净利落。如果你在关键时刻跑不出那样的成绩，一次花哨的表演毫无意义。]],
    },
}