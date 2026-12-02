---
name: roblox-cinematic-animation
description: Use when creating Roblox cutscenes, camera choreography, combat or movement animation sequences, shot timelines, and interruptible cinematic playback. Applies to implementation and production-ready animation planning.
---

# Roblox Cinematic Animation

Give each sequence a readable timeline and one owner for camera and temporary presentation state. Cinematic presentation and authoritative gameplay events use separate execution paths.

## Sequence contract

Determine duration, trigger, actors and actual rig, viewer scope, skip/cancel rules, gameplay lock policy, and available animation assets. Inspect existing camera/animation controllers before integration. When live tools are absent, deliver an explicit plan or code marked unexecuted. Consult `roblox-dev-skill` for implementation.

Produce a shot table with seconds, framing, camera target, actor pose/action, easing, sound/VFX, and event ownership. Use relative positions against actor or scene pivots so moved scenes still work. Preserve action readability and account for camera clipping, moving targets, portrait/mobile views, and reduced-motion presentation.

Example six-second beat: establish 0-1.5, wind-up 1.5-3.5, impact 3.5, reaction 3.5-4.5, recovery 4.5-6. These are editable art timings, not fixed gameplay rules. Preview assets and validate ownership/access; do not invent usable animation IDs.

## Runtime pattern

Use the current client's camera for view control; `CameraType.Scriptable` gives explicit camera positioning. Drive timeline progress from elapsed time, not accumulated frame increments or chains of waits. Keep `CFrame` and `Focus` coherent. Use `Animator:LoadAnimation()` on the correct existing Animator and select priority, looping, and fade deliberately; verify replication requirements for the rig.

Animation markers can align local presentation. Damage, rewards, cooldowns, and movement permissions remain server-authoritative. Validate an attack once on the server and prevent duplicate impact execution; a client marker or remote claiming impact is not sufficient authorization.

## Ownership and cleanup contract

Each run has a unique token. A repeat trigger follows a stated policy: ignore, queue, or cancel the prior run before snapshotting new state. Old callbacks check their token and cannot restore a newer run's state.

Store the active token in the single cinematic controller. Camera updates and restoration require both a matching active token and the same camera instance, plus a valid ownership lease when integrated with another controller. Disposal of the run's own connections, tasks, tracks, and effects always runs idempotently, even after losing camera ownership. Subscribe to Workspace's CurrentCamera property-change signal; replacement cancels the run and releases its old camera without copying its snapshot into the replacement. If another camera system exists, use its ownership/acquire-release interface. A private token cannot detect an unrelated controller writing the same camera; define that integration explicitly rather than guessing from camera values. If no other system exists, the single controller is sufficient.

Capture camera object, type, subject, field of view, and any modified input/UI state. For a prior Scriptable camera, also capture its CFrame and Focus. On completion, skip, death, respawn, actor removal, or error, perform idempotent cleanup: disconnect/unbind updates, cancel owned pending tasks, stop owned tracks/effects, and restore shared state only while still owning it. Release acquired leases once; stale cleanup cannot release a newer run's lease.

If CurrentCamera was replaced, release the old camera and safely return control to the active camera without overwriting another controller. Restore a valid current character Humanoid as subject when the saved subject was destroyed. For a prior Custom camera, return control to the normal controller rather than pinning it to an obsolete CFrame. Restore only state this run changed.

Test normal completion, skip, death, respawn, missing asset, and rapid double trigger. Confirm no lingering update binding, duplicate gameplay effect, or stuck input. Report planned versus observed results.

References: [Camera](https://create.roblox.com/docs/reference/engine/classes/Camera), [Animator](https://create.roblox.com/docs/reference/engine/classes/Animator), [Animation Editor](https://create.roblox.com/docs/animation/editor). Read [prompt.md](prompt.md) for the starting prompt.
