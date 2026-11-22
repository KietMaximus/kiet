repeat task.wait() until game:IsLoaded()

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local TeleportService = game:GetService("TeleportService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")

local LocalPlayer = Players.LocalPlayer
local PlaceId = game.PlaceId

local CONFIG_FILE = "vicious_hop_config.json"
local VISITED_FILE = "vicious_visited_servers.json"
local STATS_FILE = "vicious_stats.json"

local MIN_SPEED, MAX_SPEED = 20, 150
local MIN_SCAN_DELAY, MAX_SCAN_DELAY = 2, 20
local MIN_HOP_DELAY, MAX_HOP_DELAY = 3, 30

-- Cấu hình mặc định
local Config = {
    AutoHop = false,
    AutoClaimHive = true,
    AutoTween = true,
    AutoKill = true,
    WebhookEnabled = false,
    WebhookUrl = "",
    TweenSpeed = 75,
    ScanDelay = 5,
    HopDelay = 6,
    ToggleKey = "RightControl", -- Phím tắt mặc định: Ctrl phải
    ToggleImageId = "" -- Dán ID ảnh/Decal Roblox của bạn vào đây (hoặc chỉnh trực tiếp trong tab MISC)
}

-- Dữ liệu thống kê (tự lưu qua các lần Hop Server)
local Stats = {
    SessionStingers = 0,
    TotalStingers = 0,
    SessionKills = 0,
    AllTimeKills = 0,
    SessionTime = 0,
    TotalTime = 0
}

local function loadConfig()
    if isfile and readfile and isfile(CONFIG_FILE) then
        local ok, data = pcall(function()
            return HttpService:JSONDecode(readfile(CONFIG_FILE))
        end)
        if ok and type(data) == "table" then
            if type(data.AutoHop) == "boolean" then Config.AutoHop = data.AutoHop end
            if type(data.AutoClaimHive) == "boolean" then Config.AutoClaimHive = data.AutoClaimHive end
            if type(data.AutoTween) == "boolean" then Config.AutoTween = data.AutoTween end
            if type(data.AutoKill) == "boolean" then Config.AutoKill = data.AutoKill end
            if type(data.WebhookEnabled) == "boolean" then Config.WebhookEnabled = data.WebhookEnabled end
            if type(data.WebhookUrl) == "string" then Config.WebhookUrl = data.WebhookUrl end
            if type(data.ToggleKey) == "string" and Enum.KeyCode[data.ToggleKey] then
                Config.ToggleKey = data.ToggleKey
            end
            if type(data.ToggleImageId) == "string" then
                Config.ToggleImageId = data.ToggleImageId
            end
            if type(data.TweenSpeed) == "number" then
                Config.TweenSpeed = math.clamp(data.TweenSpeed, MIN_SPEED, MAX_SPEED)
            end
            if type(data.ScanDelay) == "number" then
                Config.ScanDelay = math.clamp(data.ScanDelay, MIN_SCAN_DELAY, MAX_SCAN_DELAY)
            end
            if type(data.HopDelay) == "number" then
                Config.HopDelay = math.clamp(data.HopDelay, MIN_HOP_DELAY, MAX_HOP_DELAY)
            end
        end
    end
end

local function saveConfig()
    if writefile then
        pcall(function()
            writefile(CONFIG_FILE, HttpService:JSONEncode(Config))
        end)
    end
end

local function loadStats()
    if isfile and readfile and isfile(STATS_FILE) then
        local ok, data = pcall(function()
            return HttpService:JSONDecode(readfile(STATS_FILE))
        end)
        if ok and type(data) == "table" then
            if type(data.SessionStingers) == "number" then Stats.SessionStingers = data.SessionStingers end
            if type(data.TotalStingers) == "number" then Stats.TotalStingers = data.TotalStingers end
            if type(data.SessionKills) == "number" then Stats.SessionKills = data.SessionKills end
            if type(data.AllTimeKills) == "number" then Stats.AllTimeKills = data.AllTimeKills end
            if type(data.SessionTime) == "number" then Stats.SessionTime = data.SessionTime end
            if type(data.TotalTime) == "number" then Stats.TotalTime = data.TotalTime end
        end
    end
end

local function saveStats()
    if writefile then
        pcall(function()
            writefile(STATS_FILE, HttpService:JSONEncode(Stats))
        end)
    end
end

loadConfig()
loadStats()

-- Định dạng thời gian HH:MM:SS
local function formatTime(seconds)
    local totalSec = math.max(0, math.floor(seconds))
    local hrs = math.floor(totalSec / 3600)
    local mins = math.floor((totalSec % 3600) / 60)
    local secs = totalSec % 60
    return string.format("%02d:%02d:%02d", hrs, mins, secs)
end

-- ================= HỆ THỐNG GỬI DISCORD WEBHOOK =================
local function sendDiscordWebhook(title, description, colorHex, isTest)
    if not isTest and not Config.WebhookEnabled then return false end
    local url = string.gsub(Config.WebhookUrl or "", "%s+", "")
    if url == "" or not string.find(url, "discord") then
        return false
    end

    local reqFunc = (syn and syn.request) or (http and http.request) or http_request or request
    if not reqFunc then
        return false
    end

    local hours = Stats.SessionTime / 3600
    local stingersPerHour = hours > 0 and (Stats.SessionStingers / hours) or 0

    local payload = {
        username = "Vicious Bee Tracker",
        embeds = {
            {
                title = title,
                description = description,
                color = colorHex or 3447003,
                fields = {
                    {
                        name = "🗡️ Stingers",
                        value = string.format("Session: **%d**\nTotal: **%d**\nPer Hour: **%.1f/h**", Stats.SessionStingers, Stats.TotalStingers, stingersPerHour),
                        inline = true
                    },
                    {
                        name = "🐝 Vicious Kills",
                        value = string.format("Session: **%d**\nAll Time: **%d**", Stats.SessionKills, Stats.AllTimeKills),
                        inline = true
                    },
                    {
                        name = "⏱️ Thời Gian Farm",
                        value = string.format("Session: `%s`\nTotal: `%s`", formatTime(Stats.SessionTime), formatTime(Stats.TotalTime)),
                        inline = true
                    },
                    {
                        name = "🌐 Thông Tin Server",
                        value = string.format("Player: **%s**\nJobId: `%s`", LocalPlayer.Name, tostring(game.JobId)),
                        inline = false
                    }
                },
                footer = {
                    text = "VICIOUS HOP TKIET MAXIMUS • " .. os.date("%H:%M:%S")
                }
            }
        }
    }

    local ok, res = pcall(function()
        return reqFunc({
            Url = url,
            Method = "POST",
            Headers = {
                ["Content-Type"] = "application/json"
            },
            Body = HttpService:JSONEncode(payload)
        })
    end)

    return ok and res and (res.StatusCode == 200 or res.StatusCode == 204)
end

-- Lấy số lượng Stinger hiện có trong túi đồ của người chơi
local lastKnownStingers = nil

local function fetchCurrentStingerCount()
    local events = ReplicatedStorage:FindFirstChild("Events")
    local retrieveStats = events and events:FindFirstChild("RetrievePlayerStats")
    if retrieveStats and retrieveStats:IsA("RemoteFunction") then
        local ok, data = pcall(function()
            return retrieveStats:InvokeServer()
        end)
        if ok and type(data) == "table" and type(data.Eggs) == "table" then
            local count = tonumber(data.Eggs.Stinger)
            if count then
                return count
            end
        end
    end

    local pGui = LocalPlayer:FindFirstChild("PlayerGui")
    local sGui = pGui and pGui:FindFirstChild("ScreenGui")
    local menus = sGui and sGui:FindFirstChild("Menus")
    local children = menus and menus:FindFirstChild("Children")
    local eggs = children and children:FindFirstChild("Eggs")
    local content = eggs and eggs:FindFirstChild("Content")
    local rows = content and content:FindFirstChild("EggRows")
    local stingerRow = rows and rows:FindFirstChild("Stinger")
    if stingerRow then
        for _, desc in ipairs(stingerRow:GetDescendants()) do
            if desc:IsA("TextLabel") then
                local num = tonumber(string.match(desc.Text, "%d+"))
                if num and string.find(desc.Text, "x") then
                    return num
                end
            end
        end
    end

    return nil
end

local function checkStingerGain()
    local current = fetchCurrentStingerCount()
    if not current then return end

    if lastKnownStingers == nil then
        lastKnownStingers = current
        return
    end

    if current > lastKnownStingers then
        local gained = current - lastKnownStingers
        Stats.SessionStingers = Stats.SessionStingers + gained
        Stats.TotalStingers = Stats.TotalStingers + gained
        saveStats()

        task.spawn(function()
            sendDiscordWebhook(
                string.format("🗡️ Nhặt được +%d Stinger!", gained),
                string.format("Tổng Stinger hiện có trong túi: **%d**", current),
                3066993,
                false
            )
        end)
    end
    lastKnownStingers = current
end

-- Lưu cache các BasePart của nhân vật
local cachedCharParts = {}
local function cacheCharacterParts(char)
    cachedCharParts = {}
    if not char then return end
    for _, part in ipairs(char:GetDescendants()) do
        if part:IsA("BasePart") then
            table.insert(cachedCharParts, part)
        end
    end
end

if LocalPlayer.Character then
    cacheCharacterParts(LocalPlayer.Character)
end
LocalPlayer.CharacterAdded:Connect(function(char)
    task.wait(0.5)
    cacheCharacterParts(char)
end)

local function setCharacterNoClip()
    for _, part in ipairs(cachedCharParts) do
        if part and part.Parent then
            part.CanCollide = false
        end
    end
end

-- Lấy tọa độ chính xác của Object
local function getObjectPosition(obj)
    if not obj then return nil end
    if obj:IsA("BasePart") then
        return obj.Position
    elseif obj:IsA("Model") then
        local root = obj:FindFirstChild("HumanoidRootPart") or obj.PrimaryPart or obj:FindFirstChildWhichIsA("BasePart", true)
        if root then
            return root.Position
        end
        return obj:GetPivot().Position
    end
    local part = obj:FindFirstChildWhichIsA("BasePart", true)
    return part and part.Position or nil
end

-- Nhận diện tên Field gần Vicious nhất
local function getFieldName(pos)
    if not pos then return "Không xác định" end
    local flowerZones = workspace:FindFirstChild("FlowerZones")
    if not flowerZones then return "Đang tải Field..." end

    local closestField = "Ngoài Field"
    local shortestDist = math.huge

    for _, zone in ipairs(flowerZones:GetChildren()) do
        local zonePos = getObjectPosition(zone)
        if zonePos then
            local flatDist = (Vector2.new(pos.X, pos.Z) - Vector2.new(zonePos.X, zonePos.Z)).Magnitude
            if flatDist < shortestDist then
                shortestDist = flatDist
                closestField = zone.Name
            end
        end
    end

    return shortestDist <= 120 and closestField or (closestField .. " (Gần)")
end

-- Quét Vicious Bee (trả về: tìm thấy, loại ["Monster"|"Thorn"], tọa độ Vector3)
local function findVicious()
    local monsters = workspace:FindFirstChild("Monsters")
    if monsters then
        for _, mob in ipairs(monsters:GetChildren()) do
            if string.find(mob.Name, "Vicious Bee") then
                local pos = getObjectPosition(mob)
                if pos then
                    return true, "Monster", pos
                end
            end
        end
    end

    local particles = workspace:FindFirstChild("Particles")
    if particles then
        for _, obj in ipairs(particles:GetChildren()) do
            if obj.Name == "Vicious" or obj.Name == "WaitingThorn" then
                local pos = getObjectPosition(obj)
                if pos then
                    return true, "Thorn", pos
                end
            end
        end
    end

    return false, nil, nil
end

