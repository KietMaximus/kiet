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
    HopDelay = 6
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

-- ================= TẠO GIAO DIỆN MENU =================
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

local MainFrame = Instance.new("Frame")
MainFrame.Name = "MainFrame"
MainFrame.Size = UDim2.new(0, 310, 0, 680)
MainFrame.Position = UDim2.new(0.5, -155, 0.03, 0)
MainFrame.BackgroundColor3 = Color3.fromRGB(24, 26, 33)
MainFrame.BorderSizePixel = 0
MainFrame.Active = true
MainFrame.Parent = ScreenGui

Instance.new("UICorner", MainFrame).CornerRadius = UDim.new(0, 10)
local MainStroke = Instance.new("UIStroke")
MainStroke.Color = Color3.fromRGB(65, 130, 255)
MainStroke.Thickness = 1.5
MainStroke.Parent = MainFrame

-- Thanh tiêu đề
local TopBar = Instance.new("Frame")
TopBar.Size = UDim2.new(1, 0, 0, 36)
TopBar.BackgroundColor3 = Color3.fromRGB(32, 36, 46)
TopBar.BorderSizePixel = 0
TopBar.Parent = MainFrame
Instance.new("UICorner", TopBar).CornerRadius = UDim.new(0, 10)

local Title = Instance.new("TextLabel")
Title.Size = UDim2.new(1, -76, 1, 0)
Title.Position = UDim2.new(0, 12, 0, 0)
Title.BackgroundTransparency = 1
Title.Text = "🐝 VICIOUS HOP TKIET MAXIMUS"
Title.TextColor3 = Color3.fromRGB(255, 255, 255)
Title.Font = Enum.Font.GothamBold
Title.TextSize = 13
Title.TextXAlignment = Enum.TextXAlignment.Left
Title.Parent = TopBar

-- Nút "..." nằm cạnh nút tắt/mở menu
local MoreBtn = Instance.new("TextButton")
MoreBtn.Name = "MoreBtn"
MoreBtn.Size = UDim2.new(0, 28, 0, 24)
MoreBtn.Position = UDim2.new(1, -66, 0.5, -12)
MoreBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
MoreBtn.Text = "..."
MoreBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
MoreBtn.Font = Enum.Font.GothamBold
MoreBtn.TextSize = 15
MoreBtn.Parent = TopBar
Instance.new("UICorner", MoreBtn).CornerRadius = UDim.new(0, 6)

-- Nút tắt/mở thu gọn toàn bộ menu "-"
local MinBtn = Instance.new("TextButton")
MinBtn.Name = "MinBtn"
MinBtn.Size = UDim2.new(0, 28, 0, 24)
MinBtn.Position = UDim2.new(1, -34, 0.5, -12)
MinBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
MinBtn.Text = "-"
MinBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
MinBtn.Font = Enum.Font.GothamBold
MinBtn.TextSize = 16
MinBtn.Parent = TopBar
Instance.new("UICorner", MinBtn).CornerRadius = UDim.new(0, 6)

-- Bảng tùy chọn mở rộng trong nút "..."
local MorePanel = Instance.new("Frame")
MorePanel.Name = "MorePanel"
MorePanel.Size = UDim2.new(0, 224, 0, 190)
MorePanel.Position = UDim2.new(1, -224, 0, 40)
MorePanel.BackgroundColor3 = Color3.fromRGB(28, 32, 42)
MorePanel.BorderSizePixel = 0
MorePanel.Visible = false
MorePanel.ZIndex = 10
MorePanel.Parent = MainFrame
Instance.new("UICorner", MorePanel).CornerRadius = UDim.new(0, 8)

local MoreStroke = Instance.new("UIStroke")
MoreStroke.Color = Color3.fromRGB(75, 135, 255)
MoreStroke.Thickness = 1.3
MoreStroke.Parent = MorePanel

local function createMoreOption(orderIndex, text, bgColor)
    local btn = Instance.new("TextButton")
    btn.Size = UDim2.new(1, -14, 0, 30)
    btn.Position = UDim2.new(0, 7, 0, 7 + (orderIndex - 1) * 36)
    btn.BackgroundColor3 = bgColor
    btn.Text = text
    btn.TextColor3 = Color3.fromRGB(255, 255, 255)
    btn.Font = Enum.Font.GothamBold
    btn.TextSize = 11
    btn.ZIndex = 11
    btn.Parent = MorePanel
    Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 6)
    return btn
end

local AutoTweenBtn = createMoreOption(1, "✈️ Auto Bay tới Vicious: BẬT", Color3.fromRGB(40, 165, 95))
local AutoClaimBtn = createMoreOption(2, "🏠 Claim Hive trước khi bay: BẬT", Color3.fromRGB(40, 165, 95))
local ClaimNowOption = createMoreOption(3, "📍 Bay Claim Hive Ngay", Color3.fromRGB(50, 115, 195))
local ClearCacheOption = createMoreOption(4, "🧹 Xóa Cache Server Hop", Color3.fromRGB(70, 80, 105))
local CloseMenuOption = createMoreOption(5, "❌ Đóng Hẳn Menu", Color3.fromRGB(175, 55, 55))

