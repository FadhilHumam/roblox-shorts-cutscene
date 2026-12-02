--!nocheck
-- Actors: keyframe sampling (evaluateCharacterKeyframes), reach + gaze resolution (RobloxShortComposition.tsx) and
-- posing the R6 Models in workspace.ShortsCast. Edit mode runs no physics, so Motor6D.Transform moves nothing:
-- every part (limbs + welded accessories) is placed directly with workspace:BulkMoveTo, joints switched off
-- while playing and restored on Stop.
local Pose = require(script.Parent.Pose)

local Actors = {}

local ANIM_BLEND_FRAMES = 6
local POSE_SNAP = 7
local function smooth(x) return x * x * (3 - 2 * x) end
local function easeInOutCubic(x) return if x < 0.5 then 4 * x * x * x else 1 - ((-2 * x + 2) ^ 3) / 2 end
local function easeOutBack(x) return 1 + 2.2 * (x - 1) ^ 3 + 1.2 * (x - 1) ^ 2 end
local function lerp(a, b, k) return a + (b - a) * k end
local function lerpAngle(a, b, k)
	local d = math.fmod(b - a, math.pi * 2)
	if d > math.pi then d -= math.pi * 2 end
	if d < -math.pi then d += math.pi * 2 end
	return a + d * k
end

local function mixPoseMaps(a, b, k)
	if not a and not b then return nil end
	local out = {}
	for key, v in a or {} do out[key] = lerp(v, (b and b[key]) or 0, k) end
	for key, v in b or {} do
		if out[key] == nil then out[key] = lerp(0, v, k) end
	end
	return out
end

local function animClock(keys, i, frame)
	local anim = keys[i].anim
	local s = i
	while s > 1 and keys[s - 1].anim == anim do s -= 1 end
	local e = i + 1
	while e <= #keys and keys[e].anim == anim do e += 1 end
	local start = keys[s].frame
	local stop = if e <= #keys then keys[e].frame else math.max(start + 30, keys[#keys].frame)
	return math.max(0, frame - start) / 30, math.clamp((frame - start) / math.max(1, stop - start), 0, 1)
end

local function copy(t)
	local o = {}
	for k, v in t do o[k] = v end
	return o
end

--- Actor state at story frame (engine evaluateCharacterKeyframes)
function Actors.evaluate(keys, frame)
	local i = 1
	while i < #keys and frame >= keys[i + 1].frame do i += 1 end
	local k0, prev, k1 = keys[i], keys[i - 1], keys[i + 1]
	local blend = if prev and prev.anim ~= k0.anim then math.min(1, (frame - k0.frame) / ANIM_BLEND_FRAMES) else 1
	local st = copy(k0)
	st.frame = frame
	st.prevAnim = prev and prev.anim
	st.blend = blend
	st.animTime, st.animU = animClock(keys, i, frame)
	local gait = k0.anim == "walk" or k0.anim == "sprint"
	local dist = if k1 then math.sqrt((k1.position[1] - k0.position[1]) ^ 2 + (k1.position[3] - k0.position[3]) ^ 2) else 0
	if gait and dist < 0.3 then
		st.anim = "idle"
		if st.prevAnim == "idle" then st.prevAnim = nil end
		if not k1 or frame <= k0.frame then return st end
	end
	if not k1 or frame <= k0.frame then return st end
	local span = math.max(1, k1.frame - k0.frame)
	local t = math.min(1, (frame - k0.frame) / span)
	local moving = (dist / span) * 30 > 2
	local anim = if gait and dist < 0.3 then "idle" elseif not gait and k0.anim == "idle" and moving then "walk" else k0.anim
	local mt = if anim == "walk" or anim == "sprint" or anim == "carry_walk" then t else easeInOutCubic(t)
	local rt = smooth(math.min(1, (frame - k0.frame) / math.min(span, 10)))
	st.anim = anim
	if anim == "walk" or anim == "sprint" then
		st.gaitDistance = dist * mt
	elseif anim == "carry_walk" then
		st.gaitDistance = if dist >= 0.3 then dist * mt else 0
	end
	local a, b = k0.position, k1.position
	st.position = { lerp(a[1], b[1], mt), lerp(a[2], b[2], mt), lerp(a[3], b[3], mt) }
	st.rotationY = lerpAngle(k0.rotationY, k1.rotationY, rt)
	st.rotationX = lerp(k0.rotationX or 0, k1.rotationX or 0, mt)
	st.rotationZ = lerp(k0.rotationZ or 0, k1.rotationZ or 0, mt)
	if k0.scale or k1.scale then
		st.scale = lerp(k0.scale or 1, k1.scale or 1, easeInOutCubic(t))
	end
	local snap = math.min(span, POSE_SNAP)
	st.pose = mixPoseMaps(k0.pose, k1.pose, easeOutBack(math.clamp((frame - (k1.frame - snap)) / snap, 0, 1)))
	return st