-- ================= HỆ THỐNG TWEEN DI CHUYỂN =================
local activeTween = nil
local noclipConn = nil
local isTweening = false
local autoTweenedPos = nil

local function stopTween()
    isTweening = false
    if activeTween then
        activeTween:Cancel()
        activeTween = nil
    end
    if noclipConn then
        noclipConn:Disconnect()
        noclipConn = nil
    end
    local char = LocalPlayer.Character
    local hum = char and char:FindFirstChildOfClass("Humanoid")
    local root = char and char:FindFirstChild("HumanoidRootPart")
    if hum then
        hum.PlatformStand = false
    end
    if root then
        root.AssemblyLinearVelocity = Vector3.zero
        root.AssemblyAngularVelocity = Vector3.zero
    end
end

local function tweenToPosition(targetPos, onComplete)
    stopTween()
    local char = LocalPlayer.Character
    local root = char and char:FindFirstChild("HumanoidRootPart")
    local hum = char and char:FindFirstChildOfClass("Humanoid")
    if not root or typeof(targetPos) ~= "Vector3" then return end

    if #cachedCharParts == 0 then
        cacheCharacterParts(char)
    end

    isTweening = true
    local destination = targetPos + Vector3.new(0, 3, 0)
    local distance = (destination - root.Position).Magnitude
    local duration = math.max(distance / Config.TweenSpeed, 0.15)

    if hum then
        hum.PlatformStand = true
    end

    noclipConn = RunService.Stepped:Connect(function()
        if root and root.Parent then
            root.AssemblyLinearVelocity = Vector3.zero
            root.AssemblyAngularVelocity = Vector3.zero
            setCharacterNoClip()
        end
    end)

    local info = TweenInfo.new(duration, Enum.EasingStyle.Linear)
    activeTween = TweenService:Create(root, info, { CFrame = CFrame.new(destination) })

    activeTween.Completed:Connect(function()
        stopTween()
        if onComplete then onComplete() end
    end)

    activeTween:Play()
end

-- ================= HỆ THỐNG BAY RA CLAIM HIVE TRƯỚC =================
local isClaimingHive = false
local isReadyToAttack = false

local function getPlayerHive()
    local honeycombs = workspace:FindFirstChild("Honeycombs")
    if not honeycombs then return nil end
    for _, hive in ipairs(honeycombs:GetChildren()) do
        local owner = hive:FindFirstChild("Owner")
        if owner and owner.Value == LocalPlayer then
            return hive
        end
    end
    return nil
end

local function getHivePosition(hive)
    if not hive then return nil end
    local spawnPos = hive:FindFirstChild("SpawnPos")
    if spawnPos and spawnPos:IsA("CFrameValue") then
        return spawnPos.Value.Position
    end
    local base = hive:FindFirstChild("Base") or hive:FindFirstChild("Platform") or hive:FindFirstChild("Pad")
    if base and base:IsA("BasePart") then
        return base.Position
    end
    return getObjectPosition(hive)
end

local function findNearestUnclaimedHive()
    local honeycombs = workspace:FindFirstChild("Honeycombs")
    if not honeycombs then return nil, nil end

    local char = LocalPlayer.Character
    local root = char and char:FindFirstChild("HumanoidRootPart")
    local myPos = root and root.Position

    local bestHive, bestId = nil, nil
    local shortestDist = math.huge

    for _, hive in ipairs(honeycombs:GetChildren()) do
        local owner = hive:FindFirstChild("Owner")
        if owner and owner.Value == nil then
            local hiveIdObj = hive:FindFirstChild("HiveID")
            local hiveId = (hiveIdObj and hiveIdObj.Value) or tonumber(string.match(hive.Name, "%d+"))
            local hPos = getHivePosition(hive)
            local dist = (myPos and hPos) and (hPos - myPos).Magnitude or 0
            if dist < shortestDist then
                shortestDist = dist
                bestHive = hive
                bestId = hiveId
            end
        end
    end
    return bestHive, bestId
end

local function fireClaimHiveAction(hive, hiveId)
    local events = ReplicatedStorage:FindFirstChild("Events")
    local claimEvent = events and events:FindFirstChild("ClaimHive")
    if claimEvent and hiveId then
        pcall(function()
            claimEvent:FireServer(hiveId)
        end)
    end
    if fireproximityprompt and hive then
        for _, desc in ipairs(hive:GetDescendants()) do
            if desc:IsA("ProximityPrompt") then
                pcall(function()
                    fireproximityprompt(desc)
                end)
            end
        end
    end
end

local function flyAndClaimHive(forceManual)
    if (not Config.AutoClaimHive and not forceManual) or getPlayerHive() then
        return true
    end
    if isClaimingHive then
        while isClaimingHive do task.wait(0.1) end
        return getPlayerHive() ~= nil
    end

    local hive, hiveId = findNearestUnclaimedHive()
    if not hive then return false end

    local hivePos = getHivePosition(hive)
    if not hivePos then return false end

    isClaimingHive = true
    isReadyToAttack = false
    stopTween()

    local arrived = false
    tweenToPosition(hivePos, function()
        arrived = true
    end)

    local timeout = tick() + 12
    while not arrived and tick() < timeout and (Config.AutoClaimHive or forceManual) do
        if getPlayerHive() then
            stopTween()
            break
        end
        local owner = hive:FindFirstChild("Owner")
        if owner and owner.Value ~= nil then
            stopTween()
            isClaimingHive = false
            return flyAndClaimHive(forceManual)
        end
        task.wait(0.1)
    end

    if (Config.AutoClaimHive or forceManual) and not getPlayerHive() then
        for _ = 1, 4 do
            if getPlayerHive() then break end
            fireClaimHiveAction(hive, hiveId)
            task.wait(0.35)
        end
    end

    if getPlayerHive() then
        task.wait(1.5)
    end

    isClaimingHive = false
    return getPlayerHive() ~= nil
end

-- ================= HỆ THỐNG AUTO KILL + NÉ VICIOUS BEE + NÉ GAI + NHẶT TOKEN =================
local lastFightPos = nil
local lastFightTime = 0
local wasCombatActive = false
local wasFightingMonster = false
local reportedCurrentVicious = false

local VICIOUS_SAFE_RADIUS = 13
local SPIKE_SAFE_RADIUS = 15

local function getDangerZones(viciousPos, isMonster)
    local dangers = {}
    local particles = workspace:FindFirstChild("Particles")
    if particles then
        for _, obj in ipairs(particles:GetChildren()) do
            if obj.Name == "WarningDisk" or string.find(obj.Name, "Spike") then
                local pos = getObjectPosition(obj)
                if pos then
                    table.insert(dangers, { pos = pos, radius = SPIKE_SAFE_RADIUS, kind = "Spike" })
                end
            end
        end
    end

    if isMonster and viciousPos then
        table.insert(dangers, { pos = viciousPos, radius = VICIOUS_SAFE_RADIUS, kind = "Vicious" })
    end

    return dangers
end

local function isPositionSafe(pos, dangers, extraMargin)
    local margin = extraMargin or 0
    for _, d in ipairs(dangers) do
        local flatDist = (Vector2.new(pos.X, pos.Z) - Vector2.new(d.pos.X, d.pos.Z)).Magnitude
        if flatDist < (d.radius + margin) then
            if d.kind == "Vicious" and (pos.Y - d.pos.Y) >= 12 then
                -- an toàn trên không
            else
                return false
            end
        end
    end
    return true
end

local function findSafeDodgePosition(centerPos, currentPos, dangers, hoverY)
    local bestPos = nil
    local shortestMove = math.huge

    for radius = 16, 40, 6 do
        for angleDeg = 0, 330, 30 do
            local rad = math.rad(angleDeg)
            local candidate = Vector3.new(
                centerPos.X + math.cos(rad) * radius,
                hoverY,
                centerPos.Z + math.sin(rad) * radius
            )
            if isPositionSafe(candidate, dangers, 1) then
                local moveDist = (Vector2.new(candidate.X, candidate.Z) - Vector2.new(currentPos.X, currentPos.Z)).Magnitude
                if moveDist < shortestMove then
                    shortestMove = moveDist
                    bestPos = candidate
                end
            end
        end
        if bestPos then break end
    end

    return bestPos or (centerPos + Vector3.new(0, 22, 0))
end

local function findBestSafeToken(centerPos, currentPos, dangers)
    local collectibles = workspace:FindFirstChild("Collectibles")
    if not collectibles then return nil end

    local bestTokenPos = nil
    local shortestDist = math.huge

    for _, item in ipairs(collectibles:GetChildren()) do
        if item:IsA("BasePart") and item.Transparency < 0.6 then
            local tPos = item.Position
            local distFromFight = (Vector2.new(tPos.X, tPos.Z) - Vector2.new(centerPos.X, centerPos.Z)).Magnitude
            if distFromFight <= 85 and isPositionSafe(tPos, dangers, 0) then
                local distFromPlayer = (tPos - currentPos).Magnitude
                if distFromPlayer < shortestDist then
                    shortestDist = distFromPlayer
                    bestTokenPos = tPos
                end
            end
        end
    end

    return bestTokenPos
end

local function getSafeWaypointToTarget(currentPos, targetPos, vPos, isMonster)
    if not isMonster or not vPos then
        return targetPos
    end

    local cur2D = Vector2.new(currentPos.X, currentPos.Z)
    local tgt2D = Vector2.new(targetPos.X, targetPos.Z)
    local vic2D = Vector2.new(vPos.X, vPos.Z)

    local seg = tgt2D - cur2D
    local segLen = seg.Magnitude
    if segLen < 1 then
        return targetPos
    end

    local proj = math.clamp((vic2D - cur2D):Dot(seg.Unit), 0, segLen)
    local closestPt = cur2D + seg.Unit * proj
    local distToVicious = (vic2D - closestPt).Magnitude

    local avoidRadius = VICIOUS_SAFE_RADIUS + 2
    if distToVicious < avoidRadius then
        local perp = Vector2.new(-seg.Unit.Y, seg.Unit.X)
        local left2D = vic2D + perp * (avoidRadius + 3)
        local right2D = vic2D - perp * (avoidRadius + 3)
        local chosen2D = (left2D - cur2D).Magnitude < (right2D - cur2D).Magnitude and left2D or right2D

        local safeY = math.max(targetPos.Y, vPos.Y + 12)
        return Vector3.new(chosen2D.X, safeY, chosen2D.Y)
    end

    return targetPos
end