local function refreshAutoClaimButton()
    if Config.AutoClaimHive then
        AutoClaimBtn.BackgroundColor3 = Color3.fromRGB(40, 165, 95)
        AutoClaimBtn.Text = "🏠 Claim Hive trước khi bay: BẬT"
    else
        AutoClaimBtn.BackgroundColor3 = Color3.fromRGB(185, 60, 60)
        AutoClaimBtn.Text = "🏠 Claim Hive trước khi bay: TẮT"
    end
end
refreshAutoClaimButton()

local function refreshAutoTweenButton()
    if Config.AutoTween then
        AutoTweenBtn.BackgroundColor3 = Color3.fromRGB(40, 165, 95)
        AutoTweenBtn.Text = "✈️ Auto Bay tới Vicious: BẬT"
    else
        AutoTweenBtn.BackgroundColor3 = Color3.fromRGB(185, 60, 60)
        AutoTweenBtn.Text = "✈️ Auto Bay tới Vicious: TẮT"
    end
end
refreshAutoTweenButton()

MoreBtn.MouseButton1Click:Connect(function()
    MorePanel.Visible = not MorePanel.Visible
    MoreBtn.BackgroundColor3 = MorePanel.Visible and Color3.fromRGB(65, 130, 255) or Color3.fromRGB(48, 53, 68)
end)

-- Kéo thả Menu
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

-- Container chứa các mục có UIListLayout để tự động co giãn khi ẩn/hiện từng mục
local Content = Instance.new("Frame")
Content.Size = UDim2.new(1, -24, 1, -48)
Content.Position = UDim2.new(0, 12, 0, 42)
Content.BackgroundTransparency = 1
Content.Parent = MainFrame

local ContentLayout = Instance.new("UIListLayout")
ContentLayout.SortOrder = Enum.SortOrder.LayoutOrder
ContentLayout.Padding = UDim.new(0, 6)
ContentLayout.Parent = Content

local minimized = false
local function updateMainFrameHeight()
    if minimized then
        MainFrame.Size = UDim2.new(0, 310, 0, 36)
    else
        local totalContentHeight = ContentLayout.AbsoluteContentSize.Y
        MainFrame.Size = UDim2.new(0, 310, 0, 48 + totalContentHeight)
    end
end

ContentLayout:GetPropertyChangedSignal("AbsoluteContentSize"):Connect(updateMainFrameHeight)

MinBtn.MouseButton1Click:Connect(function()
    minimized = not minimized
    Content.Visible = not minimized
    if minimized then
        MorePanel.Visible = false
        MoreBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
    end
    MinBtn.Text = minimized and "+" or "-"
    updateMainFrameHeight()
end)

-- Hàm tạo từng mục có khung bao trùm + nút "+" / "-" thu gọn/mở rộng riêng
local function createCollapsibleSection(layoutOrder, titleText, titleColor, expandedHeight, extraHeaderBuilder)
    local section = Instance.new("Frame")
    section.Size = UDim2.new(1, 0, 0, expandedHeight)
    section.BackgroundColor3 = Color3.fromRGB(30, 33, 42)
    section.BorderSizePixel = 0
    section.LayoutOrder = layoutOrder
    section.Parent = Content
    Instance.new("UICorner", section).CornerRadius = UDim.new(0, 8)

    local stroke = Instance.new("UIStroke")
    stroke.Color = Color3.fromRGB(65, 130, 255)
    stroke.Thickness = 1
    stroke.Transparency = 0.45
    stroke.Parent = section

    local header = Instance.new("Frame")
    header.Size = UDim2.new(1, 0, 0, 26)
    header.BackgroundTransparency = 1
    header.Parent = section

    local titleLbl = Instance.new("TextLabel")
    titleLbl.Size = UDim2.new(1, -36, 1, 0)
    titleLbl.Position = UDim2.new(0, 8, 0, 0)
    titleLbl.BackgroundTransparency = 1
    titleLbl.Text = titleText
    titleLbl.TextColor3 = titleColor or Color3.fromRGB(130, 210, 255)
    titleLbl.Font = Enum.Font.GothamBold
    titleLbl.TextSize = 11
    titleLbl.TextXAlignment = Enum.TextXAlignment.Left
    titleLbl.Parent = header

    local toggleBtn = Instance.new("TextButton")
    toggleBtn.Size = UDim2.new(0, 22, 0, 18)
    toggleBtn.Position = UDim2.new(1, -28, 0.5, -9)
    toggleBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
    toggleBtn.Text = "-"
    toggleBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    toggleBtn.Font = Enum.Font.GothamBold
    toggleBtn.TextSize = 13
    toggleBtn.Parent = header
    Instance.new("UICorner", toggleBtn).CornerRadius = UDim.new(0, 4)

    if extraHeaderBuilder then
        extraHeaderBuilder(header, titleLbl)
    end

    local body = Instance.new("Frame")
    body.Size = UDim2.new(1, 0, 1, -26)
    body.Position = UDim2.new(0, 0, 0, 26)
    body.BackgroundTransparency = 1
    body.Parent = section

    local isCollapsed = false
    toggleBtn.MouseButton1Click:Connect(function()
        isCollapsed = not isCollapsed
        body.Visible = not isCollapsed
        toggleBtn.Text = isCollapsed and "+" or "-"
        section.Size = isCollapsed and UDim2.new(1, 0, 0, 26) or UDim2.new(1, 0, 0, expandedHeight)
        updateMainFrameHeight()
    end)

    return section, body
