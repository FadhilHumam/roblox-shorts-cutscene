--!nocheck
-- Widgets: Studio Pro NLE design system (neutral graphite depth, BuilderSans + RobotoMono type scale,
-- quiet tinted toggles vs hero primary CTA, smooth sliders, inline-slider popovers, zero tofu Unicode glyphs).
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local Widgets = {}

-- Typography tokens (modern Roblox FontFace with safe fallback)
local function loadFont(name, weight, fallback)
	local ok, f = pcall(function() return Font.fromName(name, weight) end)
	if ok and f then return f end
	return Font.fromEnum(fallback or Enum.Font.GothamMedium)
end

Widgets.F = {
	body = loadFont("BuilderSans", Enum.FontWeight.Medium, Enum.Font.GothamMedium),
	semi = loadFont("BuilderSans", Enum.FontWeight.SemiBold, Enum.Font.GothamBold),
	bold = loadFont("BuilderSans", Enum.FontWeight.Bold, Enum.Font.GothamBold),
	mono = loadFont("RobotoMono", Enum.FontWeight.Medium, Enum.Font.Code),
	monoBold = loadFont("RobotoMono", Enum.FontWeight.Bold, Enum.Font.Code),
}

-- Color tokens (neutral DaVinci / Linear dark graphite palette — zero muddy navy/brown)
Widgets.C = {
	canvas = Color3.fromRGB(13, 15, 19),
	surface = Color3.fromRGB(20, 22, 28),
	card = Color3.fromRGB(26, 29, 37),
	pill = Color3.fromRGB(33, 37, 47),
	pillHover = Color3.fromRGB(44, 49, 63),
	input = Color3.fromRGB(12, 13, 17),
	border = Color3.fromRGB(50, 56, 72),
	borderSoft = Color3.fromRGB(38, 43, 56),

	text = Color3.fromRGB(238, 241, 247),
	sub = Color3.fromRGB(154, 163, 180),
	dim = Color3.fromRGB(102, 111, 128),

	blue = Color3.fromRGB(59, 130, 246), -- Hero Play / Shot CTA
	teal = Color3.fromRGB(20, 184, 166), -- Freecam / Settle
	amber = Color3.fromRGB(245, 158, 11), -- Free cam / Time
	violet = Color3.fromRGB(139, 92, 246), -- Follow cam / Scene Only
	rose = Color3.fromRGB(244, 63, 94), -- Playhead / Danger
	gold = Color3.fromRGB(250, 204, 21), -- Actor Keyframe
	cyan = Color3.fromRGB(56, 189, 248), -- Selected / Active Frame
	emerald = Color3.fromRGB(16, 185, 129), -- Success / Bound

	-- Refined muted track colors
	scene = Color3.fromRGB(48, 60, 88),
	sceneOn = Color3.fromRGB(68, 92, 142),
	sceneAccent = Color3.fromRGB(110, 146, 224),
	shot = Color3.fromRGB(76, 54, 40),
	shotOn = Color3.fromRGB(132, 82, 42),
	shotAccent = Color3.fromRGB(245, 158, 11),
	caption = Color3.fromRGB(38, 84, 80),
}

