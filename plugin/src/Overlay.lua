--!nocheck
-- Overlay: 9:16 Shorts framing guide in CoreGui (letterbox matte, Rule of Thirds grid, YouTube Shorts / TikTok
-- safe zone overlay, optional mini HUD pill, captions preview, and screen flash VFX).
local CoreGui = game:GetService("CoreGui")

local Overlay = {
	on = false,
	matteOpacity = 0.65, -- 0.25 | 0.65 | 1.0 (solid black for OBS)
	thirds = true,
	safeZone = false,
	showHud = false,
	showCaptions = true,
}

local gui, window, flashFrame, captionLbl, hudPill, hudText
local matteBars = {}
local thirdsGroup, safeGroup

local function make(cls, props, parent)
	local o = Instance.new(cls)
	for k, v in props do o[k] = v end
	o.Parent = parent
	return o
end

local function build()
	if gui and gui.Parent ~= nil then return end
	if gui then gui:Destroy() end
	table.clear(matteBars)

	gui = make("ScreenGui", {
		Name = "ShortsCutscene916",
		IgnoreGuiInset = true,
		DisplayOrder = 50,
		Archivable = false,
		ResetOnSpawn = false,
	}, nil)

	window = make("Frame", {
		Name = "Window",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromScale(1, 1),
		BackgroundTransparency = 1,
	}, gui)
	make("UIAspectRatioConstraint", { AspectRatio = 9 / 16, DominantAxis = Enum.DominantAxis.Height }, window)
	make("UIStroke", { Color = Color3.fromRGB(240, 244, 250), Thickness = 1, Transparency = 0.35 }, window)

	-- Letterbox matte bars left & right
	for _, side in { -1, 1 } do
		local bar = make("Frame", {
			Name = if side < 0 then "MatteLeft" else "MatteRight",
			AnchorPoint = Vector2.new(if side < 0 then 1 else 0, 0),
			Position = UDim2.fromScale(if side < 0 then 0 else 1, 0),
			Size = UDim2.new(10, 0, 1, 0),
			BackgroundColor3 = Color3.new(0, 0, 0),
			BackgroundTransparency = 1 - Overlay.matteOpacity,
			BorderSizePixel = 0,
		}, window)
		table.insert(matteBars, bar)
	end

	-- Rule of Thirds + center crosshair
	thirdsGroup = make("Frame", { Name = "Thirds", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 2 }, window)
	for _, p in { 1 / 3, 2 / 3 } do
		make("Frame", {
			Position = UDim2.fromScale(p, 0), Size = UDim2.new(0, 1, 1, 0),
			BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.72, BorderSizePixel = 0,
		}, thirdsGroup)
		make("Frame", {
			Position = UDim2.fromScale(0, p), Size = UDim2.new(1, 0, 0, 1),
			BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.72, BorderSizePixel = 0,
		}, thirdsGroup)
	end
	make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(14, 1),
		BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.55, BorderSizePixel = 0,
	}, thirdsGroup)
	make("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(1, 14),
		BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.55, BorderSizePixel = 0,
	}, thirdsGroup)

	-- YouTube Shorts / TikTok / Reels Safe Zone guide (dead zones covered by platform UI)
	safeGroup = make("Frame", { Name = "SafeZone", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 3 }, window)
	local dangerColor = Color3.fromRGB(244, 63, 94)
	local function zone(name, pos, size, label)
		local f = make("Frame", {
			Name = name, Position = pos, Size = size,
			BackgroundColor3 = dangerColor, BackgroundTransparency = 0.84, BorderSizePixel = 0,
		}, safeGroup)
		make("UIStroke", { Color = dangerColor, Thickness = 1, Transparency = 0.45 }, f)
		if label then
			make("TextLabel", {
				Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = label,
				TextColor3 = Color3.fromRGB(255, 200, 210), TextTransparency = 0.2,
				Font = Enum.Font.GothamBold, TextSize = 10,
			}, f)
		end
	end
	zone("TopBar", UDim2.fromScale(0, 0), UDim2.fromScale(1, 0.10), "TOP UI")
	zone("RightButtons", UDim2.fromScale(0.83, 0.46), UDim2.fromScale(0.17, 0.36), "LIKE\nSHARE")
	zone("BottomMeta", UDim2.fromScale(0, 0.82), UDim2.fromScale(1, 0.18), "TITLE / CHANNEL UI ZONE")

	-- Screen flash VFX
	flashFrame = make("Frame", {
		Name = "Flash", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(1, 1, 1),
		BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 5,
	}, window)

	-- Captions preview
	captionLbl = make("TextLabel", {
		Name = "Caption", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.72),
		Size = UDim2.fromScale(0.86, 0.085), BackgroundTransparency = 1,
		TextColor3 = Color3.new(1, 1, 1), TextScaled = true, Font = Enum.Font.FredokaOne, Text = "", ZIndex = 6,
	}, window)
	make("UIStroke", { Color = Color3.new(0, 0, 0), Thickness = 2.5, Transparency = 0.1 }, captionLbl)

	-- Optional mini HUD badge (top-left of 9:16 frame)
	hudPill = make("Frame", {
		Name = "Hud", Position = UDim2.fromOffset(10, 10), Size = UDim2.fromOffset(220, 24),
		AutomaticSize = Enum.AutomaticSize.X, BackgroundColor3 = Color3.fromRGB(15, 18, 24),
		BackgroundTransparency = 0.22, BorderSizePixel = 0, ZIndex = 8,
	}, window)
	make("UICorner", { CornerRadius = UDim.new(0, 6) }, hudPill)
	make("UIStroke", { Color = Color3.fromRGB(70, 82, 104), Thickness = 1, Transparency = 0.3 }, hudPill)
	make("UIPadding", { PaddingLeft = UDim.new(0, 8), PaddingRight = UDim.new(0, 8) }, hudPill)
	hudText = make("TextLabel", {
		Size = UDim2.new(0, 0, 1, 0), AutomaticSize = Enum.AutomaticSize.X, BackgroundTransparency = 1,
		TextColor3 = Color3.fromRGB(226, 232, 240), Font = Enum.Font.Code, TextSize = 11, Text = "",
	}, hudPill)
end

function Overlay.refresh()
	if not gui then return end
	for _, bar in matteBars do
		bar.BackgroundTransparency = 1 - Overlay.matteOpacity
	end
	if thirdsGroup then thirdsGroup.Visible = Overlay.thirds end
	if safeGroup then safeGroup.Visible = Overlay.safeZone end
	if hudPill then hudPill.Visible = Overlay.showHud end
	if captionLbl then captionLbl.Visible = Overlay.showCaptions end
end

function Overlay.setEnabled(on)
	Overlay.on = on and true or false
	if Overlay.on then
		build()
		Overlay.refresh()
		gui.Parent = CoreGui
	elseif gui then
		gui.Parent = nil
	end
end

function Overlay.updateFlash(flash, cue)
	if not gui then return end
	flashFrame.BackgroundTransparency = 1 - math.clamp(flash or 0, 0, 1) * 0.85
	if Overlay.showCaptions and cue then
		captionLbl.Text = (if cue.speaker then cue.speaker .. ": " else "") .. tostring(cue.text or "")
	else
		captionLbl.Text = ""
	end
end

function Overlay.updateHud(text)
	if hudText then hudText.Text = text end
end

function Overlay.destroy()
	if gui then
		gui:Destroy()
		gui = nil
	end
	table.clear(matteBars)
	window, flashFrame, captionLbl, hudPill, hudText, thirdsGroup, safeGroup = nil, nil, nil, nil, nil, nil, nil
end

return Overlay
