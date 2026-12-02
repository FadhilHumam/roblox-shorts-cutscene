--!nocheck
-- Player: Edit-mode playback. The picture is a pure function of the story frame: Player.render(frame) poses the
-- camera, cast, faces and VFX from scratch, so scrubbing, replaying and jumping always give the same image.
-- Session = everything touched since the first render; Player.stop() puts it all back.
local RunService = game:GetService("RunService")
local ContentProvider = game:GetService("ContentProvider")
local CoreGui = game:GetService("CoreGui")
local Lighting = game:GetService("Lighting")

local Camera = require(script.Parent.Camera)
local CameraCtrl = require(script.Parent.CameraCtrl)
local Actors = require(script.Parent.Actors)
local Faces = require(script.Parent.Faces)
local Importer = require(script.Parent.Importer)
local Props = require(script.Parent.Props)
local Vfx = require(script.Parent.Vfx)

local Player = {
	story = nil,
	slug = nil,
	frame = 0,
	playing = false,
	loop = true,
	sceneOnly = false, -- play / loop only the active scene
	settleOnCut = false, -- master switch for Settle holds during playback
	settleMode = "marked", -- "marked" (custom per-shot) | "rooms" (location jumps) | "all" (every shot)
	settleSeconds = 0.8, -- default hold duration (0.2..3.0s)
	settling = false,
	speed = 1,
	lookThrough = true, -- kept in sync with CameraCtrl.mode == "shot" for backwards compatibility
	activeShotIdx = 1,
	warnings = {},
	onFrame = nil, -- callback(frame) for the UI
	onFlash = nil, -- callback(flash, caption) for the overlay
	onSettle = nil, -- callback(remainingSeconds) for UI status
}

local session -- { rigs = {[id]=rig}, props = {[id]=propRig}, cam = saved camera }
local warming = false
local lastFeet = {} -- [actorId] = world CFrame of feet from latest render
local lastLimbs = {} -- [actorId] = { Head=cf, Torso=cf, ["Right Arm"]=cf, ... }
local conn
local startClock, startFrame
local settleUntil, settleFrame = 0, nil
local lockedScene, prevPlayScene, prevPlayShot, lastSettledKey = nil, nil, nil, nil

