--!nocheck
-- Data: cutscenes live as ModuleScripts ServerStorage.ShortsCutscenes.<slug> that return the engine's story JSON
-- (same shape both ways: fps, durationInFrames, scenes[], captions, cast...). The source is
--   return game:GetService("HttpService"):JSONDecode([==[ {...story json...} ]==])
-- so the module stays requireable and its text IS the story JSON.
local HttpService = game:GetService("HttpService")
local ServerStorage = game:GetService("ServerStorage")
local ChangeHistoryService = game:GetService("ChangeHistoryService")

local Data = {}
Data.FOLDER = "ShortsCutscenes"
local saving = false
local watchConn

function Data.unwatch()
	if watchConn then
		watchConn:Disconnect()
		watchConn = nil
	end
end

--- Calls onExternalChange() when a cutscene ModuleScript's Source changes outside Data.save (e.g. Studio Ctrl+Z / Ctrl+Y).
function Data.watch(slug, onExternalChange)
	Data.unwatch()
	local f = Data.folder(false)
	local m = f and f:FindFirstChild(slug)
	if not (m and m:IsA("ModuleScript")) then return end
	watchConn = m:GetPropertyChangedSignal("Source"):Connect(function()
		if saving then return end
		if onExternalChange then onExternalChange() end
	end)
end

function Data.folder(create)
	local f = ServerStorage:FindFirstChild(Data.FOLDER)
	if not f and create then
		f = Instance.new("Folder")
		f.Name = Data.FOLDER
		f.Parent = ServerStorage
	end
	return f
end

function Data.list()
	local out = {}
	local f = Data.folder(false)
	for _, m in (f and f:GetChildren()) or {} do
		if m:IsA("ModuleScript") and string.sub(m.Name, 1, 1) ~= "_" then
			table.insert(out, m.Name)
		end
	end
	table.sort(out)
	return out
end

local function wrap(json)
	local eq = "=="
	while string.find(json, "]" .. eq .. "]", 1, true) do
		eq ..= "="
	end
	return "-- Shorts Cutscene story (engine story JSON). Edit with the Shorts Cutscene plugin or by hand.\n"
		.. 'return game:GetService("HttpService"):JSONDecode([' .. eq .. "[\n" .. json .. "\n]" .. eq .. "])\n"
end

--- JSON text stored in a cutscene module (nil if the module is not in the JSON form)
function Data.jsonOf(module)
	local src = module.Source
	local open, eq = string.match(src, "()JSONDecode%(%[(=*)%[")
	if not open then return nil end
	local s = string.find(src, "[" .. eq .. "[", open, true) + #eq + 2
	local e = string.find(src, "]" .. eq .. "]", s, true)
	return e and string.sub(src, s, e - 1)
end

function Data.validate(story)
	if type(story) ~= "table" or type(story.scenes) ~= "table" or #story.scenes == 0 then
		return false, "not a story: needs scenes[]"
	end
	for i, s in story.scenes do
		if type(s.startFrame) ~= "number" or type(s.endFrame) ~= "number" then
			return false, "scene " .. i .. " has no startFrame/endFrame"
		end
		s.cameraShots = s.cameraShots or {}
		s.characters = s.characters or {}
	end
	story.fps = story.fps or 30
	story.durationInFrames = story.durationInFrames or story.scenes[#story.scenes].endFrame
	story.captions = story.captions or {}
	return true
end

function Data.load(slug)
	local f = Data.folder(false)
	local m = f and f:FindFirstChild(slug)
	if not m then return nil, "no cutscene " .. tostring(slug) end
	local json = Data.jsonOf(m)
	local ok, story
	if json then
		ok, story = pcall(HttpService.JSONDecode, HttpService, json)
	else
		-- hand-written Luau table: require a fresh clone (require caches)
		local c = m:Clone()
		ok, story = pcall(require, c)
		c:Destroy()
	end
	if not ok then return nil, "cannot read " .. slug .. ": " .. tostring(story) end
	local valid, err = Data.validate(story)
	if not valid then return nil, err end
	return story
end

function Data.encode(story)
	return HttpService:JSONEncode(story)
end

--- Writes the story into its module (undoable). name = undo label.
function Data.save(slug, story, name)
	local json = Data.encode(story)
	local rec = ChangeHistoryService:TryBeginRecording(name or "Shorts Cutscene edit")
	saving = true
	local ok, m = pcall(function()
		local f = Data.folder(true)
		local mod = f:FindFirstChild(slug)
		if not mod then
			mod = Instance.new("ModuleScript")
			mod.Name = slug
			mod.Parent = f
		end
		mod.Source = wrap(json)
		return mod
	end)
	saving = false
	if rec then
		ChangeHistoryService:FinishRecording(
			rec,
			if ok then Enum.FinishRecordingOperation.Commit else Enum.FinishRecordingOperation.Cancel
		)
	end
	if not ok then error(m) end
	return m
end

--- Imports story JSON text as cutscene <slug>
function Data.importText(slug, text)
	local ok, story = pcall(HttpService.JSONDecode, HttpService, text)
	if not ok then return nil, "invalid JSON: " .. tostring(story) end
	local valid, err = Data.validate(story)
	if not valid then return nil, err end
	Data.save(slug, story, "Import story " .. slug)
	return story
end

return Data