local C = Widgets.C
local F = Widgets.F
local TWEEN_FAST = TweenInfo.new(0.12, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local TWEEN_SMOOTH = TweenInfo.new(0.20, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)

function Widgets.new(cls, props, parent)
	local o = Instance.new(cls)
	for k, v in props do o[k] = v end
	o.Parent = parent
	return o
end

function Widgets.corner(parent, r)
	return Widgets.new("UICorner", { CornerRadius = UDim.new(0, r or 8) }, parent)
end

function Widgets.stroke(parent, color, thickness, trans)
	return Widgets.new("UIStroke", {
		Color = color or C.border,
		Thickness = thickness or 1,
		Transparency = trans or 0.3,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	}, parent)
end

--- Applies refined studio dark panel styling (top sheen + crisp 1px rim).
function Widgets.panel(parent, radius, trans)
	parent.BackgroundColor3 = C.surface
	parent.BackgroundTransparency = trans or 0.04
	parent.BorderSizePixel = 0
	Widgets.corner(parent, radius or 12)
	Widgets.stroke(parent, C.border, 1, 0.25)
	Widgets.new("UIGradient", {
		Rotation = 90,
		Color = ColorSequence.new(Color3.fromRGB(255, 255, 255), Color3.fromRGB(232, 235, 242)),
	}, parent)
	return parent
end

function Widgets.divider(parent, h)
	return Widgets.new("Frame", {
		Size = UDim2.new(0, 1, 0, h or 18),
		BackgroundColor3 = C.border,
		BackgroundTransparency = 0.4,
		BorderSizePixel = 0,
	}, parent)
end

function Widgets.tween(obj, props, info)
	local tw = TweenService:Create(obj, info or TWEEN_FAST, props)
	tw:Play()
	return tw
end

function Widgets.label(parent, text, props)
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Text = text or ""
	l.TextColor3 = C.text
	l.FontFace = F.body
	l.TextSize = 12
	l.TextXAlignment = Enum.TextXAlignment.Left
	for k, v in props or {} do l[k] = v end
	l.Parent = parent
	return l
end

function Widgets.button(parent, text, w, h, onClick, opts)
	opts = opts or {}
	local baseBg = opts.bg or C.pill
	local baseTrans = opts.trans or 0
	local b = Widgets.new("TextButton", {
		Size = UDim2.new(0, w, 0, h or 28),
		AutomaticSize = if w == 0 then Enum.AutomaticSize.X else Enum.AutomaticSize.None,
		BackgroundColor3 = baseBg,
		BackgroundTransparency = baseTrans,
		BorderSizePixel = 0,
		Text = text,
		TextColor3 = opts.fg or C.text,
		FontFace = opts.fontFace or F.semi,
		TextSize = opts.size or 12,
		AutoButtonColor = false,
		TextTruncate = Enum.TextTruncate.AtEnd,
	}, parent)
	Widgets.corner(b, opts.radius or 7)
	if w == 0 then
		Widgets.new("UIPadding", { PaddingLeft = UDim.new(0, opts.pad or 10), PaddingRight = UDim.new(0, opts.pad or 10) }, b)
	end
	local st = Widgets.stroke(b, opts.stroke or C.borderSoft, 1, if opts.stroke then (opts.strokeTrans or 0.35) else 0.7)
	st.Name = "_Rim"
	b:SetAttribute("BaseBg", baseBg)
	b:SetAttribute("BaseFg", opts.fg or C.text)
	b:SetAttribute("BaseTrans", baseTrans)
	b.MouseEnter:Connect(function()
		if not b:GetAttribute("Active") then
			Widgets.tween(b, { BackgroundColor3 = opts.hover or C.pillHover, BackgroundTransparency = math.min(baseTrans, 0.05) })
		end
	end)
	b.MouseLeave:Connect(function()
		if not b:GetAttribute("Active") then
			Widgets.tween(b, { BackgroundColor3 = b:GetAttribute("BaseBg") or baseBg, BackgroundTransparency = b:GetAttribute("BaseTrans") or baseTrans })
		end
	end)
	if onClick then b.MouseButton1Click:Connect(onClick) end
	return b
end

--- Quiet refined active state for secondary toggles (tinted fill + crisp accent rim — never screams over Play).
function Widgets.setToggle(b, on, accent)
	accent = accent or C.blue
	b:SetAttribute("Active", on and true or false)
	local rim = b:FindFirstChild("_Rim")
	if on then
		local tint = C.surface:Lerp(accent, 0.24)
		Widgets.tween(b, { BackgroundColor3 = tint, BackgroundTransparency = 0 })
		b.TextColor3 = accent:Lerp(Color3.new(1, 1, 1), 0.45)
		if rim then
			rim.Color = accent
			rim.Transparency = 0.2
		end
	else
		Widgets.tween(b, { BackgroundColor3 = b:GetAttribute("BaseBg") or C.pill, BackgroundTransparency = b:GetAttribute("BaseTrans") or 0 })
		b.TextColor3 = b:GetAttribute("BaseFg") or C.text
		if rim then
			rim.Color = C.borderSoft
			rim.Transparency = 0.7
		end
	end
end

--- Hero solid active state reserved for primary CTA (Play / Shot Mode / Active Segmented Tab).
function Widgets.setHero(b, on, accent)
	accent = accent or C.blue
	b:SetAttribute("Active", on and true or false)
	local rim = b:FindFirstChild("_Rim")
	if on then
		Widgets.tween(b, { BackgroundColor3 = accent, BackgroundTransparency = 0 })
		b.TextColor3 = Color3.new(1, 1, 1)
		if rim then
			rim.Color = accent:Lerp(Color3.new(1, 1, 1), 0.35)
			rim.Transparency = 0.35
		end
	else
		Widgets.tween(b, { BackgroundColor3 = b:GetAttribute("BaseBg") or C.pill, BackgroundTransparency = b:GetAttribute("BaseTrans") or 0 })
		b.TextColor3 = b:GetAttribute("BaseFg") or C.text
		if rim then
			rim.Color = C.borderSoft
			rim.Transparency = 0.7
		end
	end
end

--- Pure vector stop-square button (never relies on fragile Unicode glyphs).
function Widgets.stopButton(parent, onClick)
	local b = Widgets.button(parent, "", 28, 28, onClick, { bg = C.card, hover = C.pillHover })
	local sq = Widgets.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(9, 9), BackgroundColor3 = C.rose, BorderSizePixel = 0,
	}, b)
	Widgets.corner(sq, 2)
	return b