end

------------------------------------------------------------------ reach / gaze (engine resolveReach / resolveGaze)

local BODY_POINT = {
	hand = function(s) return Vector3.new(1.5 * s, 1.55, 0.15) end,
	wrist = function(s) return Vector3.new(1.5 * s, 1.9, 0.1) end,
	arm = function(s) return Vector3.new(1.5 * s, 2.6, 0) end,
	shoulder = function(s) return Vector3.new(1.3 * s, 3.4, 0) end,
	torso = function() return Vector3.new(0, 3.0, 0.45) end,
	back = function() return Vector3.new(0, 3.1, -0.5) end,
	head = function() return Vector3.new(0, 4.6, 0.3) end,
}

local function posV(st) return Vector3.new(st.position[1], st.position[2], st.position[3]) end
local function yaw(a) return CFrame.Angles(0, a, 0) end
local function list(r)
	if not r then return {} end
	if r[1] ~= nil or #r > 0 then return r end
	return { r }
end

function Actors.resolveReach(states, scales)
	local out = {}
	for id, st in states do
		for _, r in list(st.reach) do
			local me = posV(st)
			local world
			if r.point then
				world = Vector3.new(r.point[1], r.point[2], r.point[3])
			else
				local other = r.actor and states[r.actor]
				if other then
					local osc = scales[r.actor] or 1
					local function toWorld(v, from, sc) return yaw(from.rotationY):VectorToWorldSpace(v * sc) + posV(from) end
					local theirRight = toWorld(Vector3.new(-1.5, 3, 0), other, osc)
					local theirLeft = toWorld(Vector3.new(1.5, 3, 0), other, osc)
					local side = if r.side then (if r.side == "r" then -1 else 1)
						elseif (theirRight - me).Magnitude < (theirLeft - me).Magnitude then -1 else 1
					local bp = BODY_POINT[r.to or "wrist"](side)
					world = toWorld(bp, other, osc)
					local back
					for _, x in list(other.reach) do
						if x.actor == id then back = x end
					end
					if back then
						local mine = toWorld(Vector3.new(if r.hand == "l" then 1.5 else -1.5, 3.4, 0), st, scales[id] or 1)
						world = (mine + Vector3.new(world.X, world.Y + (3.4 - bp.Y) * osc, world.Z)) * 0.5
						world -= Vector3.new(0, 0.4, 0)
					end
				end
			end
			if world then
				local sc = scales[id] or 1
				local p = yaw(-st.rotationY):VectorToWorldSpace(world - me) / sc
				out[id] = out[id] or {}
				local hands = if r.hand == "both" then { "r", "l" } else { r.hand or "r" }
				for _, h in hands do
					local spread = if r.hand == "both" then (if h == "r" then -0.35 else 0.35) else 0
					out[id][h] = p + Vector3.new(spread, 0, 0)
				end
			end
		end
	end
	return out
end

function Actors.resolveGaze(states, scales)
	local out = {}
	local cosLimit = math.cos(math.rad(70))
	for id, st in states do
		if st.look ~= "none" then
			local me = posV(st)
			local function localOf(o)
				local p = states[o].position
				local v = Vector3.new(p[1], p[2] + 4.6 * (scales[o] or 1) - 4.6 * (scales[id] or 1), p[3]) - me
				return yaw(-st.rotationY):VectorToWorldSpace(v)
			end
			local target = if st.look and states[st.look] then st.look else nil
			if not target then
				local best = cosLimit
				for o in states do
					if o ~= id then
						local v = localOf(o)
						local c = v.Z / math.max(0.01, math.sqrt(v.X * v.X + v.Z * v.Z))
						if c > best then best, target = c, o end
					end
				end
			end
			if target then
				local v = localOf(target)
				local flat = math.sqrt(v.X * v.X + v.Z * v.Z)
				out[id] = { math.clamp(math.atan2(v.X, v.Z) / 0.8, -1, 1), math.clamp(math.atan2(v.Y, flat) / 0.6, -1, 1) }
			end
		end
	end
	return out
end

------------------------------------------------------------------ final joint pose (R6Character.tsx body)