end

-- ================= 1. MỤC TRẠNG THÁI & VỊ TRÍ =================
local _, InfoBody = createCollapsibleSection(1, "📍 TRẠNG THÁI & VỊ TRÍ", Color3.fromRGB(255, 220, 100), 76)

local StatusLabel = Instance.new("TextLabel")
StatusLabel.Size = UDim2.new(1, -16, 0, 22)
StatusLabel.Position = UDim2.new(0, 8, 0, 0)
StatusLabel.BackgroundTransparency = 1
StatusLabel.Text = "Trạng thái: Đang chờ ổn định map..."
StatusLabel.TextColor3 = Color3.fromRGB(255, 220, 100)
StatusLabel.Font = Enum.Font.GothamSemibold
StatusLabel.TextSize = 12
StatusLabel.TextXAlignment = Enum.TextXAlignment.Left
StatusLabel.Parent = InfoBody

local FieldLabel = Instance.new("TextLabel")
FieldLabel.Size = UDim2.new(1, -16, 0, 22)
FieldLabel.Position = UDim2.new(0, 8, 0, 23)
FieldLabel.BackgroundTransparency = 1
FieldLabel.Text = "Vị trí Field: Đang chờ quét..."
FieldLabel.TextColor3 = Color3.fromRGB(130, 210, 255)
FieldLabel.Font = Enum.Font.GothamBold
FieldLabel.TextSize = 12
FieldLabel.TextXAlignment = Enum.TextXAlignment.Left
FieldLabel.Parent = InfoBody

-- ================= 2. MỤC THỐNG KÊ FARM =================
local ResetSessionBtn
local _, StatsBody = createCollapsibleSection(2, "📊 THỐNG KÊ FARM", Color3.fromRGB(255, 215, 110), 126, function(header, titleLbl)
    titleLbl.Size = UDim2.new(1, -134, 1, 0)
    ResetSessionBtn = Instance.new("TextButton")
    ResetSessionBtn.Size = UDim2.new(0, 92, 0, 18)
    ResetSessionBtn.Position = UDim2.new(1, -124, 0.5, -9)
    ResetSessionBtn.BackgroundColor3 = Color3.fromRGB(185, 65, 65)
    ResetSessionBtn.Text = "🔄 Reset Session"
    ResetSessionBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    ResetSessionBtn.Font = Enum.Font.GothamBold
    ResetSessionBtn.TextSize = 10
    ResetSessionBtn.Parent = header
    Instance.new("UICorner", ResetSessionBtn).CornerRadius = UDim.new(0, 4)
end)

local function createStatLabel(posX, posY, widthScale, textColor)
    local lbl = Instance.new("TextLabel")
    lbl.Size = UDim2.new(widthScale, -10, 0, 22)
    lbl.Position = UDim2.new(posX, 8, 0, posY)
    lbl.BackgroundTransparency = 1
    lbl.TextColor3 = textColor or Color3.fromRGB(225, 230, 240)
    lbl.Font = Enum.Font.GothamSemibold
    lbl.TextSize = 11
    lbl.TextXAlignment = Enum.TextXAlignment.Left
    lbl.Parent = StatsBody
    return lbl
end

local SessionStingersLbl = createStatLabel(0, 2, 0.5, Color3.fromRGB(130, 240, 175))
local TotalStingersLbl   = createStatLabel(0.5, 2, 0.5, Color3.fromRGB(130, 210, 255))
local SessionKillsLbl    = createStatLabel(0, 26, 0.5, Color3.fromRGB(255, 185, 115))
local AllTimeKillsLbl    = createStatLabel(0.5, 26, 0.5, Color3.fromRGB(255, 145, 145))
local StingersHrLbl      = createStatLabel(0, 50, 1.0, Color3.fromRGB(255, 230, 120))
local SessionTimeLbl     = createStatLabel(0, 74, 0.5, Color3.fromRGB(205, 210, 225))
local TotalTimeLbl       = createStatLabel(0.5, 74, 0.5, Color3.fromRGB(205, 210, 225))

local function refreshStatsUI()
    local hours = Stats.SessionTime / 3600
    local stingersPerHour = hours > 0 and (Stats.SessionStingers / hours) or 0

    SessionStingersLbl.Text = "Session Stingers: " .. tostring(Stats.SessionStingers)
    TotalStingersLbl.Text   = "Total Stingers: " .. tostring(Stats.TotalStingers)
    SessionKillsLbl.Text    = "Session Kills: " .. tostring(Stats.SessionKills)
    AllTimeKillsLbl.Text    = "All Time Kills: " .. tostring(Stats.AllTimeKills)
    StingersHrLbl.Text      = string.format("⚡ Stingers Per Hour: %.1f / giờ", stingersPerHour)
    SessionTimeLbl.Text     = "Session: " .. formatTime(Stats.SessionTime)
    TotalTimeLbl.Text       = "Total: " .. formatTime(Stats.TotalTime)