end

--- Smooth horizontal slider with filled track, thumb handle, drag capture, and live formatted readout.
function Widgets.slider(parent, rootOverlay, label, value, minV, maxV, step, fmt, accent, onChange, onCommit)
	local row = Widgets.new("Frame", { Size = UDim2.new(1, 0, 0, 38), BackgroundTransparency = 1 }, parent)
	Widgets.label(row, label, { Size = UDim2.new(0.65, 0, 0, 16), TextColor3 = C.sub, TextSize = 11 })
	local function fmtVal(v)
		return if type(fmt) == "function" then fmt(v) else string.format(fmt or "%.1f", v)
	end
	local valLbl = Widgets.label(row, fmtVal(value), {
		Position = UDim2.new(0.65, 0, 0, 0), Size = UDim2.new(0.35, 0, 0, 16),
		FontFace = F.mono, TextSize = 11, TextXAlignment = Enum.TextXAlignment.Right,
	})

	local hit = Widgets.new("TextButton", {
		Position = UDim2.new(0, 0, 0, 18), Size = UDim2.new(1, 0, 0, 18),
		BackgroundTransparency = 1, Text = "", AutoButtonColor = false,
	}, row)
	local track = Widgets.new("Frame", {
		AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 0, 0.5, 0),
		Size = UDim2.new(1, 0, 0, 4), BackgroundColor3 = C.input, BorderSizePixel = 0,
	}, hit)
	Widgets.corner(track, 2)
	local fill = Widgets.new("Frame", {
		Size = UDim2.new(0, 0, 1, 0), BackgroundColor3 = accent or C.blue, BorderSizePixel = 0,
	}, track)
	Widgets.corner(fill, 2)
	local thumb = Widgets.new("Frame", {
		AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0, 0, 0.5, 0),
		Size = UDim2.fromOffset(12, 12), BackgroundColor3 = Color3.new(1, 1, 1), BorderSizePixel = 0, ZIndex = 3,
	}, track)
	Widgets.corner(thumb, 6)
	Widgets.stroke(thumb, accent or C.blue, 2, 0)

	local cur = value
	local function setVisual(v)
		cur = math.clamp(v, minV, maxV)
		local frac = math.clamp((cur - minV) / math.max(1e-6, maxV - minV), 0, 1)
		fill.Size = UDim2.new(frac, 0, 1, 0)
		thumb.Position = UDim2.new(frac, 0, 0.5, 0)
		valLbl.Text = fmtVal(cur)
	end
	setVisual(value)

	local function fromX(x)
		local abs = track.AbsolutePosition.X
		local w = math.max(1, track.AbsoluteSize.X)
		local frac = math.clamp((x - abs) / w, 0, 1)
		local raw = minV + frac * (maxV - minV)
		if step and step > 0 then
			raw = math.round(raw / step) * step
		end
		raw = math.clamp(raw, minV, maxV)
		if math.abs(raw - cur) > 1e-5 then
			setVisual(raw)
			if onChange then onChange(raw) end
		end
	end

	hit.InputBegan:Connect(function(input)
		if input.UserInputType ~= Enum.UserInputType.MouseButton1 then return end
		fromX(input.Position.X)
		local catcher = Widgets.new("TextButton", {
			Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = "",
			ZIndex = 200, AutoButtonColor = false, Active = true,
		}, rootOverlay)
		local done = false
		local moved, ended, uisEnded
		local function finish()
			if done then return end
			done = true
			if moved then moved:Disconnect() end
			if ended then ended:Disconnect() end
			if uisEnded then uisEnded:Disconnect() end
			if catcher then catcher:Destroy() end
			if onCommit then onCommit(cur) end
		end
		moved = catcher.InputChanged:Connect(function(inp)
			if inp.UserInputType == Enum.UserInputType.MouseMovement then
				fromX(inp.Position.X)
			end
		end)
		ended = catcher.InputEnded:Connect(function(inp)
			if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end
		end)
		uisEnded = UserInputService.InputEnded:Connect(function(inp)
			if inp.UserInputType == Enum.UserInputType.MouseButton1 then finish() end
		end)
	end)

	return { frame = row, set = setVisual }
