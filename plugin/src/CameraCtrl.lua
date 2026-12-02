--!nocheck
-- CameraCtrl: manages all Edit-mode camera modes ("shot", "free", "freecam", "follow") and the 3D shot camera gizmo.
-- Edit-mode safe: guards Ctrl shortcuts and focused TextBoxes, cleans up all connections and gizmo parts on stop/unload.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Selection = game:GetService("Selection")

local Camera = require(script.Parent.Camera)

local CameraCtrl = {
	mode = "shot", -- "shot" | "free" | "freecam" | "follow"
	gizmoOn = false,

	-- Freecam tunables
	freeSpeed = 24, -- studs/s
	freeSmooth = 0.82, -- 0 (instant) .. 0.96 (cinematic float)
	freeFov = 46,
	freeRoll = 0, -- degrees

	-- Follow-actor tunables
	followTarget = "selected", -- "selected" or actor id
	followPreset = "3/4", -- "3/4" | "Front" | "Side" | "Back" | "Close" | "Wide"
	followDist = 8.5,
	followHeight = 3.6,
	followYaw = 28, -- degrees relative to actor facing
	followPitch = -4, -- degrees
	followFov = 42,
	followSmooth = 0.85,

	onChange = nil, -- optional callback() when mode / fov / speed / roll updates from viewport input
}

CameraCtrl.MODES = { "shot", "free", "freecam", "follow" }
CameraCtrl.FOLLOW_PRESETS = {
	{ name = "3/4", dist = 8.5, height = 3.6, yaw = 28, pitch = -4, fov = 42 },
	{ name = "Front", dist = 7.5, height = 3.8, yaw = 0, pitch = -2, fov = 42 },
	{ name = "Side", dist = 8.5, height = 3.5, yaw = 90, pitch = -3, fov = 44 },
	{ name = "Back", dist = 9.0, height = 4.4, yaw = 180, pitch = -10, fov = 50 },
	{ name = "Close", dist = 4.2, height = 4.3, yaw = 14, pitch = 0, fov = 32 },
	{ name = "Wide", dist = 16.0, height = 5.2, yaw = 35, pitch = -10, fov = 56 },
}

local savedCamType = Enum.CameraType.Fixed
local renderConn, wheelConn
local getFollowCF -- callback(targetId) -> CFrame? set by Player

-- Freecam state (world space)
local fcPos = Vector3.zero
local fcVel = Vector3.zero
local fcYaw, fcPitch = 0, 0
local fcTargetYaw, fcTargetPitch = 0, 0
local fcRollCur = 0
local fcFovCur = 46
local rmbDown = false
local lastMouse = Vector2.zero

-- Follow state (smoothed world space)
local flPos, flLook
local flRmbDown = false
local flLastMouse = Vector2.zero

-- 3D Gizmo pool (Archivable = false, never saved to place)
local gizmoFolder
local gizmoParts

local function notify()
	if CameraCtrl.onChange then
		CameraCtrl.onChange()
	end
end

local function dampFactor(smooth, dt)
	local s = math.clamp(smooth, 0, 0.97)
	if s <= 0.01 then return 1 end
	-- smooth 0.85 -> ~11 rad/s response; smooth 0.95 -> ~3.5 rad/s cinematic glide
	local speed = (1 - s) * 70 + 1.2
	return 1 - math.exp(-speed * math.min(dt, 0.1))
end

local function syncFreecamFromCurrent()
	local cam = workspace.CurrentCamera
	if not cam then return end
	local cf = cam.CFrame
	local rx, ry, rz = cf:ToEulerAnglesYXZ()
	fcPos = cf.Position
	fcVel = Vector3.zero
	fcYaw, fcPitch = ry, math.clamp(rx, -1.48, 1.48)
	fcTargetYaw, fcTargetPitch = fcYaw, fcPitch
	fcRollCur = math.deg(rz)
	CameraCtrl.freeRoll = math.round(fcRollCur * 10) / 10
	fcFovCur = math.clamp(cam.FieldOfView, 15, 110)
	CameraCtrl.freeFov = math.round(fcFovCur)
	rmbDown = false
