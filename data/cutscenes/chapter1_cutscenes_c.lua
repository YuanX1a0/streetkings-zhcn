-- Chapter 1 cutscene definitions
--
-- Shapes:
--   - In-vehicle / observational reveals: scripted camera shots + subtitles.
--     Player stays in the car and the camera does the work.
--   - On-foot character meets: a synchronized scene (`syncScene`) anchors the
--     choreography in world-space. Each actor lists a `syncAnim` with a
--     paired dict+clip and the player can be attached via `attachPlayer`.
--     Scripted cameras still drive the framing on top.

local function reg(id, def) SKCutscene.register(id, def) end

-- Mission 2: Hector's intro at the Car Meet (player stays in car)
reg('chapter1/hector_intro_meet', {
    title = '本地传奇',
    subtitle = '是时候让这些街道见识你的本事了。',
    lookAt = vector3(244.27, 1176.28, 225.5),
    shots = {
        { coords = vector3(238.0, 1186.0, 232.0), lookAt = vector3(250.0, 1170.0, 225.0), fov = 50.0, durationMs = 3500 },
        { coords = vector3(252.0, 1168.0, 228.0), lookAt = vector3(244.0, 1178.0, 225.5), fov = 38.0, durationMs = 4000, interpMs = 2500 },
    },
    subtitles = {
        { atMs = 400,  speaker = 'Hector', body = "欢迎来到地下世界。真正的车手，真正的赌注，真正的钞票。", duration = 3200 },
        { atMs = 3800, speaker = 'Hector', body = "随便挑个人挑战吧。别让我丢脸。",               duration = 3500 },
    },
})

-- Mission 1: Overlook reveal (player in car, sweeping pan over LS)
reg('chapter1/vinewood_overlook', {
    title = '摸底街区',
    subtitle = '摸清这座城市。',
    lookAt = vector3(200.0, -200.0, 60.0),
    shots = {
        { coords = vector3(855.0, 1095.0, 318.0), lookAt = vector3(200.0, -200.0, 60.0),  fov = 48.0, durationMs = 3500 },
        { coords = vector3(810.0, 1100.0, 320.0),  lookAt = vector3(-500.0, -600.0, 50.0), fov = 52.0, durationMs = 4000, interpMs = 3000 },
    },
    subtitles = {
        { atMs = 400,  speaker = 'Hector', body = "好好看看。每条街道、每条小巷、每个正在成交的角落。", duration = 3500 },
        { atMs = 4200, speaker = 'Hector', body = "想在这飙车，先得把这儿摸透。跟我走一趟。", duration = 3500 },
    },
})

-- Mission 1: Discovery - Visual Mods Shop
reg('chapter1/discover_visual', {
    title = nil,
    lookAt = vector3(-361.0, -133.0, 38.4),
    shots = {
        { coords = vector3(-355.0, -126.0, 42.0), lookAt = vector3(-363.0, -136.0, 38.0), fov = 40.0, durationMs = 3000 },
        { coords = vector3(-367.0, -138.0, 40.0), lookAt = vector3(-358.0, -130.0, 39.0), fov = 35.0, durationMs = 3500, interpMs = 2000 },
    },
    subtitles = {
        { atMs = 300,  speaker = 'Hector', body = "外观改装。喷漆、轮毂、涂装——这就是你亮相的方式。", duration = 3000 },
        { atMs = 3500, speaker = 'Hector', body = "在这一带，人们先看你的车，再看你的脸。", duration = 2800 },
    },
})

-- Mission 1: Discovery - Performance Shop
reg('chapter1/discover_performance', {
    title = nil,
    lookAt = vector3(717.8, -1088.2, 20.6),
    shots = {
        { coords = vector3(707.6, -1076.0, 24.8), lookAt = vector3(717.8, -1088.2, 20.6), fov = 40.0, durationMs = 3000 },
        { coords = vector3(712.0, -1080.0, 22.5), lookAt = vector3(717.8, -1088.2, 20.6), fov = 35.0, durationMs = 3500, interpMs = 2000 },
    },
    subtitles = {
        { atMs = 300,  speaker = 'Hector', body = "性能改装店。引擎、涡轮、刹车——这些零件没人看得见，但人人都感受得到。", duration = 3200 },
        { atMs = 3700, speaker = 'Hector', body = "你爱怎么吹都行，但引擎从不说谎。", duration = 2800 },
    },
})

