--!nocheck
-- Faces: Head face Decal per `expression` (engine RobloxBody.tsx DEFAULT_FACES; ids = workspace.Face.Part.Face_*),
-- and the girls' Studio face rig (engine StudioFace.tsx): Mouth decal per expression, blink, lids/brows, pupils.
local Faces = {}
Faces.EXPRESSIONS = { "smile", "sad", "cry", "laugh", "shocked", "panic", "angry", "cool", "deadpan", "sleeping" }

-- smile keeps the actor's own face (engine faceFor: smile + own face)
local FACE = {
	sad = "rbxassetid://6511108957", -- soft worried/sad + 3D teary sheen
	cry = "rbxassetid://6553092722", -- crying + 3D rolling teardrops
	laugh = "rbxassetid://6375861659", -- Face_Happy
	shocked = "rbxassetid://6553092722", -- Face_Stunned
	panic = "rbxassetid://6375862389", -- Face_Panicked
	angry = "rbxassetid://6511105730", -- Face_Annoyed
	cool = "rbxassetid://7802851702", -- Face_Smug
	deadpan = "rbxassetid://6511108957", -- Face_Chill
	sleeping = "rbxassetid://10685556781", -- Face_Exhausted
}
local MOUTH = {
	smile = "rbxassetid://6376349741", -- Mouth_SoftSmile
	sad = "rbxassetid://6376349544", -- Mouth_Unsure
	cry = "rbxassetid://124673777325068", -- Mouth Cemberut
	laugh = "rbxassetid://6376348278", -- Mouth_Grin
	shocked = "rbxassetid://6376349471", -- Mouth_Gasp
	panic = "rbxassetid://6376349928", -- Mouth_Yell
	angry = "rbxassetid://124673777325068", -- UntukUpload.Mouth Cemberut
	cool = "rbxassetid://6376348817", -- Mouth_CatSmile
	deadpan = "rbxassetid://6376349544", -- Mouth_Unsure
	sleeping = "rbxassetid://6376349741",
}
local SHAPES = {
	smile = { close = 0, down = 0.022, brow = 0, tilt = 0, teary = 0 },
	sad = { close = 0.18, down = 0.030, brow = 0.032, tilt = 0.28, teary = 1 },
	cry = { close = 0.36, down = 0.036, brow = 0.042, tilt = 0.36, teary = 2 },
	laugh = { close = 1.0, down = 0.038, brow = 0.025, tilt = 0.06, teary = 0 },
	shocked = { close = -0.25, down = -0.018, brow = 0.06, tilt = 0.1, teary = 0 },
	panic = { close = -0.15, down = -0.015, brow = 0.045, tilt = 0.3, teary = 0 },
	angry = { close = 0.36, down = 0.038, brow = -0.03, tilt = -0.35, teary = 0 },
	cool = { close = 0.44, down = 0.034, brow = -0.01, tilt = -0.08, teary = 0 },
	deadpan = { close = 0.48, down = 0.026, brow = 0, tilt = 0, teary = 0 },
	sleeping = { close = 1.0, down = 0.035, brow = -0.015, tilt = 0, teary = 0 },
}
local LID_TRAVEL = 0.195

local function hash(s)
	local h = 7
	for i = 1, #s do
		h = (h * 31 + string.byte(s, i)) % 4294967296
	end
	return h
end
local function rnd(n)
	local x = math.sin(n * 127.1 + 311.7) * 43758.5453
	return x - math.floor(x)
end
local BLINK = { 0.5, 1, 1, 0.7, 0.35, 0.1 }
local function blinkAt(f, seed)
	local t = seed % 97
	local i = 0
	while t <= f do
		local d = f - t
		if d < 6 then return BLINK[d + 1] end
		t += 78 + math.floor(rnd(seed + i) * 60)
		i += 1
	end
	return 0
end
local function lookAt(f, seed)
	local k = math.floor((f + (seed % 40)) / 45)
	local x = if rnd(seed + k * 3.1) < 0.45 then 0 else (rnd(seed + k) - 0.5) * 2
	return x, (rnd(seed + k * 7.3) - 0.5) * 0.8
end