local function shotAt(scene, f)
	if not (scene and scene.cameraShots and #scene.cameraShots > 0) then return nil, nil end
	local idx = Camera.activeIndex(scene.cameraShots, f)
	return idx, scene.cameraShots[idx]
end

local function collectAssetList(rigs)
	local seen, list = {}, {}
	local function add(id)
		if type(id) == "string" and id ~= "" and not seen[id] then
			seen[id] = true
			table.insert(list, id)
		end
	end
	for _, id in Faces.allTextures() do add(id) end
	for _, id in Faces.storyTextures(Player.story) do add(id) end
	for _, rig in rigs do
		if rig.savedFace then add(rig.savedFace) end
		if rig.savedMouth then add(rig.savedMouth) end
		for _, d in rig.model:GetDescendants() do
			if d:IsA("Shirt") then
				add(d.ShirtTemplate)
			elseif d:IsA("Pants") then
				add(d.PantsTemplate)
			elseif d:IsA("ShirtGraphic") then
				add(d.Graphic)
			elseif d:IsA("Decal") or d:IsA("Texture") then
				add(d.Texture)
			elseif d:IsA("MeshPart") then
				add(d.TextureID)
			elseif d:IsA("SpecialMesh") then
				add(d.TextureId)
			elseif d:IsA("SurfaceAppearance") then
				add(d.ColorMap)
			end
		end
	end
	return list
end

local function clearWarmup()
	local stale = CoreGui:FindFirstChild("_ShortsCutsceneWarmup")
	if stale then stale:Destroy() end
end

--- Background download of all face/cast textures into cache on session start.
local function warmTextures(rigs)
	clearWarmup()
	local list = collectAssetList(rigs)
	if #list == 0 then return end
	task.spawn(function()
		pcall(function() ContentProvider:PreloadAsync(list) end)
	end)
end

local function warnOnce(msg)
	if not table.find(Player.warnings, msg) then
		table.insert(Player.warnings, msg)
		warn("[Shorts Cutscene] " .. msg)
	end
end

function Player.duration()
	if not Player.story then return 1 end
	return Player.story.durationInFrames or Player.story.scenes[#Player.story.scenes].endFrame or 1
end

function Player.sceneAt(frame)
	local scenes = Player.story.scenes
	for _, s in scenes do
		if frame >= s.startFrame and frame < s.endFrame then return s end
	end
	return scenes[#scenes]
end

function Player.origin(scene)
	local cf, found = Importer.setOrigin(scene.location)
	if not found then warnOnce("no set workspace.ShortsSets." .. tostring(scene.location) .. " (stage at world origin)") end
	return cf
end

--- Returns world CFrame, fov, shot, shotIdx, scene, origin for the active shot at frame f (defaults to current frame).
function Player.activeShotPose(f)
	if not Player.story then return nil end
	f = f or Player.frame
	local scene = Player.sceneAt(f)
	if not scene then return nil end
	local origin = Player.origin(scene)
	local cf, fov, idx = Camera.evaluate(scene.cameraShots, f)
	if not cf then return nil, nil, nil, nil, scene, origin end
	return origin * cf, fov, scene.cameraShots[idx], idx, scene, origin
end

--- Resolves an actor's current world feet CFrame (used by Follow camera and Focus).
function Player.actorFeet(targetId)
	local id = targetId
	if not id or id == "selected" then
		id = CameraCtrl.selectedActorId()
	end
	if id and lastFeet[id] then
		return lastFeet[id], id
	end
	-- Fallback to first visible actor in the current scene
	if Player.story then
		local scene = Player.sceneAt(Player.frame)
		if scene and scene.characters then
			local keys = {}
			for k in scene.characters do table.insert(keys, k) end
			table.sort(keys)
			for _, k in keys do
				if lastFeet[k] then return lastFeet[k], k end
			end
		end
	end
	for k, cf in lastFeet do
		return cf, k
	end
	return nil, nil
end

CameraCtrl.setFollowProvider(function(targetId)
	return (Player.actorFeet(targetId))
end)

--- Deterministic Lighting.ClockTime at frame f from story.timeKeys[] ({ frame, clockTime, mode = "hold"|"smooth" }).
--- Returns nil if story has no timeKeys (leaves place Lighting untouched).
function Player.clockTimeAt(f)
	local keys = Player.story and Player.story.timeKeys
	if type(keys) ~= "table" or #keys == 0 then return nil end
	local i = 1
	while i < #keys and f >= keys[i + 1].frame do i += 1 end
	local k0, k1 = keys[i], keys[i + 1]
	if k0.mode == "smooth" and k1 and f > k0.frame then
		local span = math.max(1, k1.frame - k0.frame)
		local t = math.clamp((f - k0.frame) / span, 0, 1)
		local s = t * t * (3 - 2 * t)
		-- Shortest path across midnight (e.g. 22:00 -> 06:00 moves forward +8h)
		local d = (k1.clockTime or 12) - (k0.clockTime or 12)
		if d < -12 then d += 24 elseif d > 12 then d -= 24 end
		return ((k0.clockTime or 12) + d * s) % 24
	end
	return (k0.clockTime or 12) % 24
end

local function bindPropId(propId)
	if not session then return nil end
	if session.props[propId] then return session.props[propId] end
	local pf = Props.folder(false)
	local inst = pf and pf:FindFirstChild(propId)
	if not inst then
		warnOnce("prop " .. propId .. ": not found in workspace.ShortsProps")
		return nil
	end
	local prig, err = Props.bind(inst)
	if prig then
		Props.begin(prig)
		session.props[propId] = prig
		return prig
	end
	warnOnce("prop " .. propId .. ": " .. tostring(err))
	return nil
end

local function beginSession()
	if session then return end
	local cam = workspace.CurrentCamera
	session = {
		rigs = {},
		props = {},
		cam = { cf = cam.CFrame, fov = cam.FieldOfView, type = cam.CameraType, focus = cam.Focus },
		clockTime = Lighting.ClockTime,
	}
	CameraCtrl.setSavedCameraType(cam.CameraType)
	local models, warns = Importer.bindCast(Player.story)
	for _, w in warns do warnOnce(w) end
	for id, m in models do
		local rig, err = Actors.bind(m)
		if rig then
			Faces.bind(rig)
			Actors.begin(rig)
			session.rigs[id] = rig
		else
			warnOnce("actor " .. id .. ": " .. err)
		end
	end
	for propId in (Player.story and Player.story.propTracks) or {} do
		bindPropId(propId)
	end
	warmTextures(session.rigs)
end

local function setScale(rig, s)
	if math.abs((rig.scale or 1) - s) > 1e-3 then
		pcall(function() rig.model:ScaleTo(s) end)
		rig.scale = s
	end
end

--- Poses everything for story frame f (fractional frames are fine)
function Player.render(f)
	if not Player.story then return end
	beginSession()
	Player.frame = f
	local scene = Player.sceneAt(f)
	local origin = Player.origin(scene)

	-- time of day (only write Lighting.ClockTime when value actually changed, never dirty Lighting 60x/s)
	local ct = Player.clockTimeAt(f)
	if ct ~= nil and math.abs(Lighting.ClockTime - ct) > 1e-4 then
		Lighting.ClockTime = ct
	end

	-- camera (always update cam.Focus alongside cam.CFrame so Roblox keeps mipmaps/shadows sharp at the subject)
	local cf, fov, shotIdx, stageTgt = Camera.evaluate(scene.cameraShots, f)
	Player.activeShotIdx = shotIdx or 1
	local cam = workspace.CurrentCamera
	if CameraCtrl.mode == "shot" and cf then
		if cam.CameraType ~= Enum.CameraType.Scriptable then
			cam.CameraType = Enum.CameraType.Scriptable
		end
		cam.CFrame = origin * cf
		if stageTgt then
			cam.Focus = CFrame.new(origin:PointToWorldSpace(stageTgt))
		end
		cam.FieldOfView = math.clamp(fov, 1, 120)
	end
	CameraCtrl.updateGizmo(scene, f, origin)

	-- actors
	local states, scales = {}, {}
	for id, keys in scene.characters or {} do
		if #keys > 0 then
			states[id] = Actors.evaluate(keys, f)
			local c = Player.story.cast and Player.story.cast[id]
			local base = if type(c) == "table" and type(c.scale) == "number" then c.scale else 1
			scales[id] = base * (states[id].scale or 1)
		end
	end
	local aims = Actors.resolveReach(states, scales)
	local gazes = Actors.resolveGaze(states, scales)
	local tearActors = Vfx.activeTears(scene, f)
	local parts, cfs = {}, {}
	local feet, limbsByActor = {}, {}
	for id, rig in session.rigs do
		local st = states[id]
		if st then
			local p = Actors.pose(st, aims[id])
			local actorCF = origin
				* CFrame.new(st.position[1], st.position[2], st.position[3])
				* CFrame.fromEulerAnglesXYZ(st.rotationX or 0, st.rotationY, st.rotationZ or 0)
			feet[id] = actorCF
			Faces.apply(rig, st.expression, f, gazes[id], tearActors[id], st)
			setScale(rig, scales[id])
			local placed = Actors.place(rig, p, actorCF, scales[id], parts, cfs)
			limbsByActor[id] = placed
			Faces.placeTears(rig, placed.Head, scales[id], parts, cfs)
		else
			Faces.placeTears(rig, nil, 1, parts, cfs)
			Actors.hide(rig, origin, parts, cfs)
		end
	end
	lastFeet = feet
	lastLimbs = limbsByActor
	for id in states do
		if not session.rigs[id] then warnOnce("actor " .. id .. " has no rig in workspace.ShortsCast") end
	end

	-- detachable / attachable 3D props (workspace.ShortsProps)
	local function limbWorld(actorId, limbName)
		local tbl = limbsByActor[actorId]
		return tbl and tbl[limbName] or nil
	end
	for propId, keys in Player.story.propTracks or {} do
		local prig = bindPropId(propId)
		if prig then
			local wcf = Props.evaluate(keys, f, origin, limbWorld)
			if wcf then
				Props.place(prig, wcf, parts, cfs)
			else
				Props.hide(prig, origin, parts, cfs)
			end
		end
	end

	if #parts > 0 then
		workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end

	local flash = Vfx.update(scene, f, origin, function(id) return feet[id] end)
	if Player.onFlash then
		local caption
		for _, c in Player.story.captions or {} do
			if f >= c.startFrame and f < c.endFrame then caption = c end
		end
		Player.onFlash(flash, caption)
	end
	if Player.onFrame then Player.onFrame(f) end
end

function Player.play()
	if not Player.story or Player.playing then return end
	lockedScene = Player.sceneAt(Player.frame)
	if Player.sceneOnly and lockedScene then
		if Player.frame < lockedScene.startFrame or Player.frame >= lockedScene.endFrame - 1 then
			Player.frame = lockedScene.startFrame
		end
	elseif Player.frame >= Player.duration() - 1 then
		Player.frame = 0
	end
	Player.playing = true
	Player.settling = false
	settleUntil, settleFrame = 0, nil
	startClock, startFrame = os.clock(), Player.frame
	prevPlayScene = Player.sceneAt(Player.frame)
	prevPlayShot = (shotAt(prevPlayScene, Player.frame))
	lastSettledKey = (prevPlayScene and tostring(prevPlayScene.id) or "") .. "#" .. tostring(prevPlayShot)

	conn = RunService.RenderStepped:Connect(function()
		local now = os.clock()
		-- If currently holding on a shot/scene cut to let lighting & mipmaps settle
		if settleUntil > 0 then
			local rem = settleUntil - now
			if rem > 0 then
				startClock, startFrame = now, settleFrame
				Player.render(settleFrame)
				if Player.onSettle then Player.onSettle(rem) end
				return
			else
				local resumeF = settleFrame
				settleUntil = 0
				Player.settling = false
				startClock, startFrame = now, resumeF
				settleFrame = nil
				prevPlayScene = Player.sceneAt(resumeF)
				prevPlayShot = (shotAt(prevPlayScene, resumeF))
				if Player.onSettle then Player.onSettle(0) end
				Player.render(resumeF)
				return
			end
		end

		-- time comes from the wall clock against the play start, never accumulated per-frame deltas
		local f = startFrame + (now - startClock) * (Player.story.fps or 30) * Player.speed
		if Player.sceneOnly and lockedScene then
			local lo = lockedScene.startFrame
			local hi = math.max(lo + 1, lockedScene.endFrame)
			if f >= hi then
				if Player.loop then
					startClock, startFrame = now, lo
					f = lo
					lastSettledKey = nil
				else
					f = hi - 1
					Player.pause()
				end
			end
		else
			local d = Player.duration()
			if f >= d then
				if Player.loop then
					startClock, startFrame = now, 0
					f = 0
					lastSettledKey = nil
				else
					f = d - 1
					Player.pause()
				end
			end
		end

		-- Hold once on matching shot/scene cut when Settle is enabled
		local curScene = Player.sceneAt(f)
		local curShotIdx, curShot = shotAt(curScene, f)
		local cutKey = (curScene and tostring(curScene.id) or "") .. "#" .. tostring(curShotIdx)
		if Player.playing and Player.settleOnCut then
			local cutChanged = ((prevPlayScene and curScene ~= prevPlayScene)
				or (prevPlayShot ~= nil and curShotIdx ~= prevPlayShot))
				and cutKey ~= lastSettledKey
			if cutChanged then
				local shotSec = curShot and type(curShot.settle) == "number" and curShot.settle or 0
				local locChanged = prevPlayScene and curScene and (curScene.location ~= prevPlayScene.location)
				local holdSec = 0
				if Player.settleMode == "marked" then
					holdSec = shotSec
				elseif Player.settleMode == "rooms" then
					if shotSec > 0.02 then
						holdSec = shotSec
					elseif locChanged then
						holdSec = Player.settleSeconds or 0.8
					end
				else -- "all"
					holdSec = if shotSec > 0.02 then shotSec else (Player.settleSeconds or 0.8)
				end
				if holdSec > 0.02 then
					-- Keep cutF >= f (never step back onto previous shot's inclusive endFrame!)
					local cutF = if curShot then math.max(f, curShot.startFrame + 0.01) else f
					Player.settling = true
					settleFrame = cutF
					settleUntil = now + holdSec
					startClock, startFrame = now, cutF
					prevPlayScene = curScene
					prevPlayShot = curShotIdx
					lastSettledKey = cutKey
					Player.render(cutF)
					if Player.onSettle then Player.onSettle(holdSec) end
					return
				end
			end
		end

		prevPlayScene = curScene
		prevPlayShot = curShotIdx
		Player.render(f)
	end)
end

function Player.pause()
	Player.playing = false
	Player.settling = false
	settleUntil, settleFrame = 0, nil
	if conn then
		conn:Disconnect()
		conn = nil
	end
	if Player.onSettle then Player.onSettle(0) end
	if Player.onFrame then Player.onFrame(Player.frame) end
end

function Player.seek(f)
	if not Player.story then return end
	f = math.clamp(f, 0, Player.duration() - 1)
	Player.settling = false
	settleUntil, settleFrame = 0, nil
	if Player.playing then
		startClock, startFrame = os.clock(), f
		prevPlayScene = Player.sceneAt(f)
		prevPlayShot = (shotAt(prevPlayScene, f))
		lastSettledKey = (prevPlayScene and tostring(prevPlayScene.id) or "") .. "#" .. tostring(prevPlayShot)
		lockedScene = prevPlayScene
	end
	if Player.onSettle then Player.onSettle(0) end
	Player.render(f)
end

--- Puts everything back: cast parts, joints, decals, scale, camera; removes VFX & gizmo
function Player.stop()
	Player.pause()
	Vfx.clear()
	Faces.clearTears()
	CameraCtrl.stop()
	clearWarmup()
	Player.lookThrough = true
	lastFeet = {}
	lastLimbs = {}
	if session then
		for _, rig in session.rigs do
			Faces.restore(rig)
			setScale(rig, 1)
			Actors.restore(rig)
		end
		for _, prig in session.props do
			Props.restore(prig)
		end
		local cam = workspace.CurrentCamera
		cam.CameraType = session.cam.type
		cam.CFrame = session.cam.cf
		cam.FieldOfView = session.cam.fov
		cam.Focus = session.cam.focus
		if session.clockTime ~= nil then
			Lighting.ClockTime = session.clockTime
		end
		session = nil
	end
	if Player.onFlash then Player.onFlash(0, nil) end
end

function Player.setStory(slug, story)
	Player.stop()
	Player.slug, Player.story = slug, story
	Player.frame = 0
	Player.warnings = {}
end

--- Hot-swaps the story table without tearing down cast/camera (used on Studio Undo/Redo).
function Player.reloadStory(story)
	Player.story = story
	Player.frame = math.clamp(Player.frame, 0, Player.duration() - 1)
	if session then
		Player.render(Player.frame)
	end
end

function Player.setCameraMode(mode)
	CameraCtrl.setMode(mode)
	Player.lookThrough = CameraCtrl.mode == "shot"
	if Player.story then
		Player.render(Player.frame)
	end
end

function Player.setLookThrough(on)
	Player.setCameraMode(if on then "shot" else "free")
end

--- rig for an actor id in the running session (nil if none)
function Player.rig(id)
	return session and session.rigs[id]
end

--- Ensures a prop in workspace.ShortsProps is bound in the active session and returns its propRig.
function Player.propRig(id)
	if not session then beginSession() end
	return bindPropId(id)
end

--- Latest rendered world CFrame of an actor's limb (Head, Torso, Right Arm, Left Arm, etc.)
function Player.limbCF(actorId, limbName)
	local tbl = lastLimbs[actorId]
	return tbl and tbl[limbName] or nil
end

--- Real 3D GPU Warmup: renders every cast R6 Humanoid (Shirt/Pants/all Face & Mouth decals) and every
--- unique scene set inside the 3D frustum at cam.Focus so Roblox bakes Mip Level 0 before playback/recording.
function Player.warmup(onProgress)
	if not Player.story or warming then return false end
	warming = true
	Player.pause()
	beginSession()

	local savedFrame = Player.frame
	local savedMode = CameraCtrl.mode
	local cam = workspace.CurrentCamera
	local prevCam = { cf = cam.CFrame, focus = cam.Focus, fov = cam.FieldOfView, type = cam.CameraType }
	CameraCtrl.setMode("shot") -- pause freecam/follow loops while sweeping 3D views

	local function waitFrames(n)
		for _ = 1, n do
			RunService.RenderStepped:Wait()
		end
	end

	local ok, err = pcall(function()
		if onProgress then onProgress("Preloading textures...") end
		local list = collectAssetList(session.rigs)
		if #list > 0 then
			pcall(function() ContentProvider:PreloadAsync(list) end)
		end

		-- Phase 1: Bake all cast R6 Humanoids + every expression decal inside camera frustum
		local rigList = {}
		for _, rig in session.rigs do table.insert(rigList, rig) end
		if #rigList > 0 then
			if onProgress then onProgress("Baking " .. #rigList .. " cast rigs & faces (Mip 0)...") end
			local baseOrigin = Player.origin(Player.story.scenes[1])
			local camCF = baseOrigin * CFrame.new(0, 6, 16)
			local lookAt = baseOrigin * CFrame.new(0, 3.5, 0)
			cam.CameraType = Enum.CameraType.Scriptable
			cam.CFrame = CFrame.lookAt(camCF.Position, lookAt.Position)
			cam.Focus = CFrame.new(lookAt.Position)
			cam.FieldOfView = 55

			local neutralPose = Actors.pose({ anim = "idle", animTime = 0, animU = 0, blend = 1, frame = 0 }, nil)
			local parts, cfs = {}, {}
			local cols = math.min(6, #rigList)
			for i, rig in rigList do
				local col = (i - 1) % cols
				local row = math.floor((i - 1) / cols)
				local x = (col - (cols - 1) / 2) * 2.8
				local z = -row * 2.6
				local y = row * 0.4
				-- Stand facing the warmup camera (+Z in engine space points toward camera at +16)
				local actorCF = baseOrigin * CFrame.new(x, y, z)
				setScale(rig, 1)
				Faces.setAllVisible(rig, true)
				Actors.place(rig, neutralPose, actorCF, 1, parts, cfs)
			end
			if #parts > 0 then
		workspace:BulkMoveTo(parts, cfs, Enum.BulkMoveMode.FireCFrameChanged)
	end
			waitFrames(26)
			for _, rig in rigList do
				Faces.setAllVisible(rig, false)
			end
		end

		-- Phase 2: Visit every unique scene set / distant camera view so room & prop textures stream Mip 0
		local visited = {}
		local stops = {}
		for _, sc in Player.story.scenes do
			local loc = tostring(sc.location or "")
			if not visited[loc] then
				visited[loc] = true
				local origin = Player.origin(sc)
				local cf, fov, _, tgt = Camera.evaluate(sc.cameraShots, sc.startFrame)
				if cf then
					table.insert(stops, {
						loc = loc,
						cf = origin * cf,
						focus = if tgt then origin:PointToWorldSpace(tgt) else (origin * cf).Position,
						fov = math.clamp(fov or 46, 15, 110),
					})
				end
			end
		end
		for i, st in stops do
			if onProgress then onProgress(string.format("Warming set %d/%d (%s)...", i, #stops, st.loc)) end
			cam.CameraType = Enum.CameraType.Scriptable
			cam.CFrame = st.cf
			cam.Focus = CFrame.new(st.focus)
			cam.FieldOfView = st.fov
			waitFrames(18)
		end
	end)

	-- Restore camera & exact frame
	cam.CameraType = prevCam.type
	cam.CFrame = prevCam.cf
	cam.Focus = prevCam.focus
	cam.FieldOfView = prevCam.fov
	CameraCtrl.setMode(savedMode)
	Player.render(savedFrame)
	warming = false
	if not ok then
		warn("[Shorts Cutscene] warmup error: " .. tostring(err))
		return false, err
	end
	return true
end

function Player.active()
	return session ~= nil
end

return Player