-- Mission 1: Discovery - Tuner Dealership
reg('chapter1/discover_dealership', {
    title = nil,
    lookAt = vector3(-53.8, -1110.4, 26.1),
    shots = {
        { coords = vector3(-81.0, -1112.6, 28.2), lookAt = vector3(-53.8, -1110.4, 26.1), fov = 42.0, durationMs = 3000 },
        { coords = vector3(-72.0, -1108.0, 27.0), lookAt = vector3(-53.8, -1110.4, 26.1), fov = 36.0, durationMs = 3500, interpMs = 2000 },
    },
    subtitles = {
        { atMs = 300,  speaker = 'Hector', body = "改装车行。等你有钱了，就来这儿挑下一辆车。", duration = 3200 },
        { atMs = 3600, speaker = 'Hector', body = "选对车，跑对赛，兄弟。这比你想的重要得多。", duration = 2800 },
    },
})

-- Mission 1: Discovery - Clothing Store
reg('chapter1/discover_clothing', {
    title = nil,
    lookAt = vector3(411.3, -808.1, 28.6),
    shots = {
        { coords = vector3(404.4, -818.9, 30.7), lookAt = vector3(411.3, -808.1, 28.6), fov = 40.0, durationMs = 3000 },
        { coords = vector3(408.0, -815.0, 29.8), lookAt = vector3(411.3, -808.1, 28.6), fov = 35.0, durationMs = 3500, interpMs = 2000 },
    },
    subtitles = {
        { atMs = 300,  speaker = 'Hector', body = "Binco。算不上高端时尚，但需要的时候可以换换造型。", duration = 3000 },
        { atMs = 3500, speaker = 'Hector', body = "参观到此结束。你现在熟悉这座城市了——没有借口。去混出个人样吧。", duration = 3500 },
    },
})

-- Mission 3: Rockford challenge intro (player in car, camera shows the start area)
reg('chapter1/rockford_challenge', {
    title = '起步对决',
    subtitle = '击败对手。',
    lookAt = vector3(-1241.0, -456.0, 33.0),
    shots = {
        { coords = vector3(-1252.0, -444.0, 43.0), lookAt = vector3(-1241.0, -456.0, 33.0), fov = 45.0, durationMs = 3000 },
        { coords = vector3(-1232.0, -461.0, 35.0), lookAt = vector3(-1241.0, -454.0, 33.5), fov = 35.0, durationMs = 3500, interpMs = 2500 },
    },
    subtitles = {
        { atMs = 400,  speaker = 'Hector', body = "看见那家伙了吗？他以为这段路是他的地盘。", duration = 3000 },
        { atMs = 3600, speaker = 'Hector', body = "碾压他。让他知道这条街到底是谁的。",    duration = 3000 },
    },
})

-- Mission 8: Gabe meets Vargas
reg('chapter1/gabe_meets_vargas', {
    title = '多疑',
    subtitle = 'Gabe 正在和一名警察会面。',
    lookAt = vector3(2522.3, 2609.9, 38.2),
    shots = {
        { coords = vector3(2524.5, 2611.5, 38.6), lookAt = vector3(2522.3, 2609.9, 38.2), fov = 40.0, durationMs = 3500 },
        { coords = vector3(2520.5, 2610.8, 38.4), lookAt = vector3(2522.3, 2609.9, 38.2), fov = 30.0, durationMs = 4500, interpMs = 2500 },
        { coords = vector3(2523.0, 2608.2, 38.3), lookAt = vector3(2522.3, 2609.9, 38.5), fov = 32.0, durationMs = 4000, interpMs = 2000 },
    },
    subtitles = {
        { atMs = 400,   speaker = '我',    body = "那不是买家。那是警察。",                              duration = 3000 },
        { atMs = 3800,  speaker = 'Gabe',   body = "周五的事都安排好了。Saint 找了个新司机——那小子没有案底。", duration = 3500 },
        { atMs = 7600,  speaker = 'Vargas', body = "很好。我要所有弟兄都到场。一个都不能少。",         duration = 3200 },
        { atMs = 11000, speaker = 'Gabe',   body = "只要别让我的名字出现在案卷里就行。",                         duration = 3000 },
    },
})