RunService.Heartbeat:Connect(function(dt)
    if isClaimingHive or not isReadyToAttack then
        if wasCombatActive then
            wasCombatActive = false
            local hum = LocalPlayer.Character and LocalPlayer.Character:FindFirstChildOfClass("Humanoid")
            if hum then hum.PlatformStand = false end
        end
        return
    end

    local char = LocalPlayer.Character
    local root = char and char:FindFirstChild("HumanoidRootPart")
    local hum = char and char:FindFirstChildOfClass("Humanoid")

    if not Config.AutoKill or not root or not hum or hum.Health <= 0 then
        if wasCombatActive then
            wasCombatActive = false
            if hum then hum.PlatformStand = false end
        end
        return
    end

    local found, vType, vPos = findVicious()
    local isMonster = found and (vType == "Monster")
    if found and vPos then
        lastFightPos = vPos
        lastFightTime = tick()
        if isMonster then
            wasFightingMonster = true
        end
    end

    local isLootingDrop = (not found) and lastFightPos and (tick() - lastFightTime <= 6)

    if not found and not isLootingDrop then
        if wasCombatActive then
            wasCombatActive = false
            hum.PlatformStand = false
        end
        return
    end

    if isTweening then
        stopTween()
    end

    if #cachedCharParts == 0 then
        cacheCharacterParts(char)
    end

    wasCombatActive = true
    hum.PlatformStand = true
    root.AssemblyLinearVelocity = Vector3.zero
    root.AssemblyAngularVelocity = Vector3.zero
    setCharacterNoClip()

    local dangers = getDangerZones(vPos, isMonster)
    local fightCenter = vPos or lastFightPos
    local targetMovePos = nil

    if not isPositionSafe(root.Position, dangers, 0) then
        local safeHeight = found and (fightCenter.Y + 15) or (fightCenter.Y + 4)
        targetMovePos = findSafeDodgePosition(fightCenter, root.Position, dangers, safeHeight)
    else
        local tokenPos = findBestSafeToken(fightCenter, root.Position, dangers)
        if tokenPos then
            local rawTokenTarget = Vector3.new(tokenPos.X, tokenPos.Y + 2, tokenPos.Z)
            targetMovePos = getSafeWaypointToTarget(root.Position, rawTokenTarget, vPos, isMonster)
        elseif found and vType == "Thorn" then
            targetMovePos = vPos + Vector3.new(0, 2, 0)
        elseif found and isMonster then
            local hoverPos = vPos + Vector3.new(0, 16, 0)
            if isPositionSafe(hoverPos, dangers, 0) then
                targetMovePos = hoverPos
            else
                targetMovePos = findSafeDodgePosition(vPos, root.Position, dangers, vPos.Y + 16)
            end
        else
            targetMovePos = fightCenter + Vector3.new(0, 4, 0)
        end
    end

    if targetMovePos then
        local offset = targetMovePos - root.Position
        local dist = offset.Magnitude
        if dist > 0.3 then
            local inDanger = not isPositionSafe(root.Position, dangers, 0)
            local moveSpeed = inDanger and math.max(Config.TweenSpeed * 1.4, 100) or Config.TweenSpeed
            local step = math.min(dist, moveSpeed * dt)
            root.CFrame = CFrame.new(root.Position + offset.Unit * step)
        end
    end
end)

-- Lưu & đọc danh sách server đã đi qua
local function getVisitedServers()
    if isfile and readfile and isfile(VISITED_FILE) then
        local ok, data = pcall(function()
            return HttpService:JSONDecode(readfile(VISITED_FILE))
        end)
        if ok and type(data) == "table" and (os.time() - (data.timestamp or 0) < 1800) then
            return data.servers or {}
        end
    end
    return {}
end

local function saveVisitedServer(jobId)
    if writefile then
        local servers = getVisitedServers()
        servers[jobId] = true
        pcall(function()
            writefile(VISITED_FILE, HttpService:JSONEncode({
                timestamp = os.time(),
                servers = servers
            }))
        end)
    end
end

-- ================= TẠO GIAO DIỆN PHONG CÁCH BEEHUB (NÂU MẬT ONG & VÀNG) =================
local guiParent = (gethui and gethui()) or game:GetService("CoreGui")
local oldGui = guiParent:FindFirstChild("ViciousHopMenu")
if oldGui then oldGui:Destroy() end

local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "ViciousHopMenu"
ScreenGui.ResetOnSpawn = false
local okParent = pcall(function() ScreenGui.Parent = guiParent end)
if not okParent then
    ScreenGui.Parent = LocalPlayer:WaitForChild("PlayerGui")
end

-- Bảng màu BEEHUB Honey & Gold
local C_BG_DARK      = Color3.fromRGB(34, 24, 14)
local C_BG_PANEL     = Color3.fromRGB(46, 33, 20)
local C_BG_CARD      = Color3.fromRGB(58, 42, 25)
local C_GOLD_BRIGHT  = Color3.fromRGB(255, 210, 68)
local C_GOLD_BORDER  = Color3.fromRGB(168, 128, 62)
local C_GOLD_ACTIVE  = Color3.fromRGB(122, 84, 34)
local C_TEXT_WHITE   = Color3.fromRGB(255, 248, 232)
local C_TEXT_MUTED   = Color3.fromRGB(215, 192, 152)
local C_ON_GREEN     = Color3.fromRGB(92, 204, 88)
local C_OFF_AMBER    = Color3.fromRGB(185, 134, 52)
local C_BTN_GREEN    = Color3.fromRGB(72, 185, 76)
local C_BTN_ORANGE   = Color3.fromRGB(218, 152, 48)
local C_BTN_RED      = Color3.fromRGB(218, 72, 64)

local FULL_WIDTH  = 580
local FULL_HEIGHT = 365

local MainFrame = Instance.new("Frame")
MainFrame.Name = "MainFrame"
MainFrame.Size = UDim2.new(0, FULL_WIDTH, 0, FULL_HEIGHT)
MainFrame.Position = UDim2.new(0.5, -FULL_WIDTH / 2, 0.5, -FULL_HEIGHT / 2)
MainFrame.BackgroundColor3 = C_BG_DARK
MainFrame.BorderSizePixel = 0
MainFrame.Active = true
MainFrame.ClipsDescendants = true
MainFrame.Parent = ScreenGui

Instance.new("UICorner", MainFrame).CornerRadius = UDim.new(0, 14)

local MainGrad = Instance.new("UIGradient")
MainGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Color3.fromRGB(52, 37, 21)),
    ColorSequenceKeypoint.new(0.5, Color3.fromRGB(36, 25, 14)),
    ColorSequenceKeypoint.new(1, Color3.fromRGB(28, 19, 11))
})
MainGrad.Rotation = 90
MainGrad.Parent = MainFrame

local MainStroke = Instance.new("UIStroke")
MainStroke.Color = C_GOLD_BORDER
MainStroke.Thickness = 2
MainStroke.Parent = MainFrame

-- ================= Ô TRÒN AVATAR + CHỮ "Kiet Maximus" BÊN NGOÀI HUB =================
local FloatingWidget = Instance.new("Frame")
FloatingWidget.Name = "FloatingToggleWidget"
FloatingWidget.Size = UDim2.new(0, 96, 0, 76)
FloatingWidget.Position = UDim2.new(0, 16, 0.5, -38)
FloatingWidget.BackgroundTransparency = 1
FloatingWidget.ZIndex = 20
FloatingWidget.Parent = ScreenGui

local FloatingCircle = Instance.new("Frame")
FloatingCircle.Name = "FloatingToggleCircle"
FloatingCircle.Size = UDim2.new(0, 54, 0, 54)
FloatingCircle.Position = UDim2.new(0.5, -27, 0, 0)
FloatingCircle.BackgroundColor3 = Color3.fromRGB(58, 72, 88)
FloatingCircle.ClipsDescendants = true
FloatingCircle.ZIndex = 21
FloatingCircle.Parent = FloatingWidget
Instance.new("UICorner", FloatingCircle).CornerRadius = UDim.new(1, 0)

local CircleStroke = Instance.new("UIStroke")
CircleStroke.Color = C_GOLD_BRIGHT
CircleStroke.Thickness = 2.2
CircleStroke.Parent = FloatingCircle

-- Bầu trời hoàng hôn + ánh cam chân trời mô phỏng theo ảnh mẫu
local SunsetGradient = Instance.new("UIGradient")
SunsetGradient.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Color3.fromRGB(62, 78, 96)),
    ColorSequenceKeypoint.new(0.55, Color3.fromRGB(135, 118, 104)),
    ColorSequenceKeypoint.new(0.82, Color3.fromRGB(228, 136, 62)),
    ColorSequenceKeypoint.new(1, Color3.fromRGB(22, 22, 26))
})
SunsetGradient.Rotation = 90
SunsetGradient.Parent = FloatingCircle

-- Bóng người (Silhouette) hiển thị mặc định khi chưa nạp ảnh ngoài
local FallbackGroup = Instance.new("Frame")
FallbackGroup.Size = UDim2.new(1, 0, 1, 0)
FallbackGroup.BackgroundTransparency = 1
FallbackGroup.ZIndex = 22
FallbackGroup.Parent = FloatingCircle

local SilHead = Instance.new("Frame")
SilHead.Size = UDim2.new(0, 16, 0, 17)
SilHead.Position = UDim2.new(0.5, -7, 0, 12)
SilHead.BackgroundColor3 = Color3.fromRGB(16, 16, 19)
SilHead.BorderSizePixel = 0
SilHead.ZIndex = 22
SilHead.Parent = FallbackGroup
Instance.new("UICorner", SilHead).CornerRadius = UDim.new(1, 0)

local SilBody = Instance.new("Frame")
SilBody.Size = UDim2.new(0, 26, 0, 28)
SilBody.Position = UDim2.new(0.5, -14, 0, 28)
SilBody.BackgroundColor3 = Color3.fromRGB(16, 16, 19)
SilBody.BorderSizePixel = 0
SilBody.ZIndex = 22
SilBody.Parent = FallbackGroup
Instance.new("UICorner", SilBody).CornerRadius = UDim.new(0, 10)

-- Ảnh Avatar chính thức (tự động đọc file cục bộ hoặc ID ảnh Roblox)
local CircleImage = Instance.new("ImageLabel")
CircleImage.Name = "CircleAvatar"
CircleImage.Size = UDim2.new(1, 0, 1, 0)
CircleImage.BackgroundTransparency = 1
CircleImage.ScaleType = Enum.ScaleType.Crop
CircleImage.ZIndex = 23
CircleImage.Parent = FloatingCircle
Instance.new("UICorner", CircleImage).CornerRadius = UDim.new(1, 0)

-- Dòng chữ "Kiet Maximus" ngay dưới Avatar
local AvatarNameLabel = Instance.new("TextLabel")
AvatarNameLabel.Name = "AvatarNameLabel"
AvatarNameLabel.Size = UDim2.new(1, 0, 0, 18)
AvatarNameLabel.Position = UDim2.new(0, 0, 0, 57)
AvatarNameLabel.BackgroundTransparency = 1
AvatarNameLabel.Text = "Kiet Maximus"
AvatarNameLabel.TextColor3 = C_GOLD_BRIGHT
AvatarNameLabel.Font = Enum.Font.GothamBlack
AvatarNameLabel.TextSize = 12
AvatarNameLabel.ZIndex = 22
AvatarNameLabel.Parent = FloatingWidget

local NameStroke = Instance.new("UIStroke")
NameStroke.Color = Color3.fromRGB(24, 16, 8)
NameStroke.Thickness = 1.6
NameStroke.Parent = AvatarNameLabel

local function formatAssetUrl(rawInput)
    local clean = string.gsub(rawInput or "", "%s+", "")
    if clean == "" or clean == "0" or clean == "rbxassetid://0" then
        return ""
    end
    local numericId = string.match(clean, "%d+")
    if numericId then
        return "rbxthumb://type=Asset&id=" .. numericId .. "&w=150&h=150"
    end
    return clean
end

local function applyCircleImage()
    local customLoaded = false
    if isfile and getcustomasset then
        for _, fileName in ipairs({ "kiet_maximus.png", "kiet_maximus.jpg", "vicious_icon.png" }) do
            if isfile(fileName) then
                local ok, asset = pcall(function()
                    return getcustomasset(fileName)
                end)
                if ok and asset then
                    CircleImage.Image = asset
                    customLoaded = true
                    break
                end
            end
        end
    end

    if not customLoaded then
        local url = formatAssetUrl(Config.ToggleImageId)
        if url ~= "" then
            CircleImage.Image = url
            customLoaded = true
        else
            CircleImage.Image = ""
        end
    end

    FallbackGroup.Visible = not customLoaded
end
applyCircleImage()

local function toggleMenuVisibility()
    MainFrame.Visible = not MainFrame.Visible
    CircleStroke.Color = MainFrame.Visible and C_GOLD_BRIGHT or Color3.fromRGB(180, 150, 95)
    AvatarNameLabel.TextColor3 = MainFrame.Visible and C_GOLD_BRIGHT or C_TEXT_MUTED
end