-- face part role from its name or its Model's name (UpperLEyeLid, LowerREyeLid, LEyePupil, LBrow ...)
local function role(part, head)
	local n = part.Name
	local m = part:FindFirstAncestorWhichIsA("Model")
	local mn = if m and m.Parent == head then m.Name else ""
	local s = mn .. "|" .. n
	if string.find(s, "Upper") then return "top" end
	if string.find(s, "Lower") then return "down" end
	if string.find(s, "Pupil") then return "iris" end
	if string.find(n, "Brow") then return "brow", (if string.sub(n, 1, 1) == "L" then "l" else "r") end
	return nil
end

local HIDDEN_TR = 0.999 -- < 0.25/255 alpha (100% invisible), stays in GPU pass so Mip 0 never evicts

-- Per-keyframe overrides (story keyframe fields `face`, `mouth`, `addition`): an rbxassetid / URL, or the name of a
-- part in workspace.Face (DecalsFace "Face_*", Mouths "Mouth_*", Additions "Add_*", e.g. "Face_SlyGrin",
-- "Mouth_SoftSmile", "Add_BlushSoft"). The part's first Decal texture is used.
local texCache = {}
function Faces.resolveTexture(v)
	if type(v) ~= "string" or v == "" then return nil end
	if string.find(v, "^rbxassetid://") or string.find(v, "^https?://") or string.find(v, "^rbxthumb://") then return v end
	if texCache[v] ~= nil then return texCache[v] or nil end
	local tex = false
	local lib = workspace:FindFirstChild("Face")
	local p = lib and lib:FindFirstChild(v, true)
	if p then
		local d = if p:IsA("Decal") then p else p:FindFirstChildWhichIsA("Decal", true)
		if d and d.Texture ~= "" then tex = d.Texture end
	end
	if not tex then warn("[ShortsCutscene] face library: no decal for '" .. v .. "' in workspace.Face") end
	texCache[v] = tex
	return tex or nil
end

--- Every face/mouth/addition texture a story's keyframes ask for (preloaded by the GPU warmup).
function Faces.storyTextures(story)
	local out = {}
	for _, sc in (story and story.scenes) or {} do
		for _, keys in sc.characters or {} do
			for _, k in keys do
				for _, f in { "face", "mouth", "addition" } do
					local t = Faces.resolveTexture(k[f])
					if t then table.insert(out, t) end
				end
			end
		end
	end
	return out
end

local function cloneDecal(src, name, tex, parent)
	local d = Instance.new("Decal")
	d.Name = name
	d.Face = src.Face
	d.Color3 = src.Color3
	d.ZIndex = src.ZIndex
	d.Texture = tex
	d.Transparency = HIDDEN_TR
	d.Archivable = false
	d.Parent = parent
	return d
end

-- Invisible Head-shaped Part that carries the expression decals. Any Decal change ON the Head (Transparency or
-- Texture) makes the R6 Humanoid re-composite Shirt+Pants+Face for seconds (low-res clothes, stale face);
-- decals on this separate part swap instantly. Actors.place moves it with the Head via rig.extras.
local function makeFaceCard(rig, head)
	local card = Instance.new("Part")
	card.Name = "_ShortsFaceCard"
	card.Transparency = 1
	card.Anchored = true
	card.CanCollide = false
	card.CanQuery = false
	card.CanTouch = false
	card.CastShadow = false
	card.Massless = true
	card.Locked = true
	card.Archivable = false
	local mesh = head:FindFirstChildOfClass("SpecialMesh")
	if mesh then
		card.Size = head.Size
		local m = mesh:Clone()
		m.Scale = mesh.Scale * 1.01 -- sit just outside the Head surface (no z-fight)
		m.Parent = card
	else
		card.Size = head.Size * 1.01
	end
	card.CFrame = head.CFrame
	card.Parent = rig.model
	table.insert(rig.extras, { part = card, limb = head, rel = CFrame.identity })
	rig.saved[card] = { cf = head.CFrame, anchored = true, castShadow = false } -- so Actors.hide moves it too
	return card
end

