--!nocheck
-- Vfx: simple stand-ins for the engine's VFX (components/Vfx.tsx), a pure function of the frame: a billboard symbol
-- per head effect, a growing ring for shockwave/impact/dust, a screen flash. Created when the frame enters
-- [startFrame, endFrame], destroyed when it leaves (scrubbing back removes them).
-- shortcut: symbols, not the engine's particle look; build real ParticleEmitter kits if the picture needs them.
local Vfx = {}

local SYMBOL = {
	sweat = { "💧", Color3.fromRGB(120, 190, 255) },
	anger = { "💢", Color3.fromRGB(255, 70, 70) }, question = { "?", Color3.fromRGB(255, 255, 255) },
	exclaim = { "!", Color3.fromRGB(255, 220, 60) }, hearts = { "♥", Color3.fromRGB(255, 90, 140) },
	sparkle = { "✦", Color3.fromRGB(255, 240, 150) }, glow = { "✦", Color3.fromRGB(255, 250, 200) },
	zzz = { "Zzz", Color3.fromRGB(200, 220, 255) }, confetti = { "🎉", Color3.fromRGB(255, 255, 255) },
	money = { "$", Color3.fromRGB(90, 220, 110) }, paper = { "▭", Color3.fromRGB(255, 255, 255) },
	smoke = { "☁", Color3.fromRGB(200, 200, 200) }, speed_lines = { "≡", Color3.fromRGB(255, 255, 255) },
}
local RING = { shockwave = true, impact = true, dust = true }

local folder
local live = {} -- [key] = instance

local function getFolder()
	if not folder or not folder.Parent then
		folder = Instance.new("Folder")
		folder.Name = "_ShortsCutsceneFX"
		folder.Archivable = false
		folder.Parent = workspace
	end
	return folder
end

local function make(spec)
	if RING[spec.type] then
		local p = Instance.new("Part")
		p.Shape = Enum.PartType.Cylinder
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.Material = Enum.Material.Neon
		p.Color = if spec.type == "dust" then Color3.fromRGB(210, 190, 160) else Color3.fromRGB(255, 255, 255)
		p.Archivable = false
		p.Parent = getFolder()
		return p
	end
	local sym = SYMBOL[spec.type]
	if not sym then return nil end
	local a = Instance.new("Part")
	a.Anchored, a.CanCollide, a.CanQuery, a.Transparency = true, false, false, 1
	a.Size = Vector3.new(0.2, 0.2, 0.2)
	a.Archivable = false
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromScale(2.2, 2.2)
	bb.AlwaysOnTop = true
	bb.LightInfluence = 0
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Text = sym[1]
	t.TextColor3 = spec.color and Color3.fromHex(spec.color) or sym[2]
	t.TextScaled = true
	t.Font = Enum.Font.FredokaOne
	t.TextStrokeTransparency = 0.2
	t.Parent = bb
	bb.Parent = a
	a.Parent = getFolder()
	return a
end

--- Updates effects for this frame. actorAt(id) -> world CFrame of the actor's feet (or nil); origin = stage CFrame.
--- Returns the screen flash amount 0..1.
function Vfx.update(scene, frame, origin, actorAt)
	local seen = {}
	local flash = 0
	for i, spec in scene.vfx or {} do
		if frame >= spec.startFrame and frame <= spec.endFrame then
			local u = (frame - spec.startFrame) / math.max(1, spec.endFrame - spec.startFrame)
			if spec.type == "flash" then
				flash = math.max(flash, 1 - u)
			else
				local key = scene.id .. "#" .. i
				seen[key] = true
				local inst = live[key]
				if not inst then
					inst = make(spec)
					live[key] = inst
				end
				if inst then
					local base
					if spec.actor then base = actorAt(spec.actor) end
					if not base then
						local a = spec.at or { 0, 0, 0 }
						base = origin * CFrame.new(a[1], a[2], a[3])
					end
					local sc = spec.scale or 1
					if RING[spec.type] then
						local r = (2 + u * 8) * sc
						inst.Size = Vector3.new(0.15, r, r)
						inst.Transparency = 0.2 + 0.8 * u
						inst.CFrame = base * CFrame.new(0, 0.1, 0) * CFrame.Angles(0, 0, math.rad(90))
					else
						local head = if spec.type == "dust" then 0.3 else 5.8
						inst.CFrame = base * CFrame.new(0.9, head + math.sin(frame * 0.25) * 0.15 + u * 0.4, 0)
						local bb = inst:FindFirstChildOfClass("BillboardGui")
						bb.Size = UDim2.fromScale(2.2 * sc, 2.2 * sc)
						bb.TextLabel.TextTransparency = math.max(0, (u - 0.75) * 4)
					end
				end
			end
		end
	end
	for key, inst in live do
		if not seen[key] then
			if inst then inst:Destroy() end
			live[key] = nil
		end
	end
	return flash
end

--- Returns { [actorId] = 2 } for actors with an active `tears` VFX on this frame (rendered as real 3D tears by Faces).
function Vfx.activeTears(scene, frame)
	local out = {}
	for _, spec in (scene and scene.vfx) or {} do
		if spec.type == "tears" and spec.actor and frame >= spec.startFrame and frame <= spec.endFrame then
			out[spec.actor] = 2
		end
	end
	return out
end

function Vfx.clear()
	for key, inst in live do
		if inst then inst:Destroy() end
		live[key] = nil
	end
	if folder then
		folder:Destroy()
		folder = nil
	end
end

return Vfx