-- Vùng cảm ứng phủ lên cả Avatar + chữ "Kiet Maximus" để kéo thả và bấm bật/tắt
local ToggleHitbox = Instance.new("TextButton")
ToggleHitbox.Name = "ToggleHitbox"
ToggleHitbox.Size = UDim2.new(1, 0, 1, 0)
ToggleHitbox.BackgroundTransparency = 1
ToggleHitbox.Text = ""
ToggleHitbox.ZIndex = 25
ToggleHitbox.Parent = FloatingWidget

local draggingCircle, circleMoved, circleDragStart, circleStartPos = false, false, nil, nil
ToggleHitbox.InputBegan:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        draggingCircle = true
        circleMoved = false
        circleDragStart = input.Position
        circleStartPos = FloatingWidget.Position
    end
end)
UserInputService.InputChanged:Connect(function(input)
    if draggingCircle and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
        local delta = input.Position - circleDragStart
        if delta.Magnitude > 5 then
            circleMoved = true
        end
        FloatingWidget.Position = UDim2.new(
            circleStartPos.X.Scale,
            circleStartPos.X.Offset + delta.X,
            circleStartPos.Y.Scale,
            circleStartPos.Y.Offset + delta.Y
        )
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if draggingCircle and (input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch) then
        draggingCircle = false
        if not circleMoved then
            toggleMenuVisibility()
        end
    end
end)

-- ================= THANH TIÊU ĐỀ TRÊN CÙNG =================
local TopBar = Instance.new("Frame")
TopBar.Name = "TopBar"
TopBar.Size = UDim2.new(1, 0, 0, 50)
TopBar.BackgroundColor3 = Color3.fromRGB(48, 34, 19)
TopBar.BorderSizePixel = 0
TopBar.Parent = MainFrame
Instance.new("UICorner", TopBar).CornerRadius = UDim.new(0, 14)

local HeaderDivider = Instance.new("Frame")
HeaderDivider.Size = UDim2.new(1, -24, 0, 1)
HeaderDivider.Position = UDim2.new(0, 12, 1, -1)
HeaderDivider.BackgroundColor3 = C_GOLD_BORDER
HeaderDivider.BackgroundTransparency = 0.5
HeaderDivider.BorderSizePixel = 0
HeaderDivider.Parent = TopBar

local LogoTitle = Instance.new("TextLabel")
LogoTitle.Size = UDim2.new(0, 195, 1, 0)
LogoTitle.Position = UDim2.new(0, 16, 0, 0)
LogoTitle.BackgroundTransparency = 1
LogoTitle.Text = "VICIOUSHUB 🐝"
LogoTitle.TextColor3 = C_GOLD_BRIGHT
LogoTitle.Font = Enum.Font.FredokaOne
LogoTitle.TextSize = 24
LogoTitle.TextXAlignment = Enum.TextXAlignment.Left
LogoTitle.Parent = TopBar

local LogoStroke = Instance.new("UIStroke")
LogoStroke.Color = Color3.fromRGB(70, 42, 12)
LogoStroke.Thickness = 1.5
LogoStroke.Parent = LogoTitle

local VersionBadge = Instance.new("TextLabel")
VersionBadge.Size = UDim2.new(0, 175, 0, 24)
VersionBadge.Position = UDim2.new(0, 212, 0.5, -12)
VersionBadge.BackgroundTransparency = 1
VersionBadge.Text = "[TKiet Maximus v1.0]"
VersionBadge.TextColor3 = C_TEXT_MUTED
VersionBadge.Font = Enum.Font.GothamBold
VersionBadge.TextSize = 13
VersionBadge.TextXAlignment = Enum.TextXAlignment.Left
VersionBadge.Parent = TopBar

-- Nút thu nhỏ "-" màu vàng
local MinBtn = Instance.new("TextButton")
MinBtn.Name = "MinBtn"
MinBtn.Size = UDim2.new(0, 32, 0, 32)
MinBtn.Position = UDim2.new(1, -82, 0.5, -16)
MinBtn.BackgroundColor3 = Color3.fromRGB(232, 185, 62)
MinBtn.Text = "—"
MinBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
MinBtn.Font = Enum.Font.GothamBold
MinBtn.TextSize = 15
MinBtn.Parent = TopBar
Instance.new("UICorner", MinBtn).CornerRadius = UDim.new(0, 8)
local MinStroke = Instance.new("UIStroke")
MinStroke.Color = Color3.fromRGB(130, 92, 22)
MinStroke.Thickness = 1.5
MinStroke.Parent = MinBtn

-- Nút tắt hẳn "X" màu đỏ
local CloseBtn = Instance.new("TextButton")
CloseBtn.Name = "CloseBtn"
CloseBtn.Size = UDim2.new(0, 32, 0, 32)
CloseBtn.Position = UDim2.new(1, -44, 0.5, -16)
CloseBtn.BackgroundColor3 = C_BTN_RED
CloseBtn.Text = "✕"
CloseBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
CloseBtn.Font = Enum.Font.GothamBold
CloseBtn.TextSize = 15
CloseBtn.Parent = TopBar
Instance.new("UICorner", CloseBtn).CornerRadius = UDim.new(0, 8)
local CloseStroke = Instance.new("UIStroke")
CloseStroke.Color = Color3.fromRGB(120, 32, 28)
CloseStroke.Thickness = 1.5
CloseStroke.Parent = CloseBtn

-- Kéo thả cửa sổ Menu
local draggingWindow, dragStart, startPos
TopBar.InputBegan:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        draggingWindow = true
        dragStart = input.Position
        startPos = MainFrame.Position
    end
end)
UserInputService.InputChanged:Connect(function(input)
    if draggingWindow and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
        local delta = input.Position - dragStart
        MainFrame.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        draggingWindow = false
    end
end)

-- Vùng thân dưới Header
local BodyContainer = Instance.new("Frame")
BodyContainer.Name = "BodyContainer"
BodyContainer.Size = UDim2.new(1, 0, 1, -50)
BodyContainer.Position = UDim2.new(0, 0, 0, 50)
BodyContainer.BackgroundTransparency = 1
BodyContainer.Parent = MainFrame

local minimized = false
MinBtn.MouseButton1Click:Connect(function()
    minimized = not minimized
    BodyContainer.Visible = not minimized
    MainFrame.Size = minimized and UDim2.new(0, FULL_WIDTH, 0, 50) or UDim2.new(0, FULL_WIDTH, 0, FULL_HEIGHT)
    MinBtn.Text = minimized and "+" or "—"
end)

CloseBtn.MouseButton1Click:Connect(function()
    Config.AutoHop = false
    Config.AutoKill = false
    saveStats()
    stopTween()
    ScreenGui:Destroy()
end)

-- ================= THANH SIDEBAR BÊN TRÁI =================
local Sidebar = Instance.new("Frame")
Sidebar.Name = "Sidebar"
Sidebar.Size = UDim2.new(0, 88, 1, 0)
Sidebar.Position = UDim2.new(0, 0, 0, 0)
Sidebar.BackgroundColor3 = Color3.fromRGB(40, 28, 16)
Sidebar.BorderSizePixel = 0
Sidebar.Parent = BodyContainer

local SideDivider = Instance.new("Frame")
SideDivider.Size = UDim2.new(0, 1, 1, -12)
SideDivider.Position = UDim2.new(1, -1, 0, 6)
SideDivider.BackgroundColor3 = C_GOLD_BORDER
SideDivider.BackgroundTransparency = 0.45
SideDivider.BorderSizePixel = 0
SideDivider.Parent = Sidebar

local PageArea = Instance.new("Frame")
PageArea.Name = "PageArea"
PageArea.Size = UDim2.new(1, -104, 1, -16)
PageArea.Position = UDim2.new(0, 96, 0, 8)
PageArea.BackgroundTransparency = 1
PageArea.Parent = BodyContainer

-- Các Tab điều hướng
local tabs = {}

local function selectTab(name)
    for tabName, info in pairs(tabs) do
        local isSelected = (tabName == name)
        info.page.Visible = isSelected
        info.btn.BackgroundColor3 = isSelected and C_GOLD_ACTIVE or Color3.fromRGB(40, 28, 16)
        info.btn.BackgroundTransparency = isSelected and 0 or 1
        info.stroke.Enabled = isSelected
        info.iconLbl.TextColor3 = isSelected and C_GOLD_BRIGHT or C_TEXT_MUTED
        info.nameLbl.TextColor3 = isSelected and C_TEXT_WHITE or C_TEXT_MUTED
    end
end

local function createSidebarTab(orderIndex, tabKey, iconText, labelText)
    local btn = Instance.new("TextButton")
    btn.Size = UDim2.new(1, -14, 0, 62)
    btn.Position = UDim2.new(0, 7, 0, 10 + (orderIndex - 1) * 70)
    btn.BackgroundColor3 = C_GOLD_ACTIVE
    btn.BackgroundTransparency = 1
    btn.Text = ""
    btn.AutoButtonColor = false
    btn.Parent = Sidebar
    Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 10)

    local stroke = Instance.new("UIStroke")
    stroke.Color = C_GOLD_BRIGHT
    stroke.Thickness = 1.5
    stroke.Enabled = false
    stroke.Parent = btn

    local iconLbl = Instance.new("TextLabel")
    iconLbl.Size = UDim2.new(1, 0, 0, 32)
    iconLbl.Position = UDim2.new(0, 0, 0, 6)
    iconLbl.BackgroundTransparency = 1
    iconLbl.Text = iconText
    iconLbl.TextColor3 = C_TEXT_MUTED
    iconLbl.Font = Enum.Font.GothamBold
    iconLbl.TextSize = 22
    iconLbl.Parent = btn

    local nameLbl = Instance.new("TextLabel")
    nameLbl.Size = UDim2.new(1, 0, 0, 18)
    nameLbl.Position = UDim2.new(0, 0, 0, 39)
    nameLbl.BackgroundTransparency = 1
    nameLbl.Text = labelText
    nameLbl.TextColor3 = C_TEXT_MUTED
    nameLbl.Font = Enum.Font.GothamBold
    nameLbl.TextSize = 10
    nameLbl.Parent = btn

    local page = Instance.new("Frame")
    page.Name = tabKey .. "_Page"
    page.Size = UDim2.new(1, 0, 1, 0)
    page.BackgroundTransparency = 1
    page.Visible = false
    page.Parent = PageArea

    tabs[tabKey] = {
        btn = btn,
        stroke = stroke,
        iconLbl = iconLbl,
        nameLbl = nameLbl,
        page = page
    }

    btn.MouseButton1Click:Connect(function()
        selectTab(tabKey)
    end)

    return page
end

local MainPage    = createSidebarTab(1, "MAIN", "🏠", "MAIN")
local StatsPage   = createSidebarTab(2, "STATS", "📊", "STATS")
local WebhookPage = createSidebarTab(3, "WEBHOOK", "🔔", "WEBHOOK")
local MiscPage    = createSidebarTab(4, "MISC", "⚙️", "MISC")

-- ================= HÀM DỰNG THÀNH PHẦN UI CHUẨN BEEHUB =================
local function createHoneyCard(parent, titleText, posUDim2, sizeUDim2)
    local card = Instance.new("Frame")
    card.Size = sizeUDim2
    card.Position = posUDim2
    card.BackgroundColor3 = C_BG_PANEL
    card.BackgroundTransparency = 0.2
    card.BorderSizePixel = 0
    card.Parent = parent
    Instance.new("UICorner", card).CornerRadius = UDim.new(0, 12)

    local stroke = Instance.new("UIStroke")
    stroke.Color = C_GOLD_BORDER
    stroke.Thickness = 1.3
    stroke.Transparency = 0.25
    stroke.Parent = card

    local title = Instance.new("TextLabel")
    title.Size = UDim2.new(1, -20, 0, 28)
    title.Position = UDim2.new(0, 10, 0, 6)
    title.BackgroundTransparency = 1
    title.Text = titleText
    title.TextColor3 = C_TEXT_WHITE
    title.Font = Enum.Font.GothamBlack
    title.TextSize = 14
    title.Parent = card

    local line = Instance.new("Frame")
    line.Size = UDim2.new(1, -24, 0, 1)
    line.Position = UDim2.new(0, 12, 0, 36)
    line.BackgroundColor3 = C_GOLD_BORDER
    line.BackgroundTransparency = 0.55
    line.BorderSizePixel = 0
    line.Parent = card

    return card
