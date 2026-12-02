--!nocheck
-- Importer: story JSON file -> cutscene module, cast binding (workspace.ShortsCast) and set binding (workspace.ShortsSets).
local StudioService = game:GetService("StudioService")
local Data = require(script.Parent.Data)

local Importer = {}

--- Opens a file picker for out/editor/<slug>.json and imports it. Returns slug, story or nil, err.
function Importer.promptFile()
	local ok, file = pcall(function() return StudioService:PromptImportFileAsync({ "json" }) end)
	if not ok then return nil, tostring(file) end
	if not file then return nil, "cancelled" end
	local slug = string.gsub(file.Name, "%.json$", "")
	slug = string.gsub(slug, "%.edits$", "")
	local story, err = Data.importText(slug, file:GetBinaryContents())
	if not story then return nil, err end
	return slug, story
end

------------------------------------------------------------------ cast

-- engine preset -> Studio model name, where normalising the name is not enough (src/characters/robloxCast.ts)
local ALIAS = {
	murid_girl = "Girl - Murid Senja",
	murid_teman = "Teman 1 - Murid Senja",
	rb_dad = "Dad",
	rb_mom = "Mom",
	rb_teacher = "Teacher",
	mia_rezero = "MiaRezero",
}
local FALLBACK = "Narator"

local function norm(s)
	return string.lower((string.gsub(s, "[^%w]", "")))
end

local function isRig(m)
	return m:IsA("Model") and m:FindFirstChild("Torso") and m:FindFirstChild("Head") and m:FindFirstChild("Right Arm")
end

-- candidate source models: UntukUpload.Chara first (prompt), then workspace.Chara, then loose top-level rigs
local function sources()
	local out = {}
	local function add(folder)
		for _, m in (folder and folder:GetChildren()) or {} do
			if isRig(m) then table.insert(out, m) end
		end
	end
	local uu = workspace:FindFirstChild("UntukUpload")
	add(uu and uu:FindFirstChild("Chara"))
	add(workspace:FindFirstChild("Chara"))
	add(workspace)
	return out
end

--- Engine preset name for an actor id (story.cast value, else the id without its "#n" suffix)
function Importer.presetOf(story, id)
	local c = story.cast and story.cast[id]
	if type(c) == "string" then return c end
	if type(c) == "table" and type(c.extends) == "string" then return c.extends end
	return (string.gsub(id, "#%d+$", ""))
end

function Importer.findSource(preset)
	local want = norm(ALIAS[preset] or string.gsub(preset, "^rb_", ""))
	local fallback
	for _, m in sources() do
		if norm(m.Name) == want then return m, false end
		if not fallback and m.Name == FALLBACK then fallback = m end
	end
	return fallback, true
end

--- Makes sure workspace.ShortsCast has one R6 model per actor id. Existing ones (user bindings) are kept.
--- Returns { [id] = Model }, warnings[]
function Importer.bindCast(story)
	local warnings = {}
	local cast = workspace:FindFirstChild("ShortsCast")
	if not cast then
		cast = Instance.new("Folder")
		cast.Name = "ShortsCast"
		cast.Parent = workspace
	end
	local ids = {}
	for _, s in story.scenes do
		for id in s.characters or {} do ids[id] = true end
	end
	local out = {}
	for id in ids do
		local m = cast:FindFirstChild(id)
		if not m then
			local preset = Importer.presetOf(story, id)
			local src, fell = Importer.findSource(preset)
			if not src then
				table.insert(warnings, "actor " .. id .. ": no Studio model for '" .. preset .. "', skipped")
			else
				if fell then
					table.insert(warnings, "actor " .. id .. ": no model for '" .. preset .. "', using " .. src.Name)
				end
				m = src:Clone()
				m.Name = id
				m:SetAttribute("ShortsPreset", preset)
				for _, d in m:GetDescendants() do
					-- the clone is driven by the plugin: no stray scripts or Eclipse/Moon save links
					if d:IsA("LuaSourceContainer") or (d:IsA("ObjectValue") and d.Name == "AnimSaves") then d:Destroy() end
				end
				m.Parent = cast
			end
		end
		if m then
			if isRig(m) then out[id] = m else table.insert(warnings, "actor " .. id .. ": ShortsCast." .. id .. " is not an R6 rig") end
		end
	end
	return out, warnings
end

------------------------------------------------------------------ sets

--- Stage origin for a scene location: workspace.ShortsSets.<location> (Model pivot, BasePart CFrame,
--- ObjectValue -> its Value, or Folder with a CFrame attribute "Origin" / child part "Origin"). Position + yaw only.
function Importer.setOrigin(location)
	local sets = workspace:FindFirstChild("ShortsSets")
	local s = sets and location and sets:FindFirstChild(location)
	if not s then return CFrame.identity, false end
	if s:IsA("ObjectValue") then s = s.Value end
	local cf
	if s == nil then
		cf = nil
	elseif s:IsA("Folder") then
		local a = s:GetAttribute("Origin")
		local o = s:FindFirstChild("Origin")
		cf = if typeof(a) == "CFrame" then a elseif o and o:IsA("BasePart") then o.CFrame else nil
	elseif s:IsA("Model") or s:IsA("BasePart") then
		cf = s:GetPivot()
	end
	if not cf then return CFrame.identity, false end
	local _, ry = cf:ToEulerAnglesYXZ()
	return CFrame.new(cf.Position) * CFrame.Angles(0, ry, 0), true
end

return Importer