end
refreshStatsUI()

ResetSessionBtn.MouseButton1Click:Connect(function()
    Stats.SessionStingers = 0
    Stats.SessionKills = 0
    Stats.SessionTime = 0
    saveStats()
    refreshStatsUI()
    ResetSessionBtn.Text = "✅ Đã Reset!"
    task.delay(1, function()
        if ResetSessionBtn and ResetSessionBtn.Parent then
            ResetSessionBtn.Text = "🔄 Reset Session"
        end
    end)
end)

-- ================= 3. MỤC DISCORD WEBHOOK =================
local _, WebhookBody = createCollapsibleSection(3, "🔔 DISCORD WEBHOOK", Color3.fromRGB(130, 180, 255), 102)

local WebhookInput = Instance.new("TextBox")
WebhookInput.Size = UDim2.new(1, -16, 0, 28)
WebhookInput.Position = UDim2.new(0, 8, 0, 2)
WebhookInput.BackgroundColor3 = Color3.fromRGB(22, 25, 34)
WebhookInput.PlaceholderText = "Dán link Discord Webhook vào đây..."
WebhookInput.PlaceholderColor3 = Color3.fromRGB(140, 145, 160)
WebhookInput.Text = Config.WebhookUrl or ""
WebhookInput.TextColor3 = Color3.fromRGB(240, 240, 245)
WebhookInput.Font = Enum.Font.Gotham
WebhookInput.TextSize = 11
WebhookInput.ClearTextOnFocus = false
WebhookInput.TextTruncate = Enum.TextTruncate.AtEnd
WebhookInput.Parent = WebhookBody
Instance.new("UICorner", WebhookInput).CornerRadius = UDim.new(0, 6)

local WebhookToggleBtn = Instance.new("TextButton")
WebhookToggleBtn.Size = UDim2.new(0.46, -6, 0, 32)
WebhookToggleBtn.Position = UDim2.new(0, 8, 0, 36)
WebhookToggleBtn.Font = Enum.Font.GothamBold
WebhookToggleBtn.TextSize = 11
WebhookToggleBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
WebhookToggleBtn.Parent = WebhookBody
Instance.new("UICorner", WebhookToggleBtn).CornerRadius = UDim.new(0, 6)

local WebhookTestBtn = Instance.new("TextButton")
WebhookTestBtn.Size = UDim2.new(0.27, -4, 0, 32)
WebhookTestBtn.Position = UDim2.new(0.46, 5, 0, 36)
WebhookTestBtn.BackgroundColor3 = Color3.fromRGB(88, 101, 242)
WebhookTestBtn.Text = "📨 Test"
WebhookTestBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
WebhookTestBtn.Font = Enum.Font.GothamBold
WebhookTestBtn.TextSize = 11
WebhookTestBtn.Parent = WebhookBody
Instance.new("UICorner", WebhookTestBtn).CornerRadius = UDim.new(0, 6)

local WebhookReportBtn = Instance.new("TextButton")
WebhookReportBtn.Size = UDim2.new(0.27, -6, 0, 32)
WebhookReportBtn.Position = UDim2.new(0.73, 4, 0, 36)
WebhookReportBtn.BackgroundColor3 = Color3.fromRGB(45, 130, 175)
WebhookReportBtn.Text = "📊 Stats"
WebhookReportBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
WebhookReportBtn.Font = Enum.Font.GothamBold
WebhookReportBtn.TextSize = 11
WebhookReportBtn.Parent = WebhookBody
Instance.new("UICorner", WebhookReportBtn).CornerRadius = UDim.new(0, 6)

local function refreshWebhookButton()
    if Config.WebhookEnabled then
        WebhookToggleBtn.BackgroundColor3 = Color3.fromRGB(40, 165, 95)
        WebhookToggleBtn.Text = "Báo Discord: BẬT"
    else
        WebhookToggleBtn.BackgroundColor3 = Color3.fromRGB(185, 60, 60)
        WebhookToggleBtn.Text = "Báo Discord: TẮT"
    end
end
refreshWebhookButton()

WebhookInput.FocusLost:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    WebhookInput.Text = Config.WebhookUrl
    saveConfig()
end)

WebhookToggleBtn.MouseButton1Click:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    Config.WebhookEnabled = not Config.WebhookEnabled
    saveConfig()
    refreshWebhookButton()
end)

WebhookTestBtn.MouseButton1Click:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    saveConfig()
    WebhookTestBtn.Text = "⏳..."
    task.spawn(function()
        local ok = sendDiscordWebhook(
            "✅ Kết Nối Webhook Thành Công!",
            "Bot đã sẵn sàng gửi thông báo tìm thấy Vicious Bee, hạ gục và thống kê Stinger về Discord.",
            5793266,
            true
        )
        WebhookTestBtn.Text = ok and "✅ OK!" or "❌ Lỗi!"
        task.wait(1.5)
        if WebhookTestBtn and WebhookTestBtn.Parent then
            WebhookTestBtn.Text = "📨 Test"
        end
    end)