end

-- Tạo nút gạt ON/OFF dạng viên thuốc
local function createHoneyToggle(parent, posY, labelText, hasCheckBadge, initialState, onToggle)
    local row = Instance.new("Frame")
    row.Size = UDim2.new(1, -24, 0, 30)
    row.Position = UDim2.new(0, 12, 0, posY)
    row.BackgroundTransparency = 1
    row.Parent = parent

    local lbl = Instance.new("TextLabel")
    lbl.Size = UDim2.new(1, -86, 1, 0)
    lbl.Position = UDim2.new(0, 0, 0, 0)
    lbl.BackgroundTransparency = 1
    lbl.Text = labelText
    lbl.TextColor3 = C_TEXT_WHITE
    lbl.Font = Enum.Font.GothamBold
    lbl.TextSize = 13
    lbl.TextXAlignment = Enum.TextXAlignment.Left
    lbl.Parent = row

    local pill = Instance.new("TextButton")
    pill.Size = UDim2.new(0, 76, 0, 28)
    pill.Position = UDim2.new(1, -76, 0.5, -14)
    pill.Text = ""
    pill.AutoButtonColor = false
    pill.Parent = row
    Instance.new("UICorner", pill).CornerRadius = UDim.new(1, 0)

    local pillStroke = Instance.new("UIStroke")
    pillStroke.Color = Color3.fromRGB(235, 255, 220)
    pillStroke.Thickness = 1.4
    pillStroke.Parent = pill

    local stateText = Instance.new("TextLabel")
    stateText.Size = UDim2.new(0, 36, 1, 0)
    stateText.BackgroundTransparency = 1
    stateText.Font = Enum.Font.GothamBlack
    stateText.TextSize = 11
    stateText.TextColor3 = Color3.fromRGB(255, 255, 255)
    stateText.Parent = pill

    local knob = Instance.new("Frame")
    knob.Size = UDim2.new(0, 20, 0, 20)
    knob.BackgroundColor3 = Color3.fromRGB(245, 255, 240)
    knob.BorderSizePixel = 0
    knob.Parent = pill
    Instance.new("UICorner", knob).CornerRadius = UDim.new(1, 0)

    local checkLbl = Instance.new("TextLabel")
    checkLbl.Size = UDim2.new(1, 0, 1, 0)
    checkLbl.BackgroundTransparency = 1
    checkLbl.Text = hasCheckBadge and "✓" or ""
    checkLbl.TextColor3 = Color3.fromRGB(165, 65, 210)
    checkLbl.Font = Enum.Font.GothamBlack
    checkLbl.TextSize = 13
    checkLbl.Parent = knob

    local currentState = initialState
    local function updateVisual(state)
        currentState = state
        if state then
            pill.BackgroundColor3 = C_ON_GREEN
            pillStroke.Color = Color3.fromRGB(165, 255, 160)
            stateText.Text = "ON"
            stateText.Position = UDim2.new(0, 8, 0, 0)
            knob.Position = UDim2.new(1, -24, 0.5, -10)
            knob.BackgroundColor3 = Color3.fromRGB(245, 255, 240)
            checkLbl.Visible = hasCheckBadge
        else
            pill.BackgroundColor3 = C_OFF_AMBER
            pillStroke.Color = Color3.fromRGB(235, 195, 110)
            stateText.Text = "OFF"
            stateText.Position = UDim2.new(1, -42, 0, 0)
            knob.Position = UDim2.new(0, 4, 0.5, -10)
            knob.BackgroundColor3 = Color3.fromRGB(255, 225, 130)
            checkLbl.Visible = false
        end
    end

    updateVisual(initialState)

    pill.MouseButton1Click:Connect(function()
        local nextVal = not currentState
        updateVisual(nextVal)
        if onToggle then onToggle(nextVal) end
    end)

    return updateVisual
end

-- Tạo nút bấm 3D lớn
local function createHoneyActionBtn(parent, posUDim2, sizeUDim2, textStr, mainColor, shadowColor)
    local shadow = Instance.new("Frame")
    shadow.Size = sizeUDim2
    shadow.Position = UDim2.new(posUDim2.X.Scale, posUDim2.X.Offset, posUDim2.Y.Scale, posUDim2.Y.Offset + 4)
    shadow.BackgroundColor3 = shadowColor
    shadow.BorderSizePixel = 0
    shadow.Parent = parent
    Instance.new("UICorner", shadow).CornerRadius = UDim.new(0, 12)

    local btn = Instance.new("TextButton")
    btn.Size = sizeUDim2
    btn.Position = posUDim2
    btn.BackgroundColor3 = mainColor
    btn.Text = textStr
    btn.TextColor3 = Color3.fromRGB(255, 255, 255)
    btn.Font = Enum.Font.GothamBlack
    btn.TextSize = 13
    btn.TextWrapped = true
    btn.AutoButtonColor = false
    btn.Parent = parent
    Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 12)

    local stroke = Instance.new("UIStroke")
    stroke.Color = Color3.fromRGB(255, 245, 210)
    stroke.Thickness = 1.4
    stroke.Transparency = 0.35
    stroke.Parent = btn

    return btn, shadow
end

-- Tạo bộ tăng/giảm Delay nhỏ gọn
local function createCompactStepper(parent, posUDim2, sizeUDim2, titleText, initialVal, minVal, maxVal, onChange)
    local box = Instance.new("Frame")
    box.Size = sizeUDim2
    box.Position = posUDim2
    box.BackgroundColor3 = C_BG_CARD
    box.BorderSizePixel = 0
    box.Parent = parent
    Instance.new("UICorner", box).CornerRadius = UDim.new(0, 8)

    local st = Instance.new("UIStroke")
    st.Color = C_GOLD_BORDER
    st.Thickness = 1
    st.Transparency = 0.4
    st.Parent = box

    local title = Instance.new("TextLabel")
    title.Size = UDim2.new(1, -6, 0, 16)
    title.Position = UDim2.new(0, 3, 0, 4)
    title.BackgroundTransparency = 1
    title.Text = titleText
    title.TextColor3 = C_TEXT_MUTED
    title.Font = Enum.Font.GothamBold
    title.TextSize = 10
    title.Parent = box

    local subBtn = Instance.new("TextButton")
    subBtn.Size = UDim2.new(0, 24, 0, 20)
    subBtn.Position = UDim2.new(0, 6, 0, 23)
    subBtn.BackgroundColor3 = Color3.fromRGB(84, 58, 30)
    subBtn.Text = "-"
    subBtn.TextColor3 = C_GOLD_BRIGHT
    subBtn.Font = Enum.Font.GothamBlack
    subBtn.TextSize = 13
    subBtn.Parent = box
    Instance.new("UICorner", subBtn).CornerRadius = UDim.new(0, 5)

    local valLbl = Instance.new("TextLabel")
    valLbl.Size = UDim2.new(1, -60, 0, 20)
    valLbl.Position = UDim2.new(0, 30, 0, 23)
    valLbl.BackgroundTransparency = 1
    valLbl.Text = tostring(initialVal) .. "s"
    valLbl.TextColor3 = C_GOLD_BRIGHT
    valLbl.Font = Enum.Font.GothamBlack
    valLbl.TextSize = 12
    valLbl.Parent = box

    local addBtn = Instance.new("TextButton")
    addBtn.Size = UDim2.new(0, 24, 0, 20)
    addBtn.Position = UDim2.new(1, -30, 0, 23)
    addBtn.BackgroundColor3 = Color3.fromRGB(84, 58, 30)
    addBtn.Text = "+"
    addBtn.TextColor3 = C_GOLD_BRIGHT
    addBtn.Font = Enum.Font.GothamBlack
    addBtn.TextSize = 13
    addBtn.Parent = box
    Instance.new("UICorner", addBtn).CornerRadius = UDim.new(0, 5)

    local val = initialVal
    subBtn.MouseButton1Click:Connect(function()
        val = math.clamp(val - 1, minVal, maxVal)
        valLbl.Text = tostring(val) .. "s"
        onChange(val)
    end)
    addBtn.MouseButton1Click:Connect(function()
        val = math.clamp(val + 1, minVal, maxVal)
        valLbl.Text = tostring(val) .. "s"
        onChange(val)
    end)
end

-- ================= TAB 1: MAIN =================
local LeftCard = createHoneyCard(MainPage, "AUTO VICIOUS", UDim2.new(0, 0, 0, 0), UDim2.new(0.5, -5, 1, 0))

createHoneyToggle(LeftCard, 48, "Auto Hop Server", false, Config.AutoHop, function(state)
    Config.AutoHop = state
    saveConfig()
    local found = updateRadar()
    if Config.AutoHop and not found then
        task.spawn(function() startServerHop(false) end)
    end
end)

local FieldDisplayRow = Instance.new("Frame")
FieldDisplayRow.Size = UDim2.new(1, -24, 0, 34)
FieldDisplayRow.Position = UDim2.new(0, 12, 0, 96)
FieldDisplayRow.BackgroundTransparency = 1
FieldDisplayRow.Parent = LeftCard

local FieldTitleLbl = Instance.new("TextLabel")
FieldTitleLbl.Size = UDim2.new(0, 74, 1, 0)
FieldTitleLbl.BackgroundTransparency = 1
FieldTitleLbl.Text = "Target Field:"
FieldTitleLbl.TextColor3 = C_TEXT_WHITE
FieldTitleLbl.Font = Enum.Font.GothamBold
FieldTitleLbl.TextSize = 12
FieldTitleLbl.TextXAlignment = Enum.TextXAlignment.Left
FieldTitleLbl.Parent = FieldDisplayRow

local FieldPillBox = Instance.new("Frame")
FieldPillBox.Size = UDim2.new(1, -78, 0, 30)
FieldPillBox.Position = UDim2.new(0, 78, 0.5, -15)
FieldPillBox.BackgroundColor3 = C_BG_CARD
FieldPillBox.BorderSizePixel = 0
FieldPillBox.Parent = FieldDisplayRow
Instance.new("UICorner", FieldPillBox).CornerRadius = UDim.new(0, 8)
local fpStroke = Instance.new("UIStroke")
fpStroke.Color = C_GOLD_BORDER
fpStroke.Thickness = 1
fpStroke.Parent = FieldPillBox

local FieldLabel = Instance.new("TextLabel")
FieldLabel.Size = UDim2.new(1, -12, 1, 0)
FieldLabel.Position = UDim2.new(0, 6, 0, 0)
FieldLabel.BackgroundTransparency = 1
FieldLabel.Text = "Đang chờ quét..."
FieldLabel.TextColor3 = C_TEXT_WHITE
FieldLabel.Font = Enum.Font.GothamSemibold
FieldLabel.TextSize = 11
FieldLabel.TextTruncate = Enum.TextTruncate.AtEnd
FieldLabel.Parent = FieldPillBox

local SpeedLabel = Instance.new("TextLabel")
SpeedLabel.Size = UDim2.new(1, -24, 0, 22)
SpeedLabel.Position = UDim2.new(0, 12, 0, 144)
SpeedLabel.BackgroundTransparency = 1
SpeedLabel.Text = "Tốc độ Tween: " .. tostring(Config.TweenSpeed) .. " studs/s"
SpeedLabel.TextColor3 = C_TEXT_WHITE
SpeedLabel.Font = Enum.Font.GothamBold
SpeedLabel.TextSize = 12
SpeedLabel.TextXAlignment = Enum.TextXAlignment.Left
SpeedLabel.Parent = LeftCard