end

local function stopLoops()
	if renderConn then
		renderConn:Disconnect()
		renderConn = nil
	end
	if wheelConn then
		wheelConn:Disconnect()
		wheelConn = nil
	end
	rmbDown = false
	flRmbDown = false
end

local function ctrlHeld()
	return UserInputService:IsKeyDown(Enum.KeyCode.LeftControl)
		or UserInputService:IsKeyDown(Enum.KeyCode.RightControl)
end

local function altHeld()
	return UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt)
		or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt)
end

local function startFreecamLoop()
	stopLoops()
	syncFreecamFromCurrent()
	local cam = workspace.CurrentCamera
	if cam then cam.CameraType = Enum.CameraType.Scriptable end

	wheelConn = UserInputService.InputChanged:Connect(function(input)
		if CameraCtrl.mode ~= "freecam" then return end
		if UserInputService:GetFocusedTextBox() then return end
		if input.UserInputType == Enum.UserInputType.MouseWheel then
			local dz = input.Position.Z
			if dz == 0 then return end
			if altHeld() then
				CameraCtrl.freeFov = math.clamp(CameraCtrl.freeFov - dz * 3, 15, 110)
			else
				local mult = if dz > 0 then 1.18 else 1 / 1.18
				CameraCtrl.freeSpeed = math.clamp(math.round(CameraCtrl.freeSpeed * mult * 10) / 10, 2, 160)
			end
			notify()
		end
	end)

	renderConn = RunService.RenderStepped:Connect(function(dt)
		if CameraCtrl.mode ~= "freecam" then return end
		local c = workspace.CurrentCamera
		if not c then return end
		if c.CameraType ~= Enum.CameraType.Scriptable then
			c.CameraType = Enum.CameraType.Scriptable
		end

		local typing = UserInputService:GetFocusedTextBox() ~= nil
		local ctrl = ctrlHeld()

		-- RMB drag to look (works in Edit viewport without requiring mouse lock)
		local rmb = UserInputService:IsMouseButtonPressed(Enum.UserInputType.MouseButton2)
		if rmb and not typing then
			local m = UserInputService:GetMouseLocation()
			if rmbDown then
				local d = m - lastMouse
				local sens = 0.0042 * (fcFovCur / 50)
				fcTargetYaw -= d.X * sens
				fcTargetPitch = math.clamp(fcTargetPitch - d.Y * sens, -1.48, 1.48)
			end
			lastMouse = m
			rmbDown = true
		else
			rmbDown = false
		end

		-- Keyboard movement & roll (skip when typing or holding Ctrl for Studio shortcuts)
		local move = Vector3.zero
		if not typing and not ctrl then
			if UserInputService:IsKeyDown(Enum.KeyCode.W) then move += Vector3.new(0, 0, -1) end
			if UserInputService:IsKeyDown(Enum.KeyCode.S) then move += Vector3.new(0, 0, 1) end
			if UserInputService:IsKeyDown(Enum.KeyCode.A) then move += Vector3.new(-1, 0, 0) end
			if UserInputService:IsKeyDown(Enum.KeyCode.D) then move += Vector3.new(1, 0, 0) end
			if UserInputService:IsKeyDown(Enum.KeyCode.E) then move += Vector3.new(0, 1, 0) end
			if UserInputService:IsKeyDown(Enum.KeyCode.Q) then move += Vector3.new(0, -1, 0) end

			local rollDelta = 0
			if UserInputService:IsKeyDown(Enum.KeyCode.Z) then rollDelta += 45 * dt end
			if UserInputService:IsKeyDown(Enum.KeyCode.X) then rollDelta -= 45 * dt end
			if rollDelta ~= 0 then
				CameraCtrl.freeRoll = math.clamp(math.round((CameraCtrl.freeRoll + rollDelta) * 10) / 10, -45, 45)
				notify()
			end
			if UserInputService:IsKeyDown(Enum.KeyCode.R) and math.abs(CameraCtrl.freeRoll) > 0.05 then
				CameraCtrl.freeRoll = 0
				notify()
			end
		end

		local kRot = dampFactor(CameraCtrl.freeSmooth * 0.72, dt)
		local kMove = dampFactor(CameraCtrl.freeSmooth, dt)
		fcYaw += (fcTargetYaw - fcYaw) * kRot
		fcPitch += (fcTargetPitch - fcPitch) * kRot
		fcRollCur += (CameraCtrl.freeRoll - fcRollCur) * kRot
		fcFovCur += (CameraCtrl.freeFov - fcFovCur) * kRot

		local rotCF = CFrame.fromEulerAnglesYXZ(fcPitch, fcYaw, math.rad(fcRollCur))
		local speed = CameraCtrl.freeSpeed
		if not typing and UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) then
			speed *= 0.25
		elseif not typing and altHeld() then
			speed *= 2.5
		end
		local wishVel = Vector3.zero
		if move.Magnitude > 0 then
			local dir = move.Unit
			-- Horizontal forward/right relative to camera look; E/Q pure world Y for clean crane shots
			local flat = rotCF:VectorToWorldSpace(Vector3.new(dir.X, 0, dir.Z))
			wishVel = (flat + Vector3.new(0, dir.Y, 0)) * speed
		end
		fcVel = fcVel:Lerp(wishVel, kMove)
		fcPos += fcVel * math.min(dt, 0.1)

		c.CFrame = CFrame.new(fcPos) * rotCF
		c.Focus = c.CFrame * CFrame.new(0, 0, -12)
		c.FieldOfView = math.clamp(fcFovCur, 15, 110)
	end)