end)

WebhookReportBtn.MouseButton1Click:Connect(function()
    Config.WebhookUrl = string.gsub(WebhookInput.Text or "", "%s+", "")
    saveConfig()
    WebhookReportBtn.Text = "⏳..."
    task.spawn(function()
        local ok = sendDiscordWebhook(
            "📊 Báo Cáo Thống Kê Farm",
            "Báo cáo thủ công dữ liệu farm Vicious Bee & Stingers hiện tại:",
            3447003,
            true
        )
        WebhookReportBtn.Text = ok and "✅ OK!" or "❌ Lỗi!"
        task.wait(1.5)
        if WebhookReportBtn and WebhookReportBtn.Parent then
            WebhookReportBtn.Text = "📊 Stats"
        end
    end)
end)

-- ================= 4. MỤC AUTO VICIOUS =================
local _, AutoViciousBody = createCollapsibleSection(4, "⚔️ AUTO VICIOUS", Color3.fromRGB(130, 210, 255), 288)

-- 4.1 Nút bật/tắt Auto Hop (AutoExec)
local AutoHopBtn = Instance.new("TextButton")
AutoHopBtn.Size = UDim2.new(1, -14, 0, 32)
AutoHopBtn.Position = UDim2.new(0, 7, 0, 2)
AutoHopBtn.Font = Enum.Font.GothamBold
AutoHopBtn.TextSize = 13
AutoHopBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
AutoHopBtn.Parent = AutoViciousBody
Instance.new("UICorner", AutoHopBtn).CornerRadius = UDim.new(0, 7)

local function refreshAutoHopButton()
    if Config.AutoHop then
        AutoHopBtn.BackgroundColor3 = Color3.fromRGB(40, 165, 95)
        AutoHopBtn.Text = "Auto Hop (AutoExec): BẬT"
    else
        AutoHopBtn.BackgroundColor3 = Color3.fromRGB(185, 60, 60)
        AutoHopBtn.Text = "Auto Hop (AutoExec): TẮT"
    end
end
refreshAutoHopButton()

-- 4.2 Nút bật/tắt Auto Kill
local AutoKillBtn = Instance.new("TextButton")
AutoKillBtn.Size = UDim2.new(1, -14, 0, 32)
AutoKillBtn.Position = UDim2.new(0, 7, 0, 39)
AutoKillBtn.Font = Enum.Font.GothamBold
AutoKillBtn.TextSize = 13
AutoKillBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
AutoKillBtn.Parent = AutoViciousBody
Instance.new("UICorner", AutoKillBtn).CornerRadius = UDim.new(0, 7)

local function refreshAutoKillButton()
    if Config.AutoKill then
        AutoKillBtn.BackgroundColor3 = Color3.fromRGB(40, 165, 95)
        AutoKillBtn.Text = "⚔️ Auto Kill: BẬT"
    else
        AutoKillBtn.BackgroundColor3 = Color3.fromRGB(185, 60, 60)
        AutoKillBtn.Text = "⚔️ Auto Kill: TẮT"
    end
end
refreshAutoKillButton()

-- 4.3 Nút Tween thủ công tới Vicious Bee
local TweenBtn = Instance.new("TextButton")
TweenBtn.Size = UDim2.new(1, -14, 0, 32)
TweenBtn.Position = UDim2.new(0, 7, 0, 76)
TweenBtn.BackgroundColor3 = Color3.fromRGB(55, 115, 235)
TweenBtn.Font = Enum.Font.GothamBold
TweenBtn.TextSize = 13
TweenBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
TweenBtn.Text = "🚀 Tween tới Vicious Bee"
TweenBtn.Parent = AutoViciousBody
Instance.new("UICorner", TweenBtn).CornerRadius = UDim.new(0, 7)

-- 4.4 Bảng tăng chỉnh tốc độ Tween
local SpeedBox = Instance.new("Frame")
SpeedBox.Size = UDim2.new(1, -14, 0, 52)
SpeedBox.Position = UDim2.new(0, 7, 0, 113)
SpeedBox.BackgroundColor3 = Color3.fromRGB(36, 40, 52)
SpeedBox.BorderSizePixel = 0
SpeedBox.Parent = AutoViciousBody
Instance.new("UICorner", SpeedBox).CornerRadius = UDim.new(0, 7)

local SpeedLabel = Instance.new("TextLabel")
SpeedLabel.Size = UDim2.new(1, -80, 0, 22)
SpeedLabel.Position = UDim2.new(0, 10, 0, 3)
SpeedLabel.BackgroundTransparency = 1
SpeedLabel.TextColor3 = Color3.fromRGB(230, 230, 230)
SpeedLabel.Font = Enum.Font.GothamSemibold
SpeedLabel.TextSize = 12
SpeedLabel.TextXAlignment = Enum.TextXAlignment.Left
SpeedLabel.Parent = SpeedBox

