--!nocheck
-- UI: Studio Pro floating viewport HUD in CoreGui (neutral graphite design system, zero Studio DockWidget chrome,
-- zero broken Unicode glyphs). Exact pixel-math timeline with dedicated horizontal scrollbar, Shift+Wheel pan,
-- Ctrl+Wheel zoom, Scene Only + customizable Settle on Cut, Ctrl+B auto-hide Camera Mode, and global Space Play/Pause.
local CoreGui = game:GetService("CoreGui")
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local Lighting = game:GetService("Lighting")
local Selection = game:GetService("Selection")
local UserInputService = game:GetService("UserInputService")

local W = require(script.Parent.Widgets)
local C = W.C
local F = W.F
local Data = require(script.Parent.Data)
local Player = require(script.Parent.Player)
local Camera = require(script.Parent.Camera)
local CameraCtrl = require(script.Parent.CameraCtrl)
local Actors = require(script.Parent.Actors)
local Faces = require(script.Parent.Faces)
local Pose = require(script.Parent.Pose)
local Importer = require(script.Parent.Importer)
local Props = require(script.Parent.Props)
local Overlay = require(script.Parent.Overlay)

local UI = {
	open = false,
	cinemaMode = false, -- true when in Ctrl+B Camera/Shot mode (UI auto-hidden)
	guideOn = false,
	onOpenChanged = nil,
}

local EASE_NAMES = { "gentle", "inOut", "in", "out", "linear", "snap" }
local SPEEDS = { 0.25, 0.5, 1, 1.5, 2 }
local TIME_PRESETS = {
	{ "Subuh", 5.5 }, { "Pagi", 7.5 }, { "Siang", 12.0 },
	{ "Sore", 17.5 }, { "Senja", 18.25 }, { "Malam", 22.0 },
}

local LABEL_W = 114
local ROW_H = 26
local RULER_H = 26
local HSCROLL_H = 18
local TOP_TRANSPORT_H = 46
local DOCK_HEIGHTS = { 0, 184, 276 } -- Min (player only), Normal, Tall
local INSP_W = 286
local PAD_L = 14
local PAD_R = 28

local MODE_COLOR = { shot = C.blue, free = C.amber, freecam = C.teal, follow = C.violet }
local MODE_LABEL = { shot = "Shot", free = "Free", freecam = "Freecam", follow = "Follow" }

local pluginRef, screenGui, editorLayer
local uisConn, selConn
local popover, toast
local inspectorOpen = false
local inspectorTab = "camera" -- "camera" | "actor"
local dockSizeIdx = 2 -- 1=Min, 2=Normal, 3=Tall
local tlZoom = 1
local prevEditMode = "free"
local typingCount = 0

local function savePref(k, v)
	if not pluginRef then return end
	pcall(function() pluginRef:SetSetting("ShortsCutsceneV4_" .. k, v) end)
end

local function loadPref(k, def)
	if not pluginRef then return def end
	local ok, v = pcall(function() return pluginRef:GetSetting("ShortsCutsceneV4_" .. k) end)
	if ok and v ~= nil then return v end
	return def
end

local function roundN(n, dec)
	local m = 10 ^ (dec or 2)
	return math.round(n * m) / m
end

local function fmtTime(f, fps)
	local sec = math.max(0, f) / (fps or 30)
	local m = math.floor(sec / 60)
	return string.format("%02d:%05.2f", m, sec - m * 60)
end

local function fmtClock(ct)
	ct = (ct or 12) % 24
	local mins = math.floor(ct * 60 + 0.5) % (24 * 60)
	return string.format("%02d:%02d", math.floor(mins / 60), mins % 60)
end

