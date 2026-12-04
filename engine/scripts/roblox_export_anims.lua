-- Export R6 KeyframeSequences from Roblox Studio for src/anims/robloxClips.json.
-- Run in Studio (command bar, or the Roblox Studio MCP `execute_luau`). Then call, in chunks that stay under the
-- tool's 100k-character limit:  return _G.__rbx_export({"Name1", "Name2"})
-- and save each JSON result to a file; merge with:  python scripts/merge_roblox_anims.py <file> [<file> ...]
-- RIG: the model that holds AnimSaves (an R6 rig with standard Motor6Ds).
local RIG = workspace.R6

local motors = {}
for _, m in ipairs(RIG:GetDescendants()) do
	if m:IsA("Motor6D") and m.Part1 then motors[m.Part1.Name] = m end
end
local function r(x) return math.floor(x * 1000 + 0.5) / 1000 end
local function quat(cf)
	local _, _, _, m00, m01, m02, m10, m11, m12, m20, m21, m22 = cf:GetComponents()
	local tr = m00 + m11 + m22
	local w, x, y, z
	if tr > 0 then
		local s = math.sqrt(tr + 1) * 2
		w, x, y, z = 0.25 * s, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s
	elseif m00 > m11 and m00 > m22 then
		local s = math.sqrt(1 + m00 - m11 - m22) * 2
		w, x, y, z = (m21 - m12) / s, 0.25 * s, (m01 + m10) / s, (m02 + m20) / s
	elseif m11 > m22 then
		local s = math.sqrt(1 + m11 - m00 - m22) * 2
		w, x, y, z = (m02 - m20) / s, (m01 + m10) / s, 0.25 * s, (m12 + m21) / s
	else
		local s = math.sqrt(1 + m22 - m00 - m11) * 2
		w, x, y, z = (m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, 0.25 * s
	end
	return { r(x), r(y), r(z), r(w) }
end

-- Each pose becomes the joint's delta in its parent part's space: C0rot * pose * C0rot^-1
-- (rows: [time, quaternion, "Style:Direction", optional offset]).
_G.__rbx_export = function(names)
	local res = {}
	for _, ks in ipairs(RIG.AnimSaves:GetChildren()) do
		if ks:IsA("KeyframeSequence") and (not names or table.find(names, ks.Name)) then
			local tracks, len = {}, 0
			local kfs = ks:GetKeyframes()
			table.sort(kfs, function(a, b) return a.Time < b.Time end)
			for _, k in ipairs(kfs) do
				if k.Time > len then len = k.Time end
				for _, p in ipairs(k:GetDescendants()) do
					if p:IsA("Pose") and p.Weight > 0 and motors[p.Name] then
						local c0r = motors[p.Name].C0 - motors[p.Name].C0.Position
						local D = c0r * p.CFrame * c0r:Inverse()
						local e = tostring(p.EasingStyle):gsub("Enum.PoseEasingStyle.", "")
						local d = tostring(p.EasingDirection):gsub("Enum.PoseEasingDirection.", "")
						local row = { r(k.Time), quat(D), e .. ":" .. d }
						if D.Position.Magnitude > 0.001 then row[4] = { r(D.X), r(D.Y), r(D.Z) } end
						tracks[p.Name] = tracks[p.Name] or {}
						table.insert(tracks[p.Name], row)
					end
				end
			end
			table.insert(res, { name = ks.Name, loop = ks.Loop, length = r(len), tracks = tracks })
		end
	end
	return game:GetService("HttpService"):JSONEncode(res)
end
return "ready"