local MinusBtn = Instance.new("TextButton")
MinusBtn.Size = UDim2.new(0, 26, 0, 20)
MinusBtn.Position = UDim2.new(1, -64, 0, 4)
MinusBtn.BackgroundColor3 = Color3.fromRGB(50, 55, 68)
MinusBtn.Text = "-"
MinusBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
MinusBtn.Font = Enum.Font.GothamBold
MinusBtn.TextSize = 14
MinusBtn.Parent = SpeedBox
Instance.new("UICorner", MinusBtn).CornerRadius = UDim.new(0, 5)

local PlusBtn = Instance.new("TextButton")
PlusBtn.Size = UDim2.new(0, 26, 0, 20)
PlusBtn.Position = UDim2.new(1, -34, 0, 4)
PlusBtn.BackgroundColor3 = Color3.fromRGB(50, 55, 68)
PlusBtn.Text = "+"
PlusBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
PlusBtn.Font = Enum.Font.GothamBold
PlusBtn.TextSize = 14
PlusBtn.Parent = SpeedBox
Instance.new("UICorner", PlusBtn).CornerRadius = UDim.new(0, 5)

local SliderBar = Instance.new("Frame")
SliderBar.Size = UDim2.new(1, -24, 0, 8)
SliderBar.Position = UDim2.new(0, 12, 0, 33)
SliderBar.BackgroundColor3 = Color3.fromRGB(55, 60, 75)
SliderBar.BorderSizePixel = 0
SliderBar.Parent = SpeedBox
Instance.new("UICorner", SliderBar).CornerRadius = UDim.new(1, 0)

local SliderFill = Instance.new("Frame")
SliderFill.Size = UDim2.new(0.5, 0, 1, 0)
SliderFill.BackgroundColor3 = Color3.fromRGB(65, 145, 255)
SliderFill.BorderSizePixel = 0
SliderFill.Parent = SliderBar
Instance.new("UICorner", SliderFill).CornerRadius = UDim.new(1, 0)

local SliderKnob = Instance.new("Frame")
SliderKnob.Size = UDim2.new(0, 16, 0, 16)
SliderKnob.Position = UDim2.new(0.5, -8, 0.5, -8)
SliderKnob.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
SliderKnob.BorderSizePixel = 0
SliderKnob.Parent = SliderBar
Instance.new("UICorner", SliderKnob).CornerRadius = UDim.new(1, 0)

-- 4.5 Bảng chỉnh thời gian chờ (Chờ quét & Chờ Hop)
local DelayRow = Instance.new("Frame")
DelayRow.Size = UDim2.new(1, -14, 0, 46)
DelayRow.Position = UDim2.new(0, 7, 0, 170)
DelayRow.BackgroundTransparency = 1
DelayRow.Parent = AutoViciousBody

local function createDelayControl(parent, posX, widthScale, titleText)
    local box = Instance.new("Frame")
    box.Size = UDim2.new(widthScale, -3, 1, 0)
    box.Position = UDim2.new(posX, posX > 0 and 3 or 0, 0, 0)
    box.BackgroundColor3 = Color3.fromRGB(36, 40, 52)
    box.BorderSizePixel = 0
    box.Parent = parent
    Instance.new("UICorner", box).CornerRadius = UDim.new(0, 7)

    local lbl = Instance.new("TextLabel")
    lbl.Size = UDim2.new(1, -8, 0, 18)
    lbl.Position = UDim2.new(0, 4, 0, 3)
    lbl.BackgroundTransparency = 1
    lbl.Text = titleText
    lbl.TextColor3 = Color3.fromRGB(210, 215, 230)
    lbl.Font = Enum.Font.GothamSemibold
    lbl.TextSize = 11
    lbl.Parent = box

    local subBtn = Instance.new("TextButton")
    subBtn.Size = UDim2.new(0, 28, 0, 18)
    subBtn.Position = UDim2.new(0, 8, 0, 23)
    subBtn.BackgroundColor3 = Color3.fromRGB(50, 55, 68)
    subBtn.Text = "-"
    subBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    subBtn.Font = Enum.Font.GothamBold
    subBtn.TextSize = 13
    subBtn.Parent = box
    Instance.new("UICorner", subBtn).CornerRadius = UDim.new(0, 5)

    local valLbl = Instance.new("TextLabel")
    valLbl.Size = UDim2.new(1, -72, 0, 18)
    valLbl.Position = UDim2.new(0, 36, 0, 23)
    valLbl.BackgroundTransparency = 1
    valLbl.TextColor3 = Color3.fromRGB(130, 220, 255)
    valLbl.Font = Enum.Font.GothamBold
    valLbl.TextSize = 12
    valLbl.Parent = box

    local addBtn = Instance.new("TextButton")
    addBtn.Size = UDim2.new(0, 28, 0, 18)
    addBtn.Position = UDim2.new(1, -36, 0, 23)
    addBtn.BackgroundColor3 = Color3.fromRGB(50, 55, 68)
    addBtn.Text = "+"
    addBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    addBtn.Font = Enum.Font.GothamBold
    addBtn.TextSize = 13
    addBtn.Parent = box
    Instance.new("UICorner", addBtn).CornerRadius = UDim.new(0, 5)

    return valLbl, subBtn, addBtn