function UI.build(plugin)
	pluginRef = plugin

	local stale = CoreGui:FindFirstChild("ShortsCutsceneHUD")
	if stale then stale:Destroy() end

	-- Restore saved preferences
	Overlay.matteOpacity = loadPref("matteOpacity", 0.65)
	Overlay.thirds = loadPref("thirds", true)
	Overlay.safeZone = loadPref("safeZone", false)
	Overlay.showHud = loadPref("showHud", false)
	Overlay.showCaptions = loadPref("showCaptions", true)
	CameraCtrl.freeSpeed = loadPref("freeSpeed", 24)
	CameraCtrl.freeSmooth = loadPref("freeSmooth", 0.82)
	CameraCtrl.gizmoOn = loadPref("gizmoOn", false)
	Player.sceneOnly = loadPref("sceneOnly", false)
	Player.settleOnCut = loadPref("settleOnCut", false)
	Player.settleMode = loadPref("settleMode", "marked")
	Player.settleSeconds = loadPref("settleSeconds", 0.8)
	inspectorOpen = loadPref("inspectorOpen", false)

	screenGui = W.new("ScreenGui", {
		Name = "ShortsCutsceneHUD",
		DisplayOrder = 80,
		IgnoreGuiInset = true,
		ResetOnSpawn = false,
		Archivable = false,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		Enabled = false,
	}, CoreGui)

	editorLayer = W.new("Frame", {
		Name = "EditorLayer",
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 1,
	}, screenGui)

	local function onTypingDelta(d)
		typingCount = math.max(0, typingCount + d)
	end
	popover = W.createPopoverManager(screenGui, onTypingDelta)
	toast = W.createToast(screenGui)

	-- Forward declarations
	local timeline = {}
	local refreshInspector, refreshCameraUI, refreshActiveHighlights, applyInspectorOpen, refreshPlaybackPills
	local storyBtn, guideBtn, inspBtn, playBtn, loopBtn, sceneOnlyBtn, settleBtn, speedBtn, dockSizeBtn, warnBadge
	local modeBtns = {}
	local selectedKeyInfo = nil
	local selectedPropId = nil
	local propAttachChoice = "world" -- "world" | "<actorId>:<Limb>"
	local propEaseChoice = "smooth" -- "smooth" | "linear" | "hold"
	local settleRangeStart = nil -- { frame, label } anchor for "Settle Range: From Shot A -> Shot B"

	------------------------------------------------------------------ Story / Set Actions
	local function loadSlug(slug, keepFrame)
		local prevF = if keepFrame then Player.frame else 0
		local story, err = Data.load(slug)
		if not story then return toast("Error: " .. tostring(err), 3) end
		if keepFrame and Player.slug == slug then
			Player.reloadStory(story)
		else
			Player.setStory(slug, story)
			if not UI.cinemaMode and CameraCtrl.mode == "shot" then
				CameraCtrl.setMode(prevEditMode)
				Player.lookThrough = false
			end
			Player.render(prevF)
		end
		storyBtn.Text = slug .. "  v"
		savePref("lastSlug", slug)
		Data.watch(slug, function()
			task.defer(function()
				if Player.slug ~= slug then return end
				local fresh = Data.load(slug)
				if fresh then
					Player.reloadStory(fresh)
					timeline.rebuild()
					refreshInspector()
					toast("Synced from Undo / Redo", 1.6)
				end
			end)
		end)
		timeline.rebuild()
		refreshInspector()
		refreshCameraUI()
		refreshPlaybackPills()
		local n = #Player.warnings
		warnBadge.Visible = n > 0
		if n > 0 then warnBadge.Text = "! " .. n end
		toast(string.format("Loaded %s  -  %d scenes  -  %.1fs", slug, #story.scenes, Player.duration() / (story.fps or 30)), 2)
	end

	local function commitStory(label)
		if not (Player.slug and Player.story) then return end
		Data.save(Player.slug, Player.story, label)
		timeline.rebuild()
		Player.render(Player.frame)
		refreshInspector()
	end

	local function doImport()
		local slug, story = Importer.promptFile()
		if not slug then
			if tostring(story) ~= "cancelled" then toast("Import failed: " .. tostring(story), 3) end
			return
		end
		loadSlug(slug)
	end

	local function doExport()
		if not Player.story then return toast("Load a story first", 2) end
		local f = Data.folder(true)
		local holder = f:FindFirstChild("_export") or W.new("Folder", { Name = "_export" }, f)
		local m = holder:FindFirstChild(Player.slug) or W.new("ModuleScript", { Name = Player.slug }, holder)
		m.Source = Data.encode(Player.story)
		plugin:OpenScript(m)
		toast("Exported to _export." .. Player.slug .. " (Ctrl+A, Ctrl+C)", 3)
	end

	local function createSetOriginHere()
		if not Player.story then return toast("Load a story first", 2) end
		local scene = Player.sceneAt(Player.frame)
		local loc = scene and scene.location
		if not loc or loc == "" then return toast("Scene has no location name", 2) end

		local rec = ChangeHistoryService:TryBeginRecording("Set ShortsSets origin " .. loc)
		local ok, err = pcall(function()
			local sets = workspace:FindFirstChild("ShortsSets")
			if not sets then
				sets = Instance.new("Folder")
				sets.Name = "ShortsSets"
				sets.Parent = workspace
			end
			local cf
			local sel = Selection:Get()[1]
			local cast = workspace:FindFirstChild("ShortsCast")
			if sel and (sel:IsA("BasePart") or sel:IsA("Model")) and (not cast or not sel:IsDescendantOf(cast)) then
				cf = sel:GetPivot()
			end
			if not cf then
				local cam = workspace.CurrentCamera
				local aim = cam.CFrame.Position + cam.CFrame.LookVector * 12
				local rp = RaycastParams.new()
				rp.FilterType = Enum.RaycastFilterType.Exclude
				if cast then rp.FilterDescendantsInstances = { cast } end
				local hit = workspace:Raycast(aim + Vector3.new(0, 20, 0), Vector3.new(0, -100, 0), rp)
				local pos = if hit then hit.Position else Vector3.new(aim.X, 0, aim.Z)
				local _, ry = cam.CFrame:ToEulerAnglesYXZ()
				cf = CFrame.new(pos) * CFrame.Angles(0, ry, 0)
			end
			local _, ry = cf:ToEulerAnglesYXZ()
			local originCF = CFrame.new(cf.Position) * CFrame.Angles(0, ry, 0)
			local existing = sets:FindFirstChild(loc)
			if existing and existing:IsA("BasePart") then
				existing.CFrame = originCF
			else
				if existing then existing:Destroy() end
				local p = Instance.new("Part")
				p.Name = loc
				p.Size = Vector3.new(4, 0.2, 4)
				p.Anchored, p.CanCollide = true, false
				p.Transparency = 0.65
				p.Color = C.emerald
				p.Material = Enum.Material.Neon
				p.CFrame = originCF
				p.Parent = sets
			end
		end)
		if rec then
			ChangeHistoryService:FinishRecording(rec, if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel)
		end
		if not ok then return toast("Set origin failed: " .. tostring(err), 3) end
		Player.warnings = {}
		Player.render(Player.frame)
		warnBadge.Visible = false
		refreshInspector()
		toast("Set origin created: ShortsSets." .. loc, 2.2)
	end

	------------------------------------------------------------------ Cinema / Shot Mode (Ctrl+B)
	local function setCinemaMode(on, silent)
		on = on and true or false
		if on then
			if CameraCtrl.mode ~= "shot" then
				prevEditMode = CameraCtrl.mode
			end
			UI.cinemaMode = true
			popover.close()
			editorLayer.Visible = false
			Player.setCameraMode("shot")
			if not silent then
				toast("Camera Mode   |   Space Play/Pause   |   Ctrl+B Show UI", 2.0)
			end
		else
			UI.cinemaMode = false
			editorLayer.Visible = true
			local back = if prevEditMode == "shot" then "free" else prevEditMode
			Player.setCameraMode(back)
			refreshCameraUI()
			refreshInspector()
			if not silent then
				toast("Editor UI   |   " .. MODE_LABEL[back] .. " Camera", 1.3)
			end
		end
	end

	local function toggleCinemaMode()
		if not UI.open then UI.setOpen(true) end
		setCinemaMode(not UI.cinemaMode)
	end

	------------------------------------------------------------------ Camera, Actor & Time Key Helpers
	local function jumpCamToShot()
		local cf, fov = Player.activeShotPose()
		if not cf then return toast("No active shot at this frame", 2) end
		if UI.cinemaMode then setCinemaMode(false, true) end
		CameraCtrl.teleportTo(cf, fov)
		Player.lookThrough = false
		refreshCameraUI()
		refreshInspector()
		toast("Camera jumped to active shot (" .. math.round(fov) .. " deg)", 1.6)
	end

	local function focusSelectedActor()
		if UI.cinemaMode then setCinemaMode(false, true) end
		local id = CameraCtrl.selectedActorId() or (selectedKeyInfo and selectedKeyInfo.actorId)
		local cast = workspace:FindFirstChild("ShortsCast")
		local m = id and cast and cast:FindFirstChild(id)
		if m then
			CameraCtrl.focusTarget(m)
			Player.lookThrough = false
			refreshCameraUI()
			refreshInspector()
			toast("Focused on " .. id, 1.4)
			return
		end
		local feet, fallbackId = Player.actorFeet("selected")
		if feet then
			CameraCtrl.focusTarget(feet)
			Player.lookThrough = false
			refreshCameraUI()
			refreshInspector()
			toast("Focused on " .. tostring(fallbackId), 1.4)
		else
			toast("Select an actor first", 1.8)
		end
	end

	local function camKey(which)
		if not Player.story then return toast("Load a story first", 2) end
		local f = math.floor(Player.frame + 0.5)
		local scene = Player.sceneAt(f)
		local shots = scene.cameraShots
		if #shots == 0 then return toast("Scene has no camera shots", 2) end
		local idx = Camera.activeIndex(shots, f)
		local s = shots[idx]
		local origin = Player.origin(scene)
		local cam = workspace.CurrentCamera
		local camCF = cam.CFrame
		local p0 = if which == "from" then s.fromPos else s.toPos
		local t0 = if which == "from" then s.fromTarget else s.toTarget
		local oldDist = (Vector3.new(t0[1], t0[2], t0[3]) - Vector3.new(p0[1], p0[2], p0[3])).Magnitude
		local dist = math.max(oldDist, 4)

		local tgtWorld
		if CameraCtrl.mode == "follow" then
			local feet = Player.actorFeet(CameraCtrl.followTarget)
			if feet then tgtWorld = feet:PointToWorldSpace(Vector3.new(0, CameraCtrl.followHeight, 0)) end
		end
		if not tgtWorld then
			tgtWorld = camCF.Position + camCF.LookVector * dist
		end
		local pos = origin:PointToObjectSpace(camCF.Position)
		local tgt = origin:PointToObjectSpace(tgtWorld)
		local function vec(v) return { roundN(v.X, 2), roundN(v.Y, 2), roundN(v.Z, 2) } end
		s[which .. "Pos"], s[which .. "Target"] = vec(pos), vec(tgt)
		s.fov = math.clamp(math.round(cam.FieldOfView), 15, 110)
		local _, _, rz = camCF:ToEulerAnglesYXZ()
		local rollDeg = roundN(math.deg(rz), 1)
		if math.abs(rollDeg) >= 0.5 then s.roll = rollDeg end
		commitStory("Set shot #" .. idx .. " " .. which)
		toast("Saved camera -> Shot #" .. idx .. (if which == "from" then " Start" else " End") .. " (" .. s.fov .. " deg)", 2)
	end

	local function findKeyAt(keys, f)
		for i, k in keys do
			if k.frame == f then return k, i end
		end
		return nil, nil
	end

	local function keyActor(forceId)
		local id = forceId or CameraCtrl.selectedActorId() or (selectedKeyInfo and selectedKeyInfo.actorId)
		if not (Player.story and id) then return toast("Click an actor row or select a ShortsCast model first", 2.2) end
		local rig = Player.rig(id)
		if not rig then return toast("Scrub once so cast rigs bind", 2) end
		local f = math.floor(Player.frame + 0.5)
		local scene = Player.sceneAt(f)
		local keys = scene.characters[id]
		if not keys then return toast(id .. " is not in scene " .. scene.id, 2) end
		local pos, ry = Actors.readPlacement(rig, Player.origin(scene))
		local k = findKeyAt(keys, f)
		if not k then
			local st = Actors.evaluate(keys, f)
			k = { frame = f, anim = keys[1].anim, expression = st.expression, rotationY = ry, position = pos }
			for _, kk in keys do
				if kk.frame <= f then k.anim, k.expression, k.look = kk.anim, kk.expression, kk.look end
			end
			table.insert(keys, k)
			table.sort(keys, function(a, b) return a.frame < b.frame end)
		end
		k.position = { roundN(pos[1], 2), roundN(pos[2], 2), roundN(pos[3], 2) }
		k.rotationY = roundN(ry, 3)
		selectedKeyInfo = { actorId = id, frame = f }
		commitStory("Set key " .. id .. " @" .. f)
		toast("Saved key: " .. id .. " @ f" .. f, 1.8)
	end

	local function deleteActorKey(forceId, forceFrame)
		if not Player.story then return end
		local id = forceId or CameraCtrl.selectedActorId() or (selectedKeyInfo and selectedKeyInfo.actorId)
		if not id then return toast("Select an actor keyframe first", 2) end
		local f = forceFrame or math.floor(Player.frame + 0.5)
		local scene = Player.sceneAt(f)
		local keys = scene.characters[id]
		if not keys then return end
		if #keys <= 1 then return toast("Cannot delete the only keyframe for " .. id, 2) end
		local _, idx = findKeyAt(keys, f)
		if not idx then return toast("No keyframe at frame " .. f, 1.8) end
		table.remove(keys, idx)
		selectedKeyInfo = nil
		commitStory("Delete key " .. id .. " @" .. f)
		toast("Deleted key: " .. id .. " @ f" .. f, 1.8)
	end

	local function findTimeKeyAt(f)
		local keys = Player.story and Player.story.timeKeys
		if type(keys) ~= "table" then return nil, nil end
		for i, k in keys do
			if k.frame == f then return k, i end
		end
		return nil, nil
	end

	local function setTimeKey(clockVal, mode, forceFrame)
		if not Player.story then return toast("Load a story first", 2) end
		local f = forceFrame or math.floor(Player.frame + 0.5)
		local ct = roundN((clockVal or Lighting.ClockTime) % 24, 2)
		Player.story.timeKeys = Player.story.timeKeys or {}
		local keys = Player.story.timeKeys
		local k = findTimeKeyAt(f)
		if k then
			k.clockTime = ct
			if mode then k.mode = mode end
		else
			k = { frame = f, clockTime = ct, mode = mode or "hold" }
			table.insert(keys, k)
			table.sort(keys, function(a, b) return a.frame < b.frame end)
		end
		Lighting.ClockTime = ct
		commitStory("Set time " .. fmtClock(ct) .. " @" .. f)
		toast("Time key: " .. fmtClock(ct) .. " @ f" .. f .. " (" .. (k.mode or "hold") .. ")", 1.8)
	end

	local function deleteTimeKey(forceFrame)
		if not (Player.story and Player.story.timeKeys) then return end
		local f = forceFrame or math.floor(Player.frame + 0.5)
		local _, idx = findTimeKeyAt(f)
		if not idx then return toast("No time keyframe at frame " .. f, 1.8) end
		table.remove(Player.story.timeKeys, idx)
		if #Player.story.timeKeys == 0 then Player.story.timeKeys = nil end
		commitStory("Delete time key @" .. f)
		toast("Deleted time key @ f" .. f, 1.6)
	end

	-- Detachable / attachable Prop helpers (workspace.ShortsProps)
	local function selectedPropInStudio()
		local pf = Props.folder(false)
		if not pf then return nil end
		for _, s in Selection:Get() do
			local cur = s
			while cur and cur.Parent and cur.Parent ~= pf do cur = cur.Parent end
			if cur and cur.Parent == pf and (cur:IsA("Model") or cur:IsA("BasePart")) then
				return cur.Name
			end
		end
		return nil
	end

	local function moveSelectionToProps()
		local sel = Selection:Get()[1]
		if not (sel and (sel:IsA("Model") or sel:IsA("BasePart"))) then
			return toast("Select a Model or BasePart in Explorer/Viewport first", 2.2)
		end
		local cast = workspace:FindFirstChild("ShortsCast")
		if cast and sel:IsDescendantOf(cast) then
			return toast("Cannot move a ShortsCast actor into ShortsProps", 2.2)
		end
		local rec = ChangeHistoryService:TryBeginRecording("Move prop to ShortsProps")
		local ok, err = pcall(function()
			local pf = Props.folder(true)
			sel.Parent = pf
		end)
		if rec then
			ChangeHistoryService:FinishRecording(rec, if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel)
		end
		if not ok then return toast("Failed: " .. tostring(err), 2.5) end
		selectedPropId = sel.Name
		refreshInspector()
		toast("Added '" .. sel.Name .. "' to workspace.ShortsProps", 2.0)
	end

	local function findPropKeyAt(propId, f)
		local tracks = Player.story and Player.story.propTracks
		local keys = tracks and tracks[propId]
		if type(keys) ~= "table" then return nil, nil end
		for i, k in keys do
			if k.frame == f then return k, i end
		end
		return nil, nil
	end

	local function keyProp(forceId, forceAttach, forceVisible, forceEase)
		if not Player.story then return toast("Load a story first", 2) end
		local id = forceId or selectedPropInStudio() or selectedPropId
		if not id then return toast("Select a prop in workspace.ShortsProps first", 2.2) end
		local prig = Player.propRig(id)
		if not prig then return toast("Prop '" .. id .. "' not found in workspace.ShortsProps", 2.2) end

		local f = math.floor(Player.frame + 0.5)
		local scene = Player.sceneAt(f)
		local origin = Player.origin(scene)
		local attach = forceAttach or propAttachChoice or "world"
		local parentCF = Props.resolveParent(attach, origin, Player.limbCF)
		local pos, rot = Props.readLocal(prig, parentCF)

		Player.story.propTracks = Player.story.propTracks or {}
		Player.story.propTracks[id] = Player.story.propTracks[id] or {}
		local keys = Player.story.propTracks[id]
		local k = findPropKeyAt(id, f)
		if not k then
			k = { frame = f, attach = attach, pos = pos, rot = rot, visible = true, ease = forceEase or propEaseChoice or "smooth" }
			table.insert(keys, k)
			table.sort(keys, function(a, b) return a.frame < b.frame end)
		else
			k.attach = attach
			k.pos = pos
			k.rot = rot
			if forceEase then k.ease = forceEase end
		end
		if forceVisible ~= nil then k.visible = forceVisible end
		selectedPropId = id
		propAttachChoice = k.attach
		propEaseChoice = k.ease or "smooth"
		commitStory("Key prop " .. id .. " @" .. f)
		toast(string.format("Prop key: %s @ f%d (%s)", id, f, k.attach), 1.8)
	end

	local function deletePropKey(forceId, forceFrame)
		if not (Player.story and Player.story.propTracks) then return end
		local id = forceId or selectedPropInStudio() or selectedPropId
		if not id then return end
		local f = forceFrame or math.floor(Player.frame + 0.5)
		local _, idx = findPropKeyAt(id, f)
		if not idx then return toast("No prop key at f" .. f, 1.8) end
		local keys = Player.story.propTracks[id]
		table.remove(keys, idx)
		if #keys == 0 then Player.story.propTracks[id] = nil end
		commitStory("Delete prop key " .. id .. " @" .. f)
		toast("Deleted prop key: " .. id .. " @ f" .. f, 1.6)
	end

	local function jumpShot(dir)
		if not Player.story then return end
		local marks = {}
		for _, s in Player.story.scenes do
			for _, sh in s.cameraShots or {} do table.insert(marks, sh.startFrame) end
		end
		table.sort(marks)
		local f = math.floor(Player.frame + 0.5)
		if dir < 0 then
			for i = #marks, 1, -1 do
				if marks[i] < f - 1 then return Player.seek(marks[i]) end
			end
			Player.seek(0)
		else
			for i = 1, #marks do
				if marks[i] > f + 1 then return Player.seek(marks[i]) end
			end
			Player.seek(Player.duration() - 1)
		end
	end

	local function updatePlayButtonVisual()
		if Player.settling then
			playBtn.Text = "Hold..."
			W.setHero(playBtn, true, C.teal)
		elseif Player.playing then
			playBtn.Text = "Pause"
			W.setHero(playBtn, true, C.blue)
		else
			playBtn.Text = "Play"
			W.setHero(playBtn, true, C.blue)
		end
	end

	local function togglePlay()
		if not Player.story then return toast("Choose or import a story first", 2) end
		if Player.playing then Player.pause() else Player.play() end
		updatePlayButtonVisual()
		if UI.cinemaMode then
			toast(if Player.playing then "Playing" else "Paused  |  f" .. math.floor(Player.frame + 0.5), 0.9)
		end
	end

	local function doStop()
		Player.stop()
		if UI.cinemaMode then
			UI.cinemaMode = false
			editorLayer.Visible = true
		end
		CameraCtrl.setMode(prevEditMode)
		Player.lookThrough = false
		updatePlayButtonVisual()
		refreshCameraUI()
		toast("Stopped - scene, lights & cast restored", 1.8)
	end

	local function runWarmup()
		if not Player.story then return toast("Load a story first", 2) end
		task.spawn(function()
			local ok = Player.warmup(function(msg) toast(msg, 2.5) end)
			if ok then toast("Warmup done - ready for Ctrl+B + Space", 2.4) end
		end)
	end

	------------------------------------------------------------------ 1. TOP FLOATING ISLAND
	local topIsland = W.new("Frame", {
		Name = "TopIsland",
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 12),
		Size = UDim2.fromOffset(0, 42),
		AutomaticSize = Enum.AutomaticSize.X,
		Active = true,
	}, editorLayer)
	W.panel(topIsland, 11, 0.04)
	W.new("UIPadding", { PaddingLeft = UDim.new(0, 10), PaddingRight = UDim.new(0, 10) }, topIsland)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 7), VerticalAlignment = Enum.VerticalAlignment.Center }, topIsland)

	-- Story dropdown pill
	storyBtn = W.button(topIsland, "Choose Story  v", 0, 28, function()
		local items = { { section = "Cutscenes" } }
		local list = Data.list()
		if #list == 0 then
			table.insert(items, { label = "Import Story JSON...", onClick = doImport })
		else
			for _, slug in list do
				table.insert(items, { label = slug, checked = slug == Player.slug, onClick = function() loadSlug(slug) end })
			end
		end
		table.insert(items, { sep = true })
		table.insert(items, { label = "Import Story JSON...", onClick = doImport })
		table.insert(items, { label = "Export Story JSON", onClick = doExport })
		table.insert(items, { sep = true })
		table.insert(items, { label = "Create Set Origin Here", onClick = createSetOriginHere })
		table.insert(items, { label = "Rebind Cast & Reload", onClick = function()
			if Player.slug then Player.stop() loadSlug(Player.slug) end
		end })
		popover.open(storyBtn, items, { width = 230 })
	end, { bg = C.card, stroke = C.border, pad = 12, fontFace = F.bold })

	warnBadge = W.button(topIsland, "! 0", 0, 24, function()
		if #Player.warnings == 0 then return end
		local items = { { section = "Warnings" } }
		for _, w in Player.warnings do table.insert(items, { label = w }) end
		table.insert(items, { sep = true })
		table.insert(items, { label = "Create Set Origin Here", onClick = createSetOriginHere })
		popover.open(warnBadge, items, { width = 320 })
	end, { bg = C.card, fg = C.amber, size = 11, pad = 8 })
	warnBadge.Visible = false

	W.divider(topIsland, 20)

	-- Camera mode segmented switcher
	local camSeg = W.new("Frame", {
		Size = UDim2.fromOffset(0, 28), AutomaticSize = Enum.AutomaticSize.X,
		BackgroundColor3 = C.input, BorderSizePixel = 0,
	}, topIsland)
	W.corner(camSeg, 7)
	W.stroke(camSeg, C.borderSoft, 1, 0.3)
	W.new("UIPadding", { PaddingLeft = UDim.new(0, 3), PaddingRight = UDim.new(0, 3) }, camSeg)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 2), VerticalAlignment = Enum.VerticalAlignment.Center }, camSeg)

	for _, m in { "free", "freecam", "follow" } do
		local b = W.button(camSeg, MODE_LABEL[m], 0, 22, function()
			prevEditMode = m
			Player.setCameraMode(m)
			refreshCameraUI()
			refreshInspector()
			if m == "freecam" then
				toast("Freecam  |  WASD/QE move  |  RMB look  |  Wheel speed  |  Shift slow", 2.2)
			elseif m == "follow" then
				toast("Follow Cam  |  RMB drag orbits  |  Wheel zooms", 1.8)
			else
				toast("Free Studio Cam  |  WASD/QE + RMB + F", 1.4)
			end
		end, { bg = C.input, size = 11, pad = 10, radius = 5, fontFace = F.semi })
		modeBtns[m] = b
	end

	-- Dedicated Shot Cinema Mode pill
	W.button(topIsland, "Shot  Ctrl+B", 0, 28, function()
		setCinemaMode(true)
	end, { bg = C.surface:Lerp(C.blue, 0.25), hover = C.blue, fg = C.cyan:Lerp(Color3.new(1, 1, 1), 0.45), stroke = C.blue, strokeTrans = 0.25, pad = 12, fontFace = F.bold })

	W.divider(topIsland, 20)

	-- Tools cluster
	W.button(topIsland, "Warmup", 0, 28, runWarmup, { bg = C.card, fg = C.amber, pad = 10, size = 11 })

	guideBtn = W.button(topIsland, "9:16", 0, 28, function()
		UI.setGuide(not UI.guideOn)
	end, { bg = C.card, pad = 10, size = 11 })

	local optBtn
	optBtn = W.button(topIsland, "Options", 0, 28, function()
		popover.open(optBtn, {
			{ section = "9:16 Framing Guide" },
			{ label = "Show 9:16 Frame", checked = UI.guideOn, onClick = function() UI.setGuide(not UI.guideOn) end },
			{ label = "Rule of Thirds Grid", checked = Overlay.thirds, onClick = function()
				Overlay.thirds = not Overlay.thirds savePref("thirds", Overlay.thirds) Overlay.refresh() if not UI.guideOn then UI.setGuide(true) end
			end },
			{ label = "Shorts / TikTok Safe Zone", checked = Overlay.safeZone, onClick = function()
				Overlay.safeZone = not Overlay.safeZone savePref("safeZone", Overlay.safeZone) Overlay.refresh() if not UI.guideOn then UI.setGuide(true) end
			end },
			{ label = "Captions Preview", checked = Overlay.showCaptions, onClick = function()
				Overlay.showCaptions = not Overlay.showCaptions savePref("showCaptions", Overlay.showCaptions) Overlay.refresh()
			end },
			{ label = "On-Screen Mini HUD", checked = Overlay.showHud, onClick = function()
				Overlay.showHud = not Overlay.showHud savePref("showHud", Overlay.showHud) Overlay.refresh()
			end },
			{ sep = true },
			{ section = "Letterbox Matte" },
			{ label = "Light Dim (25%)", checked = math.abs(Overlay.matteOpacity - 0.25) < 0.05, onClick = function()
				Overlay.matteOpacity = 0.25 savePref("matteOpacity", 0.25) Overlay.refresh() if not UI.guideOn then UI.setGuide(true) end
			end },
			{ label = "Dark Studio (65%)", checked = math.abs(Overlay.matteOpacity - 0.65) < 0.05, onClick = function()
				Overlay.matteOpacity = 0.65 savePref("matteOpacity", 0.65) Overlay.refresh() if not UI.guideOn then UI.setGuide(true) end
			end },
			{ label = "Solid Black (OBS Crop)", checked = math.abs(Overlay.matteOpacity - 1.0) < 0.05, onClick = function()
				Overlay.matteOpacity = 1.0 savePref("matteOpacity", 1.0) Overlay.refresh() if not UI.guideOn then UI.setGuide(true) end
			end },
			{ sep = true },
			{ section = "Viewport Helpers" },
			{ label = "3D Shot Camera Gizmo", checked = CameraCtrl.gizmoOn, onClick = function()
				CameraCtrl.setGizmo(not CameraCtrl.gizmoOn) savePref("gizmoOn", CameraCtrl.gizmoOn)
				if Player.story then Player.render(Player.frame) end
			end },
			{ label = "Teleport Camera -> Active Shot", onClick = jumpCamToShot },
			{ label = "Focus Selected Actor", onClick = focusSelectedActor },
		}, { width = 240 })
	end, { bg = C.card, pad = 10, size = 11 })

	inspBtn = W.button(topIsland, "Inspector", 0, 28, nil, { bg = C.card, pad = 10, size = 11 })

	W.button(topIsland, "X", 26, 26, function() UI.setOpen(false) end, { bg = C.surface, trans = 0.4, fg = C.dim, size = 11, fontFace = F.bold })

	------------------------------------------------------------------ 2. BOTTOM FLOATING TIMELINE DOCK
	local function currentBodyH()
		return DOCK_HEIGHTS[dockSizeIdx] or 184
	end

	local dock = W.new("Frame", {
		Name = "BottomDock",
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -12),
		Size = UDim2.new(1, -24, 0, TOP_TRANSPORT_H + currentBodyH()),
		Active = true,
		ClipsDescendants = true,
	}, editorLayer)
	W.panel(dock, 13, 0.03)

	-- Transport bar (46px)
	local transport = W.new("Frame", { Name = "Transport", Size = UDim2.new(1, 0, 0, TOP_TRANSPORT_H), BackgroundTransparency = 1 }, dock)
	local dockSep = W.new("Frame", {
		Position = UDim2.new(0, 10, 0, TOP_TRANSPORT_H - 1), Size = UDim2.new(1, -20, 0, 1),
		BackgroundColor3 = C.border, BackgroundTransparency = 0.45, BorderSizePixel = 0,
	}, dock)

	-- Left cluster: Crisp Timecode + Frame input + Scene/Shot
	local tLeft = W.new("Frame", { Position = UDim2.fromOffset(12, 0), Size = UDim2.new(0.30, 0, 1, 0), BackgroundTransparency = 1 }, transport)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 7), VerticalAlignment = Enum.VerticalAlignment.Center }, tLeft)

	local timecodeLbl = W.label(tLeft, "00:00.00", {
		Size = UDim2.fromOffset(74, 28), FontFace = F.monoBold, TextSize = 14, TextColor3 = C.text,
	})
	local frameBox = W.new("TextBox", {
		Size = UDim2.fromOffset(50, 26), BackgroundColor3 = C.input, BorderSizePixel = 0,
		Text = "0", PlaceholderText = "frame", TextColor3 = C.cyan, FontFace = F.mono, TextSize = 12,
		ClearTextOnFocus = false,
	}, tLeft)
	W.corner(frameBox, 6)
	W.stroke(frameBox, C.borderSoft, 1, 0.3)
	frameBox.Focused:Connect(function() onTypingDelta(1) end)
	frameBox.FocusLost:Connect(function(enter)
		onTypingDelta(-1)
		local n = tonumber(frameBox.Text)
		if enter and n and Player.story then Player.seek(math.floor(n))
		else frameBox.Text = tostring(math.floor(Player.frame + 0.5)) end
	end)
	local metaLbl = W.label(tLeft, "/ 0", {
		Size = UDim2.fromOffset(132, 24), TextColor3 = C.sub, TextSize = 11, TextTruncate = Enum.TextTruncate.AtEnd,
	})

	-- Center cluster: Hero Play + Quiet Secondary Playback Controls (Loop, Scene Only, Settle, Speed)
	local tMid = W.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(0, 32), AutomaticSize = Enum.AutomaticSize.X, BackgroundTransparency = 1,
	}, transport)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 5), VerticalAlignment = Enum.VerticalAlignment.Center }, tMid)

	W.button(tMid, "|<", 28, 28, function() Player.seek(0) end, { bg = C.card, size = 11, fontFace = F.monoBold })
	W.button(tMid, "<", 26, 28, function() Player.seek(math.floor(Player.frame) - 1) end, { bg = C.card, size = 12, fontFace = F.bold })
	playBtn = W.button(tMid, "Play", 78, 30, togglePlay, { bg = C.blue, fontFace = F.bold, radius = 8, size = 12 })
	W.setHero(playBtn, true, C.blue)
	W.button(tMid, ">", 26, 28, function() Player.seek(math.floor(Player.frame) + 1) end, { bg = C.card, size = 12, fontFace = F.bold })
	W.stopButton(tMid, doStop)

	W.divider(tMid, 18)

	loopBtn = W.button(tMid, "Loop", 0, 26, function()
		Player.loop = not Player.loop
		refreshPlaybackPills()
	end, { bg = C.card, pad = 9, size = 11 })

	sceneOnlyBtn = W.button(tMid, "Scene", 0, 26, function()
		Player.sceneOnly = not Player.sceneOnly
		savePref("sceneOnly", Player.sceneOnly)
		refreshPlaybackPills()
		refreshInspector()
		toast(if Player.sceneOnly then "Scene Only ON - loops active scene" else "Full Story Playback", 1.6)
	end, { bg = C.card, pad = 9, size = 11 })

	local function countMarkedSettles()
		if not Player.story then return 0 end
		local n = 0
		for _, s in Player.story.scenes do
			for _, sh in s.cameraShots or {} do
				if type(sh.settle) == "number" and sh.settle > 0.02 then n += 1 end
			end
		end
		return n
	end

	local function autoMarkRoomSettles()
		if not Player.story then return toast("Load a story first", 2) end
		local prevLoc = nil
		local marked = 0
		for _, s in Player.story.scenes do
			local locChanged = prevLoc ~= nil and s.location ~= prevLoc
			for i, sh in s.cameraShots or {} do
				if locChanged and i == 1 then
					sh.settle = Player.settleSeconds
					marked += 1
				else
					sh.settle = nil
				end
			end
			prevLoc = s.location
		end
		Player.settleMode = "marked"
		Player.settleOnCut = true
		savePref("settleMode", "marked")
		savePref("settleOnCut", true)
		commitStory("Auto-mark room settle cuts")
		refreshPlaybackPills()
		toast("Marked " .. marked .. " room-jump shots (" .. string.format("%.1fs", Player.settleSeconds) .. ")", 2.2)
	end

	local function clearAllSettles()
		if not Player.story then return end
		for _, s in Player.story.scenes do
			for _, sh in s.cameraShots or {} do sh.settle = nil end
		end
		settleRangeStart = nil
		commitStory("Clear all shot settles")
		refreshPlaybackPills()
		toast("Cleared all marked shot settles", 1.8)
	end

	local function applySettleRange(fA, fB, sec)
		if not Player.story then return end
		local lo, hi = math.min(fA, fB), math.max(fA, fB)
		local n = 0
		for _, s in Player.story.scenes do
			for _, sh in s.cameraShots or {} do
				if sh.startFrame >= lo and sh.startFrame <= hi then
					sh.settle = sec
					n += 1
				end
			end
		end
		if sec and sec > 0 then
			Player.settleMode = "marked"
			Player.settleOnCut = true
			savePref("settleMode", "marked")
			savePref("settleOnCut", true)
		end
		settleRangeStart = nil
		commitStory(if sec then ("Settle range (" .. n .. " shots)") else ("Clear settle range (" .. n .. " shots)"))
		refreshPlaybackPills()
		toast(if sec then string.format("Settle %.1fs applied to %d shots", sec, n) else ("Cleared settle on " .. n .. " shots"), 2.0)
	end

	local function toggleShotSettle(sh, label)
		if not sh then return end
		local has = type(sh.settle) == "number" and sh.settle > 0.02
		if has then
			sh.settle = nil
		else
			sh.settle = Player.settleSeconds
			Player.settleMode = "marked"
			Player.settleOnCut = true
			savePref("settleMode", "marked")
			savePref("settleOnCut", true)
		end
		commitStory("Toggle settle " .. tostring(label or "shot"))
		refreshPlaybackPills()
		toast(if has then ("Removed Settle: " .. tostring(label)) else string.format("Marked Settle %.1fs: %s", Player.settleSeconds, tostring(label)), 1.6)
	end

	local function openSettlePopover(anchor)
		local nMarked = countMarkedSettles()
		local items = {
			{ section = "Cut Settle (Room / Shot Hold)" },
			{ label = "Enable Settle", checked = Player.settleOnCut, keepOpen = true, onClick = function()
				Player.settleOnCut = not Player.settleOnCut
				savePref("settleOnCut", Player.settleOnCut)
				refreshPlaybackPills() refreshInspector()
				openSettlePopover(anchor)
			end },
		}
		if Player.story then
			local _, _, sh, idx, sc = Player.activeShotPose()
			if sh then
				local has = type(sh.settle) == "number" and sh.settle > 0.02
				local tag = tostring(sc.id) .. " #" .. idx
				table.insert(items, { sep = true })
				table.insert(items, { section = "Active Shot: " .. tag })
				table.insert(items, {
					label = if has then string.format("Remove Settle (%.1fs)", sh.settle) else string.format("Mark Shot #%d (%.1fs)", idx, Player.settleSeconds),
					checked = has,
					onClick = function() toggleShotSettle(sh, tag) end,
				})
				table.insert(items, {
					label = "Range: Start Here (#" .. idx .. ")",
					sub = "f" .. sh.startFrame,
					onClick = function()
						settleRangeStart = { frame = sh.startFrame, label = tag }
						refreshInspector()
						toast("Range start: " .. tag .. " -> click end shot, then Apply Range", 2.6)
					end,
				})
				if settleRangeStart then
					table.insert(items, {
						label = string.format("Apply Range (%.1fs)", Player.settleSeconds),
						sub = "from " .. settleRangeStart.label,
						onClick = function() applySettleRange(settleRangeStart.frame, sh.startFrame, Player.settleSeconds) end,
					})
					table.insert(items, {
						label = "Clear Range",
						sub = "from " .. settleRangeStart.label,
						onClick = function() applySettleRange(settleRangeStart.frame, sh.startFrame, nil) end,
					})
				end
			end
		end
		table.insert(items, { sep = true })
		table.insert(items, { section = "Which Shots Pause" })
		table.insert(items, { label = "Marked Shots Only (" .. nMarked .. ")", checked = Player.settleMode == "marked", onClick = function()
			Player.settleMode = "marked" Player.settleOnCut = true
			savePref("settleMode", "marked") savePref("settleOnCut", true)
			refreshPlaybackPills() refreshInspector()
		end })
		table.insert(items, { label = "Room Jumps Auto", checked = Player.settleMode == "rooms", onClick = function()
			Player.settleMode = "rooms" Player.settleOnCut = true
			savePref("settleMode", "rooms") savePref("settleOnCut", true)
			refreshPlaybackPills() refreshInspector()
		end })
		table.insert(items, { label = "Every Shot", checked = Player.settleMode == "all", onClick = function()
			Player.settleMode = "all" Player.settleOnCut = true
			savePref("settleMode", "all") savePref("settleOnCut", true)
			refreshPlaybackPills() refreshInspector()
		end })
		table.insert(items, { sep = true })
		table.insert(items, { slider = {
			label = "Default Hold",
			value = Player.settleSeconds,
			min = 0.2, max = 3.0, step = 0.1,
			fmt = "%.1fs", accent = C.teal,
			onChange = function(v)
				Player.settleSeconds = roundN(v, 1) refreshPlaybackPills()
			end,
			onCommit = function(v)
				Player.settleSeconds = roundN(v, 1) savePref("settleSeconds", Player.settleSeconds) refreshInspector()
			end,
		} })
		table.insert(items, { sep = true })
		table.insert(items, { label = "Auto-Mark Room Jumps", onClick = autoMarkRoomSettles })
		table.insert(items, { label = "Clear All Marked Shots", danger = true, onClick = clearAllSettles })
		popover.open(anchor, items, { width = 252 })
	end

	settleBtn = W.button(tMid, "Settle", 0, 26, function()
		Player.settleOnCut = not Player.settleOnCut
		savePref("settleOnCut", Player.settleOnCut)
		refreshPlaybackPills()
		refreshInspector()
		if Player.settleOnCut and Player.settleMode == "marked" and countMarkedSettles() == 0 then
			toast("Shift+Click shots on timeline to mark Settle (or click v menu)", 2.8)
		else
			toast(if Player.settleOnCut then ("Settle ON (" .. Player.settleMode .. ")") else "Settle OFF", 1.6)
		end
	end, { bg = C.card, pad = 9, size = 11 })
	settleBtn.MouseButton2Click:Connect(function() openSettlePopover(settleBtn) end)
	local settleCfgBtn
	settleCfgBtn = W.button(tMid, "v", 20, 26, function() openSettlePopover(settleCfgBtn) end, { bg = C.card, fg = C.sub, size = 10 })

	speedBtn = W.button(tMid, "1x", 36, 26, function()
		local i = table.find(SPEEDS, Player.speed) or 3
		Player.speed = SPEEDS[i % #SPEEDS + 1]
		speedBtn.Text = Player.speed .. "x"
		if Player.playing then Player.pause() Player.play() end
	end, { bg = C.card, size = 11, fontFace = F.mono })

	refreshPlaybackPills = function()
		W.setToggle(loopBtn, Player.loop, C.blue)
		W.setToggle(sceneOnlyBtn, Player.sceneOnly, C.violet)
		if Player.settleMode == "marked" then
			settleBtn.Text = string.format("Settle (%d)", countMarkedSettles())
		elseif Player.settleMode == "rooms" then
			settleBtn.Text = string.format("Rooms %.1fs", Player.settleSeconds)
		else
			settleBtn.Text = string.format("All %.1fs", Player.settleSeconds)
		end
		W.setToggle(settleBtn, Player.settleOnCut, C.teal)
	end
	refreshPlaybackPills()

	-- Right cluster: Key / Shot / Zoom / Dock height
	local tRight = W.new("Frame", {
		AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -12, 0.5, 0),
		Size = UDim2.fromOffset(0, 28), AutomaticSize = Enum.AutomaticSize.X, BackgroundTransparency = 1,
	}, transport)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 5), VerticalAlignment = Enum.VerticalAlignment.Center }, tRight)

	W.button(tRight, "+ Key", 0, 26, function() keyActor() end, { bg = C.card, fg = C.gold, pad = 9, size = 11 })
	W.button(tRight, "Start", 0, 26, function() camKey("from") end, { bg = C.card, pad = 8, size = 11 })
	W.button(tRight, "End", 0, 26, function() camKey("to") end, { bg = C.card, pad = 8, size = 11 })
	W.divider(tRight, 18)

	local zoomBtn
	local function setZoom(z)
		tlZoom = math.clamp(z, 1, 16)
		zoomBtn.Text = if tlZoom == 1 then "Fit" else (tlZoom .. "x")
		timeline.rebuild()
		if Player.story then Player.onFrame(Player.frame) end
	end
	W.button(tRight, "-", 22, 24, function()
		setZoom(if tlZoom >= 4 then math.floor(tlZoom / 2) else tlZoom - 1)
	end, { bg = C.card, size = 12 })
	zoomBtn = W.button(tRight, "Fit", 34, 24, function() setZoom(1) end, { bg = C.input, size = 10, fontFace = F.mono })
	W.button(tRight, "+", 22, 24, function()
		setZoom(if tlZoom >= 2 then tlZoom * 2 else 2)
	end, { bg = C.card, size = 12 })

	dockSizeBtn = W.button(tRight, "v", 24, 24, nil, { bg = C.card, fg = C.sub, size = 11, fontFace = F.bold })

	-- Timeline Body + Dedicated Bottom Horizontal Scrollbar
	local tlBody = W.new("Frame", {
		Name = "TimelineBody", Position = UDim2.fromOffset(0, TOP_TRANSPORT_H),
		Size = UDim2.new(1, 0, 1, -TOP_TRANSPORT_H), BackgroundTransparency = 1, ClipsDescendants = true,
	}, dock)

	local inspDrawer -- forward
	local function applyDockHeight()
		local bodyH = currentBodyH()
		local totalDockH = TOP_TRANSPORT_H + bodyH
		W.tween(dock, { Size = UDim2.new(1, -24, 0, totalDockH) })
		if inspDrawer then
			W.tween(inspDrawer, { Size = UDim2.new(0, INSP_W, 1, -(66 + totalDockH + 22)) })
		end
		dockSep.Visible = bodyH > 0
		dockSizeBtn.Text = if dockSizeIdx == 1 then "^" elseif dockSizeIdx == 2 then "+" else "v"
	end
	dockSizeBtn.MouseButton1Click:Connect(function()
		dockSizeIdx = dockSizeIdx % #DOCK_HEIGHTS + 1
		applyDockHeight()
	end)

	-- Track header corner
	local cornerHdr = W.new("Frame", {
		Size = UDim2.new(0, LABEL_W, 0, RULER_H), BackgroundColor3 = C.card, BackgroundTransparency = 0.25, BorderSizePixel = 0,
	}, tlBody)
	W.label(cornerHdr, "TRACKS", {
		Position = UDim2.fromOffset(12, 0), Size = UDim2.new(1, -12, 1, 0),
		TextColor3 = C.dim, FontFace = F.bold, TextSize = 10,
	})

	-- Sticky Ruler
	local rulerClip = W.new("Frame", {
		Position = UDim2.new(0, LABEL_W, 0, 0), Size = UDim2.new(1, -LABEL_W, 0, RULER_H),
		BackgroundColor3 = C.card, BackgroundTransparency = 0.25, BorderSizePixel = 0, ClipsDescendants = true,
	}, tlBody)
	local rulerInner = W.new("TextButton", {
		Size = UDim2.new(1, 0, 1, 0), BackgroundTransparency = 1, Text = "", AutoButtonColor = false,
	}, rulerClip)
	local playheadCap = W.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromOffset(PAD_L, RULER_H),
		Size = UDim2.fromOffset(10, 10), BackgroundColor3 = C.rose, BorderSizePixel = 0, ZIndex = 12,
	}, rulerInner)
	W.corner(playheadCap, 3)

	-- Labels column (synced vertically)
	local labelsClip = W.new("Frame", {
		Position = UDim2.new(0, 0, 0, RULER_H), Size = UDim2.new(0, LABEL_W, 1, -(RULER_H + HSCROLL_H)),
		BackgroundTransparency = 1, ClipsDescendants = true,
	}, tlBody)
	local labelsList = W.new("Frame", { Size = UDim2.new(1, 0, 0, 0), BackgroundTransparency = 1 }, labelsClip)

	-- Main Scrollable Lanes (explicit pixel CanvasSize -> ZERO right-edge clipping!)
	local scroll = W.new("ScrollingFrame", {
		Position = UDim2.new(0, LABEL_W, 0, RULER_H),
		Size = UDim2.new(1, -LABEL_W, 1, -(RULER_H + HSCROLL_H)),
		BackgroundTransparency = 1, BorderSizePixel = 0,
		ScrollBarThickness = 5, ScrollBarImageColor3 = C.border,
		CanvasSize = UDim2.fromOffset(0, 0),
		ScrollingDirection = Enum.ScrollingDirection.XY,
	}, tlBody)
	local lanes = W.new("Frame", { Size = UDim2.fromOffset(0, 0), BackgroundTransparency = 1 }, scroll)
	local playhead = W.new("Frame", { Position = UDim2.fromOffset(PAD_L, 0), Size = UDim2.new(0, 2, 1, 0), BackgroundColor3 = C.rose, BorderSizePixel = 0, ZIndex = 10 }, lanes)

	-- Dedicated Always-Accessible Horizontal Scrollbar Strip at bottom of timeline!
	local hBar = W.new("Frame", {
		Position = UDim2.new(0, 0, 1, -HSCROLL_H), Size = UDim2.new(1, 0, 0, HSCROLL_H),
		BackgroundColor3 = C.canvas, BackgroundTransparency = 0.2, BorderSizePixel = 0,
	}, tlBody)
	W.new("Frame", { Size = UDim2.new(1, 0, 0, 1), BackgroundColor3 = C.borderSoft, BackgroundTransparency = 0.4, BorderSizePixel = 0 }, hBar)
	W.label(hBar, "Shift+Wheel: Pan", {
		Position = UDim2.fromOffset(10, 0), Size = UDim2.new(0, LABEL_W - 14, 1, 0),
		TextColor3 = C.dim, TextSize = 9, TextTruncate = Enum.TextTruncate.AtEnd,
	})

	local hTrackArea = W.new("Frame", {
		Position = UDim2.new(0, LABEL_W, 0, 2), Size = UDim2.new(1, -LABEL_W - 6, 1, -4), BackgroundTransparency = 1,
	}, hBar)
	local panLeftBtn = W.button(hTrackArea, "<", 18, 14, nil, { bg = C.card, fg = C.sub, size = 10, radius = 4 })
	local panRightBtn = W.button(hTrackArea, ">", 18, 14, nil, { bg = C.card, fg = C.sub, size = 10, radius = 4 })
	panRightBtn.Position = UDim2.new(1, -18, 0, 0)

	local hTrack = W.new("TextButton", {
		Position = UDim2.fromOffset(22, 2), Size = UDim2.new(1, -44, 1, -4),
		BackgroundColor3 = C.input, BorderSizePixel = 0, Text = "", AutoButtonColor = false,
	}, hTrackArea)
	W.corner(hTrack, 5)
	local hThumb = W.new("Frame", {
		Size = UDim2.new(1, 0, 1, 0), BackgroundColor3 = C.border, BorderSizePixel = 0,
	}, hTrack)
	W.corner(hThumb, 5)

	-- Exact pixel layout state
	local curCanvasW, curTrackW = 600, 558
	local function xOfFrame(f)
		return PAD_L + (math.clamp(f, 0, Player.duration()) / math.max(1, Player.duration())) * curTrackW
	end

	local function syncHThumb()
		local viewW = math.max(1, scroll.AbsoluteWindowSize.X)
		local maxScroll = math.max(0, curCanvasW - viewW)
		if maxScroll <= 1 then
			hThumb.Size = UDim2.fromScale(1, 1)
			hThumb.Position = UDim2.fromScale(0, 0)
			hThumb.BackgroundColor3 = C.borderSoft
		else
			local ratio = math.clamp(viewW / curCanvasW, 0.08, 1)
			local frac = math.clamp(scroll.CanvasPosition.X / maxScroll, 0, 1)
			hThumb.Size = UDim2.new(ratio, 0, 1, 0)
			hThumb.Position = UDim2.new(frac * (1 - ratio), 0, 0, 0)
			hThumb.BackgroundColor3 = C.sub
		end
	end

	local function panBy(dx)
		local viewW = math.max(1, scroll.AbsoluteWindowSize.X)
		local maxScroll = math.max(0, curCanvasW - viewW)
		local cp = scroll.CanvasPosition
		scroll.CanvasPosition = Vector2.new(math.clamp(cp.X + dx, 0, maxScroll), cp.Y)
	end
	panLeftBtn.MouseButton1Click:Connect(function() panBy(-math.max(80, scroll.AbsoluteWindowSize.X * 0.25)) end)
	panRightBtn.MouseButton1Click:Connect(function() panBy(math.max(80, scroll.AbsoluteWindowSize.X * 0.25)) end)

	-- Drag horizontal scrollbar thumb smoothly
	hTrack.InputBegan:Connect(function(input)
		if input.UserInputType ~= Enum.UserInputType.MouseButton1 then return end
		local viewW = math.max(1, scroll.AbsoluteWindowSize.X)
		local maxScroll = math.max(0, curCanvasW - viewW)
		if maxScroll <= 1 then return end
		local function scrollToScreenX(sx)
			local tw = math.max(1, hTrack.AbsoluteSize.X)
			local ratio = math.clamp(viewW / curCanvasW, 0.08, 1)
			local usable = math.max(1, tw * (1 - ratio))
			local frac = math.clamp((sx - hTrack.AbsolutePosition.X - (tw * ratio) * 0.5) / usable, 0, 1)
			scroll.CanvasPosition = Vector2.new(frac * maxScroll, scroll.CanvasPosition.Y)
		end
		scrollToScreenX(input.Position.X)
		local catcher = W.new("TextButton", {
			Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = "",
			ZIndex = 200, AutoButtonColor = false, Active = true,
		}, screenGui)
		local done = false
		local mv, ed, ued
		local function finish()
			if done then return end
			done = true
			if mv then mv:Disconnect() end
			if ed then ed:Disconnect() end
			if ued then ued:Disconnect() end
			if catcher then catcher:Destroy() end
		end
		mv = catcher.InputChanged:Connect(function(inp)
			if inp.UserInputType == Enum.UserInputType.MouseMovement then scrollToScreenX(inp.Position.X) end
		end)
		ed = catcher.InputEnded:Connect(function(inp) if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end end)
		ued = UserInputService.InputEnded:Connect(function(inp) if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end end)
	end)

	scroll:GetPropertyChangedSignal("CanvasPosition"):Connect(function()
		local cp = scroll.CanvasPosition
		labelsList.Position = UDim2.fromOffset(0, -cp.Y)
		rulerInner.Position = UDim2.fromOffset(-cp.X, 0)
		syncHThumb()
	end)

	-- Shift+Wheel horizontal pan & Ctrl+Wheel zoom anywhere on the timeline!
	local function bindWheelNav(guiObj)
		guiObj.InputChanged:Connect(function(input)
			if input.UserInputType ~= Enum.UserInputType.MouseWheel then return end
			local dz = input.Position.Z
			if dz == 0 then return end
			local shift = UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) or UserInputService:IsKeyDown(Enum.KeyCode.RightShift)
			local ctrl = UserInputService:IsKeyDown(Enum.KeyCode.LeftControl) or UserInputService:IsKeyDown(Enum.KeyCode.RightControl)
			if ctrl then
				setZoom(if dz > 0 then (if tlZoom >= 2 then tlZoom * 2 else 2) else (if tlZoom >= 4 then math.floor(tlZoom / 2) else tlZoom - 1))
			elseif shift then
				panBy(-dz * math.max(90, scroll.AbsoluteWindowSize.X * 0.16))
			end
		end)
	end
	bindWheelNav(scroll)
	bindWheelNav(rulerClip)

	-- Auto-rebuild when viewport resizes so pixel math never clips
	local lastViewW = 0
	scroll:GetPropertyChangedSignal("AbsoluteWindowSize"):Connect(function()
		local w = math.floor(scroll.AbsoluteWindowSize.X)
		if w > 50 and math.abs(w - lastViewW) >= 4 then
			lastViewW = w
			if Player.story then
				timeline.rebuild()
				Player.onFrame(Player.frame)
			end
		end
	end)

	-- Smooth drag scrubbing on ruler (full-screen catcher)
	local function frameAtX(x)
		local rel = (x - rulerInner.AbsolutePosition.X) - PAD_L
		return math.clamp(math.floor(rel / math.max(1, curTrackW) * Player.duration() + 0.5), 0, math.max(0, Player.duration() - 1))
	end

	rulerInner.InputBegan:Connect(function(input)
		if input.UserInputType ~= Enum.UserInputType.MouseButton1 or not Player.story then return end
		Player.seek(frameAtX(input.Position.X))
		local catcher = W.new("TextButton", {
			Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = "",
			ZIndex = 200, AutoButtonColor = false, Active = true,
		}, screenGui)
		local done = false
		local mv, ed, ued
		local function finish()
			if done then return end
			done = true
			if mv then mv:Disconnect() end
			if ed then ed:Disconnect() end
			if ued then ued:Disconnect() end
			if catcher then catcher:Destroy() end
			refreshInspector()
		end
		mv = catcher.InputChanged:Connect(function(inp)
			if inp.UserInputType == Enum.UserInputType.MouseMovement then Player.seek(frameAtX(inp.Position.X)) end
		end)
		ed = catcher.InputEnded:Connect(function(inp) if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end end)
		ued = UserInputService.InputEnded:Connect(function(inp) if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end end)
	end)

	local tlItems, sceneBlocks, shotBlocks, keyButtons, timeKeyButtons, propKeyButtons = {}, {}, {}, {}, {}, {}

	refreshActiveHighlights = function()
		if not Player.story then return end
		local f = Player.frame
		local curScene = Player.sceneAt(f)
		for _, it in sceneBlocks do
			local on = curScene and it.scene == curScene
			it.btn.BackgroundColor3 = if on then C.sceneOn else C.scene
			it.accent.BackgroundTransparency = if on then 0 else 0.55
		end
		for _, it in shotBlocks do
			local on = curScene and it.scene == curScene and it.idx == Player.activeShotIdx
			it.btn.BackgroundColor3 = if on then C.shotOn else C.shot
			it.stroke.Transparency = if on then 0 elseif it.marked then 0.25 else 0.78
		end
		local fInt = math.floor(f + 0.5)
		local selActor = CameraCtrl.selectedActorId()
		for _, it in keyButtons do
			local sel = (selectedKeyInfo and selectedKeyInfo.actorId == it.actorId and selectedKeyInfo.frame == it.frame)
				or (selActor == it.actorId and fInt == it.frame)
			it.btn.BackgroundColor3 = if sel then C.cyan else C.gold
			it.btn.Size = if sel then UDim2.fromOffset(10, 10) else UDim2.fromOffset(8, 8)
		end
		for _, it in timeKeyButtons do
			local on = fInt == it.frame
			it.btn.BackgroundColor3 = if on then C.cyan else C.amber
			it.btn.Size = if on then UDim2.fromOffset(10, 10) else UDim2.fromOffset(8, 8)
		end
		for _, it in propKeyButtons do
			local on = (selectedPropId == it.propId and fInt == it.frame)
			it.btn.BackgroundColor3 = if on then C.cyan elseif it.hidden then C.dim else C.emerald
			it.btn.Size = if on then UDim2.fromOffset(10, 10) else UDim2.fromOffset(8, 8)
		end
	end

	local function openShotContext(anchor, scene, idx, sh)
		local hasSettle = type(sh.settle) == "number" and sh.settle > 0.02
		local items = {
			{ section = "Shot #" .. idx .. " (" .. sh.startFrame .. "-" .. sh.endFrame .. ")" },
			{ label = if hasSettle then string.format("Remove Settle (%.1fs)", sh.settle) else string.format("Settle This Shot (%.1fs)", Player.settleSeconds),
				checked = hasSettle, onClick = function()
					if hasSettle then
						sh.settle = nil
					else
						sh.settle = Player.settleSeconds
						Player.settleMode = "marked"
						Player.settleOnCut = true
						savePref("settleMode", "marked")
						savePref("settleOnCut", true)
					end
					commitStory("Toggle settle shot #" .. idx)
					refreshPlaybackPills()
				end },
			{ label = "Settle Range: Start Here", sub = "f" .. sh.startFrame, onClick = function()
				settleRangeStart = { frame = sh.startFrame, label = tostring(scene.id) .. " #" .. idx }
				refreshInspector()
				toast("Range start: " .. settleRangeStart.label .. " -> Alt+Click end shot or use Settle v menu", 2.8)
			end },
		}
		if settleRangeStart then
			table.insert(items, {
				label = string.format("Apply Settle Range (%.1fs)", Player.settleSeconds),
				sub = "from " .. settleRangeStart.label,
				onClick = function() applySettleRange(settleRangeStart.frame, sh.startFrame, Player.settleSeconds) end,
			})
			table.insert(items, {
				label = "Clear Settle Range",
				sub = "from " .. settleRangeStart.label,
				onClick = function() applySettleRange(settleRangeStart.frame, sh.startFrame, nil) end,
			})
		end
		table.insert(items, { sep = true })
		table.insert(items, { label = "Jump to Start", sub = "f" .. sh.startFrame, onClick = function() Player.seek(sh.startFrame) end })
		table.insert(items, { label = "Jump to End", sub = "f" .. sh.endFrame, onClick = function() Player.seek(sh.endFrame) end })
		table.insert(items, { sep = true })
		table.insert(items, { label = "Save Camera -> Start", onClick = function() Player.seek(sh.startFrame) camKey("from") end })
		table.insert(items, { label = "Save Camera -> End", onClick = function() Player.seek(sh.startFrame) camKey("to") end })
		table.insert(items, { label = "Make Static (Start = End)", onClick = function()
			sh.toPos = { sh.fromPos[1], sh.fromPos[2], sh.fromPos[3] }
			sh.toTarget = { sh.fromTarget[1], sh.fromTarget[2], sh.fromTarget[3] }
			commitStory("Hold static shot #" .. idx)
		end })
		table.insert(items, { label = "Swap Start <-> End", onClick = function()
			sh.fromPos, sh.toPos = sh.toPos, sh.fromPos
			sh.fromTarget, sh.toTarget = sh.toTarget, sh.fromTarget
			commitStory("Swap shot #" .. idx)
		end })
		table.insert(items, { label = "Split Shot at Playhead", onClick = function()
			local f = math.floor(Player.frame + 0.5)
			if f <= sh.startFrame + 2 or f >= sh.endFrame - 2 then
				return toast("Move playhead inside shot #" .. idx .. " to split", 2)
			end
			local pos, tgt, fov = Camera.shotPose(sh, f)
			local function vec(v) return { roundN(v.X, 2), roundN(v.Y, 2), roundN(v.Z, 2) } end
			local mp, mt = vec(pos), vec(tgt)
			local second = {
				startFrame = f, endFrame = sh.endFrame,
				fromPos = mp, fromTarget = mt,
				toPos = { sh.toPos[1], sh.toPos[2], sh.toPos[3] },
				toTarget = { sh.toTarget[1], sh.toTarget[2], sh.toTarget[3] },
				fov = sh.fov or math.round(fov), ease = sh.ease or "gentle",
				handheld = sh.handheld, shake = sh.shake, orbit = sh.orbit, roll = sh.roll,
			}
			sh.endFrame = f - 1
			sh.toPos, sh.toTarget = { mp[1], mp[2], mp[3] }, { mt[1], mt[2], mt[3] }
			table.insert(scene.cameraShots, idx + 1, second)
			commitStory("Split shot #" .. idx .. " @" .. f)
		end })
		if #scene.cameraShots > 1 then
			table.insert(items, { sep = true })
			table.insert(items, { label = "Delete Shot #" .. idx, danger = true, onClick = function()
				table.remove(scene.cameraShots, idx)
				commitStory("Delete shot #" .. idx)
			end })
		end
		popover.open(anchor, items, { width = 248 })
	end

	function timeline.rebuild()
		for _, o in tlItems do o:Destroy() end
		table.clear(tlItems)
		table.clear(sceneBlocks)
		table.clear(shotBlocks)
		table.clear(keyButtons)
		table.clear(timeKeyButtons)
		table.clear(propKeyButtons)

		local story = Player.story
		if not story then return end
		local total = math.max(1, Player.duration())
		local fps = story.fps or 30

		-- Exact pixel math (NEVER Scale CanvasSize -> fixes right-edge clipping!)
		local viewW = math.max(300, scroll.AbsoluteWindowSize.X)
		lastViewW = math.floor(viewW)
		curCanvasW = math.max(viewW, math.floor(viewW * tlZoom))
		curTrackW = math.max(100, curCanvasW - PAD_L - PAD_R)
		rulerInner.Size = UDim2.fromOffset(curCanvasW, RULER_H)

		-- Clean ruler ticks spaced ~90px apart (never collide)
		local targetTicks = math.max(4, math.floor(curTrackW / 92))
		local rawStep = total / targetTicks
		local step = 15
		for _, cand in { 15, 30, 60, 90, 150, 300, 450, 600, 900 } do
			step = cand
			if cand >= rawStep then break end
		end
		for f = 0, total, step do
			local x = xOfFrame(f)
			table.insert(tlItems, W.new("Frame", {
				Position = UDim2.fromOffset(x, 16), Size = UDim2.fromOffset(1, 10),
				BackgroundColor3 = C.border, BackgroundTransparency = 0.25, BorderSizePixel = 0,
			}, rulerInner))
			table.insert(tlItems, W.label(rulerInner, string.format("%d  %.0fs", f, f / fps), {
				Position = UDim2.fromOffset(x + 4, 3), Size = UDim2.fromOffset(74, 13),
				TextColor3 = C.dim, FontFace = F.mono, TextSize = 9,
			}))
		end

		local y, rIdx = 0, 0
		local function nextRow(label, onLabelClick, isCat, accentColor)
			rIdx += 1
			local tint = if rIdx % 2 == 0 then 0.86 else 0.94
			local stripe = W.new("Frame", {
				Position = UDim2.fromOffset(0, y), Size = UDim2.fromOffset(curCanvasW, ROW_H),
				BackgroundColor3 = C.card, BackgroundTransparency = tint, BorderSizePixel = 0, ZIndex = 1,
			}, lanes)
			table.insert(tlItems, stripe)

			local lbl = W.new("TextButton", {
				Position = UDim2.fromOffset(0, y), Size = UDim2.new(1, 0, 0, ROW_H),
				BackgroundColor3 = C.card, BackgroundTransparency = tint, BorderSizePixel = 0,
				Text = "   " .. label, TextColor3 = accentColor or (if isCat then C.sub else C.text),
				FontFace = if isCat then F.bold else F.body,
				TextSize = if isCat then 10 else 11, TextXAlignment = Enum.TextXAlignment.Left,
				TextTruncate = Enum.TextTruncate.AtEnd, AutoButtonColor = false,
			}, labelsList)
			if onLabelClick then
				lbl.MouseEnter:Connect(function() lbl.BackgroundTransparency = 0.5 end)
				lbl.MouseLeave:Connect(function() lbl.BackgroundTransparency = tint end)
				lbl.MouseButton1Click:Connect(onLabelClick)
			end
			table.insert(tlItems, lbl)
			return y, lbl
		end

		-- Row 1: Scenes
		local sy = nextRow("SCENES", nil, true, C.sceneAccent)
		for _, s in story.scenes do
			local x0, x1 = xOfFrame(s.startFrame), xOfFrame(s.endFrame)
			local bw = math.max(6, x1 - x0 - 3)
			local b = W.new("TextButton", {
				Position = UDim2.fromOffset(x0 + 1, sy + 3), Size = UDim2.fromOffset(bw, ROW_H - 6),
				BackgroundColor3 = C.scene, BorderSizePixel = 0,
				Text = if bw >= 34 then ("  " .. tostring(s.id)) else "",
				TextColor3 = C.text, TextSize = 10, FontFace = F.semi,
				TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd,
				AutoButtonColor = false, ZIndex = 3, ClipsDescendants = true,
			}, lanes)
			W.corner(b, 5)
			local topBar = W.new("Frame", {
				Size = UDim2.new(1, 0, 0, 2), BackgroundColor3 = C.sceneAccent, BackgroundTransparency = 0.5, BorderSizePixel = 0,
			}, b)
			local function openSceneMenu()
				Player.seek(s.startFrame)
				popover.open(b, {
					{ section = "Scene: " .. tostring(s.id) .. " (" .. tostring(s.location) .. ")" },
					{ label = "Jump to Start", onClick = function() Player.seek(s.startFrame) end },
					{ label = "Play This Scene Only", onClick = function()
						Player.sceneOnly = true savePref("sceneOnly", true) refreshPlaybackPills()
						Player.seek(s.startFrame) Player.play() updatePlayButtonVisual()
					end },
					{ sep = true },
					{ label = "Create Set Origin Here", onClick = createSetOriginHere },
				}, { width = 230 })
			end
			b.MouseButton1Click:Connect(function()
				if UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt) then
					openSceneMenu()
				else
					Player.seek(s.startFrame)
				end
			end)
			b.MouseButton2Click:Connect(openSceneMenu)
			table.insert(tlItems, b)
			table.insert(sceneBlocks, { btn = b, accent = topBar, scene = s })
		end
		y += ROW_H

		-- Row 2: Camera Shots (smart text density -> zero ugly "#..." clutter!)
		local cy = nextRow("SHOTS", nil, true, C.shotAccent)
		for _, s in story.scenes do
			for i, sh in s.cameraShots or {} do
				local f1 = math.min(sh.endFrame, s.endFrame)
				local x0, x1 = xOfFrame(sh.startFrame), xOfFrame(f1)
				local bw = math.max(5, x1 - x0 - 2)
				local txt = if bw >= 52 then string.format("#%d %d deg", i, math.round(sh.fov or 46))
					elseif bw >= 20 then tostring(i)
					else ""
				local b = W.new("TextButton", {
					Position = UDim2.fromOffset(x0 + 1, cy + 4), Size = UDim2.fromOffset(bw, ROW_H - 8),
					BackgroundColor3 = C.shot, BorderSizePixel = 0, Text = txt,
					TextColor3 = C.text, TextSize = 10, FontFace = F.semi,
					TextTruncate = Enum.TextTruncate.AtEnd, AutoButtonColor = false, ZIndex = 3, ClipsDescendants = true,
				}, lanes)
				W.corner(b, 4)
				if type(sh.settle) == "number" and sh.settle > 0.02 then
					W.new("Frame", {
						Size = UDim2.new(1, 0, 0, 2), BackgroundColor3 = C.teal, BorderSizePixel = 0, ZIndex = 4,
					}, b)
				end
				local st = W.stroke(b, if type(sh.settle) == "number" and sh.settle > 0.02 then C.teal else C.shotAccent, 1, if type(sh.settle) == "number" and sh.settle > 0.02 then 0.2 else 0.78)
				b.MouseButton1Click:Connect(function()
					local shift = UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) or UserInputService:IsKeyDown(Enum.KeyCode.RightShift)
					local alt = UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt)
					local curScene = Player.sceneAt(Player.frame)
					local alreadyActive = (curScene == s and Player.activeShotIdx == i and math.abs(Player.frame - sh.startFrame) <= 2)
					if shift then
						toggleShotSettle(sh, tostring(s.id) .. " #" .. i)
					elseif alt or alreadyActive then
						openShotContext(b, s, i, sh)
					else
						Player.seek(sh.startFrame)
						refreshInspector()
					end
				end)
				b.MouseButton2Click:Connect(function() openShotContext(b, s, i, sh) end)
				table.insert(tlItems, b)
				table.insert(shotBlocks, { btn = b, stroke = st, scene = s, idx = i, marked = type(sh.settle) == "number" and sh.settle > 0.02 })
			end
		end
		y += ROW_H

		-- Row 3: Time of Day (non-overlapping labels!)
		local ty, tLbl = nextRow("TIME", function()
			inspectorOpen = true
			inspectorTab = "actor"
			applyInspectorOpen()
			refreshInspector()
		end, true, C.amber)
		tLbl.MouseButton2Click:Connect(function()
			local fNow = math.floor(Player.frame + 0.5)
			local items = {
				{ section = "Time Key @ f" .. fNow },
				{ label = "+ Key Current (" .. fmtClock(Lighting.ClockTime) .. ")", onClick = function() setTimeKey(Lighting.ClockTime) end },
				{ sep = true },
			}
			for _, pr in TIME_PRESETS do
				table.insert(items, { label = pr[1] .. " (" .. fmtClock(pr[2]) .. ")", onClick = function() setTimeKey(pr[2]) end })
			end
			popover.open(tLbl, items, { width = 200 })
		end)
		local tKeys = story.timeKeys or {}
		local lastTagX = -999
		for i, tk in tKeys do
			local x0 = xOfFrame(tk.frame)
			local nxt = tKeys[i + 1]
			if tk.mode == "smooth" and nxt then
				local x1 = xOfFrame(nxt.frame)
				local bar = W.new("Frame", {
					Position = UDim2.fromOffset(x0, ty + ROW_H / 2 - 2),
					Size = UDim2.fromOffset(math.max(2, x1 - x0), 4),
					BackgroundColor3 = C.amber, BackgroundTransparency = 0.5, BorderSizePixel = 0, ZIndex = 4,
				}, lanes)
				W.corner(bar, 2)
				table.insert(tlItems, bar)
			end
			local d = W.new("TextButton", {
				AnchorPoint = Vector2.new(0.5, 0.5),
				Position = UDim2.fromOffset(x0, ty + ROW_H / 2),
				Size = UDim2.fromOffset(8, 8), Rotation = 45,
				BackgroundColor3 = C.amber, BorderSizePixel = 0, Text = "",
				AutoButtonColor = false, ZIndex = 6,
			}, lanes)
			W.corner(d, 2)
			W.stroke(d, C.canvas, 1.5, 0)
			if x0 - lastTagX >= 48 then
				lastTagX = x0
				table.insert(tlItems, W.label(lanes, fmtClock(tk.clockTime) .. (if tk.mode == "smooth" then "~" else ""), {
					Position = UDim2.fromOffset(x0 + 8, ty + 4), Size = UDim2.fromOffset(44, ROW_H - 8),
					TextColor3 = C.amber, FontFace = F.mono, TextSize = 10, ZIndex = 5,
				}))
			end
			local function openTimeKeyMenu()
				Player.seek(tk.frame)
				local items = {
					{ section = "Time @ f" .. tk.frame .. " (" .. fmtClock(tk.clockTime) .. ")" },
					{ label = "Mode: Hold (Cut)", checked = (tk.mode or "hold") ~= "smooth", onClick = function()
						tk.mode = "hold" commitStory("Time hold @" .. tk.frame)
					end },
					{ label = "Mode: Smooth (Timelapse)", checked = tk.mode == "smooth", onClick = function()
						tk.mode = "smooth" commitStory("Time smooth @" .. tk.frame)
					end },
					{ sep = true },
				}
				for _, pr in TIME_PRESETS do
					table.insert(items, { label = pr[1] .. " (" .. fmtClock(pr[2]) .. ")", onClick = function() setTimeKey(pr[2], tk.mode, tk.frame) end })
				end
				table.insert(items, { sep = true })
				table.insert(items, { label = "Delete Time Key", danger = true, onClick = function() deleteTimeKey(tk.frame) end })
				popover.open(d, items, { width = 210 })
			end
			d.MouseButton1Click:Connect(function()
				if UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt) then
					openTimeKeyMenu()
					return
				end
				Player.seek(tk.frame)
				inspectorOpen = true
				inspectorTab = "actor"
				applyInspectorOpen()
				refreshInspector()
			end)
			d.MouseButton2Click:Connect(openTimeKeyMenu)
			table.insert(tlItems, d)
			table.insert(timeKeyButtons, { btn = d, frame = tk.frame })
		end
		y += ROW_H

		-- Captions row (if any)
		if story.captions and #story.captions > 0 then
			local capY = nextRow("CAPTIONS", nil, true, C.teal)
			for _, cap in story.captions do
				local x0, x1 = xOfFrame(cap.startFrame), xOfFrame(cap.endFrame)
				local bw = math.max(4, x1 - x0 - 2)
				local b = W.new("TextButton", {
					Position = UDim2.fromOffset(x0 + 1, capY + 5), Size = UDim2.fromOffset(bw, ROW_H - 10),
					BackgroundColor3 = C.caption, BorderSizePixel = 0,
					Text = if bw >= 30 then (" " .. tostring(cap.text or "")) else "",
					TextColor3 = C.text, TextSize = 9, FontFace = F.body,
					TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd,
					AutoButtonColor = false, ZIndex = 3,
				}, lanes)
				W.corner(b, 3)
				b.MouseButton1Click:Connect(function() Player.seek(cap.startFrame) end)
				table.insert(tlItems, b)
			end
			y += ROW_H
		end

		-- Props rows (from story.propTracks)
		local propIds = {}
		for pid in story.propTracks or {} do table.insert(propIds, pid) end
		table.sort(propIds)
		for _, pid in propIds do
			local py = nextRow("PROP " .. pid, function()
				selectedPropId = pid
				local pf = Props.folder(false)
				local inst = pf and pf:FindFirstChild(pid)
				if inst then Selection:Set({ inst }) end
				inspectorOpen = true
				inspectorTab = "actor"
				applyInspectorOpen()
				refreshInspector()
			end, false, C.emerald)
			for _, pk in story.propTracks[pid] or {} do
				local isHidden = pk.visible == false
				local d = W.new("TextButton", {
					AnchorPoint = Vector2.new(0.5, 0.5),
					Position = UDim2.fromOffset(xOfFrame(pk.frame), py + ROW_H / 2),
					Size = UDim2.fromOffset(8, 8), Rotation = 45,
					BackgroundColor3 = if isHidden then C.dim else C.emerald, BorderSizePixel = 0, Text = "",
					AutoButtonColor = false, ZIndex = 6,
				}, lanes)
				W.corner(d, 2)
				W.stroke(d, C.canvas, 1.5, 0)
				local function openPropKeyMenu()
					selectedPropId = pid
					Player.seek(pk.frame)
					popover.open(d, {
						{ section = "Prop " .. pid .. " @ f" .. pk.frame .. " (" .. tostring(pk.attach or "world") .. ")" },
						{ label = "Update Pose Here", onClick = function() keyProp(pid, pk.attach, pk.visible, pk.ease) end },
						{ label = if isHidden then "Set Visible (Show)" else "Set Hidden (Hide)", onClick = function()
							pk.visible = isHidden commitStory("Prop vis " .. pid)
						end },
						{ sep = true },
						{ label = "Ease: Smooth", checked = (pk.ease or "smooth") == "smooth", onClick = function() pk.ease = "smooth" commitStory("Prop smooth") end },
						{ label = "Ease: Linear", checked = pk.ease == "linear", onClick = function() pk.ease = "linear" commitStory("Prop linear") end },
						{ label = "Ease: Hold (Snap)", checked = pk.ease == "hold", onClick = function() pk.ease = "hold" commitStory("Prop hold") end },
						{ sep = true },
						{ label = "Delete Prop Key", danger = true, onClick = function() deletePropKey(pid, pk.frame) end },
					}, { width = 230 })
				end
				d.MouseButton1Click:Connect(function()
					if UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt) then
						openPropKeyMenu()
						return
					end
					selectedPropId = pid
					propAttachChoice = pk.attach or "world"
					propEaseChoice = pk.ease or "smooth"
					Player.seek(pk.frame)
					local pf = Props.folder(false)
					local inst = pf and pf:FindFirstChild(pid)
					if inst then Selection:Set({ inst }) end
					inspectorOpen = true
					inspectorTab = "actor"
					applyInspectorOpen()
					refreshInspector()
					refreshActiveHighlights()
				end)
				d.MouseButton2Click:Connect(openPropKeyMenu)
				table.insert(tlItems, d)
				table.insert(propKeyButtons, { btn = d, propId = pid, frame = pk.frame, hidden = isHidden })
			end
			y += ROW_H
		end

		-- Actors rows
		local ids = {}
		for _, s in story.scenes do
			for id in s.characters or {} do
				if not table.find(ids, id) then table.insert(ids, id) end
			end
		end
		table.sort(ids)

		local lastLbl, lastT = nil, 0
		for _, id in ids do
			local ay = nextRow(id, function()
				local cast = workspace:FindFirstChild("ShortsCast")
				local m = cast and cast:FindFirstChild(id)
				if m then Selection:Set({ m }) end
				selectedKeyInfo = { actorId = id, frame = math.floor(Player.frame + 0.5) }
				refreshInspector()
				local now = os.clock()
				if lastLbl == id and now - lastT < 0.35 then
					if m then CameraCtrl.focusTarget(m) end
					toast("Focused on " .. id, 1.4)
				end
				lastLbl, lastT = id, now
			end, false)

			for _, s in story.scenes do
				for _, k in s.characters[id] or {} do
					local d = W.new("TextButton", {
						AnchorPoint = Vector2.new(0.5, 0.5),
						Position = UDim2.fromOffset(xOfFrame(k.frame), ay + ROW_H / 2),
						Size = UDim2.fromOffset(8, 8), Rotation = 45,
						BackgroundColor3 = C.gold, BorderSizePixel = 0, Text = "",
						AutoButtonColor = false, ZIndex = 6,
					}, lanes)
					W.corner(d, 2)
					W.stroke(d, C.canvas, 1.5, 0)
					local function openActorKeyMenu()
						selectedKeyInfo = { actorId = id, frame = k.frame }
						Player.seek(k.frame)
						popover.open(d, {
							{ section = id .. " @ f" .. k.frame },
							{ label = "Update Pose Here", onClick = function() keyActor(id) end },
							{ label = "Focus Camera on " .. id, onClick = focusSelectedActor },
							{ sep = true },
							{ label = "Delete Keyframe", danger = true, onClick = function() deleteActorKey(id, k.frame) end },
						}, { width = 200 })
					end
					d.MouseButton1Click:Connect(function()
						if UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt) then
							openActorKeyMenu()
							return
						end
						selectedKeyInfo = { actorId = id, frame = k.frame }
						Player.seek(k.frame)
						local cast = workspace:FindFirstChild("ShortsCast")
						local m = cast and cast:FindFirstChild(id)
						if m then Selection:Set({ m }) end
						refreshInspector()
						refreshActiveHighlights()
					end)
					d.MouseButton2Click:Connect(openActorKeyMenu)
					table.insert(tlItems, d)
					table.insert(keyButtons, { btn = d, actorId = id, frame = k.frame })
				end
			end
			y += ROW_H
		end

		local totalH = math.max(y + 6, 40)
		lanes.Size = UDim2.fromOffset(curCanvasW, totalH)
		labelsList.Size = UDim2.new(1, 0, 0, totalH)
		scroll.CanvasSize = UDim2.fromOffset(curCanvasW, totalH)
		playhead.Size = UDim2.fromOffset(2, totalH)
		syncHThumb()
		refreshActiveHighlights()
	end

	------------------------------------------------------------------ 3. FLOATING RIGHT INSPECTOR DRAWER
	inspDrawer = W.new("Frame", {
		Name = "InspectorDrawer",
		AnchorPoint = Vector2.new(1, 0),
		Position = UDim2.new(1, -12, 0, 64),
		Size = UDim2.new(0, INSP_W, 1, -(66 + TOP_TRANSPORT_H + currentBodyH() + 22)),
		Active = true,
		Visible = inspectorOpen,
	}, editorLayer)
	W.panel(inspDrawer, 13, 0.03)

	local tabBar = W.new("Frame", {
		Position = UDim2.fromOffset(10, 10), Size = UDim2.new(1, -20, 0, 30),
		BackgroundColor3 = C.input, BorderSizePixel = 0,
	}, inspDrawer)
	W.corner(tabBar, 8)
	W.stroke(tabBar, C.borderSoft, 1, 0.3)
	W.new("UIPadding", { PaddingLeft = UDim.new(0, 3), PaddingRight = UDim.new(0, 3) }, tabBar)
	W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 3), VerticalAlignment = Enum.VerticalAlignment.Center }, tabBar)

	local tabW = math.floor((INSP_W - 30) / 2)
	local tabCamBtn = W.button(tabBar, "Camera", tabW, 24, function()
		inspectorTab = "camera" refreshInspector()
	end, { bg = C.input, size = 11, radius = 6, fontFace = F.bold })
	local tabActBtn = W.button(tabBar, "Scene & Actor", tabW, 24, function()
		inspectorTab = "actor" refreshInspector()
	end, { bg = C.input, size = 11, radius = 6, fontFace = F.bold })

	local inspScroll = W.new("ScrollingFrame", {
		Position = UDim2.fromOffset(10, 48), Size = UDim2.new(1, -20, 1, -58),
		BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
		ScrollBarImageColor3 = C.border, CanvasSize = UDim2.new(0, 0, 0, 0),
		AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y,
	}, inspDrawer)
	W.new("UIListLayout", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder }, inspScroll)

	applyInspectorOpen = function()
		inspDrawer.Visible = inspectorOpen
		W.setToggle(inspBtn, inspectorOpen, C.blue)
		savePref("inspectorOpen", inspectorOpen)
	end
	inspBtn.MouseButton1Click:Connect(function()
		inspectorOpen = not inspectorOpen
		applyInspectorOpen()
		if inspectorOpen then refreshInspector() end
	end)
	applyInspectorOpen()

	local inspItems = {}
	local function makeSection(title, accent)
		local card = W.new("Frame", {
			Size = UDim2.new(1, -4, 0, 0), AutomaticSize = Enum.AutomaticSize.Y,
			BackgroundColor3 = C.card, BackgroundTransparency = 0.15, BorderSizePixel = 0,
		}, inspScroll)
		W.corner(card, 10)
		W.stroke(card, C.borderSoft, 1, 0.35)
		W.new("UIPadding", { PaddingTop = UDim.new(0, 10), PaddingBottom = UDim.new(0, 10), PaddingLeft = UDim.new(0, 10), PaddingRight = UDim.new(0, 10) }, card)
		W.new("UIListLayout", { Padding = UDim.new(0, 7), SortOrder = Enum.SortOrder.LayoutOrder }, card)

		local hdr = W.new("Frame", { Size = UDim2.new(1, 0, 0, 16), BackgroundTransparency = 1 }, card)
		W.new("Frame", { Position = UDim2.fromOffset(0, 2), Size = UDim2.fromOffset(3, 12), BackgroundColor3 = accent or C.blue, BorderSizePixel = 0 }, hdr)
		W.label(hdr, title, {
			Position = UDim2.fromOffset(9, 0), Size = UDim2.new(1, -9, 1, 0),
			FontFace = F.bold, TextSize = 10, TextTruncate = Enum.TextTruncate.AtEnd,
		})
		table.insert(inspItems, card)
		return card
	end

	local function makeRowBtns(parent, specs)
		local r = W.new("Frame", { Size = UDim2.new(1, 0, 0, 26), BackgroundTransparency = 1 }, parent)
		W.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 5) }, r)
		local w = math.floor((INSP_W - 44 - (#specs - 1) * 5) / #specs)
		for _, sp in specs do
			local b = W.button(r, sp[1], w, 26, sp[2], { bg = sp[3] or C.pill, size = 11, radius = 6 })
			if sp[4] then W.setToggle(b, true, sp[4]) end
		end
	end

	refreshInspector = function()
		W.setHero(tabCamBtn, inspectorTab == "camera", C.blue)
		W.setHero(tabActBtn, inspectorTab == "actor", C.blue)
		if not inspectorOpen then return end

		for _, o in inspItems do o:Destroy() end
		table.clear(inspItems)

		if inspectorTab == "camera" then
			local mode = CameraCtrl.mode
			local camCard = makeSection(string.upper(MODE_LABEL[mode]) .. " CAMERA", MODE_COLOR[mode])

			if mode == "free" then
				W.slider(camCard, screenGui, "Viewport FOV", CameraCtrl.getFov(), 15, 110, 1, "%.0f deg", C.amber, function(v)
					CameraCtrl.setFov(v)
				end)
				makeRowBtns(camCard, {
					{ "28", function() CameraCtrl.setFov(28) refreshInspector() end },
					{ "38", function() CameraCtrl.setFov(38) refreshInspector() end },
					{ "46", function() CameraCtrl.setFov(46) refreshInspector() end },
					{ "60", function() CameraCtrl.setFov(60) refreshInspector() end },
				})
				makeRowBtns(camCard, { { "To Shot", jumpCamToShot }, { "Focus Actor", focusSelectedActor } })
			elseif mode == "freecam" then
				W.slider(camCard, screenGui, "Fly Speed", CameraCtrl.freeSpeed, 2, 120, 1, "%.0f", C.teal, function(v)
					CameraCtrl.freeSpeed = v
				end, function(v) savePref("freeSpeed", v) end)
				W.slider(camCard, screenGui, "Smoothness", CameraCtrl.freeSmooth, 0, 0.96, 0.02, "%.2f", C.teal, function(v)
					CameraCtrl.freeSmooth = v
				end, function(v) savePref("freeSmooth", v) end)
				W.slider(camCard, screenGui, "FOV", CameraCtrl.freeFov, 15, 110, 1, "%.0f deg", C.teal, function(v)
					CameraCtrl.setFov(v)
				end)
				W.slider(camCard, screenGui, "Roll Tilt", CameraCtrl.freeRoll, -45, 45, 0.5, "%.1f deg", C.teal, function(v)
					CameraCtrl.freeRoll = v
				end)
				makeRowBtns(camCard, {
					{ "To Shot", jumpCamToShot },
					{ "Focus", focusSelectedActor },
					{ "Roll 0", function() CameraCtrl.resetRoll() refreshInspector() end },
				})
				W.label(camCard, "WASD/QE move | RMB look | Wheel speed | Shift slow | Z/X roll", {
					Size = UDim2.new(1, 0, 0, 26), TextWrapped = true, TextColor3 = C.dim, TextSize = 10,
				})
			elseif mode == "follow" then
				local targetBtn
				targetBtn = W.button(camCard, "Target: " .. CameraCtrl.followTarget .. "  v", INSP_W - 44, 26, function()
					local items = {
						{ label = "selected (auto)", checked = CameraCtrl.followTarget == "selected", onClick = function()
							CameraCtrl.followTarget = "selected" refreshInspector()
						end },
					}
					if Player.story then
						local ids = {}
						for _, s in Player.story.scenes do
							for id in s.characters or {} do if not table.find(ids, id) then table.insert(ids, id) end end
						end
						table.sort(ids)
						for _, id in ids do
							table.insert(items, { label = id, checked = CameraCtrl.followTarget == id, onClick = function()
								CameraCtrl.followTarget = id refreshInspector()
							end })
						end
					end
					popover.open(targetBtn, items, { width = 200 })
				end, { bg = C.input, stroke = C.borderSoft, size = 11 })

				local function presetRow(names)
					local specs = {}
					for _, n in names do
						table.insert(specs, { n, function() CameraCtrl.applyFollowPreset(n) refreshInspector() end, nil, if CameraCtrl.followPreset == n then C.violet else nil })
					end
					makeRowBtns(camCard, specs)
				end
				presetRow({ "3/4", "Front", "Side" })
				presetRow({ "Back", "Close", "Wide" })

				W.slider(camCard, screenGui, "Distance", CameraCtrl.followDist, 2.5, 35, 0.5, "%.1f", C.violet, function(v) CameraCtrl.followDist = v end)
				W.slider(camCard, screenGui, "Height", CameraCtrl.followHeight, 0.5, 9, 0.2, "%.1f", C.violet, function(v) CameraCtrl.followHeight = v end)
				W.slider(camCard, screenGui, "Yaw Angle", CameraCtrl.followYaw, -180, 180, 2, "%.0f deg", C.violet, function(v) CameraCtrl.followYaw = v end)
				W.slider(camCard, screenGui, "FOV", CameraCtrl.followFov, 18, 90, 1, "%.0f deg", C.violet, function(v) CameraCtrl.followFov = v end)
				W.slider(camCard, screenGui, "Smoothness", CameraCtrl.followSmooth, 0, 0.96, 0.02, "%.2f", C.violet, function(v) CameraCtrl.followSmooth = v end)
			end

			if Player.story then
				local _, _, sh, idx = Player.activeShotPose()
				if sh then
					local shotCard = makeSection(string.format("ACTIVE SHOT #%d (f%d-%d)", idx, sh.startFrame, sh.endFrame), C.shotAccent)
					W.slider(shotCard, screenGui, "Shot FOV", sh.fov or 46, 15, 110, 1, "%.0f deg", C.shotAccent, function(v)
						sh.fov = math.round(v) Player.render(Player.frame)
					end, function() commitStory("Shot #" .. idx .. " FOV") end)

					local easeBtn
					easeBtn = W.button(shotCard, "Ease: " .. tostring(sh.ease or "gentle") .. "  v", INSP_W - 44, 26, function()
						local items = {}
						for _, e in EASE_NAMES do
							table.insert(items, { label = e, checked = (sh.ease or "gentle") == e, onClick = function()
								sh.ease = e commitStory("Shot ease " .. e)
							end })
						end
						popover.open(easeBtn, items, { width = 180 })
					end, { bg = C.input, stroke = C.borderSoft, size = 11 })

					local curRoll = if type(sh.roll) == "number" then sh.roll elseif type(sh.roll) == "table" then sh.roll[1] else 0
					W.slider(shotCard, screenGui, "Roll", curRoll, -45, 45, 0.5, "%.1f deg", C.shotAccent, function(v)
						sh.roll = if math.abs(v) < 0.2 then nil else roundN(v, 1) Player.render(Player.frame)
					end, function() commitStory("Shot roll") end)
					W.slider(shotCard, screenGui, "Orbit", sh.orbit or 0, -180, 180, 5, "%.0f deg", C.shotAccent, function(v)
						sh.orbit = if math.abs(v) < 1 then nil else math.round(v) Player.render(Player.frame)
					end, function() commitStory("Shot orbit") end)
					W.slider(shotCard, screenGui, "Shake", sh.shake or 0, 0, 1.5, 0.05, "%.2f", C.shotAccent, function(v)
						sh.shake = if v <= 0.01 then nil else roundN(v, 2) Player.render(Player.frame)
					end, function() commitStory("Shot shake") end)
					W.slider(shotCard, screenGui, "Handheld", sh.handheld or 0.05, 0, 0.4, 0.02, "%.2f", C.shotAccent, function(v)
						sh.handheld = roundN(v, 2) Player.render(Player.frame)
					end, function() commitStory("Shot handheld") end)
					W.slider(shotCard, screenGui, "Glide (frames)", sh.glide or 0, 0, 30, 1, "%.0f", C.shotAccent, function(v)
						sh.glide = if v <= 0 then nil else math.round(v) Player.render(Player.frame)
					end, function() commitStory("Shot glide") end)
					W.slider(shotCard, screenGui, "Shot Settle (0=Off)", sh.settle or 0, 0, 3.0, 0.1, function(v)
						return if v < 0.05 then "Off" else string.format("%.1fs", v)
					end, C.teal, function(v)
						sh.settle = if v < 0.05 then nil else roundN(v, 1)
					end, function()
						if sh.settle and sh.settle > 0 then
							Player.settleMode = "marked" Player.settleOnCut = true
							savePref("settleMode", "marked") savePref("settleOnCut", true)
						end
						commitStory("Shot #" .. idx .. " settle")
						refreshPlaybackPills()
					end)

					makeRowBtns(shotCard, {
						{ "Hold Static", function()
							sh.toPos = { sh.fromPos[1], sh.fromPos[2], sh.fromPos[3] }
							sh.toTarget = { sh.fromTarget[1], sh.fromTarget[2], sh.fromTarget[3] }
							commitStory("Hold static")
						end },
						{ "Swap S<->E", function()
							sh.fromPos, sh.toPos = sh.toPos, sh.fromPos
							sh.fromTarget, sh.toTarget = sh.toTarget, sh.fromTarget
							commitStory("Swap shot")
						end },
					})
				end
			end
		else
			-- SCENE & ACTOR TAB
			local pbCard = makeSection("PLAYBACK & CUT SETTLE", C.teal)
			makeRowBtns(pbCard, {
				{ "Scene Only", function()
					Player.sceneOnly = not Player.sceneOnly savePref("sceneOnly", Player.sceneOnly)
					refreshPlaybackPills() refreshInspector()
				end, nil, if Player.sceneOnly then C.violet else nil },
				{ "Settle ON", function()
					Player.settleOnCut = not Player.settleOnCut savePref("settleOnCut", Player.settleOnCut)
					refreshPlaybackPills() refreshInspector()
				end, nil, if Player.settleOnCut then C.teal else nil },
			})
			makeRowBtns(pbCard, {
				{ "Marked", function()
					Player.settleMode = "marked" Player.settleOnCut = true
					savePref("settleMode", "marked") savePref("settleOnCut", true)
					refreshPlaybackPills() refreshInspector()
				end, nil, if Player.settleMode == "marked" then C.teal else nil },
				{ "Rooms", function()
					Player.settleMode = "rooms" Player.settleOnCut = true
					savePref("settleMode", "rooms") savePref("settleOnCut", true)
					refreshPlaybackPills() refreshInspector()
				end, nil, if Player.settleMode == "rooms" then C.teal else nil },
				{ "All", function()
					Player.settleMode = "all" Player.settleOnCut = true
					savePref("settleMode", "all") savePref("settleOnCut", true)
					refreshPlaybackPills() refreshInspector()
				end, nil, if Player.settleMode == "all" then C.teal else nil },
			})
			W.slider(pbCard, screenGui, "Default Hold Time", Player.settleSeconds, 0.2, 3.0, 0.1, "%.1fs", C.teal, function(v)
				Player.settleSeconds = roundN(v, 1) refreshPlaybackPills()
			end, function(v)
				Player.settleSeconds = roundN(v, 1) savePref("settleSeconds", Player.settleSeconds)
			end)
			if Player.story then
				local _, _, sh, idx, sc = Player.activeShotPose()
				if sh then
					local hasS = type(sh.settle) == "number" and sh.settle > 0.02
					local tag = tostring(sc.id) .. " #" .. idx
					makeRowBtns(pbCard, {
						{ if hasS then ("Unmark #" .. idx) else ("Mark #" .. idx), function() toggleShotSettle(sh, tag) end, nil, if hasS then C.teal else nil },
						{ "Range Start", function()
							settleRangeStart = { frame = sh.startFrame, label = tag }
							refreshInspector()
							toast("Range start: " .. tag .. " -> pick end shot & Apply", 2.4)
						end, nil, if settleRangeStart then C.blue else nil },
					})
					if settleRangeStart then
						makeRowBtns(pbCard, {
							{ "Apply Range (" .. settleRangeStart.label .. ")", function()
								applySettleRange(settleRangeStart.frame, sh.startFrame, Player.settleSeconds)
							end, nil, C.teal },
							{ "Clear", function()
								applySettleRange(settleRangeStart.frame, sh.startFrame, nil)
							end },
						})
					end
				end
			end
			makeRowBtns(pbCard, {
				{ "Auto-Mark Rooms", autoMarkRoomSettles },
				{ "Clear Marks", clearAllSettles },
			})

			if not Player.story then return end

			local fInt = math.floor(Player.frame + 0.5)
			local scene = Player.sceneAt(fInt)

			-- TIME OF DAY CARD
			local timeCard = makeSection("TIME OF DAY (LIGHTING)", C.amber)
			local exactTK = findTimeKeyAt(fInt)
			local activeTK = exactTK
			if not activeTK and Player.story.timeKeys then
				for _, kk in Player.story.timeKeys do if kk.frame <= fInt then activeTK = kk end end
			end
			local curClock = if exactTK then exactTK.clockTime else Lighting.ClockTime
			W.label(timeCard, if exactTK then ("Key @ f" .. fInt .. " - " .. fmtClock(exactTK.clockTime) .. " (" .. (exactTK.mode or "hold") .. ")")
				else ("Preview " .. fmtClock(curClock) .. " (click Preset or + Key)"), {
				Size = UDim2.new(1, 0, 0, 14), TextColor3 = if exactTK then C.cyan else C.dim, FontFace = F.mono, TextSize = 10,
			})
			W.slider(timeCard, screenGui, "Clock Time", curClock, 0, 23.75, 0.25, fmtClock, C.amber, function(v)
				Lighting.ClockTime = v % 24
				if exactTK then exactTK.clockTime = roundN(v % 24, 2) end
			end, function(v)
				if exactTK then setTimeKey(v, exactTK.mode, fInt) end
			end)
			local function timePresetRow(slice)
				local specs = {}
				for _, pr in slice do
					table.insert(specs, { pr[1], function() setTimeKey(pr[2], exactTK and exactTK.mode or "hold", fInt) end })
				end
				makeRowBtns(timeCard, specs)
			end
			timePresetRow({ TIME_PRESETS[1], TIME_PRESETS[2], TIME_PRESETS[3] })
			timePresetRow({ TIME_PRESETS[4], TIME_PRESETS[5], TIME_PRESETS[6] })

			local curMode = (exactTK and exactTK.mode) or (activeTK and activeTK.mode) or "hold"
			makeRowBtns(timeCard, {
				{ "Hold (Cut)", function()
					if exactTK then exactTK.mode = "hold" commitStory("Time hold @" .. fInt)
					else setTimeKey(Lighting.ClockTime, "hold", fInt) end
				end, nil, if curMode ~= "smooth" then C.amber else nil },
				{ "Smooth", function()
					if exactTK then exactTK.mode = "smooth" commitStory("Time smooth @" .. fInt)
					else setTimeKey(Lighting.ClockTime, "smooth", fInt) end
				end, nil, if curMode == "smooth" then C.amber else nil },
			})
			makeRowBtns(timeCard, {
				{ if exactTK then "Update Key" else "+ Time Key", function() setTimeKey(Lighting.ClockTime, curMode, fInt) end, nil, C.blue },
				{ "Delete Key", function() deleteTimeKey(fInt) end, nil, if exactTK then C.rose else nil },
			})

			-- ACTOR CARD
			local selId = CameraCtrl.selectedActorId() or (selectedKeyInfo and selectedKeyInfo.actorId)
			local keys = selId and scene and scene.characters and scene.characters[selId]
			local actorCard = makeSection("ACTOR - " .. (selId or "NONE"), C.gold)
			if selId and keys then
				local exactKey = findKeyAt(keys, fInt)
				local activeKey = exactKey
				if not activeKey then
					for _, kk in keys do if kk.frame <= fInt then activeKey = kk end end
					activeKey = activeKey or keys[1]
				end
				W.label(actorCard, if exactKey then ("On Keyframe @ f" .. fInt) else ("Editing Key @ f" .. activeKey.frame), {
					Size = UDim2.new(1, 0, 0, 14), TextColor3 = if exactKey then C.cyan else C.dim, FontFace = F.mono, TextSize = 10,
				})
				makeRowBtns(actorCard, {
					{ if exactKey then "Update Pose" else "+ Key Here", function() keyActor(selId) end, nil, C.blue },
					{ "Delete Key", function() deleteActorKey(selId, fInt) end, nil, if exactKey then C.rose else nil },
				})

				local animBtn
				animBtn = W.button(actorCard, "Anim: " .. tostring(activeKey.anim or "idle") .. "  v", INSP_W - 44, 26, function()
					local items = { { section = "Studio Clips (rb_*)" } }
					for _, cName in Pose.listClips() do
						table.insert(items, { label = cName, checked = activeKey.anim == cName, onClick = function()
							activeKey.anim = cName commitStory("Set anim " .. cName)
						end })
					end
					table.insert(items, { sep = true })
					table.insert(items, { section = "Procedural Anims" })
					for _, pName in Pose.PROCEDURAL do
						table.insert(items, { label = pName, checked = activeKey.anim == pName, onClick = function()
							activeKey.anim = pName commitStory("Set anim " .. pName)
						end })
					end
					popover.open(animBtn, items, { width = 230, maxHeight = 320, searchable = true })
				end, { bg = C.input, stroke = C.borderSoft, size = 11 })

				local faceBtn
				faceBtn = W.button(actorCard, "Face: " .. tostring(activeKey.expression or "smile") .. "  v", INSP_W - 44, 26, function()
					local items = {}
					for _, e in Faces.EXPRESSIONS do
						table.insert(items, { label = e, checked = (activeKey.expression or "smile") == e, onClick = function()
							activeKey.expression = e commitStory("Set face " .. e)
						end })
					end
					popover.open(faceBtn, items, { width = 180 })
				end, { bg = C.input, stroke = C.borderSoft, size = 11 })

				-- Quick 1-click 3D Tears / Emotional eyes presets
				local curExp = activeKey.expression or "smile"
				makeRowBtns(actorCard, {
					{ "Normal", function() activeKey.expression = "smile" commitStory("Face smile") end, nil, if curExp ~= "sad" and curExp ~= "cry" then C.blue else nil },
					{ "Teary", function() activeKey.expression = "sad" commitStory("Face sad (teary)") end, nil, if curExp == "sad" then C.cyan else nil },
					{ "Cry 3D", function() activeKey.expression = "cry" commitStory("Face cry (3D tears)") end, nil, if curExp == "cry" then C.cyan else nil },
				})

				local lookBtn
				lookBtn = W.button(actorCard, "Look: " .. tostring(activeKey.look or "(none)") .. "  v", INSP_W - 44, 26, function()
					local items = {
						{ label = "(none)", checked = not activeKey.look, onClick = function() activeKey.look = nil commitStory("Clear look") end },
						{ label = "camera", checked = activeKey.look == "camera", onClick = function() activeKey.look = "camera" commitStory("Look camera") end },
					}
					for otherId in scene.characters or {} do
						if otherId ~= selId then
							table.insert(items, { label = otherId, checked = activeKey.look == otherId, onClick = function()
								activeKey.look = otherId commitStory("Look " .. otherId)
							end })
						end
					end
					popover.open(lookBtn, items, { width = 180 })
				end, { bg = C.input, stroke = C.borderSoft, size = 11 })

				makeRowBtns(actorCard, { { "Focus Camera", focusSelectedActor } })
			else
				W.label(actorCard, "Click an actor row or keyframe diamond to edit.", {
					Size = UDim2.new(1, 0, 0, 26), TextWrapped = true, TextColor3 = C.dim, TextSize = 11,
				})
			end

			-- PROPS (ATTACH / MOVE) CARD
			local propCard = makeSection("PROPS (HOLD / MOVE)", C.emerald)
			local studioProp = selectedPropInStudio()
			if studioProp then selectedPropId = studioProp end
			local availProps = Props.listWorkspace()
			if not selectedPropId and #availProps > 0 then selectedPropId = availProps[1] end

			local propPickBtn
			propPickBtn = W.button(propCard, "Prop: " .. tostring(selectedPropId or "(none in ShortsProps)") .. "  v", INSP_W - 44, 26, function()
				local items = { { section = "workspace.ShortsProps" } }
				if #availProps == 0 then
					table.insert(items, { label = "Add Selected Model/Part to ShortsProps", onClick = moveSelectionToProps })
				else
					for _, name in availProps do
						table.insert(items, { label = name, checked = selectedPropId == name, onClick = function()
							selectedPropId = name
							local pf = Props.folder(false)
							local inst = pf and pf:FindFirstChild(name)
							if inst then Selection:Set({ inst }) end
							refreshInspector()
						end })
					end
					table.insert(items, { sep = true })
					table.insert(items, { label = "+ Move Selection to ShortsProps", onClick = moveSelectionToProps })
				end
				popover.open(propPickBtn, items, { width = 230 })
			end, { bg = C.input, stroke = C.borderSoft, size = 11 })

			if selectedPropId then
				local exactPK = findPropKeyAt(selectedPropId, fInt)
				if exactPK then
					propAttachChoice = exactPK.attach or "world"
					propEaseChoice = exactPK.ease or "smooth"
				end
				W.label(propCard, if exactPK then ("Key @ f" .. fInt .. " | " .. tostring(exactPK.attach or "world") .. (if exactPK.visible == false then " [Hidden]" else ""))
					else ("Move prop in viewport, pick Attach, click + Key"), {
					Size = UDim2.new(1, 0, 0, 14), TextColor3 = if exactPK then C.cyan else C.dim, FontFace = F.mono, TextSize = 10,
				})

				local attachBtn
				attachBtn = W.button(propCard, "Attach: " .. tostring(propAttachChoice) .. "  v", INSP_W - 44, 26, function()
					local items = {
						{ label = "world (Stage)", checked = propAttachChoice == "world", onClick = function()
							propAttachChoice = "world" refreshInspector()
						end },
						{ sep = true },
					}
					local actors = {}
					for aid in scene.characters or {} do table.insert(actors, aid) end
					table.sort(actors)
					for _, aid in actors do
						table.insert(items, { section = aid })
						for _, limb in Props.ATTACH_LIMBS do
							local spec = aid .. ":" .. limb
							table.insert(items, { label = limb, sub = aid, checked = propAttachChoice == spec, onClick = function()
								propAttachChoice = spec refreshInspector()
							end })
						end
					end
					popover.open(attachBtn, items, { width = 225, maxHeight = 320 })
				end, { bg = C.input, stroke = C.borderSoft, size = 11 })

				makeRowBtns(propCard, {
					{ "Smooth", function() propEaseChoice = "smooth" if exactPK then exactPK.ease = "smooth" commitStory("Prop smooth") else refreshInspector() end end, nil, if propEaseChoice == "smooth" then C.emerald else nil },
					{ "Linear", function() propEaseChoice = "linear" if exactPK then exactPK.ease = "linear" commitStory("Prop linear") else refreshInspector() end end, nil, if propEaseChoice == "linear" then C.emerald else nil },
					{ "Hold", function() propEaseChoice = "hold" if exactPK then exactPK.ease = "hold" commitStory("Prop hold") else refreshInspector() end end, nil, if propEaseChoice == "hold" then C.emerald else nil },
				})

				makeRowBtns(propCard, {
					{ if exactPK then "Update Prop" else "+ Key Prop", function() keyProp(selectedPropId, propAttachChoice, true, propEaseChoice) end, nil, C.emerald },
					{ "Hide Here", function() keyProp(selectedPropId, propAttachChoice, false, propEaseChoice) end },
					{ "Del", function() deletePropKey(selectedPropId, fInt) end, nil, if exactPK then C.rose else nil },
				})
			else
				makeRowBtns(propCard, { { "+ Add Selected to ShortsProps", moveSelectionToProps, nil, C.emerald } })
			end

			-- SCENE & SET ORIGIN
			local setCard = makeSection("SCENE & SET ORIGIN", C.sceneAccent)
			local _, setFound = Importer.setOrigin(scene.location)
			W.label(setCard, tostring(scene.id) .. " - " .. tostring(scene.location) .. (if setFound then "  [OK]" else "  [Missing]"), {
				Size = UDim2.new(1, 0, 0, 18), TextColor3 = if setFound then C.emerald else C.amber,
				FontFace = F.semi, TextSize = 11, TextTruncate = Enum.TextTruncate.AtEnd,
			})
			makeRowBtns(setCard, { { "Set Origin Here", createSetOriginHere }, { "Export JSON", doExport } })
		end
	end

	------------------------------------------------------------------ Sync & Global Hotkeys
	refreshCameraUI = function()
		local mode = CameraCtrl.mode
		for m, b in modeBtns do
			W.setHero(b, m == mode, MODE_COLOR[m])
		end
		if Overlay.on then
			local scene = Player.story and Player.sceneAt(Player.frame)
			Overlay.updateHud(string.format("%s | F%d | %d deg | %s",
				if scene then tostring(scene.id) else "-",
				math.floor(Player.frame + 0.5),
				CameraCtrl.getFov(),
				string.upper(MODE_LABEL[mode])))
		end
	end

	CameraCtrl.onChange = function() refreshCameraUI() end

	selConn = Selection.SelectionChanged:Connect(function()
		if not UI.open or UI.cinemaMode then return end
		local id = CameraCtrl.selectedActorId()
		if id then
			selectedKeyInfo = { actorId = id, frame = math.floor(Player.frame + 0.5) }
			refreshInspector()
			refreshActiveHighlights()
			return
		end
		local pid = selectedPropInStudio()
		if pid then
			selectedPropId = pid
			refreshInspector()
			refreshActiveHighlights()
		end
	end)

	uisConn = UserInputService.InputBegan:Connect(function(input)
		if not UI.open then return end
		if input.UserInputType ~= Enum.UserInputType.Keyboard then return end
		if typingCount > 0 or UserInputService:GetFocusedTextBox() ~= nil then return end

		local ctrl = UserInputService:IsKeyDown(Enum.KeyCode.LeftControl) or UserInputService:IsKeyDown(Enum.KeyCode.RightControl)
		local shift = UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) or UserInputService:IsKeyDown(Enum.KeyCode.RightShift)
		local alt = UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt)
		local kc = input.KeyCode

		if ctrl and not alt and kc == Enum.KeyCode.B then
			toggleCinemaMode()
			return
		end
		if ctrl or alt then return end

		if kc == Enum.KeyCode.Space then
			togglePlay()
		elseif kc == Enum.KeyCode.Escape then
			if popover.isOpen() then popover.close()
			elseif UI.cinemaMode then setCinemaMode(false) end
		elseif kc == Enum.KeyCode.Left or kc == Enum.KeyCode.Comma then
			Player.seek(math.floor(Player.frame) - (if shift then 10 else 1))
		elseif kc == Enum.KeyCode.Right or kc == Enum.KeyCode.Period then
			Player.seek(math.floor(Player.frame) + (if shift then 10 else 1))
		elseif kc == Enum.KeyCode.LeftBracket then
			jumpShot(-1)
		elseif kc == Enum.KeyCode.RightBracket then
			jumpShot(1)
		end
	end)

	------------------------------------------------------------------ Player Callbacks & Public API
	local lastInspScene, lastInspShot = nil, nil
	Player.onFrame = function(f)
		local x = xOfFrame(f)
		playhead.Position = UDim2.fromOffset(x, 0)
		playheadCap.Position = UDim2.fromOffset(x, RULER_H)

		local fInt = math.floor(f + 0.5)
		if typingCount == 0 then frameBox.Text = tostring(fInt) end
		local fps = Player.story and Player.story.fps or 30
		local scene = Player.story and Player.sceneAt(f)
		timecodeLbl.Text = fmtTime(f, fps)
		metaLbl.Text = string.format("/ %d  %s #%d", Player.duration(), scene and tostring(scene.id) or "-", Player.activeShotIdx or 1)

		updatePlayButtonVisual()
		refreshActiveHighlights()
		if not Player.playing and inspectorOpen and (scene ~= lastInspScene or Player.activeShotIdx ~= lastInspShot) then
			lastInspScene, lastInspShot = scene, Player.activeShotIdx
			refreshInspector()
		end
		refreshCameraUI()
	end

	Player.onSettle = function(rem)
		if rem > 0 then
			playBtn.Text = string.format("Hold %.1fs", rem)
			W.setHero(playBtn, true, C.teal)
		else
			updatePlayButtonVisual()
		end
	end

	Player.onFlash = function(flash, cue)
		Overlay.updateFlash(flash, cue)
	end

	function UI.setOpen(on)
		UI.open = on and true or false
		screenGui.Enabled = UI.open
		if UI.open then
			if UI.cinemaMode then setCinemaMode(false, true) end
			if not Player.story then
				local lastSlug = loadPref("lastSlug", nil)
				local list = Data.list()
				local pick = if type(lastSlug) == "string" and table.find(list, lastSlug) then lastSlug else list[1]
				if pick then loadSlug(pick) end
			else
				if CameraCtrl.mode == "shot" then
					CameraCtrl.setMode(if prevEditMode == "shot" then "free" else prevEditMode)
					Player.lookThrough = false
				end
				Player.render(Player.frame)
				timeline.rebuild()
				refreshCameraUI()
				refreshInspector()
			end
		else
			popover.close()
			UI.cinemaMode = false
			editorLayer.Visible = true
			if UI.guideOn then UI.setGuide(false) end
			Player.stop()
			updatePlayButtonVisual()
		end
		if UI.onOpenChanged then UI.onOpenChanged(UI.open) end
	end

	function UI.setGuide(on)
		UI.guideOn = on and true or false
		Overlay.setEnabled(UI.guideOn)
		W.setToggle(guideBtn, UI.guideOn, C.blue)
		refreshCameraUI()
	end

	UI.load = function(slug)
		if not UI.open then UI.setOpen(true) end
		loadSlug(slug)
		return slug
	end
	UI.keyActor = keyActor
	UI.setTimeKey = setTimeKey
	UI.camKey = camKey
	UI.togglePlay = togglePlay
	UI.stop = doStop
	UI.jumpShot = jumpShot
	UI.jumpCamToShot = jumpCamToShot
	UI.focusActor = focusSelectedActor
	UI.toggleCinemaMode = toggleCinemaMode
	UI.setCinemaMode = setCinemaMode
	UI.setCameraMode = function(mode)
		if mode == "shot" then
			setCinemaMode(true, true)
		else
			prevEditMode = mode
			if UI.cinemaMode then
				UI.cinemaMode = false
				editorLayer.Visible = true
			end
			Player.setCameraMode(mode)
			refreshCameraUI()
			refreshInspector()
		end
	end
	UI.cycleCameraMode = function()
		if UI.cinemaMode then setCinemaMode(false) return end
		local order = { "free", "freecam", "follow" }
		local i = table.find(order, CameraCtrl.mode) or 0
		local nxt = order[i % #order + 1]
		UI.setCameraMode(nxt)
		toast("Camera: " .. MODE_LABEL[nxt], 1.4)
	end

	refreshCameraUI()
	return screenGui
end

function UI.destroy()
	Data.unwatch()
	if uisConn then uisConn:Disconnect() uisConn = nil end
	if selConn then selConn:Disconnect() selConn = nil end
	if popover then popover.close() end
	Overlay.destroy()
	if screenGui then
		screenGui:Destroy()
		screenGui = nil
	end
	editorLayer = nil
end

return UI
