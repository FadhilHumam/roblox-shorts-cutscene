--!nocheck
-- Shorts Cutscene: plays and edits Roblox story cutscenes (engine story JSON) in Edit mode. Local plugin.
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")
if not RunService:IsEdit() then return end -- playtest data models: nothing to do

local UI = require(script.UI)
local Player = require(script.Player)
local CameraCtrl = require(script.CameraCtrl)
local Data = require(script.Data)
local Importer = require(script.Importer)

local toolbar = plugin:CreateToolbar("Shorts Cutscene")
local btn = toolbar:CreateButton("ShortsCutscene", "Open the Shorts Cutscene Studio HUD", "rbxassetid://4458901886", "Shorts Cutscene")
btn.ClickableWhenViewportHidden = false

UI.build(plugin)
btn:SetActive(UI.open)
btn.Click:Connect(function()
	UI.setOpen(not UI.open)
end)
UI.onOpenChanged = function(isOpen)
	btn:SetActive(isOpen)
end

-- Rebindable Studio shortcuts (File > Advanced > Customize Shortcuts -> search "Shorts Cutscene")
-- Note: Ctrl+B (Camera/Shot Mode with auto-hide UI) and Space (Play/Pause) also work automatically in the viewport.
local function bindAction(id, label, desc, fn)
	local act = plugin:CreatePluginAction("ShortsCutscene_" .. id, "Shorts Cutscene: " .. label, desc, "", true)
	act.Triggered:Connect(fn)
end
bindAction("CinemaMode", "Toggle Camera / Shot Mode (Ctrl+B)", "Enter Shot camera and auto-hide UI", function() UI.toggleCinemaMode() end)
bindAction("PlayPause", "Play / Pause (Space)", "Toggle cutscene playback", function() UI.togglePlay() end)
bindAction("Stop", "Stop & Restore", "Stop playback and restore cast & camera", function() UI.stop() end)
bindAction("StepPrev", "Step Back 1 Frame", "Move playhead back 1 frame", function() Player.seek(math.floor(Player.frame) - 1) end)
bindAction("StepNext", "Step Forward 1 Frame", "Move playhead forward 1 frame", function() Player.seek(math.floor(Player.frame) + 1) end)
bindAction("PrevShot", "Previous Shot", "Jump playhead to previous camera shot", function() UI.jumpShot(-1) end)
bindAction("NextShot", "Next Shot", "Jump playhead to next camera shot", function() UI.jumpShot(1) end)
bindAction("CycleCam", "Cycle Edit Camera", "Switch Free / Freecam / Follow camera", function() UI.cycleCameraMode() end)
bindAction("JumpToShot", "Teleport Camera to Shot", "Move free/freecam to active shot angle", function() UI.jumpCamToShot() end)
bindAction("ToggleGuide", "Toggle 9:16 Guide", "Show or hide the 9:16 framing overlay", function() UI.setGuide(not UI.guideOn) end)
bindAction("KeyActor", "Set Actor Key", "Save selected actor pose at current frame", function() UI.keyActor() end)
bindAction("CamStart", "Camera -> Shot Start", "Save current camera as active shot start", function() UI.camKey("from") end)
bindAction("CamEnd", "Camera -> Shot End", "Save current camera as active shot end", function() UI.camKey("to") end)

-- automation hook (MCP / command bar): ServerStorage._ShortsCutsceneAPI:Invoke(cmd, ...)
local api = ServerStorage:FindFirstChild("_ShortsCutsceneAPI")
if api then api:Destroy() end
api = Instance.new("BindableFunction")
api.Name = "_ShortsCutsceneAPI"
api.Archivable = false
api.OnInvoke = function(cmd, a, b)
	if cmd == "import" then
		local story, err = Data.importText(a, b)
		return story ~= nil, err
	elseif cmd == "open" then
		UI.setOpen(if a == nil then true else a)
		return true, UI.open
	elseif cmd == "cinema" then
		UI.setCinemaMode(if a == nil then not UI.cinemaMode else a)
		return true, UI.cinemaMode
	elseif cmd == "ui_load" then
		return UI.load(a)
	elseif cmd == "ui_key" then
		UI.keyActor(a)
		return true
	elseif cmd == "time_key" then
		UI.setTimeKey(a, b)
		return true
	elseif cmd == "warmup" then
		return Player.warmup()
	elseif cmd == "load" then
		local story, err = Data.load(a)
		if not story then return false, err end
		Player.setStory(a, story)
		Player.render(0)
		return true, Player.warnings
	elseif cmd == "seek" then
		Player.seek(a)
		return true
	elseif cmd == "play" then
		Player.play()
		return true
	elseif cmd == "pause" then
		Player.pause()
		return true, Player.frame
	elseif cmd == "stop" then
		Player.stop()
		return true
	elseif cmd == "look" then
		UI.setCameraMode(if a then "shot" else "free")
		return true
	elseif cmd == "cam_mode" then
		UI.setCameraMode(a)
		return true, CameraCtrl.mode
	elseif cmd == "gizmo" then
		CameraCtrl.setGizmo(a)
		if Player.story then Player.render(Player.frame) end
		return true, CameraCtrl.gizmoOn
	elseif cmd == "fov" then
		CameraCtrl.setFov(a)
		return true, CameraCtrl.getFov()
	elseif cmd == "guide" then
		UI.setGuide(a)
		return true
	elseif cmd == "state" then
		return {
			slug = Player.slug,
			frame = Player.frame,
			playing = Player.playing,
			active = Player.active(),
			open = UI.open,
			cinemaMode = UI.cinemaMode,
			cameraMode = CameraCtrl.mode,
			gizmo = CameraCtrl.gizmoOn,
			warnings = Player.warnings,
		}
	elseif cmd == "origin" then
		return Importer.setOrigin(a)
	end
	return false, "unknown command " .. tostring(cmd)
end
api.Parent = ServerStorage

plugin.Unloading:Connect(function()
	Player.stop()
	UI.destroy()
	if api then api:Destroy() end
end)