end

local ScanValLabel, ScanMinusBtn, ScanPlusBtn = createDelayControl(DelayRow, 0, 0.5, "⏱️ Chờ quét map")
local HopValLabel, HopMinusBtn, HopPlusBtn = createDelayControl(DelayRow, 0.5, 0.5, "⏳ Chờ Hop server")

local function refreshDelayLabels()
    ScanValLabel.Text = tostring(Config.ScanDelay) .. "s"
    HopValLabel.Text = tostring(Config.HopDelay) .. "s"
end
refreshDelayLabels()

ScanMinusBtn.MouseButton1Click:Connect(function()
    Config.ScanDelay = math.clamp(Config.ScanDelay - 1, MIN_SCAN_DELAY, MAX_SCAN_DELAY)
    refreshDelayLabels()
    saveConfig()
end)
ScanPlusBtn.MouseButton1Click:Connect(function()
    Config.ScanDelay = math.clamp(Config.ScanDelay + 1, MIN_SCAN_DELAY, MAX_SCAN_DELAY)
    refreshDelayLabels()
    saveConfig()
end)

HopMinusBtn.MouseButton1Click:Connect(function()
    Config.HopDelay = math.clamp(Config.HopDelay - 1, MIN_HOP_DELAY, MAX_HOP_DELAY)
    refreshDelayLabels()
    saveConfig()
end)
HopPlusBtn.MouseButton1Click:Connect(function()
    Config.HopDelay = math.clamp(Config.HopDelay + 1, MIN_HOP_DELAY, MAX_HOP_DELAY)
    refreshDelayLabels()
    saveConfig()
end)

-- 4.6 Ô Hop Server riêng lẻ ở dưới cùng trong mục AUTO VICIOUS
local ManualHopBtn = Instance.new("TextButton")
ManualHopBtn.Size = UDim2.new(1, -14, 0, 34)
ManualHopBtn.Position = UDim2.new(0, 7, 0, 222)
ManualHopBtn.BackgroundColor3 = Color3.fromRGB(225, 130, 35)
ManualHopBtn.Font = Enum.Font.GothamBold
ManualHopBtn.TextSize = 13
ManualHopBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
ManualHopBtn.Text = "🔄 Hop Server Ngay (1 Lần)"
ManualHopBtn.Parent = AutoViciousBody
Instance.new("UICorner", ManualHopBtn).CornerRadius = UDim.new(0, 7)

updateMainFrameHeight()

-- Xử lý thanh chỉnh tốc độ
local function setTweenSpeed(newSpeed, shouldSave)
    Config.TweenSpeed = math.clamp(math.floor(newSpeed + 0.5), MIN_SPEED, MAX_SPEED)
    local ratio = (Config.TweenSpeed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)
    SliderFill.Size = UDim2.new(ratio, 0, 1, 0)
    SliderKnob.Position = UDim2.new(ratio, -8, 0.5, -8)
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

