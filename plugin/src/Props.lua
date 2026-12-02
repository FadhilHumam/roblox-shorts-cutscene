--!nocheck
-- Props: detachable & attachable animated 3D props living in workspace.ShortsProps.
-- Each prop can switch seamlessly between world (stage-relative) and any actor's limb
-- ("actorId:Right Arm", "actorId:Left Arm", "actorId:Head", "actorId:Torso"), with eased
-- local or cross-parent world transitions, visibility toggles, and full restore on Stop.
local Props = {}
Props.FOLDER = "ShortsProps"
Props.ATTACH_LIMBS = { "Right Arm", "Left Arm", "Head", "Torso" }

local function easeInOutCubic(x)
	return if x < 0.5 then 4 * x * x * x else 1 - ((-2 * x + 2) ^ 3) / 2
end

local function localCF(k)
	local p = k.pos or { 0, 0, 0 }
	local r = k.rot or { 0, 0, 0 }
	return CFrame.new(p[1], p[2], p[3]) * CFrame.fromEulerAnglesYXZ(r[1], r[2], r[3])
end

local function roundN(n, dec)
	local m = 10 ^ (dec or 3)
	return math.round(n * m) / m
end

function Props.folder(create)
	local f = workspace:FindFirstChild(Props.FOLDER)
	if not f and create then
		f = Instance.new("Folder")
		f.Name = Props.FOLDER
		f.Parent = workspace
	end
	return f
end

function Props.listWorkspace()
	local out = {}
	local f = Props.folder(false)
	for _, c in (f and f:GetChildren()) or {} do
		if c:IsA("Model") or c:IsA("BasePart") then
			table.insert(out, c.Name)
		end
	end
	table.sort(out)
	return out
end

--- Captures a prop (Model or BasePart): all BaseParts relative to its pivot, plus joints & original state for Stop.
function Props.bind(inst)
	if not (inst and (inst:IsA("Model") or inst:IsA("BasePart"))) then
		return nil, "not a Model or BasePart"
	end
	local pivot = inst:GetPivot()
	local rig = {
		inst = inst,
		pivot = pivot,
		parts = {}, -- { { part, rel } }
		saved = {}, -- [part] = { cf, anchored, castShadow }
		joints = {}, -- { { j, enabled } }
		hidden = false,
	}
	local function addPart(p)
		rig.saved[p] = { cf = p.CFrame, anchored = p.Anchored, castShadow = p.CastShadow }
		table.insert(rig.parts, { part = p, rel = pivot:ToObjectSpace(p.CFrame) })
	end
	if inst:IsA("BasePart") then addPart(inst) end
	for _, d in inst:GetDescendants() do
		if d:IsA("BasePart") then
			addPart(d)
		elseif d:IsA("JointInstance") or d:IsA("WeldConstraint") or d:IsA("RigidConstraint") then
			table.insert(rig.joints, { j = d, enabled = d.Enabled })
		end
	end
	if #rig.parts == 0 then return nil, "no BaseParts inside " .. inst.Name end
	return rig
end

function Props.begin(rig)
	for part in rig.saved do
		part.Anchored = true
	end
	for _, j in rig.joints do
		j.j.Enabled = false
	end
end

function Props.restore(rig)
	rig.hidden = false
	for part, s in rig.saved do
		if part.Parent then
			part.CFrame = s.cf
			part.Anchored = s.anchored
			part.CastShadow = s.castShadow
		end
	end
	for _, j in rig.joints do
		if j.j.Parent then j.j.Enabled = j.enabled end
	end
end

--- Resolves an attach spec ("world" or "actorId:Limb") to a world CFrame.
function Props.resolveParent(attach, origin, limbWorldFn)
	if not attach or attach == "world" then
		return origin
	end
	local actorId, limb = string.match(attach, "^([^:]+):(.+)$")
	if actorId and limb and limbWorldFn then
		local lcf = limbWorldFn(actorId, limb)
		if lcf then return lcf end
	end
	return origin
end

--- Evaluates a prop's world CFrame at frame f (or nil if hidden).
function Props.evaluate(keys, frame, origin, limbWorldFn)
	if type(keys) ~= "table" or #keys == 0 then return nil end
	local i = 1
	while i < #keys and frame >= keys[i + 1].frame do i += 1 end
	local k0, k1 = keys[i], keys[i + 1]
	if k0.visible == false then return nil end

	local p0 = Props.resolveParent(k0.attach, origin, limbWorldFn)
	local l0 = localCF(k0)
	if not k1 or frame <= k0.frame or k0.ease == "hold" or k1.visible == false then
		return p0 * l0
	end

	local span = math.max(1, k1.frame - k0.frame)
	local raw = math.clamp((frame - k0.frame) / span, 0, 1)
	local t = if k0.ease == "linear" then raw else easeInOutCubic(raw)

	local l1 = localCF(k1)
	if (k0.attach or "world") == (k1.attach or "world") then
		return p0 * l0:Lerp(l1, t)
	end
	-- Cross-parent handoff (e.g. table -> hand, or MC hand -> Alya hand): interpolate smoothly in world space
	local p1 = Props.resolveParent(k1.attach, origin, limbWorldFn)
	return (p0 * l0):Lerp(p1 * l1, t)
end

local HIDE_OFF = CFrame.new(0, -18, 0)

function Props.place(rig, worldCF, parts, cfs)
	if rig.hidden then
		rig.hidden = false
		for part, s in rig.saved do
			if part.Parent then part.CastShadow = s.castShadow end
		end
	end
	for _, entry in rig.parts do
		if entry.part.Parent then
			table.insert(parts, entry.part)
			table.insert(cfs, worldCF * entry.rel)
		end
	end
end

function Props.hide(rig, origin, parts, cfs)
	if rig.hidden then return end
	rig.hidden = true
	local hideCF = if origin then origin * HIDE_OFF else HIDE_OFF
	for part in rig.saved do
		if part.Parent then
			part.CastShadow = false
			table.insert(parts, part)
			table.insert(cfs, hideCF)
		end
	end
end

--- Reads the prop's current Studio placement relative to parentCF -> pos {x,y,z}, rot {rx,ry,rz}.
function Props.readLocal(rig, parentCF)
	local curPivot = rig.inst:GetPivot()
	-- If Parts were moved directly while joints were off, reconstruct pivot from first part's saved rel
	local first = rig.parts[1]
	if first and first.part.Parent then
		curPivot = first.part.CFrame * first.rel:Inverse()
	end
	local rel = parentCF:ToObjectSpace(curPivot)
	local rx, ry, rz = rel:ToEulerAnglesYXZ()
	return { roundN(rel.Position.X, 3), roundN(rel.Position.Y, 3), roundN(rel.Position.Z, 3) },
		{ roundN(rx, 4), roundN(ry, 4), roundN(rz, 4) }
end

return Props