--- Prepares an actor's face: hides original Head.face / Mouth ONCE at session start; expressions are
--- _ShortsFace_* / _ShortsMouth_* decals on a separate _ShortsFaceCard part so the Head never changes mid-playback.
function Faces.bind(rig)
	local head = rig.limbs.Head
	for _, c in head:GetChildren() do
		if c:IsA("Decal") and (string.sub(c.Name, 1, 12) == "_ShortsFace_" or string.sub(c.Name, 1, 13) == "_ShortsMouth_") then
			c:Destroy()
		end
	end
	for _, c in rig.model:GetChildren() do
		if c.Name == "_ShortsFaceCard" or c.Name == "_ShortsAdditionCard" then -- stale card from an interrupted session: drop it and its Actors entries
			for i = #rig.extras, 1, -1 do
				if rig.extras[i].part == c then table.remove(rig.extras, i) end
			end
			rig.saved[c] = nil
			c:Destroy()
		end
	end
	rig.faceCard = nil
	rig.faceDecal = head:FindFirstChild("face") or head:FindFirstChild("Face")
	rig.mouthDecal = head:FindFirstChild("Mouth")
	rig.faceDecals = nil
	rig.mouthDecals = nil
	if rig.faceDecal or rig.mouthDecal then
		rig.faceCard = makeFaceCard(rig, head)
	end
	if rig.faceDecal then
		rig.savedFace = rig.faceDecal.Texture
		rig.savedFaceTrans = rig.faceDecal.Transparency
		-- Hide original "face" decal ONCE so playback never touches the Head (one re-composite at session start)
		rig.faceDecal.Transparency = 1
		rig.faceDecals = {
			smile = cloneDecal(rig.faceDecal, "_ShortsFace_smile", rig.savedFace, rig.faceCard),
		}
		for expr, tex in FACE do
			rig.faceDecals[expr] = cloneDecal(rig.faceDecal, "_ShortsFace_" .. expr, tex, rig.faceCard)
		end
	end
	if rig.mouthDecal then
		rig.savedMouth = rig.mouthDecal.Texture
		rig.savedMouthTrans = rig.mouthDecal.Transparency
		rig.mouthDecal.Transparency = 1
		rig.mouthDecals = {}
		for expr, tex in MOUTH do
			rig.mouthDecals[expr] = cloneDecal(rig.mouthDecal, "_ShortsMouth_" .. expr, tex, rig.faceCard)
		end
	end
	-- override slots (face / mouth / addition), hidden until a keyframe asks for them
	rig.custom = nil
	local tmpl = rig.faceDecal or rig.mouthDecal
	if tmpl and rig.faceCard then
		-- additions (blush, tears...) sit on their own card, shifted down/forward: the decal's marks are drawn at
		-- mid-height, which is eye level on the girls' face rigs; the cheeks are lower.
		rig.faceCard.Archivable = true
		local addCard = rig.faceCard:Clone()
		rig.faceCard.Archivable = false
		addCard.Archivable = false
		addCard.Name = "_ShortsAdditionCard"
		for _, c in addCard:GetChildren() do
			if c:IsA("Decal") then c:Destroy() end
		end
		local m = addCard:FindFirstChildOfClass("SpecialMesh")
		if m then m.Scale = m.Scale * 1.02 end
		addCard.Parent = rig.model
		local head = rig.limbs.Head
		local shift = if rig.faceRig ~= false and (head:FindFirstChild("UpperLEyeLid") or head:FindFirstChild("LEyePupil")) then -head.Size.Y * 0.23 else 0
		table.insert(rig.extras, { part = addCard, limb = head, rel = CFrame.new(0, shift, 0) })
		rig.saved[addCard] = { cf = head.CFrame, anchored = true, castShadow = false }
		rig.addCard = addCard
		rig.custom = {
			face = cloneDecal(tmpl, "_ShortsCustomFace", "", rig.faceCard),
			mouth = cloneDecal(tmpl, "_ShortsCustomMouth", "", rig.faceCard),
			addition = cloneDecal(tmpl, "_ShortsAddition", "", addCard),
		}
		rig.custom.addition.ZIndex = tmpl.ZIndex + 1
	end
	rig.activeKey = nil
	rig.faceParts = {}
	local eyeSumX, eyeSumY, eyeSumZ, eyeN = 0, 0, 0, 0
	for _, e in rig.extras do
		if e.limb == head then
			local r, side = role(e.part, head)
			if r then
				table.insert(rig.faceParts, { part = e.part, role = r, side = side })
				if r == "down" or r == "iris" then
					local p = e.rel.Position
					eyeSumX += math.abs(p.X)
					eyeSumY += p.Y
					eyeSumZ += p.Z
					eyeN += 1
				end
			end
		end
	end
	rig.faceRig = #rig.faceParts > 0
	rig.faceOffset = if rig.faceRig then {} else nil
	-- Exact local eye anchor on Head (measured from real eyelids/pupils on face-rig girls, else standard R6 front)
	if eyeN > 0 then
		rig.tearAnchor = Vector3.new(eyeSumX / eyeN, (eyeSumY / eyeN) - 0.03, (eyeSumZ / eyeN) - 0.035)
	else
		rig.tearAnchor = Vector3.new(0.19, -0.03, -head.Size.Z * 0.56)
	end
	rig.seed = hash(rig.model.Name)
	rig.activeExpr = nil
	rig.tearLevel = 0
	rig.tearFrame = 0
	rig.tearRig = nil