local OFFSET_KEYS = { torsoOffsetX = true, torsoOffsetY = true, torsoOffsetZ = true, bodyY = true }

--- Engine pose table for an actor state (+ cross-fade, hand-made pose, reach aim)
function Actors.pose(st, aim)
	local t = st.frame / 30
	local phase = if st.gaitDistance then (st.gaitDistance / 4.4) * math.pi * 2 else t * 9
	local animT = st.animTime or t
	local cur = Pose.compute(st.anim, t, phase, animT)
	local p = cur
	if st.prevAnim and st.prevAnim ~= st.anim and st.blend < 1 then
		local b = st.blend
		p = Pose.mix(Pose.compute(st.prevAnim, t, phase, 99), cur, b * b * (3 - 2 * b))
	end
	if st.pose then
		for k, v in st.pose do
			if p[k] ~= nil then
				p[k] += if OFFSET_KEYS[k] or string.match(k, "D[XYZ]$") then v else math.rad(v)
			end
		end
	end
	if aim then
		for _, side in { "r", "l" } do
			local a = aim[side]
			if a then
				local pre = if side == "r" then "rShoulder" else "lShoulder"
				local sx = (if side == "r" then -1.5 else 1.5) + p.torsoOffsetX + p[pre .. "DX"]
				local sy = p.torsoOffsetY + 0.5 + p[pre .. "DY"]
				local sz = p.torsoOffsetZ + p[pre .. "DZ"]
				local d = (a - Vector3.new(sx, sy, sz)).Unit
				p[pre .. "Z"] = math.asin(math.clamp(d.X, -1, 1))
				p[pre .. "X"] = math.atan2(-d.Z, -d.Y)
				p[pre .. "Y"] = 0
			end
		end
	end
	return p
end

local XYZ, YXZ = CFrame.fromEulerAnglesXYZ, CFrame.fromEulerAnglesYXZ
local FLIP = CFrame.Angles(0, math.pi, 0) -- engine parts face +Z, Roblox parts face -Z

--- Part CFrames in engine actor space (feet at y=0) for the 6 R6 limbs
function Actors.limbFrames(p)
	local body = CFrame.new(0, p.bodyY, 0) * XYZ(p.bodyRotX, p.bodyRotY, p.bodyRotZ)
	local torso = body * CFrame.new(p.torsoOffsetX, p.torsoOffsetY, p.torsoOffsetZ) * XYZ(p.torsoRotX, p.torsoRotY, p.torsoRotZ)
	return {
		Torso = torso,
		Head = torso * CFrame.new(0, 1, 0) * XYZ(p.neckRotX, p.neckRotY, p.neckRotZ) * CFrame.new(0, 0.5, 0),
		["Right Arm"] = torso * CFrame.new(-1.5 + p.rShoulderDX, 0.5 + p.rShoulderDY, p.rShoulderDZ)
			* YXZ(p.rShoulderX, p.rShoulderY, p.rShoulderZ) * CFrame.new(0, -0.5, 0),
		["Left Arm"] = torso * CFrame.new(1.5 + p.lShoulderDX, 0.5 + p.lShoulderDY, p.lShoulderDZ)
			* YXZ(p.lShoulderX, p.lShoulderY, p.lShoulderZ) * CFrame.new(0, -0.5, 0),
		["Right Leg"] = torso * CFrame.new(-0.5 + p.rHipDX, -1 + p.rHipDY, p.rHipDZ) * XYZ(p.rHipX, p.rHipY, p.rHipZ)
			* CFrame.new(0, -1, 0),
		["Left Leg"] = torso * CFrame.new(0.5 + p.lHipDX, -1 + p.lHipDY, p.lHipDZ) * XYZ(p.lHipX, p.lHipY, p.lHipZ)
			* CFrame.new(0, -1, 0),
	}
end

------------------------------------------------------------------ rigs in workspace

local LIMBS = { "Torso", "Head", "Right Arm", "Left Arm", "Right Leg", "Left Leg" }
Actors.LIMBS = LIMBS