local SliderBar = Instance.new("Frame")
SliderBar.Size = UDim2.new(1, -28, 0, 8)
SliderBar.Position = UDim2.new(0, 14, 0, 174)
SliderBar.BackgroundColor3 = Color3.fromRGB(72, 54, 32)
SliderBar.BorderSizePixel = 0
SliderBar.Parent = LeftCard
Instance.new("UICorner", SliderBar).CornerRadius = UDim.new(1, 0)

local SliderFill = Instance.new("Frame")
SliderFill.Size = UDim2.new(0.5, 0, 1, 0)
SliderFill.BackgroundColor3 = C_GOLD_BRIGHT
SliderFill.BorderSizePixel = 0
SliderFill.Parent = SliderBar
Instance.new("UICorner", SliderFill).CornerRadius = UDim.new(1, 0)

local SliderKnob = Instance.new("Frame")
SliderKnob.Size = UDim2.new(0, 16, 0, 18)
SliderKnob.Position = UDim2.new(0.5, -8, 0.5, -9)
SliderKnob.BackgroundColor3 = Color3.fromRGB(255, 242, 185)
SliderKnob.BorderSizePixel = 0
SliderKnob.Parent = SliderBar
Instance.new("UICorner", SliderKnob).CornerRadius = UDim.new(0, 5)

createCompactStepper(LeftCard, UDim2.new(0, 12, 0, 206), UDim2.new(0.5, -15, 0, 50), "⏱️ Chờ quét", Config.ScanDelay, MIN_SCAN_DELAY, MAX_SCAN_DELAY, function(v)
    Config.ScanDelay = v
    saveConfig()
end)

createCompactStepper(LeftCard, UDim2.new(0.5, 3, 0, 206), UDim2.new(0.5, -15, 0, 50), "⏳ Chờ Hop", Config.HopDelay, MIN_HOP_DELAY, MAX_HOP_DELAY, function(v)
    Config.HopDelay = v
    saveConfig()
end)

-- CỘT PHẢI: COMBAT & RADAR
local RightCard = createHoneyCard(MainPage, "COMBAT & RADAR", UDim2.new(0.5, 5, 0, 0), UDim2.new(0.5, -5, 0, 212))

createHoneyToggle(RightCard, 48, "Auto Kill Vicious", true, Config.AutoKill, function(state)
    Config.AutoKill = state
    saveConfig()
    updateRadar()
end)

local StatusBox = Instance.new("Frame")
StatusBox.Size = UDim2.new(1, -24, 0, 102)
StatusBox.Position = UDim2.new(0, 12, 0, 94)
StatusBox.BackgroundColor3 = C_BG_CARD
StatusBox.BorderSizePixel = 0
StatusBox.Parent = RightCard
Instance.new("UICorner", StatusBox).CornerRadius = UDim.new(0, 8)
local sbStroke = Instance.new("UIStroke")
sbStroke.Color = C_GOLD_BORDER
sbStroke.Thickness = 1
sbStroke.Transparency = 0.45
sbStroke.Parent = StatusBox

local StatusLabel = Instance.new("TextLabel")
StatusLabel.Size = UDim2.new(1, -16, 1, -12)
StatusLabel.Position = UDim2.new(0, 8, 0, 6)
StatusLabel.BackgroundTransparency = 1
StatusLabel.Text = "Trạng thái: Đang chờ ổn định map..."
StatusLabel.TextColor3 = C_GOLD_BRIGHT
StatusLabel.Font = Enum.Font.GothamSemibold
StatusLabel.TextSize = 12
StatusLabel.TextWrapped = true
StatusLabel.TextXAlignment = Enum.TextXAlignment.Left
StatusLabel.TextYAlignment = Enum.TextYAlignment.Top
StatusLabel.Parent = StatusBox

local TweenBtn = createHoneyActionBtn(
    MainPage,
    UDim2.new(0.5, 5, 0, 224),
    UDim2.new(0.25, -6, 0, 64),
    "▶ BAY TỚI\nVICIOUS",
    C_BTN_GREEN,
    Color3.fromRGB(36, 112, 42)
)

local ManualHopBtn = createHoneyActionBtn(
    MainPage,
    UDim2.new(0.75, 1, 0, 224),
    UDim2.new(0.25, -1, 0, 64),
    "HOP\nSERVER",
    C_BTN_ORANGE,
    Color3.fromRGB(138, 86, 18)
)

-- ================= TAB 2: STATS (THỐNG KÊ FARM) =================
local StatsCard = createHoneyCard(StatsPage, "📊 THỐNG KÊ FARM VICIOUS & STINGER", UDim2.new(0, 0, 0, 0), UDim2.new(1, 0, 1, 0))

local function createStatBox(posUDim2, sizeUDim2, titleStr, valueColor)
    local box = Instance.new("Frame")
    box.Size = sizeUDim2
    box.Position = posUDim2
    box.BackgroundColor3 = C_BG_CARD
    box.BorderSizePixel = 0
    box.Parent = StatsCard
    Instance.new("UICorner", box).CornerRadius = UDim.new(0, 10)
    local st = Instance.new("UIStroke")
    st.Color = C_GOLD_BORDER
    st.Thickness = 1
    st.Transparency = 0.45
    st.Parent = box

    local t = Instance.new("TextLabel")
    t.Size = UDim2.new(1, -12, 0, 20)
    t.Position = UDim2.new(0, 8, 0, 6)
    t.BackgroundTransparency = 1
    t.Text = titleStr
    t.TextColor3 = C_TEXT_MUTED
    t.Font = Enum.Font.GothamBold
    t.TextSize = 11
    t.TextXAlignment = Enum.TextXAlignment.Left
    t.Parent = box

    local v = Instance.new("TextLabel")
    v.Size = UDim2.new(1, -12, 0, 28)
    v.Position = UDim2.new(0, 8, 0, 26)
    v.BackgroundTransparency = 1
    v.Text = "0"
    v.TextColor3 = valueColor
    v.Font = Enum.Font.GothamBlack
    v.TextSize = 17
    v.TextXAlignment = Enum.TextXAlignment.Left
    v.Parent = box

    return v
end

local SessionStingersVal = createStatBox(UDim2.new(0, 14, 0, 48), UDim2.new(0.33, -14, 0, 62), "🗡️ Session Stingers", Color3.fromRGB(130, 245, 165))
local TotalStingersVal   = createStatBox(UDim2.new(0.33, 6, 0, 48), UDim2.new(0.33, -12, 0, 62), "🗡️ Total Stingers", C_GOLD_BRIGHT)
local StingersHrVal      = createStatBox(UDim2.new(0.66, 0, 0, 48), UDim2.new(0.34, -14, 0, 62), "⚡ Stingers / Giờ", Color3.fromRGB(130, 220, 255))

local SessionKillsVal    = createStatBox(UDim2.new(0, 14, 0, 120), UDim2.new(0.25, -12, 0, 62), "🐝 Session Kills", Color3.fromRGB(255, 185, 110))
local AllTimeKillsVal    = createStatBox(UDim2.new(0.25, 6, 0, 120), UDim2.new(0.25, -10, 0, 62), "🐝 All Time Kills", Color3.fromRGB(255, 130, 130))
local SessionTimeVal     = createStatBox(UDim2.new(0.50, 2, 0, 120), UDim2.new(0.25, -10, 0, 62), "⏱️ Session Time", C_TEXT_WHITE)
local TotalTimeVal       = createStatBox(UDim2.new(0.75, -2, 0, 120), UDim2.new(0.25, -12, 0, 62), "⏱️ Total Time", C_TEXT_WHITE)

local ResetSessionBtn = createHoneyActionBtn(
    StatsCard,
    UDim2.new(0, 14, 0, 204),
    UDim2.new(1, -28, 0, 46),
    "🔄 RESET DỮ LIỆU SESSION HIỆN TẠI",
    C_BTN_RED,
    Color3.fromRGB(120, 32, 28)
)

local function refreshStatsUI()
    local hours = Stats.SessionTime / 3600
    local stingersPerHour = hours > 0 and (Stats.SessionStingers / hours) or 0

    SessionStingersVal.Text = tostring(Stats.SessionStingers)
    TotalStingersVal.Text   = tostring(Stats.TotalStingers)
    StingersHrVal.Text      = string.format("%.1f / h", stingersPerHour)
    SessionKillsVal.Text    = tostring(Stats.SessionKills)
    AllTimeKillsVal.Text    = tostring(Stats.AllTimeKills)
    SessionTimeVal.Text     = formatTime(Stats.SessionTime)
    TotalTimeVal.Text       = formatTime(Stats.TotalTime)
end
refreshStatsUI()

ResetSessionBtn.MouseButton1Click:Connect(function()
    Stats.SessionStingers = 0
    Stats.SessionKills = 0
    Stats.SessionTime = 0
    saveStats()
    refreshStatsUI()
    ResetSessionBtn.Text = "✅ ĐÃ RESET SESSION THÀNH CÔNG!"
    task.delay(1.2, function()
        if ResetSessionBtn and ResetSessionBtn.Parent then
            ResetSessionBtn.Text = "🔄 RESET DỮ LIỆU SESSION HIỆN TẠI"
        end
    end)
end)

-- ================= TAB 3: WEBHOOK (DISCORD) =================
local WebhookCard = createHoneyCard(WebhookPage, "🔔 CẤU HÌNH DISCORD WEBHOOK", UDim2.new(0, 0, 0, 0), UDim2.new(1, 0, 1, 0))

createHoneyToggle(WebhookCard, 48, "Bật Gửi Thông Báo Về Discord", false, Config.WebhookEnabled, function(state)
    Config.WebhookEnabled = state
    saveConfig()
end)

local WebhookLabel = Instance.new("TextLabel")
WebhookLabel.Size = UDim2.new(1, -28, 0, 20)
WebhookLabel.Position = UDim2.new(0, 14, 0, 94)
WebhookLabel.BackgroundTransparency = 1
WebhookLabel.Text = "Đường dẫn Discord Webhook URL:"
WebhookLabel.TextColor3 = C_TEXT_MUTED
WebhookLabel.Font = Enum.Font.GothamBold
WebhookLabel.TextSize = 12
WebhookLabel.TextXAlignment = Enum.TextXAlignment.Left
WebhookLabel.Parent = WebhookCard

local WebhookInput = Instance.new("TextBox")
WebhookInput.Size = UDim2.new(1, -28, 0, 38)
WebhookInput.Position = UDim2.new(0, 14, 0, 118)
WebhookInput.BackgroundColor3 = C_BG_CARD
WebhookInput.PlaceholderText = "Dán link https://discord.com/api/webhooks/... vào đây"
WebhookInput.PlaceholderColor3 = Color3.fromRGB(150, 130, 100)
WebhookInput.Text = Config.WebhookUrl or ""
WebhookInput.TextColor3 = C_TEXT_WHITE
WebhookInput.Font = Enum.Font.Gotham
WebhookInput.TextSize = 12
WebhookInput.ClearTextOnFocus = false
WebhookInput.TextTruncate = Enum.TextTruncate.AtEnd
WebhookInput.Parent = WebhookCard
Instance.new("UICorner", WebhookInput).CornerRadius = UDim.new(0, 8)
local wiStroke = Instance.new("UIStroke")
wiStroke.Color = C_GOLD_BORDER
wiStroke.Thickness = 1.2
wiStroke.Parent = WebhookInput

WebhookInput.FocusLost:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    WebhookInput.Text = Config.WebhookUrl
    saveConfig()
end)