end

------------------------------------------------------------------ Dynamic 3D Tears & Glistening Eyes

local tearFolder
local function getTearFolder()
	if not tearFolder or not tearFolder.Parent then
		local stale = workspace:FindFirstChild("_ShortsCutsceneTears")
		if stale then stale:Destroy() end
		tearFolder = Instance.new("Folder")
		tearFolder.Name = "_ShortsCutsceneTears"
		tearFolder.Archivable = false
		tearFolder.Parent = workspace
	end
	return tearFolder
end

local function makeTearPart(name, shape, mat, color, size)
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Material = mat
	p.Color = color
	p.Size = size
	p.Transparency = 1
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Archivable = false
	p.Parent = getTearFolder()
	return p
end

local function ensureTearRig(rig)
	if rig.tearRig then return rig.tearRig end
	local t = {
		sheens = {
			makeTearPart(rig.model.Name .. "_SheenL", Enum.PartType.Ball, Enum.Material.Neon, Color3.fromRGB(215, 244, 255), Vector3.new(0.17, 0.038, 0.038)),
			makeTearPart(rig.model.Name .. "_SheenR", Enum.PartType.Ball, Enum.Material.Neon, Color3.fromRGB(215, 244, 255), Vector3.new(0.17, 0.038, 0.038)),
		},
		drops = {},
		active = false,
	}
	for i = 1, 4 do
		t.drops[i] = makeTearPart(rig.model.Name .. "_Tear" .. i, Enum.PartType.Ball, Enum.Material.Glass, Color3.fromRGB(175, 228, 255), Vector3.new(0.06, 0.085, 0.055))
	end
	rig.tearRig = t
	return t
end