end

--- Custom floating popover menu supporting actions, toggles, sections, search, AND inline sliders!
function Widgets.createPopoverManager(screenGui, onTypingDelta)
	local mgr = {}
	local activeBackdrop

	function mgr.isOpen()
		return activeBackdrop ~= nil
	end

	function mgr.close()
		if activeBackdrop then
			activeBackdrop:Destroy()
			activeBackdrop = nil
		end
	end

	function mgr.open(anchorOrPos, items, opts)
		mgr.close()
		opts = opts or {}
		local width = opts.width or 230
		local maxH = opts.maxHeight or 320
		local searchable = opts.searchable or false

		local backdrop = Widgets.new("TextButton", {
			Name = "PopoverBackdrop", Size = UDim2.fromScale(1, 1),
			BackgroundTransparency = 1, Text = "", AutoButtonColor = false, ZIndex = 120, Active = true,
		}, screenGui)
		backdrop.MouseButton1Click:Connect(function() mgr.close() end)
		backdrop.MouseButton2Click:Connect(function() mgr.close() end)
		activeBackdrop = backdrop

		local card = Widgets.new("Frame", {
			Name = "PopoverCard", Size = UDim2.fromOffset(width, 0),
			AutomaticSize = Enum.AutomaticSize.Y, Active = true, ZIndex = 122,
		}, backdrop)
		Widgets.panel(card, 10, 0.02)
		Widgets.new("UIPadding", { PaddingTop = UDim.new(0, 7), PaddingBottom = UDim.new(0, 7), PaddingLeft = UDim.new(0, 7), PaddingRight = UDim.new(0, 7) }, card)
		Widgets.new("UIListLayout", { Padding = UDim.new(0, 3), SortOrder = Enum.SortOrder.LayoutOrder }, card)

		local filterBox
		if searchable then
			filterBox = Widgets.new("TextBox", {
				Size = UDim2.new(1, 0, 0, 28), BackgroundColor3 = C.input, BorderSizePixel = 0,
				PlaceholderText = "Search...", PlaceholderColor3 = C.dim, Text = "",
				TextColor3 = C.text, FontFace = F.body, TextSize = 12,
				TextXAlignment = Enum.TextXAlignment.Left, ClearTextOnFocus = false, LayoutOrder = 1,
			}, card)
			Widgets.corner(filterBox, 6)
			Widgets.stroke(filterBox, C.border, 1, 0.3)
			Widgets.new("UIPadding", { PaddingLeft = UDim.new(0, 8), PaddingRight = UDim.new(0, 8) }, filterBox)
			if onTypingDelta then
				filterBox.Focused:Connect(function() onTypingDelta(1) end)
				filterBox.FocusLost:Connect(function() onTypingDelta(-1) end)
			end
		end

		local estH = math.min(maxH, math.max(36, #items * 30))
		local list = Widgets.new("ScrollingFrame", {
			Size = UDim2.new(1, 0, 0, estH),
			BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 4,
			ScrollBarImageColor3 = C.border, CanvasSize = UDim2.new(0, 0, 0, 0),
			AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y,
			LayoutOrder = 2,
		}, card)
		local listLayout = Widgets.new("UIListLayout", { Padding = UDim.new(0, 2), SortOrder = Enum.SortOrder.LayoutOrder }, list)
		local function fitList()
			local h = listLayout.AbsoluteContentSize.Y
			if h > 0 then
				list.Size = UDim2.new(1, 0, 0, math.min(maxH, h + 4))
			end
		end
		listLayout:GetPropertyChangedSignal("AbsoluteContentSize"):Connect(fitList)

		local entries = {}
		for i, it in items do
			if it.sep then
				local sep = Widgets.new("Frame", {
					Size = UDim2.new(1, -6, 0, 1), BackgroundColor3 = C.border, BackgroundTransparency = 0.45,
					BorderSizePixel = 0, LayoutOrder = i,
				}, list)
				table.insert(entries, { obj = sep, always = true })
			elseif it.section then
				local sec = Widgets.label(list, "  " .. string.upper(it.section), {
					Size = UDim2.new(1, 0, 0, 20), TextColor3 = C.dim, FontFace = F.bold, TextSize = 10, LayoutOrder = i,
				})
				table.insert(entries, { obj = sec, always = true })
			elseif it.slider then
				local wrap = Widgets.new("Frame", { Size = UDim2.new(1, 0, 0, 40), BackgroundTransparency = 1, LayoutOrder = i }, list)
				Widgets.new("UIPadding", { PaddingLeft = UDim.new(0, 6), PaddingRight = UDim.new(0, 6) }, wrap)
				local s = it.slider
				Widgets.slider(wrap, screenGui, s.label, s.value, s.min, s.max, s.step, s.fmt, s.accent, s.onChange, s.onCommit)
				table.insert(entries, { obj = wrap, always = true })
			else
				local row = Widgets.new("TextButton", {
					Size = UDim2.new(1, 0, 0, 28), BackgroundColor3 = C.pill, BackgroundTransparency = 1,
					BorderSizePixel = 0, Text = "", AutoButtonColor = false, LayoutOrder = i,
				}, list)
				Widgets.corner(row, 6)
				row.MouseEnter:Connect(function() Widgets.tween(row, { BackgroundTransparency = 0.2 }) end)
				row.MouseLeave:Connect(function() Widgets.tween(row, { BackgroundTransparency = 1 }) end)
				if it.checked ~= nil then
					local dot = Widgets.new("Frame", {
						AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 8, 0.5, 0),
						Size = UDim2.fromOffset(6, 6),
						BackgroundColor3 = if it.checked then C.cyan else C.border,
						BackgroundTransparency = if it.checked then 0 else 0.5, BorderSizePixel = 0,
					}, row)
					Widgets.corner(dot, 3)
				end
				local leftPad = if it.checked ~= nil then 20 else 8
				Widgets.label(row, tostring(it.label), {
					Position = UDim2.fromOffset(leftPad, 0), Size = UDim2.new(1, -leftPad - 8, 1, 0),
					TextColor3 = if it.danger then C.rose elseif it.checked then C.text else C.text,
					FontFace = if it.checked then F.bold else F.body, TextSize = 12,
					TextTruncate = Enum.TextTruncate.AtEnd,
				})
				if it.sub then
					Widgets.label(row, tostring(it.sub), {
						Position = UDim2.fromOffset(8, 0), Size = UDim2.new(1, -16, 1, 0),
						TextColor3 = C.dim, FontFace = F.mono, TextSize = 10, TextXAlignment = Enum.TextXAlignment.Right,
					})
				end
				row.MouseButton1Click:Connect(function()
					if not it.keepOpen then mgr.close() end
					if it.onClick then it.onClick() end
				end)
				table.insert(entries, { obj = row, text = string.lower(tostring(it.label or "")) })
			end
		end

		if filterBox then
			filterBox:GetPropertyChangedSignal("Text"):Connect(function()
				local q = string.lower(filterBox.Text)
				for _, e in entries do
					e.obj.Visible = if e.always then (q == "") else (q == "" or string.find(e.text, q, 1, true) ~= nil)
				end
				fitList()
			end)
		end

		local vp = screenGui.AbsoluteSize
		local estCardH = math.min(maxH, #items * 30) + (if searchable then 48 else 20)
		local px, py
		if typeof(anchorOrPos) == "Vector2" then
			px, py = anchorOrPos.X, anchorOrPos.Y
		elseif typeof(anchorOrPos) == "Instance" and anchorOrPos:IsA("GuiObject") then
			local ap = anchorOrPos.AbsolutePosition
			local as = anchorOrPos.AbsoluteSize
			px = ap.X
			py = ap.Y + as.Y + 6
			if py + estCardH > vp.Y - 12 then
				py = math.max(12, ap.Y - estCardH - 6)
			end
		else
			px, py = vp.X * 0.5 - width * 0.5, 64
		end
		px = math.clamp(px, 10, math.max(10, vp.X - width - 10))
		py = math.clamp(py, 10, math.max(10, vp.Y - estCardH - 10))
		card.Position = UDim2.fromOffset(px, py)
		task.defer(fitList)
	end

	return mgr
end

--- Sleek bottom-center floating toast that auto-fades cleanly to invisible (zero OBS clutter).
function Widgets.createToast(screenGui)
	local pill = Widgets.new("Frame", {
		Name = "CinemaToast", AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 1, -22), Size = UDim2.fromOffset(0, 32),
		AutomaticSize = Enum.AutomaticSize.X, Visible = false, ZIndex = 150,
	}, screenGui)
	Widgets.panel(pill, 999, 0.08)
	Widgets.new("UIPadding", { PaddingLeft = UDim.new(0, 16), PaddingRight = UDim.new(0, 16) }, pill)
	local lbl = Widgets.label(pill, "", {
		Size = UDim2.new(0, 0, 1, 0), AutomaticSize = Enum.AutomaticSize.X,
		FontFace = F.semi, TextSize = 12,
	})
	local token = 0
	return function(msg, duration)
		token += 1
		local myToken = token
		lbl.Text = msg
		lbl.TextTransparency = 0
		pill.BackgroundTransparency = 0.08
		pill.Visible = true
		task.delay(duration or 2.0, function()
			if myToken ~= token then return end
			Widgets.tween(pill, { BackgroundTransparency = 1 }, TWEEN_SMOOTH)
			Widgets.tween(lbl, { TextTransparency = 1 }, TWEEN_SMOOTH)
			task.delay(0.24, function()
				if myToken == token then pill.Visible = false end
			end)
		end)
	end
end

return Widgets
