---
name: roblox-animation-direction
description: Use when defining a Roblox character animation identity bible, anticipation and impact language, Ultimate choreography, locomotion style, or matching UI motion to character identity. Applies to art direction briefs rather than playback-controller implementation.
---

# Roblox Animation Direction

Translate character identity into poses, timing, and reusable motion rules an animator can execute. Respond in the user's language; Indonesian is appropriate for an Indonesian request. Produce Spanish only when requested, not because a reference caption says Spanish.

## Establish the identity

Use the supplied character brief or reference. If it is absent, create a clearly labeled provisional concept and proceed; ask only when a functional choice blocks the result. Declare rig and gameplay constraints, or mark them unknown.

Pick three motion traits and one contrasting trait. Convert each to observable rules: weight center, posture, arc shape, spacing, holds, asymmetry, gaze, and recovery. Define two avoided motifs that would contradict this identity. Distinguish heavier weight from simply slowing every clip.

## Bible structure

1. Identity paragraph, silhouette rules, and pose vocabulary.
2. Timing grammar: anticipation, action/impact, follow-through, and recovery. Give milliseconds or seconds, with frame counts only at a declared authoring FPS.
3. Animation matrix covering idle, walk, run, jump, landing, attack, hurt, and an Ultimate when applicable.
4. Signature action breakdown with key poses, contact moments, camera/VFX/audio accents, gameplay event timing, and interruption rules.
5. Rig mapping, transitions, UI motion, accessibility, and review criteria.

Each matrix row includes purpose, duration/loop, key silhouette, joint targets, contact or root-motion assumptions, transition/fade, and acceptance criteria. Mark unsupported clips as outside the character's gameplay scope rather than inventing mechanics.

## Concrete pose directions

Map body regions to the actual rig: for a typical R6, inspect RootJoint, Neck, shoulders, and hips; for R15 also inspect Waist, elbows, wrists, knees, and ankles. Names and axes can differ in custom rigs. R6 has no independent elbow/knee joints; describe a silhouette substitute instead of requesting nonexistent motion. Express rotations relative to the rig's neutral pose and verify joint axes before emitting CFrames.

Example provisional heavy attack at 30 FPS: anticipation 0-0.3s, strike 0.3-0.45s, impact at 0.45s, follow-through 0.45-0.65s, recovery 0.65-1s. Pose target: torso twist about 20 degrees and weapon-side shoulder retraction before the strike, then hip-led release; these are tunable art targets, not universal anatomical limits. Specify foot contacts and who moves the root to avoid double movement or sliding.

Give an Ultimate a distinct silhouette and rhythm, not only larger effects. A draft 2.6s sequence can charge 0-1.4s, release at 1.4s, follow through to 2s, and recover to 2.6s. State cancel windows and authoritative event ownership; clients present the release but do not grant damage.

UI uses the same rhythm with readable durations and restrained overshoot. Reduced-motion settings remove shake, rapid zoom, and flashing while preserving timing cues through static shapes, icons, and sound. Review pose readability at gameplay distance, foot stability, transitions, and identity consistency. Hand playback implementation to `roblox-cinematic-animation` when available; consult `roblox-dev-skill` for API work.

Read [prompt.md](prompt.md) for a ready-to-use brief prompt.