local WebhookTestBtn = createHoneyActionBtn(
    WebhookCard,
    UDim2.new(0, 14, 0, 180),
    UDim2.new(0.5, -20, 0, 54),
    "📨 GỬI TIN NHẮN TEST",
    C_BTN_GREEN,
    Color3.fromRGB(36, 112, 42)
)

local WebhookReportBtn = createHoneyActionBtn(
    WebhookCard,
    UDim2.new(0.5, 6, 0, 180),
    UDim2.new(0.5, -20, 0, 54),
    "📊 GỬI BÁO CÁO STATS",
    C_BTN_ORANGE,
    Color3.fromRGB(138, 86, 18)
)

WebhookTestBtn.MouseButton1Click:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    saveConfig()
    WebhookTestBtn.Text = "⏳ ĐANG GỬI..."
    task.spawn(function()
        local ok = sendDiscordWebhook(
            "✅ Kết Nối Webhook Thành Công!",
            "Bot đã sẵn sàng gửi thông báo tìm thấy Vicious Bee, hạ gục và thống kê Stinger về Discord.",
            5793266,
            true
        )
        WebhookTestBtn.Text = ok and "✅ GỬI THÀNH CÔNG!" or "❌ LỖI WEBHOOK!"
        task.wait(1.5)
        if WebhookTestBtn and WebhookTestBtn.Parent then
            WebhookTestBtn.Text = "📨 GỬI TIN NHẮN TEST"
        end
    end)
end)

WebhookReportBtn.MouseButton1Click:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    saveConfig()
    WebhookReportBtn.Text = "⏳ ĐANG GỬI..."
    task.spawn(function()
        local ok = sendDiscordWebhook(
            "📊 Báo Cáo Thống Kê Farm",
            "Báo cáo thủ công dữ liệu farm Vicious Bee & Stingers hiện tại:",
            3447003,
            true
        )
        WebhookReportBtn.Text = ok and "✅ ĐÃ GỬI STATS!" or "❌ LỖI WEBHOOK!"
        task.wait(1.5)
        if WebhookReportBtn and WebhookReportBtn.Parent then
            WebhookReportBtn.Text = "📊 GỬI BÁO CÁO STATS"
        end
    end)
end)

-- ================= TAB 4: MISC (AUTO BAY, AUTO CLAIM HIVE, PHÍM TẮT & AVATAR ID) =================
local MiscCard = createHoneyCard(MiscPage, "⚙️ CÀI ĐẶT BỔ SUNG & TIỆN ÍCH", UDim2.new(0, 0, 0, 0), UDim2.new(1, 0, 1, 0))

createHoneyToggle(MiscCard, 40, "Auto Bay Vicious", false, Config.AutoTween, function(state)
    Config.AutoTween = state
    saveConfig()
    if Config.AutoTween then
        autoTweenedPos = nil
        updateRadar()
    elseif isTweening then
        stopTween()
    end
end)

createHoneyToggle(MiscCard, 74, "Auto Claim Hive", true, Config.AutoClaimHive, function(state)
    Config.AutoClaimHive = state
    saveConfig()
    if Config.AutoClaimHive and not getPlayerHive() and findVicious() then
        task.spawn(function()
            flyAndClaimHive(false)
            updateRadar()
        end)
    else
        updateRadar()
    end
end)

-- Mục chỉnh phím tắt bật/tắt Menu ở MISC
local KeybindRow = Instance.new("Frame")
KeybindRow.Size = UDim2.new(1, -24, 0, 30)
KeybindRow.Position = UDim2.new(0, 12, 0, 108)
KeybindRow.BackgroundTransparency = 1
KeybindRow.Parent = MiscCard

local KeybindTitle = Instance.new("TextLabel")
KeybindTitle.Size = UDim2.new(1, -155, 1, 0)
KeybindTitle.BackgroundTransparency = 1
KeybindTitle.Text = "⌨️ Phím bật/tắt Menu:"
KeybindTitle.TextColor3 = C_TEXT_WHITE
KeybindTitle.Font = Enum.Font.GothamBold
KeybindTitle.TextSize = 13
KeybindTitle.TextXAlignment = Enum.TextXAlignment.Left
KeybindTitle.Parent = KeybindRow

local KeybindBtn = Instance.new("TextButton")
KeybindBtn.Size = UDim2.new(0, 148, 0, 26)
KeybindBtn.Position = UDim2.new(1, -148, 0.5, -13)
KeybindBtn.BackgroundColor3 = C_BG_CARD
KeybindBtn.Text = "[ " .. Config.ToggleKey .. " ]"
KeybindBtn.TextColor3 = C_GOLD_BRIGHT
KeybindBtn.Font = Enum.Font.GothamBlack
KeybindBtn.TextSize = 12
KeybindBtn.AutoButtonColor = false
KeybindBtn.Parent = KeybindRow
Instance.new("UICorner", KeybindBtn).CornerRadius = UDim.new(0, 8)

local kbStroke = Instance.new("UIStroke")
kbStroke.Color = C_GOLD_BORDER
kbStroke.Thickness = 1.2
kbStroke.Parent = KeybindBtn

local isListeningKeybind = false
KeybindBtn.MouseButton1Click:Connect(function()
    if isListeningKeybind then return end
    isListeningKeybind = true
    KeybindBtn.Text = "[ Nhấn phím... ]"
    KeybindBtn.TextColor3 = Color3.fromRGB(130, 245, 165)
    kbStroke.Color = Color3.fromRGB(130, 245, 165)
end)

-- Mục dán ID ảnh Avatar ngoài Hub ở MISC
local AvatarRow = Instance.new("Frame")
AvatarRow.Size = UDim2.new(1, -24, 0, 30)
AvatarRow.Position = UDim2.new(0, 12, 0, 142)
AvatarRow.BackgroundTransparency = 1
AvatarRow.Parent = MiscCard

local AvatarRowTitle = Instance.new("TextLabel")
AvatarRowTitle.Size = UDim2.new(1, -155, 1, 0)
AvatarRowTitle.BackgroundTransparency = 1
AvatarRowTitle.Text = "🖼️ ID Ảnh Avatar:"
AvatarRowTitle.TextColor3 = C_TEXT_WHITE
AvatarRowTitle.Font = Enum.Font.GothamBold
AvatarRowTitle.TextSize = 13
AvatarRowTitle.TextXAlignment = Enum.TextXAlignment.Left
AvatarRowTitle.Parent = AvatarRow

local AvatarIdInput = Instance.new("TextBox")
AvatarIdInput.Size = UDim2.new(0, 148, 0, 26)
AvatarIdInput.Position = UDim2.new(1, -148, 0.5, -13)
AvatarIdInput.BackgroundColor3 = C_BG_CARD
AvatarIdInput.PlaceholderText = "Dán ID ảnh Roblox..."
AvatarIdInput.PlaceholderColor3 = Color3.fromRGB(150, 130, 100)
AvatarIdInput.Text = Config.ToggleImageId or ""
AvatarIdInput.TextColor3 = C_GOLD_BRIGHT
AvatarIdInput.Font = Enum.Font.GothamBold
AvatarIdInput.TextSize = 11
AvatarIdInput.ClearTextOnFocus = false
AvatarIdInput.TextTruncate = Enum.TextTruncate.AtEnd
AvatarIdInput.Parent = AvatarRow
Instance.new("UICorner", AvatarIdInput).CornerRadius = UDim.new(0, 8)
local avStroke = Instance.new("UIStroke")
avStroke.Color = C_GOLD_BORDER
avStroke.Thickness = 1.2
avStroke.Parent = AvatarIdInput

AvatarIdInput.FocusLost:Connect(function()
    Config.ToggleImageId = string.gsub(AvatarIdInput.Text or "", "%s+", "")
    AvatarIdInput.Text = Config.ToggleImageId
    saveConfig()
    applyCircleImage()
end)

UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if not ScreenGui or not ScreenGui.Parent then return end

    if isListeningKeybind and input.UserInputType == Enum.UserInputType.Keyboard then
        if input.KeyCode ~= Enum.KeyCode.Unknown then
            if input.KeyCode ~= Enum.KeyCode.Escape then
                Config.ToggleKey = input.KeyCode.Name
                saveConfig()
            end
            isListeningKeybind = false
            KeybindBtn.Text = "[ " .. Config.ToggleKey .. " ]"
            KeybindBtn.TextColor3 = C_GOLD_BRIGHT
            kbStroke.Color = C_GOLD_BORDER
        end
        return
    end

    if not gameProcessed and input.UserInputType == Enum.UserInputType.Keyboard then
        local targetKey = Enum.KeyCode[Config.ToggleKey] or Enum.KeyCode.RightControl
        if input.KeyCode == targetKey then
            toggleMenuVisibility()
        end
    end
end)

local ClaimNowBtn = createHoneyActionBtn(
    MiscCard,
    UDim2.new(0, 14, 0, 178),
    UDim2.new(0.5, -20, 0, 40),
    "🏠 BAY CLAIM HIVE\nNGAY LẬP TỨC",
    C_BTN_GREEN,
    Color3.fromRGB(36, 112, 42)
)

local ClearCacheBtn = createHoneyActionBtn(
    MiscCard,
    UDim2.new(0.5, 6, 0, 178),
    UDim2.new(0.5, -20, 0, 40),
    "🧹 XÓA CACHE\nSERVER ĐÃ HOP",
    C_BTN_ORANGE,
    Color3.fromRGB(138, 86, 18)
)

local CloseMenuBtn = createHoneyActionBtn(
    MiscCard,
    UDim2.new(0, 14, 0, 224),
    UDim2.new(1, -28, 0, 38),
    "❌ TẮT HOÀN TOÀN SCRIPT & ĐÓNG MENU",
    C_BTN_RED,
    Color3.fromRGB(120, 32, 28)
)

ClaimNowBtn.MouseButton1Click:Connect(function()
    selectTab("MAIN")
    task.spawn(function()
        StatusLabel.Text = "Trạng thái: Đang bay ra Claim Hive..."
        flyAndClaimHive(true)
        updateRadar()
    end)
end)

ClearCacheBtn.MouseButton1Click:Connect(function()
    if writefile then
        pcall(function()
            writefile(VISITED_FILE, HttpService:JSONEncode({ timestamp = os.time(), servers = {} }))
        end)
    end
    ClearCacheBtn.Text = "✅ ĐÃ XÓA SẠCH\nCACHE SERVER!"
    task.wait(1.4)
    if ClearCacheBtn and ClearCacheBtn.Parent then
        ClearCacheBtn.Text = "🧹 XÓA CACHE\nSERVER ĐÃ HOP"
    end
end)

CloseMenuBtn.MouseButton1Click:Connect(function()
    Config.AutoHop = false
    Config.AutoKill = false
    saveStats()
    stopTween()
    ScreenGui:Destroy()
end)

-- Mở mặc định Tab MAIN
selectTab("MAIN")

-- ================= XỬ LÝ THANH TRƯỢT TỐC ĐỘ TWEEN =================
local function setTweenSpeed(newSpeed, shouldSave)
    Config.TweenSpeed = math.clamp(math.floor(newSpeed + 0.5), MIN_SPEED, MAX_SPEED)
    local ratio = (Config.TweenSpeed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)
    SliderFill.Size = UDim2.new(ratio, 0, 1, 0)
    SliderKnob.Position = UDim2.new(ratio, -8, 0.5, -9)
    SpeedLabel.Text = "Tốc độ Tween: " .. tostring(Config.TweenSpeed) .. " studs/s"
    if shouldSave then saveConfig() end
end
setTweenSpeed(Config.TweenSpeed, false)

local draggingSlider = false
local function updateSliderInput(inputX)
    local rel = math.clamp((inputX - SliderBar.AbsolutePosition.X) / SliderBar.AbsoluteSize.X, 0, 1)
    setTweenSpeed(MIN_SPEED + (MAX_SPEED - MIN_SPEED) * rel, false)