--- Swaps face-card decal Transparency (baseTr vs 0.999) + updates face-rig & 3D tear state.
--- forceTears: optional 1 (glistening eyes) or 2 (rolling 3D teardrops) triggered by VFX `tears`.
function Faces.apply(rig, expression, frame, gaze, forceTears, overrides)
	expression = if SHAPES[expression] then expression else "smile"
	local s = SHAPES[expression]
	rig.tearLevel = math.max(s.teary or 0, forceTears or 0)
	rig.tearFrame = frame
	local cf = rig.custom and overrides and Faces.resolveTexture(overrides.face)
	local cm = rig.custom and overrides and Faces.resolveTexture(overrides.mouth)
	local ca = rig.custom and overrides and Faces.resolveTexture(overrides.addition)
	local key = expression .. "|" .. (cf or "") .. "|" .. (cm or "") .. "|" .. (ca or "")
	if rig.activeKey ~= key then
		rig.activeKey = key
		rig.activeExpr = expression
		if rig.faceDecals then
			local baseTr = rig.savedFaceTrans or 0
			for expr, d in rig.faceDecals do
				if d.Parent then
					local want = if expr == expression and not cf then baseTr else HIDDEN_TR
					if d.Transparency ~= want then d.Transparency = want end
				end
			end
		end
		if rig.mouthDecals then
			local baseTr = rig.savedMouthTrans or 0
			for expr, d in rig.mouthDecals do
				if d.Parent then
					local want = if expr == expression and not cm then baseTr else HIDDEN_TR
					if d.Transparency ~= want then d.Transparency = want end
				end
			end
		end
		if rig.custom then
			local wantTex = { face = cf, mouth = cm, addition = ca }
			for slot, d in rig.custom do
				if d and d.Parent then
					local tex = wantTex[slot]
					if tex and d.Texture ~= tex then d.Texture = tex end
					d.Transparency = if not tex then HIDDEN_TR elseif slot == "addition" then 0.35 else 0
				end
			end
		end
	end
	if not rig.faceRig then return end
	local f = math.floor(frame)
	local blink = if s.close >= 1 then 0 else blinkAt(f, rig.seed)
	local close = math.clamp(s.close + (1 - s.close) * blink, -0.3, 1)
	local dx0, dy0 = lookAt(f, rig.seed)
	local lx, ly = dx0, dy0
	if gaze then lx, ly = gaze[1] + dx0 * 0.08, gaze[2] + dy0 * 0.08 end
	local closed = close >= 0.72
	for _, fp in rig.faceParts do
		local dx, dy, dz, rz = 0, 0, 0, 0
		if fp.role == "top" then
			dy = -close * LID_TRAVEL
		elseif fp.role == "down" then
			local baseDown = s.down or 0
			-- Lift lower lid within socket seal limit (<= 0.038 avoids exposing WhiteEye below cheek)
			dy = math.max(baseDown, blink * 0.038)
		elseif fp.role == "iris" then
			dx, dy = lx * 0.026, ly * 0.016
			-- Keep iris crisp in front of sclera when open, tuck cleanly behind lids when closed so it never clips through
			dz = if closed then 0.13 else -0.01
		elseif fp.role == "brow" then
			dy = s.brow - math.max(0, close) * 0.02
			rz = (if fp.side == "l" then -1 else 1) * s.tilt
		end
		-- engine head space (+x = actor's left) -> Roblox head space (x flips, z rotation flips)
		rig.faceOffset[fp.part] = { CFrame.new(-dx, dy, dz), CFrame.Angles(0, 0, -rz) }
	end
end

function Faces.allTextures()
	local out = {}
	for _, id in FACE do table.insert(out, id) end
	for _, id in MOUTH do table.insert(out, id) end
	return out
end

--- Shows all pre-created expression decals briefly during 3D GPU Warmup so every PNG uploads Mip 0.
function Faces.setAllVisible(rig, on)
	rig.activeExpr = nil
	if rig.faceDecals then
		local tr = if on then (rig.savedFaceTrans or 0) else HIDDEN_TR
		for _, d in rig.faceDecals do
			if d.Parent then d.Transparency = tr end
		end
	end
	if rig.mouthDecals then
		local tr = if on then (rig.savedMouthTrans or 0) else HIDDEN_TR
		for _, d in rig.mouthDecals do
			if d.Parent then d.Transparency = tr end
		end
	end
end

--- Deterministically places glistening eye sheen & rolling 3D teardrops relative to Head world CFrame.
function Faces.placeTears(rig, headWorldCF, scale, parts, cfs)
	local lvl = rig.tearLevel or 0
	if lvl <= 0 or not headWorldCF then
		if rig.tearRig and rig.tearRig.active then
			rig.tearRig.active = false
			for _, p in rig.tearRig.sheens do if p.Parent then p.Transparency = 1 end end
			for _, p in rig.tearRig.drops do if p.Parent then p.Transparency = 1 end end
		end
		return
	end
	local t = ensureTearRig(rig)
	t.active = true
	local sc = scale or 1
	local a = rig.tearAnchor or Vector3.new(0.19, -0.03, -0.56)
	local f = rig.tearFrame or 0
	local shimmer = 0.28 + 0.16 * math.sin(f * 0.24 + (rig.seed or 0) * 0.01)

	-- 2 glistening lower-eye tear pools (active for both `sad` and `cry`)
	for i, side in { -1, 1 } do
		local p = t.sheens[i]
		p.Size = Vector3.new(0.16, 0.036, 0.034) * sc
		p.Transparency = if lvl >= 2 then math.max(0.12, shimmer - 0.1) else shimmer
		table.insert(parts, p)
		table.insert(cfs, headWorldCF * CFrame.new(side * a.X * sc, a.Y * sc, a.Z * sc))
	end

	-- 4 staggered 3D teardrops welling up & rolling down cheeks (active for `cry` or VFX `tears`)
	local CYCLE = 42
	for i = 1, 4 do
		local p = t.drops[i]
		if lvl < 2 then
			if p.Transparency ~= 1 then p.Transparency = 1 end
		else
			local side = if i <= 2 then -1 else 1
			local phaseOff = ((i - 1) % 2) * (CYCLE * 0.5) + (if side > 0 then 11 else 0) + ((rig.seed or 0) % 13)
			local u = ((f + phaseOff) % CYCLE) / CYCLE
			local dx, dy, szX, szY, tr
			if u < 0.30 then
				-- Welling up at lower eye corner
				local k = u / 0.30
				dx = side * (a.X * 0.92)
				dy = a.Y - 0.02 * k
				szX = 0.03 + 0.045 * k
				szY = 0.03 + 0.05 * k
				tr = 0.72 - 0.54 * k
			else
				-- Rolling down cheek & fading cleanly near chin
				local k = (u - 0.30) / 0.70
				dx = side * (a.X * 0.92) + math.sin(k * 6.2 + i) * 0.012
				dy = a.Y - 0.02 - (k ^ 1.55) * 0.44
				szX = 0.062 * (1 - 0.25 * k)
				szY = 0.092 * (1 - 0.15 * k)
				tr = if k > 0.78 then 0.18 + ((k - 0.78) / 0.22) * 0.82 else 0.18
			end
			p.Size = Vector3.new(szX, szY, 0.05) * sc
			p.Transparency = math.clamp(tr, 0.12, 1)
			table.insert(parts, p)
			table.insert(cfs, headWorldCF * CFrame.new(dx * sc, dy * sc, (a.Z - 0.012) * sc))
		end
	end
end

function Faces.clearTears()
	if tearFolder then
		tearFolder:Destroy()
		tearFolder = nil
	end
end

function Faces.restore(rig)
	rig.activeExpr = nil
	rig.activeKey = nil
	if rig.custom then
		for _, d in rig.custom do
			if d.Parent then d:Destroy() end
		end
		rig.custom = nil
	end
	if rig.addCard then
		rig.saved[rig.addCard] = nil
		for i = #rig.extras, 1, -1 do
			if rig.extras[i].part == rig.addCard then table.remove(rig.extras, i) end
		end
		rig.addCard:Destroy()
		rig.addCard = nil
	end
	rig.tearLevel = 0
	if rig.tearRig then
		for _, p in rig.tearRig.sheens do if p.Parent then p:Destroy() end end
		for _, p in rig.tearRig.drops do if p.Parent then p:Destroy() end end
		rig.tearRig = nil
	end
	if rig.faceDecals then
		for _, d in rig.faceDecals do
			if d.Parent then d:Destroy() end
		end
		rig.faceDecals = nil
	end
	if rig.mouthDecals then
		for _, d in rig.mouthDecals do
			if d.Parent then d:Destroy() end
		end
		rig.mouthDecals = nil
	end
	if rig.faceCard then
		rig.saved[rig.faceCard] = nil
		rig.faceCard:Destroy()
		rig.faceCard = nil
	end
	if rig.faceDecal then
		if rig.savedFace then rig.faceDecal.Texture = rig.savedFace end
		if rig.savedFaceTrans ~= nil then rig.faceDecal.Transparency = rig.savedFaceTrans end
	end
	if rig.mouthDecal then
		if rig.savedMouth then rig.mouthDecal.Texture = rig.savedMouth end
		if rig.savedMouthTrans ~= nil then rig.mouthDecal.Transparency = rig.savedMouthTrans end
	end
end

return Faces
