--!nocheck
-- Camera: the engine's shot evaluation (RobloxShortComposition.tsx shotPose + CameraRig), ported 1:1.
-- Story coords are stage-local (Y up, same axes as Roblox); `origin` (the scene's set CFrame) maps them to world.
local Camera = {}

local function smooth(x) return x * x * (3 - 2 * x) end
local function easeInOutCubic(x) return if x < 0.5 then 4 * x * x * x else 1 - ((-2 * x + 2) ^ 3) / 2 end
local function smootherstep(x)
	local t = math.clamp(x, 0, 1)
	return t * t * t * (t * (t * 6 - 15) + 10)
end

local EASES = {
	linear = function(x) return x end,
	gentle = function(x) return 0.45 * x + 0.55 * smooth(x) end,
	inOut = easeInOutCubic,
	["in"] = function(x) return x * x * x end,
	out = function(x) return 1 - (1 - x) ^ 3 end,
	snap = function(x)
		return if x < 1 / 3 then 0.85 * (1 - (1 - 3 * x) ^ 3) else 0.85 + 0.15 * ((x - 1 / 3) / (2 / 3))
	end,
}
Camera.EASES = EASES

local function v3(a) return Vector3.new(a[1], a[2], a[3]) end

-- layered incommensurate sines: deterministic "camera operator" drift
local function drift(f, seed)
	return math.sin(f * 0.031 + seed) * 0.6 + math.sin(f * 0.077 + seed * 2.3) * 0.3 + math.sin(f * 0.191 + seed * 4.1) * 0.1
end

--- One shot at story frame f -> pos, target (Vector3), fov, roll (deg)
function Camera.shotPose(s, f)
	local raw = math.clamp((f - s.startFrame) / math.max(1, s.endFrame - s.startFrame), 0, 1)
	local progress = (EASES[s.ease or "gentle"] or EASES.gentle)(raw)
	local localF = f - s.startFrame
	local target = v3(s.fromTarget):Lerp(v3(s.toTarget), progress)
	local pos = v3(s.fromPos):Lerp(v3(s.toPos), progress)
	if s.orbit and s.orbit ~= 0 then
		local ang = math.rad(s.orbit) * (progress - 0.5)
		pos = target + CFrame.Angles(0, ang, 0):VectorToWorldSpace(pos - target)
	end
	local moved = (v3(s.fromPos) - v3(s.toPos)).Magnitude
	local creep = s.creep or (if moved < 0.15 then 0.03 else 0)
	if creep ~= 0 then
		pos = pos:Lerp(target, creep * raw)
	end
	local hh = s.handheld or 0.05
	local shakeAmp = (s.shake or 0) * (0.3 + 0.7 * math.exp(-localF / 9))
	pos += Vector3.new(
		drift(f, 1.3) * hh + (if shakeAmp ~= 0 then math.sin(f * 1.9) * shakeAmp else 0),
		drift(f, 4.7) * hh * 0.7 + (if shakeAmp ~= 0 then math.cos(f * 2.3) * shakeAmp else 0),
		0
	)
	target += Vector3.new(drift(f, 7.9) * hh * 0.5, drift(f, 2.2) * hh * 0.4, 0)
	local roll = 0
	if type(s.roll) == "table" then
		roll = s.roll[1] + (s.roll[2] - s.roll[1]) * progress
	elseif type(s.roll) == "number" then
		roll = s.roll
	end
	return pos, target, s.fov or 46, roll
end

--- Index of the active shot (engine: first shot whose [start, end] holds f, else 1)
function Camera.activeIndex(shots, f)
	for i, s in shots do
		if f >= s.startFrame and f <= s.endFrame then
			return i
		end
	end
	return 1
end

--- Camera CFrame (stage space) + fov for the scene at frame f, with `glide` from the previous shot
function Camera.evaluate(shots, f)
	if not shots or #shots == 0 then return nil end
	local idx = Camera.activeIndex(shots, f)
	local active = shots[idx]
	local pos, target, fov, roll = Camera.shotPose(active, f)
	local prev = shots[idx - 1]
	if active.glide and prev and f - active.startFrame < active.glide then
		local k = smootherstep((f - active.startFrame) / active.glide)
		local pp, pt, pf, pr = Camera.shotPose(prev, prev.endFrame)
		pos = pp:Lerp(pos, k)
		target = pt:Lerp(target, k)
		fov = pf + (fov - pf) * k
		roll = pr + (roll - pr) * k
	end
	local cf = CFrame.lookAt(pos, target)
	if roll ~= 0 then
		cf *= CFrame.Angles(0, 0, math.rad(roll))
	end
	return cf, fov, idx, target
end

return Camera