end

local function startFollowLoop()
	stopLoops()
	flPos, flLook = nil, nil
	local cam = workspace.CurrentCamera
	if cam then cam.CameraType = Enum.CameraType.Scriptable end

	wheelConn = UserInputService.InputChanged:Connect(function(input)
		if CameraCtrl.mode ~= "follow" then return end
		if UserInputService:GetFocusedTextBox() then return end
		if input.UserInputType == Enum.UserInputType.MouseWheel then
			local dz = input.Position.Z
			if dz == 0 then return end
			if altHeld() then
				CameraCtrl.followFov = math.clamp(CameraCtrl.followFov - dz * 3, 18, 90)
			else
				CameraCtrl.followDist = math.clamp(math.round((CameraCtrl.followDist - dz * 0.8) * 10) / 10, 2.5, 40)
			end
			notify()
		end
	end)

	renderConn = RunService.RenderStepped:Connect(function(dt)
		if CameraCtrl.mode ~= "follow" then return end
		local c = workspace.CurrentCamera
		if not c then return end
		if c.CameraType ~= Enum.CameraType.Scriptable then
			c.CameraType = Enum.CameraType.Scriptable
		end

		local typing = UserInputService:GetFocusedTextBox() ~= nil
		local rmb = UserInputService:IsMouseButtonPressed(Enum.UserInputType.MouseButton2)
		if rmb and not typing then
			local m = UserInputService:GetMouseLocation()
			if flRmbDown then
				local d = m - flLastMouse
				CameraCtrl.followYaw = ((CameraCtrl.followYaw - d.X * 0.35 + 180) % 360) - 180
				CameraCtrl.followPitch = math.clamp(CameraCtrl.followPitch - d.Y * 0.25, -55, 55)
				notify()
			end
			flLastMouse = m
			flRmbDown = true
		else
			flRmbDown = false
		end

		local actorCF = getFollowCF and getFollowCF(CameraCtrl.followTarget)
		if not actorCF then return end

		-- Actor faces +Z in engine space (LookVector in Roblox is -Z; our actorCF has feet + engine yaw)
		-- In Actors.lua: actorCF is origin * pos * rot; Roblox Head LookVector is -Z of actorCF, face is +Z? Let's use actorCF directly:
		-- In Actors.lua, engine +Z maps to Roblox -Z? Check: CFrame.lookAt(pos, target) -> engine faces +Z, Actors.place rotates so actor front is +Z of actorCF.
		local lookTarget = actorCF:PointToWorldSpace(Vector3.new(0, CameraCtrl.followHeight, 0))
		local yawRad = math.rad(CameraCtrl.followYaw)
		local pitchRad = math.rad(CameraCtrl.followPitch)
		local horiz = math.cos(pitchRad) * CameraCtrl.followDist
		local vert = -math.sin(pitchRad) * CameraCtrl.followDist
		local localOffset = Vector3.new(math.sin(yawRad) * horiz, CameraCtrl.followHeight + vert, math.cos(yawRad) * horiz)
		local goalPos = actorCF:PointToWorldSpace(localOffset)

		local k = dampFactor(CameraCtrl.followSmooth, dt)
		if not flPos then
			flPos, flLook = goalPos, lookTarget
		else
			flPos = flPos:Lerp(goalPos, k)
			flLook = flLook:Lerp(lookTarget, k)
		end
		c.CFrame = CFrame.lookAt(flPos, flLook)
		c.Focus = CFrame.new(flLook)
		c.FieldOfView = c.FieldOfView + (CameraCtrl.followFov - c.FieldOfView) * k
	end)