--- Captures a cast Model: its limbs, every other part glued to its nearest limb, and its rest state for Stop.
function Actors.bind(model)
	local limbs = {}
	for _, n in LIMBS do
		local part = model:FindFirstChild(n)
		if not (part and part:IsA("BasePart")) then return nil, "missing " .. n end
		limbs[n] = part
	end
	local rig = { model = model, limbs = limbs, extras = {}, saved = {}, joints = {}, scale = 1 }
	local limbSet = {}
	for _, l in limbs do limbSet[l] = true end
	-- which limb each extra part follows: via its joint chain, else the nearest limb
	local link = {}
	for _, j in model:GetDescendants() do
		if (j:IsA("JointInstance") or j:IsA("WeldConstraint") or j:IsA("RigidConstraint")) then
			table.insert(rig.joints, { j = j, enabled = j.Enabled })
			local a, b
			if j:IsA("RigidConstraint") then
				a, b = j.Attachment0 and j.Attachment0.Parent, j.Attachment1 and j.Attachment1.Parent
			else
				a, b = j.Part0, j.Part1
			end
			if a and b then
				link[a] = link[a] or {}
				link[b] = link[b] or {}
				table.insert(link[a], b)
				table.insert(link[b], a)
			end
		end
	end
	local owner = {}
	local queue = {}
	for _, l in limbs do
		owner[l] = l
		table.insert(queue, l)
	end
	local qi = 1
	while qi <= #queue do
		local p = queue[qi]
		qi += 1
		for _, o in link[p] or {} do
			if owner[o] == nil and o:IsDescendantOf(model) and o.Name ~= "HumanoidRootPart" then
				owner[o] = owner[p]
				table.insert(queue, o)
			end
		end
	end
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			rig.saved[part] = { cf = part.CFrame, anchored = part.Anchored, castShadow = part.CastShadow }
			if not limbSet[part] and part.Name ~= "HumanoidRootPart" then
				local o = owner[part]
				if not o then
					local best = math.huge
					for _, l in limbs do
						local d = (l.Position - part.Position).Magnitude
						if d < best then best, o = d, l end
					end
				end
				table.insert(rig.extras, { part = part, limb = o, rel = o.CFrame:ToObjectSpace(part.CFrame) })
			end
		end
	end
	rig.root = model:FindFirstChild("HumanoidRootPart")
	return rig
end

function Actors.begin(rig)
	for part in rig.saved do
		part.Anchored = true
	end
	for _, j in rig.joints do
		j.j.Enabled = false
	end
end

function Actors.restore(rig)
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

local HIDE_FALLBACK = CFrame.new(0, -18, 0)

--- Collects (parts, cframes) for one actor at actor-space pose p, placed by world CFrame `actorCF`.
function Actors.place(rig, p, actorCF, scale, parts, cfs)
	if rig.hidden then
		rig.hidden = false
		for part, s in rig.saved do
			if part.Parent then part.CastShadow = s.castShadow end
		end
	end
	local frames = Actors.limbFrames(p)
	local world, byName = {}, {}
	for name, cf in frames do
		local scaled = if scale ~= 1 then CFrame.new(cf.Position * scale) * cf.Rotation else cf
		local w = actorCF * scaled * FLIP
		world[rig.limbs[name]] = w
		byName[name] = w
		table.insert(parts, rig.limbs[name])
		table.insert(cfs, w)
	end
	local fo = rig.faceOffset -- set by Faces: [part] = { headSpaceShift, ownRotation }
	for _, e in rig.extras do
		table.insert(parts, e.part)
		local o = fo and fo[e.part]
		local rel = if scale ~= 1 then CFrame.new(e.rel.Position * scale) * e.rel.Rotation else e.rel
		table.insert(cfs, if o then world[e.limb] * o[1] * rel * o[2] else world[e.limb] * rel)
	end
	if rig.root then
		table.insert(parts, rig.root)
		table.insert(cfs, world[rig.limbs.Torso])
	end
	return byName
end

-- Hide ONCE 18 studs under the stage; never re-push already-hidden rigs into BulkMoveTo every frame
-- (prevents flooding Studio's spatial/lighting dirty queue with 700+ unused parts at 60fps).
function Actors.hide(rig, origin, parts, cfs)
	if rig.hidden then return end
	rig.hidden = true
	local hideCF = if origin then origin * HIDE_FALLBACK else HIDE_FALLBACK
	for part in rig.saved do
		if part.Parent then part.CastShadow = false end
		table.insert(parts, part)
		table.insert(cfs, hideCF)
	end
end

--- Stand pose for an actor state without any anim (used by "Set key here" to read a moved model back)
function Actors.readPlacement(rig, origin)
	local torso = rig.limbs.Torso.CFrame
	local stage = origin:ToObjectSpace(torso * FLIP) -- engine-space torso in stage coords
	local _, ry, _ = stage:ToEulerAnglesYXZ()
	local pos = stage.Position - Vector3.new(0, 3, 0)
	return { pos.X, pos.Y, pos.Z }, ry
end

return Actors