MinusBtn.MouseButton1Click:Connect(function()
    setTweenSpeed(Config.TweenSpeed - 5, true)
end)
PlusBtn.MouseButton1Click:Connect(function()
    setTweenSpeed(Config.TweenSpeed + 5, true)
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
                StatusLabel.TextColor3 = Color3.fromRGB(255, 110, 110)
                return
            end
            StatusLabel.Text = string.format("Trạng thái: Hop server sau %ds...", sec)
            StatusLabel.TextColor3 = Color3.fromRGB(255, 195, 90)
            task.wait(1)
        end
    end

    saveVisitedServer(game.JobId)
    local visited = getVisitedServers()
    local cursor = ""

    while isManual or Config.AutoHop do
        StatusLabel.Text = "Trạng thái: Đang lấy danh sách server..."
        StatusLabel.TextColor3 = Color3.fromRGB(255, 190, 80)
        if isManual then
            ManualHopBtn.Text = "⏳ Đang tìm server..."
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
                            ManualHopBtn.Text = "⏳ Đang chuyển server..."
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
local function updateRadar()
    if isClaimingHive then
        StatusLabel.Text = "Trạng thái: Đang bay ra Claim Hive..."
        StatusLabel.TextColor3 = Color3.fromRGB(255, 220, 100)
        return findVicious()
    end

    local found, vType, vPos = findVicious()
    if found and vPos then
        local field = getFieldName(vPos)
        FieldLabel.Text = "Field: " .. field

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
            StatusLabel.TextColor3 = Color3.fromRGB(255, 220, 100)
            return true, vPos
        end

        isReadyToAttack = true
        if Config.AutoKill then
            StatusLabel.Text = vType == "Thorn" and "Trạng thái: Bay lên đánh thức gai..." or "Trạng thái: Đang đánh Vicious Bee!"
        else
            StatusLabel.Text = vType == "Thorn" and "Trạng thái: Thấy Gai Vicious!" or "Trạng thái: ĐÃ THẤY VICIOUS!"
        end
        StatusLabel.TextColor3 = Color3.fromRGB(90, 255, 130)

        if Config.AutoTween and not Config.AutoKill and not isTweening then
            if not autoTweenedPos or (vPos - autoTweenedPos).Magnitude > 65 then
                autoTweenedPos = vPos
                TweenBtn.Text = "⏹ Đang tự bay... (Bấm để dừng)"
                tweenToPosition(vPos, function()
                    TweenBtn.Text = "🚀 Tween tới Vicious Bee"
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
        StatusLabel.TextColor3 = Color3.fromRGB(255, 110, 110)
        FieldLabel.Text = "Field: Không có"
        return false, nil
    end
end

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

-- ================= SỰ KIỆN CÁC NÚT BẤM & MENU "..." =================
AutoTweenBtn.MouseButton1Click:Connect(function()
    Config.AutoTween = not Config.AutoTween
    saveConfig()
    refreshAutoTweenButton()
    if Config.AutoTween then
        autoTweenedPos = nil
        updateRadar()
    elseif isTweening then
        stopTween()
        TweenBtn.Text = "🚀 Tween tới Vicious Bee"
    end
end)

AutoClaimBtn.MouseButton1Click:Connect(function()
    Config.AutoClaimHive = not Config.AutoClaimHive
    saveConfig()
    refreshAutoClaimButton()
    if Config.AutoClaimHive and not getPlayerHive() and findVicious() then
        task.spawn(function()
            flyAndClaimHive(false)
            updateRadar()
        end)
    else
        updateRadar()
    end
end)

ClaimNowOption.MouseButton1Click:Connect(function()
    MorePanel.Visible = false
    MoreBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
    task.spawn(function()
        StatusLabel.Text = "Trạng thái: Đang bay ra Claim Hive..."
        flyAndClaimHive(true)
        updateRadar()
    end)
end)

ClearCacheOption.MouseButton1Click:Connect(function()
    MorePanel.Visible = false
    MoreBtn.BackgroundColor3 = Color3.fromRGB(48, 53, 68)
    if writefile then
        pcall(function()
            writefile(VISITED_FILE, HttpService:JSONEncode({ timestamp = os.time(), servers = {} }))
        end)
    end
    ClearCacheOption.Text = "✅ Đã xóa Cache!"
    task.wait(1.2)
    ClearCacheOption.Text = "🧹 Xóa Cache Server Hop"
end)

CloseMenuOption.MouseButton1Click:Connect(function()
    Config.AutoHop = false
    Config.AutoKill = false
    saveStats()
    stopTween()
    ScreenGui:Destroy()
end)

AutoHopBtn.MouseButton1Click:Connect(function()
    Config.AutoHop = not Config.AutoHop
    saveConfig()
    refreshAutoHopButton()
    local found = updateRadar()
    if Config.AutoHop and not found then
        task.spawn(function() startServerHop(false) end)
    end
end)

AutoKillBtn.MouseButton1Click:Connect(function()
    Config.AutoKill = not Config.AutoKill
    saveConfig()
    refreshAutoKillButton()
    updateRadar()
end)

TweenBtn.MouseButton1Click:Connect(function()
    if isTweening then
        stopTween()
        TweenBtn.Text = "🚀 Tween tới Vicious Bee"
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
                TweenBtn.Text = "⏹ Đang bay... (Bấm để dừng)"
                tweenToPosition(latestPos, function()
                    TweenBtn.Text = "🚀 Tween tới Vicious Bee"
                end)
            end
        end)
    else
        TweenBtn.Text = "❌ Không tìm thấy Vicious!"
        task.wait(1.5)
        TweenBtn.Text = "🚀 Tween tới Vicious Bee"
    end
end)

ManualHopBtn.MouseButton1Click:Connect(function()
    task.spawn(function()
        startServerHop(true)
    end)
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
        StatusLabel.TextColor3 = Color3.fromRGB(255, 220, 100)
        task.wait(1)
    end

    local found, _, vPos = findVicious()

    if found then
        FieldLabel.Text = "Field: " .. getFieldName(vPos)
        local sound = Instance.new("Sound")
        sound.SoundId = "rbxassetid://4590662766"
        sound.Volume = 2
        sound.Parent = workspace
        sound:Play()
        game:GetService("Debris"):AddItem(sound, 5)

        if Config.AutoClaimHive and not getPlayerHive() then
            StatusLabel.Text = "Trạng thái: Thấy Vicious -> Bay Claim Hive..."
            StatusLabel.TextColor3 = Color3.fromRGB(255, 220, 100)
            flyAndClaimHive(false)
        end

        isReadyToAttack = true
        updateRadar()
    else
        StatusLabel.Text = Config.AutoHop and "Trạng thái: Không có Vicious -> Đang Hop..." or "Trạng thái: Không có Vicious Bee"
        StatusLabel.TextColor3 = Color3.fromRGB(255, 110, 110)
        FieldLabel.Text = "Field: Không có"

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