end

function CameraCtrl.setFollowProvider(fn)
	getFollowCF = fn
end

function CameraCtrl.setSavedCameraType(t)
	savedCamType = t or Enum.CameraType.Fixed
end

function CameraCtrl.setMode(mode)
	if not table.find(CameraCtrl.MODES, mode) then mode = "shot" end
	if CameraCtrl.mode == mode then return end
	CameraCtrl.mode = mode
	stopLoops()
	local cam = workspace.CurrentCamera
	if mode == "free" then
		if cam then
			cam.CameraType = savedCamType
			CameraCtrl.freeFov = math.round(cam.FieldOfView)
		end
	elseif mode == "freecam" then
		startFreecamLoop()
	elseif mode == "follow" then
		startFollowLoop()
	elseif mode == "shot" then
		CameraCtrl.clearGizmo()
	end
	notify()
end

function CameraCtrl.cycleMode()
	local i = table.find(CameraCtrl.MODES, CameraCtrl.mode) or 1
	CameraCtrl.setMode(CameraCtrl.MODES[i % #CameraCtrl.MODES + 1])
	return CameraCtrl.mode
end

function CameraCtrl.applyFollowPreset(presetName)
	for _, p in CameraCtrl.FOLLOW_PRESETS do
		if p.name == presetName then
			CameraCtrl.followPreset = p.name
			CameraCtrl.followDist = p.dist
			CameraCtrl.followHeight = p.height
			CameraCtrl.followYaw = p.yaw
			CameraCtrl.followPitch = p.pitch
			CameraCtrl.followFov = p.fov
			notify()
			return
		end
	end
end

function CameraCtrl.setFov(fov)
	fov = math.clamp(math.round(fov), 15, 110)
	local cam = workspace.CurrentCamera
	if CameraCtrl.mode == "freecam" then
		CameraCtrl.freeFov = fov
	elseif CameraCtrl.mode == "follow" then
		CameraCtrl.followFov = fov
	elseif CameraCtrl.mode == "free" then
		CameraCtrl.freeFov = fov
		if cam then cam.FieldOfView = fov end
	end
	notify()
end

function CameraCtrl.getFov()
	local cam = workspace.CurrentCamera
	if CameraCtrl.mode == "freecam" then return CameraCtrl.freeFov end
	if CameraCtrl.mode == "follow" then return CameraCtrl.followFov end
	return cam and math.round(cam.FieldOfView) or 46
end

function CameraCtrl.resetRoll()
	CameraCtrl.freeRoll = 0
	local cam = workspace.CurrentCamera
	if cam and CameraCtrl.mode == "free" then
		local pos = cam.CFrame.Position
		local look = cam.CFrame.LookVector
		cam.CFrame = CFrame.lookAt(pos, pos + look, Vector3.yAxis)
	end
	notify()
end

--- Teleports the current Free / Freecam camera directly to a world CFrame + FOV (e.g. active shot).
function CameraCtrl.teleportTo(worldCF, fov)
	local cam = workspace.CurrentCamera
	if not cam then return end
	if CameraCtrl.mode == "shot" then
		CameraCtrl.setMode("free")
	elseif CameraCtrl.mode == "follow" then
		CameraCtrl.setMode("freecam")
	end
	cam.CFrame = worldCF
	if fov then cam.FieldOfView = math.clamp(fov, 15, 110) end
	if CameraCtrl.mode == "freecam" then
		syncFreecamFromCurrent()
	elseif CameraCtrl.mode == "free" and fov then
		CameraCtrl.freeFov = math.round(fov)
	end
	notify()
end

--- Frames a Model or CFrame nicely in 9:16 portrait view (switches to free if currently locked in shot mode).
function CameraCtrl.focusTarget(modelOrCF)
	if not modelOrCF then return false end
	local center, front
	if typeof(modelOrCF) == "CFrame" then
		center = modelOrCF:PointToWorldSpace(Vector3.new(0, 3.6, 0))
		front = modelOrCF:VectorToWorldSpace(Vector3.new(0.45, 0.08, 1)).Unit
	elseif typeof(modelOrCF) == "Instance" and modelOrCF:IsA("Model") then
		local head = modelOrCF:FindFirstChild("Head")
		local hrp = modelOrCF:FindFirstChild("HumanoidRootPart") or modelOrCF:FindFirstChild("Torso")
		if head and head:IsA("BasePart") then
			center = head.Position - Vector3.new(0, 0.7, 0)
			front = (head.CFrame.LookVector * 0.9 + head.CFrame.RightVector * 0.35 + Vector3.new(0, 0.08, 0)).Unit
		elseif hrp and hrp:IsA("BasePart") then
			center = hrp.Position + Vector3.new(0, 0.6, 0)
			front = (hrp.CFrame.LookVector * 0.9 + hrp.CFrame.RightVector * 0.35).Unit
		else
			local cf, size = modelOrCF:GetBoundingBox()
			center = cf.Position
			front = Vector3.new(0.4, 0.15, 1).Unit
			local dist = math.max(size.Magnitude * 1.1, 6)
			CameraCtrl.teleportTo(CFrame.lookAt(center + front * dist, center), 42)
			return true
		end
	else
		return false
	end
	local goalCF = CFrame.lookAt(center + front * 8.5, center)
	CameraCtrl.teleportTo(goalCF, 42)
	return true
end

------------------------------------------------------------------ 3D Shot Camera Gizmo

local function makeGizmoPart(name, size, color, transparency, shape)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Transparency = transparency
	p.Material = Enum.Material.Neon
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Archivable = false
	if shape then p.Shape = shape end
	return p
end

local function ensureGizmo()
	if gizmoFolder and gizmoFolder.Parent and gizmoParts then return gizmoParts end
	CameraCtrl.clearGizmo()
	gizmoFolder = Instance.new("Folder")
	gizmoFolder.Name = "_ShortsCutsceneGizmo"
	gizmoFolder.Archivable = false

	local body = makeGizmoPart("CamBody", Vector3.new(0.9, 0.65, 1.2), Color3.fromRGB(56, 189, 248), 0.15)
	local lens = makeGizmoPart("CamLens", Vector3.new(0.5, 0.45, 0.5), Color3.fromRGB(224, 242, 254), 0.1)
	local target = makeGizmoPart("CamTarget", Vector3.new(0.45, 0.45, 0.45), Color3.fromRGB(251, 191, 36), 0.15, Enum.PartType.Ball)
	local sight = makeGizmoPart("SightLine", Vector3.new(0.06, 0.06, 1), Color3.fromRGB(251, 191, 36), 0.45)
	local path = makeGizmoPart("MotionPath", Vector3.new(0.08, 0.08, 1), Color3.fromRGB(56, 189, 248), 0.4)
	local pStart = makeGizmoPart("ShotStart", Vector3.new(0.35, 0.35, 0.35), Color3.fromRGB(52, 211, 153), 0.1, Enum.PartType.Ball)
	local pEnd = makeGizmoPart("ShotEnd", Vector3.new(0.35, 0.35, 0.35), Color3.fromRGB(248, 113, 113), 0.1, Enum.PartType.Ball)

	for _, p in { body, lens, target, sight, path, pStart, pEnd } do
		p.Parent = gizmoFolder
	end
	gizmoFolder.Parent = workspace
	gizmoParts = { body = body, lens = lens, target = target, sight = sight, path = path, pStart = pStart, pEnd = pEnd }
	return gizmoParts
end

local function placeBeam(part, a, b)
	local delta = b - a
	local len = delta.Magnitude
	if len < 0.05 then
		part.Transparency = 1
		return
	end
	part.Transparency = 0.4
	part.Size = Vector3.new(part.Size.X, part.Size.Y, len)
	part.CFrame = CFrame.lookAt(a:Lerp(b, 0.5), b)
end

function CameraCtrl.setGizmo(on)
	CameraCtrl.gizmoOn = on and true or false
	if not CameraCtrl.gizmoOn then
		CameraCtrl.clearGizmo()
	end
	notify()
end

function CameraCtrl.updateGizmo(scene, frame, origin)
	if not CameraCtrl.gizmoOn or CameraCtrl.mode == "shot" or not scene or not scene.cameraShots or #scene.cameraShots == 0 then
		CameraCtrl.clearGizmo()
		return
	end
	local idx = Camera.activeIndex(scene.cameraShots, frame)
	local s = scene.cameraShots[idx]
	if not s then
		CameraCtrl.clearGizmo()
		return
	end
	local cf, _ = Camera.evaluate(scene.cameraShots, frame)
	if not cf then return end
	local pos, tgt = Camera.shotPose(s, frame)
	local g = ensureGizmo()

	local worldCam = origin * cf
	local worldTgt = origin:PointToWorldSpace(tgt)
	local worldFrom = origin:PointToWorldSpace(Vector3.new(s.fromPos[1], s.fromPos[2], s.fromPos[3]))
	local worldTo = origin:PointToWorldSpace(Vector3.new(s.toPos[1], s.toPos[2], s.toPos[3]))

	g.body.CFrame = worldCam
	g.lens.CFrame = worldCam * CFrame.new(0, 0, -0.75)
	g.target.CFrame = CFrame.new(worldTgt)
	placeBeam(g.sight, worldCam.Position, worldTgt)
	g.pStart.CFrame = CFrame.new(worldFrom)
	g.pEnd.CFrame = CFrame.new(worldTo)
	placeBeam(g.path, worldFrom, worldTo)
end

function CameraCtrl.clearGizmo()
	if gizmoFolder then
		gizmoFolder:Destroy()
		gizmoFolder = nil
	end
	gizmoParts = nil
end

function CameraCtrl.stop()
	stopLoops()
	CameraCtrl.clearGizmo()
	if CameraCtrl.mode ~= "shot" then
		CameraCtrl.mode = "shot"
		notify()
	end
end

--- Helper to find selected ShortsCast actor id (shared by follow/UI)
function CameraCtrl.selectedActorId()
	for _, s in Selection:Get() do
		local m = s:FindFirstAncestorOfClass("Model") or s
		while m and m.Parent and m.Parent.Name ~= "ShortsCast" do m = m.Parent end
		if m and m.Parent and m.Parent.Name == "ShortsCast" then return m.Name end
	end
	return nil
end

return CameraCtrl