end

SliderBar.InputBegan:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        draggingSlider = true
        updateSliderInput(input.Position.X)
    end
end)
UserInputService.InputChanged:Connect(function(input)
    if draggingSlider and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
        updateSliderInput(input.Position.X)
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if draggingSlider and (input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch) then
        draggingSlider = false
        saveConfig()
    end
end)

-- ================= LOGIC HOP SERVER AN TOÀN CHỐNG CRASH =================
local isHopping = false
local teleportFailed = false

TeleportService.TeleportInitFailed:Connect(function()
    teleportFailed = true
end)

local function startServerHop(isManual)
    if isHopping then return end
    if not isManual and not Config.AutoHop then return end

    isHopping = true
    isReadyToAttack = false
    wasFightingMonster = false
    stopTween()
    saveStats()

    if not isManual then
        for sec = Config.HopDelay, 1, -1 do
            if not Config.AutoHop then
                isHopping = false
                StatusLabel.Text = "Trạng thái: Đã dừng Auto Hop"
                StatusLabel.TextColor3 = Color3.fromRGB(255, 130, 120)
                return
            end
            StatusLabel.Text = string.format("Trạng thái: Hop server sau %ds...", sec)
            StatusLabel.TextColor3 = C_GOLD_BRIGHT
            task.wait(1)
        end
    end

    saveVisitedServer(game.JobId)
    local visited = getVisitedServers()
    local cursor = ""

    while isManual or Config.AutoHop do
        StatusLabel.Text = "Trạng thái: Đang lấy danh sách server..."
        StatusLabel.TextColor3 = C_GOLD_BRIGHT
        if isManual then
            ManualHopBtn.Text = "⏳ ĐANG\nTÌM..."
        end

        local url = string.format(
            "https://games.roblox.com/v1/games/%d/servers/Public?sortOrder=Asc&limit=100%s",
            PlaceId,
            cursor ~= "" and ("&cursor=" .. cursor) or ""
        )

        local reqFunc = (syn and syn.request) or (http and http.request) or http_request or request
        local body
        if reqFunc then
            local ok, res = pcall(function()
                return reqFunc({ Url = url, Method = "GET" })
            end)
            body = ok and res and res.Body
        else
            local ok, res = pcall(function() return game:HttpGet(url) end)
            if ok then body = res end
        end

        if body then
            local ok, data = pcall(function() return HttpService:JSONDecode(body) end)
            if ok and data and data.data then
                for _, server in ipairs(data.data) do
                    if not isManual and not Config.AutoHop then
                        isHopping = false
                        StatusLabel.Text = "Trạng thái: Đã dừng Auto Hop"
                        return
                    end

                    if server.id ~= game.JobId
                        and not visited[server.id]
                        and server.playing
                        and server.maxPlayers
                        and server.playing < server.maxPlayers - 1 then

                        visited[server.id] = true
                        saveVisitedServer(server.id)
                        saveStats()
                        teleportFailed = false

                        StatusLabel.Text = "Trạng thái: Đang vào server mới..."
                        if isManual then
                            ManualHopBtn.Text = "⏳ ĐANG\nCHUYỂN..."
                        end

                        pcall(function()
                            TeleportService:TeleportToPlaceInstance(PlaceId, server.id, LocalPlayer)
                        end)

                        local waitEnd = tick() + Config.HopDelay
                        while tick() < waitEnd do
                            if teleportFailed then
                                StatusLabel.Text = "Trạng thái: Server đầy/lỗi, đổi server khác..."
                                task.wait(2)
                                break
                            end
                            if not isManual and not Config.AutoHop then
                                isHopping = false
                                StatusLabel.Text = "Trạng thái: Đã dừng Auto Hop"
                                return
                            end
                            task.wait(0.25)
                        end
                    end
                end

                if data.nextPageCursor then
                    cursor = data.nextPageCursor
                    task.wait(2)
                else
                    cursor = ""
                    StatusLabel.Text = string.format("Trạng thái: Hết trang, chờ %ds...", Config.HopDelay)
                    task.wait(Config.HopDelay)
                end
            else
                StatusLabel.Text = "Trạng thái: Giới hạn API, chờ 6s..."
                task.wait(6)
            end
        else
            StatusLabel.Text = "Trạng thái: Lỗi mạng/API, thử lại sau 6s..."
            task.wait(6)
        end
        task.wait(1)
    end

    isHopping = false
end

-- Quét, cập nhật trạng thái lên Menu & gửi Webhook khi phát hiện / tiêu diệt Vicious
function updateRadar()
    if isClaimingHive then
        StatusLabel.Text = "Trạng thái: Đang bay ra Claim Hive..."
        StatusLabel.TextColor3 = C_GOLD_BRIGHT
        return findVicious()
    end

    local found, vType, vPos = findVicious()
    if found and vPos then
        local field = getFieldName(vPos)
        FieldLabel.Text = field

        if not reportedCurrentVicious then
            reportedCurrentVicious = true
            task.spawn(function()
                sendDiscordWebhook(
                    "🐝 Phát Hiện Vicious Bee!",
                    string.format("Vị trí Field: **%s**\nTrạng thái: `%s`", field, vType == "Thorn" and "Gai Chờ" or "Đã Thức Tỉnh"),
                    16766720,
                    false
                )
            end)
        end

        if vType == "Monster" then
            wasFightingMonster = true
        end

        if Config.AutoClaimHive and not getPlayerHive() then
            isReadyToAttack = false
            StatusLabel.Text = "Trạng thái: Đang chờ Claim Hive..."
            StatusLabel.TextColor3 = C_GOLD_BRIGHT
            return true, vPos
        end

        isReadyToAttack = true
        if Config.AutoKill then
            StatusLabel.Text = vType == "Thorn" and "Trạng thái: Bay lên đánh thức gai..." or "Trạng thái: Đang đánh Vicious Bee!"
        else
            StatusLabel.Text = vType == "Thorn" and "Trạng thái: Thấy Gai Vicious!" or "Trạng thái: ĐÃ THẤY VICIOUS!"
        end
        StatusLabel.TextColor3 = Color3.fromRGB(115, 255, 130)

        if Config.AutoTween and not Config.AutoKill and not isTweening then
            if not autoTweenedPos or (vPos - autoTweenedPos).Magnitude > 65 then
                autoTweenedPos = vPos
                TweenBtn.Text = "⏹ DỪNG\nBAY"
                tweenToPosition(vPos, function()
                    TweenBtn.Text = "▶ BAY TỚI\nVICIOUS"
                end)
            end
        end

        return true, vPos
    else
        if wasFightingMonster and not isHopping then
            wasFightingMonster = false
            Stats.SessionKills = Stats.SessionKills + 1
            Stats.AllTimeKills = Stats.AllTimeKills + 1
            saveStats()
            refreshStatsUI()

            task.spawn(function()
                task.wait(1.5)
                checkStingerGain()
                sendDiscordWebhook(
                    "⚔️ Đã Hạ Gục Vicious Bee!",
                    "Hoàn tất tiêu diệt Vicious Bee và thu thập phần thưởng.",
                    15158332,
                    false
                )
            end)
        end

        reportedCurrentVicious = false
        autoTweenedPos = nil
        isReadyToAttack = false
        StatusLabel.Text = Config.AutoHop and "Trạng thái: Không có - Chuẩn bị Hop" or "Trạng thái: Không có Vicious Bee"
        StatusLabel.TextColor3 = Color3.fromRGB(255, 135, 125)
        FieldLabel.Text = "Không có"
        return false, nil
    end
end

-- ================= SỰ KIỆN 2 NÚT 3D LỚN Ở GÓC PHẢI =================
TweenBtn.MouseButton1Click:Connect(function()
    if isTweening then
        stopTween()
        TweenBtn.Text = "▶ BAY TỚI\nVICIOUS"
        return
    end

    local found, _, vPos = findVicious()
    if found and vPos then
        task.spawn(function()
            if Config.AutoClaimHive and not getPlayerHive() then
                StatusLabel.Text = "Trạng thái: Claim Hive trước khi bay..."
                flyAndClaimHive(false)
            end
            local stillFound, _, latestPos = findVicious()
            if stillFound and latestPos then
                autoTweenedPos = latestPos
                TweenBtn.Text = "⏹ DỪNG\nBAY"
                tweenToPosition(latestPos, function()
                    TweenBtn.Text = "▶ BAY TỚI\nVICIOUS"
                end)
            end
        end)
    else
        TweenBtn.Text = "❌ KHÔNG\nTHẤY!"
        task.wait(1.5)
        TweenBtn.Text = "▶ BAY TỚI\nVICIOUS"
    end
end)

ManualHopBtn.MouseButton1Click:Connect(function()
    task.spawn(function()
        startServerHop(true)
    end)
end)

-- ================= BỘ ĐẾM THỜI GIAN & STINGER REAL-TIME =================
task.spawn(function()
    local saveCounter = 0
    while task.wait(1) do
        if not ScreenGui or not ScreenGui.Parent then break end
        Stats.SessionTime = Stats.SessionTime + 1
        Stats.TotalTime = Stats.TotalTime + 1
        saveCounter = saveCounter + 1

        if saveCounter >= 3 then
            saveCounter = 0
            checkStingerGain()
            saveStats()
        end
        refreshStatsUI()
    end
end)

-- ================= LUỒNG CHÍNH TUẦN TỰ: QUÉT -> CLAIM HIVE -> BAY LÊN VICIOUS =================
task.spawn(function()
    if not LocalPlayer.Character then
        LocalPlayer.CharacterAdded:Wait()
    end
    workspace:WaitForChild("FlowerZones", 15)

    task.spawn(checkStingerGain)

    for sec = Config.ScanDelay, 1, -1 do
        StatusLabel.Text = string.format("Trạng thái: Chờ ổn định map (%ds)...", sec)
        StatusLabel.TextColor3 = C_GOLD_BRIGHT
        task.wait(1)
    end

    local found, _, vPos = findVicious()

    if found then
        FieldLabel.Text = getFieldName(vPos)
        local sound = Instance.new("Sound")
        sound.SoundId = "rbxassetid://4590662766"
        sound.Volume = 2
        sound.Parent = workspace
        sound:Play()
        game:GetService("Debris"):AddItem(sound, 5)

        if Config.AutoClaimHive and not getPlayerHive() then
            StatusLabel.Text = "Trạng thái: Thấy Vicious -> Bay Claim Hive..."
            StatusLabel.TextColor3 = C_GOLD_BRIGHT
            flyAndClaimHive(false)
        end

        isReadyToAttack = true
        updateRadar()
    else
        StatusLabel.Text = Config.AutoHop and "Trạng thái: Không có Vicious -> Đang Hop..." or "Trạng thái: Không có Vicious Bee"
        StatusLabel.TextColor3 = Color3.fromRGB(255, 135, 125)
        FieldLabel.Text = "Không có"

        if Config.AutoHop then
            startServerHop(false)
        end
    end

    while task.wait(2) do
        if not ScreenGui or not ScreenGui.Parent then break end
        if not isHopping then
            local hasVicious = findVicious()

            if hasVicious then
                if Config.AutoClaimHive and not getPlayerHive() then
                    isReadyToAttack = false
                    StatusLabel.Text = "Trạng thái: Thấy Vicious -> Bay Claim Hive..."
                    flyAndClaimHive(false)
                end
                isReadyToAttack = true
            else
                isReadyToAttack = false
            end

            hasVicious = updateRadar()
            local isLooting = lastFightPos and (tick() - lastFightTime <= 6)
            if Config.AutoHop and not hasVicious and not isLooting then
                checkStingerGain()
                startServerHop(false)
            end
        end
    end
end)
