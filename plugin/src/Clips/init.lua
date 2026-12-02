-- Studio clips rb_* (engine src/anims/robloxClips.json), one data module per clip, loaded on first use.
return setmetatable({}, { __index = function(t, k)
	local m = script:FindFirstChild(k)
	local v = m and require(m) or false
	rawset(t, k, v)
	return v or nil
end })
