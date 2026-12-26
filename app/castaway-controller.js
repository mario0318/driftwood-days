(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CastawayRig = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STATES = Object.freeze({
    IDLE: 'IDLE',
    TURN: 'TURN',
    WALK_START: 'WALK_START',
    WALK_LOOP: 'WALK_LOOP',
    STOP_PLANT: 'STOP_PLANT',
    ACTION_ENTER: 'ACTION_ENTER',
    ACTION_LOOP: 'ACTION_LOOP',
    ACTION_EXIT: 'ACTION_EXIT'
  });

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function validateFrame(frame, clipName, index) {
    if (!frame || typeof frame !== 'object') {
      throw new Error(`Missing frame object at ${clipName}[${index}]`);
    }
    const requiredRect = ['sx', 'sy', 'sw', 'sh'];
    for (let i = 0; i < requiredRect.length; i += 1) {
      if (!Number.isFinite(frame[requiredRect[i]])) {
        throw new Error(`Frame ${clipName}[${index}] missing numeric ${requiredRect[i]}`);
      }
    }
    if (frame.sx < 0 || frame.sy < 0 || frame.sw <= 0 || frame.sh <= 0) {
      throw new Error(`Invalid sprite rectangle at ${clipName}[${index}]`);
    }
    for (const [anchorName, anchor] of Object.entries(frame.anchors || {})) {
      if (!anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) {
        throw new Error(`Invalid ${anchorName} anchor at ${clipName}[${index}]`);
      }
    }
    if (!frame.anchors || !frame.anchors.foot || !frame.anchors.hip) {
      throw new Error(`Frame ${clipName}[${index}] must define anchors.foot and anchors.hip`);
    }
    return {
      sheetId: frame.sheetId || clipName,
      drawScale: Number.isFinite(frame.drawScale) && frame.drawScale > 0 ? frame.drawScale : 1,
      moveFactor: Number.isFinite(frame.moveFactor) ? clamp(frame.moveFactor,0,1) : 0,
      sx: frame.sx,
      sy: frame.sy,
      sw: frame.sw,
      sh: frame.sh,
      duration: Number.isFinite(frame.duration) && frame.duration > 0 ? Math.max(.001,frame.duration) : 0.1,
      supportFoot: frame.supportFoot || 'both',
      anchors: {
        foot: { x: frame.anchors.foot.x, y: frame.anchors.foot.y },
        hip: { x: frame.anchors.hip.x, y: frame.anchors.hip.y },
        shoulder: frame.anchors.shoulder
          ? { x: frame.anchors.shoulder.x, y: frame.anchors.shoulder.y }
          : { x: frame.anchors.hip.x, y: frame.anchors.hip.y - (frame.anchors.foot.y - frame.anchors.hip.y) * 0.55 },
        head: frame.anchors.head
          ? { x: frame.anchors.head.x, y: frame.anchors.head.y }
          : { x: frame.anchors.hip.x, y: frame.anchors.hip.y - (frame.anchors.foot.y - frame.anchors.hip.y) * 0.85 },
        handR: frame.anchors.handR
          ? { x: frame.anchors.handR.x, y: frame.anchors.handR.y }
          : { x: frame.anchors.hip.x + 8, y: frame.anchors.hip.y },
        handL: frame.anchors.handL
          ? { x: frame.anchors.handL.x, y: frame.anchors.handL.y }
          : { x: frame.anchors.hip.x - 8, y: frame.anchors.hip.y }
      },
      releaseEvent: frame.releaseEvent || null
    };
  }

  function normalizeClipLibrary(rawClips) {
    const normalized = Object.create(null);
    const clipNames = Object.keys(rawClips || {});
    for (let i = 0; i < clipNames.length; i += 1) {
      const name = clipNames[i];
      const def = rawClips[name];
      if (!def || !Array.isArray(def.frames) || def.frames.length === 0) {
        throw new Error(`Clip "${name}" must provide a non-empty frames array`);
      }
      normalized[name] = {
        loop: Boolean(def.loop),
        frames: def.frames.map((frame, idx) => validateFrame(frame, name, idx))
      };
    }
    return normalized;
  }

  class CastawayController {
    constructor(config) {
      if (!config || !config.clips) {
        throw new Error('CastawayController requires config.clips');
      }
      this.clips = normalizeClipLibrary(config.clips);
      this.sheets = config.sheets || Object.create(null);

      // Canonical vertical metric (logical stage pixels from foot anchor to hip anchor).
      const idleClip = this.clips.idle;
      if (!idleClip) {
        throw new Error('CastawayController requires an "idle" clip in config.clips');
      }
      const refFrame = idleClip.frames[0];
      const measuredHipHeight = Math.max(1, (refFrame.anchors.foot.y - refFrame.anchors.hip.y) * refFrame.drawScale);
      this.canonicalHipHeight = typeof config.canonicalHipHeight === 'number' && config.canonicalHipHeight > 0
        ? config.canonicalHipHeight
        : measuredHipHeight;

      this.normalizeScaleToCanonical = config.normalizeScaleToCanonical !== false;
      this.minScaleClamp = typeof config.minScaleClamp === 'number' ? config.minScaleClamp : 0.85;
      this.maxScaleClamp = typeof config.maxScaleClamp === 'number' ? config.maxScaleClamp : 1.15;

      // World state on the 960x540 logical stage.
      this.x = typeof config.startX === 'number' ? config.startX : 480;
      this.y = typeof config.startY === 'number' ? config.startY : 360;
      this.facing = config.startFacing === -1 ? -1 : 1; // 1 = right, -1 = left

      // Distance-locked locomotion parameters.
      this.walkSpeed = typeof config.walkSpeed === 'number' ? config.walkSpeed : 72; // px/sec
      this.stridePixelsPerCycle = typeof config.stridePixelsPerCycle === 'number'
        ? config.stridePixelsPerCycle
        : 64; // px traveled per full walk_loop cycle
      this.arriveThreshold = typeof config.arriveThreshold === 'number' ? config.arriveThreshold : 1.5;
      this.holdWalkFrameOnStop = config.holdWalkFrameOnStop === true;
      // Phase at which the feet pass each other. When set, each walk starts and ends there.
      this.restPhase = Number.isFinite(config.restPhase) ? config.restPhase : null;
      this.easeDistance = Number.isFinite(config.easeDistance) ? Math.max(0, config.easeDistance) : 0;
      this.walkClip = 'walk_loop';
      this.legStride = this.stridePixelsPerCycle;
      this.legDistance = 0;
      this.legTravelled = 0;
      this.legHeading = { x: 0, y: 0 };

      // State machine fields.
      this.state = STATES.IDLE;
      this.clipName = 'idle';
      this.frameIndex = 0;
      this.frameElapsed = 0;
      this.walkCyclePhase = 0;
      this.plantedFootX = this.x;
      this.plantedFootY = this.y;

      // Pending navigation and action intents.
      this.targetX = null;
      this.targetY = null;
      this.arrivalFacing = null; // null preserves travel facing; never snaps to right silently
      this.pendingFacing = null;
      this.pendingAfterTurn = null; // 'WALK' | 'ACTION' | 'IDLE'
      this.activeAction = null; // { name, enterClip, loopClip, exitClip, onRelease }
      this.pendingAction = null;

      // Prop binding and finite-difference socket velocity tracking.
      this.attachedProps = Object.create(null); // propId -> { socket, offsetX, offsetY }
      this.socketWorldPos = Object.create(null);
      this.socketVelocity = Object.create(null);
      this._refreshSockets(0);
    }

    registerSheet(sheetId, imageSource) {
      this.sheets[sheetId] = imageSource;
    }

    getCurrentClip() {
      return this.clips[this.clipName] || this.clips.idle;
    }

    getCurrentFrame() {
      const clip = this.getCurrentClip();
      const idx = clamp(this.frameIndex, 0, clip.frames.length - 1);
      return clip.frames[idx];
    }

    getFrameScale(frame) {
      if (!this.normalizeScaleToCanonical) {
        return frame.drawScale;
      }
      const frameHipHeight = Math.max(1, frame.anchors.foot.y - frame.anchors.hip.y);
      const ratio = this.canonicalHipHeight / (frameHipHeight * frame.drawScale);
      return frame.drawScale * clamp(ratio, this.minScaleClamp, this.maxScaleClamp);
    }

    setWalkClip(name) {
      if (!this.clips[name]) throw new Error(`Unknown walk clip ${name}`);
      if (this.clipName === this.walkClip) this.clipName = name;
      this.walkClip = name;
    }

    // Each baked frame holds its planted foot still. Drawing it at the position where
    // that frame began keeps the foot pinned instead of creeping until the next frame.
    getDrawPosition() {
      if (this.state !== STATES.WALK_LOOP || this.restPhase === null) return { x: this.x, y: this.y };
      const count = this.getCurrentClip().frames.length;
      const into = (this.walkCyclePhase * count - this.frameIndex) / count * this.legStride;
      return { x: this.x - this.legHeading.x * into, y: this.y - this.legHeading.y * into };
    }

    getSocketWorldPosition(socketName, frameOverride) {
      const frame = frameOverride || this.getCurrentFrame();
      const scale = this.getFrameScale(frame);
      const foot = frame.anchors.foot;
      const anchor = socketName === 'ground'
        ? foot
        : (frame.anchors[socketName] || foot);

      const at = this.getDrawPosition();
      return {
        x: at.x + (anchor.x - foot.x) * this.facing * scale,
        y: at.y + (anchor.y - foot.y) * scale
      };
    }

    getSocketVelocity(socketName) {
      const vel = this.socketVelocity[socketName];
      return vel ? { vx: vel.vx, vy: vel.vy } : { vx: 0, vy: 0 };
    }

    attachProp(propId, socketName, offsetX, offsetY) {
      this.attachedProps[propId] = {
        socket: socketName || 'handR',
        offsetX: typeof offsetX === 'number' ? offsetX : 0,
        offsetY: typeof offsetY === 'number' ? offsetY : 0
      };
    }

    getAttachedPropTransform(propId) {
      const binding = this.attachedProps[propId];
      if (!binding) {
        return null;
      }
      const frame = this.getCurrentFrame();
      const scale = this.getFrameScale(frame);
      const base = this.getSocketWorldPosition(binding.socket, frame);
      return {
        x: base.x + binding.offsetX * this.facing * scale,
        y: base.y + binding.offsetY * scale,
        facing: this.facing,
        scale: scale,
        socket: binding.socket
      };
    }

    releaseProp(propId, fallbackImpulse) {
      const binding = this.attachedProps[propId];
      if (!binding) {
        return null;
      }
      const transform = this.getAttachedPropTransform(propId);
      const vel = this.getSocketVelocity(binding.socket);
      const impulse = fallbackImpulse || { vx: 0, vy: 0 };
      delete this.attachedProps[propId];

      // Combine measured hand velocity with any pose-authored release impulse mirrored by facing.
      return {
        propId: propId,
        x: transform.x,
        y: transform.y,
        vx: vel.vx + (impulse.vx || 0) * this.facing,
        vy: vel.vy + (impulse.vy || 0),
        facing: this.facing
      };
    }

    moveTo(targetX, targetY, options) {
      const opts = options || {};
      if (!Number.isFinite(targetX) || (targetY != null && !Number.isFinite(targetY))) {
        throw new Error('moveTo requires finite coordinates');
      }
      this.targetX = targetX;
      this.targetY = typeof targetY === 'number' ? targetY : this.y;
      // Optional [[x, y], ...] to pass on the way, for walking around something.
      this.bends = [...((options && options.via) || [])];
      this.arrivalFacing = opts.arrivalFacing === 1 || opts.arrivalFacing === -1 ? opts.arrivalFacing : null;

      if (this.state === STATES.ACTION_ENTER || this.state === STATES.ACTION_LOOP) {
        this.endAction();
        return;
      }
      if (this.state === STATES.ACTION_EXIT) {
        return;
      }

      const dx = this.targetX - this.x;
      if (Math.hypot(dx, this.targetY - this.y) <= this.arriveThreshold) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.targetX = null;
        this.targetY = null;
        if (this.state === STATES.WALK_START || this.state === STATES.WALK_LOOP) {
          this._beginStopPlant();
        } else if (this.state === STATES.IDLE) {
          if (this.arrivalFacing !== null && this.arrivalFacing !== this.facing) {
            this._beginTurn(this.arrivalFacing,'IDLE');
          }
          this.arrivalFacing = null;
        }
        return;
      }

      const desiredDir = dx === 0 ? this.facing : dx > 0 ? 1 : -1;
      if (desiredDir !== this.facing) {
        if (this.state === STATES.WALK_LOOP || this.state === STATES.WALK_START) {
          this._beginStopPlant();
        } else {
          this._beginTurn(desiredDir, 'WALK');
        }
      } else if (this.state === STATES.IDLE || this.state === STATES.STOP_PLANT) {
        this._beginWalk();
      }
    }

    faceDirection(dir) {
      const targetDir = dir === -1 ? -1 : 1;
      if (targetDir === this.facing) {
        return;
      }
      if (this.state === STATES.IDLE) {
        this._beginTurn(targetDir, 'IDLE');
      } else {
        this.arrivalFacing = targetDir;
      }
    }

    startAction(actionConfig) {
      if (!actionConfig || !actionConfig.loopClip) {
        throw new Error('startAction requires actionConfig.loopClip');
      }
      this.pendingAction = {
        name: actionConfig.name || actionConfig.loopClip,
        enterClip: actionConfig.enterClip || null,
        loopClip: actionConfig.loopClip,
        exitClip: actionConfig.exitClip || null,
        targetFacing: actionConfig.targetFacing === 1 || actionConfig.targetFacing === -1
          ? actionConfig.targetFacing
          : null,
        onRelease: typeof actionConfig.onRelease === 'function' ? actionConfig.onRelease : null
      };

      if (this.state === STATES.WALK_START || this.state === STATES.WALK_LOOP) {
        this.targetX = null;
        this.targetY = null;
        this._beginStopPlant();
        return;
      }

      if (this.state === STATES.IDLE) {
        this._consumePendingAction();
      }
    }

    endAction() {
      if (this.state !== STATES.ACTION_ENTER && this.state !== STATES.ACTION_LOOP) {
        return;
      }
      if (this.activeAction && this.activeAction.exitClip && this.clips[this.activeAction.exitClip]) {
        this._enterClip(STATES.ACTION_EXIT, this.activeAction.exitClip);
      } else {
        this.activeAction = null;
        this._beginStopPlant();
      }
    }

    _enterClip(nextState, clipName) {
      this.state = nextState;
      this.clipName = this.clips[clipName] ? clipName : 'idle';
      this.frameIndex = 0;
      this.frameElapsed = 0;
      if (nextState === STATES.WALK_START) this.walkCyclePhase = 0;
      if (this.activeAction) this._emitFrameReleaseEvent(this.getCurrentFrame());
    }

    _beginTurn(targetDir, afterTurnMode) {
      this.pendingFacing = targetDir;
      this.pendingAfterTurn = afterTurnMode;
      if (this.clips.turn) {
        this._enterClip(STATES.TURN, 'turn');
      } else {
        // Fallback only if no discrete turn sheet exists yet.
        this.facing = targetDir;
        this._completeTurn();
      }
    }

    _beginWalk() {
      if (!this.clips.walk_loop) throw new Error('Walking requires a walk_loop clip');
      this.walkCyclePhase = 0;
      if (this.restPhase !== null) {
        const dx = this.targetX - this.x;
        const dy = (this.targetY === null ? this.y : this.targetY) - this.y;
        let distance = 0, from = [this.x, this.y];
        for (const at of [...this.bends, [this.x + dx, this.y + dy]]) {
          distance += Math.hypot(at[0] - from[0], at[1] - from[1]);
          from = at;
        }
        // Fit a whole number of steps to this leg so the last one lands with the feet together.
        const steps = Math.max(1, Math.round(distance / (this.stridePixelsPerCycle / 2)));
        this.legStride = distance / steps * 2;
        this.legDistance = distance;
        this.legTravelled = 0;
        this._head(...(this.bends[0] || from));
        this._enterClip(STATES.WALK_LOOP, this.walkClip);
        this.walkCyclePhase = this.restPhase;
        this.frameIndex = Math.floor(this.restPhase * this.getCurrentClip().frames.length);
        return;
      }
      if (this.clips.walk_start) this._enterClip(STATES.WALK_START, 'walk_start');
      else this._enterClip(STATES.WALK_LOOP, this.walkClip);
    }

    _completeTurn() {
      if (this.pendingFacing !== null) {
        this.facing = this.pendingFacing;
        this.pendingFacing = null;
      }
      const nextMode = this.pendingAfterTurn;
      this.pendingAfterTurn = null;

      if (nextMode === 'WALK' && this.targetX !== null) {
        this._beginWalk();
      } else if (nextMode === 'ACTION' && this.pendingAction) {
        this._consumePendingAction();
      } else {
        this._enterClip(STATES.IDLE, 'idle');
      }
    }

    _beginStopPlant(walkFrame) {
      // Lock world coordinates to the exact foot plant position so weight settles with zero slide.
      this.plantedFootX = this.x;
      this.plantedFootY = this.y;
      if (this.clips.stop_plant) {
        if (this.holdWalkFrameOnStop && walkFrame) {
          const [plant, ...settle] = this.clips.stop_plant.frames;
          this.clips.stop_plant.frames = [
            { ...walkFrame, duration: plant.duration, moveFactor: 0 },
            ...settle,
          ];
        }
        this._enterClip(STATES.STOP_PLANT, 'stop_plant');
      } else {
        this._completeStopPlant();
      }
    }

    _completeStopPlant() {
      this.x = this.plantedFootX;
      this.y = this.plantedFootY;

      if (this.pendingAction) {
        this._consumePendingAction();
        return;
      }
      if (this.targetX !== null) {
        const desiredDir = this.targetX === this.x ? this.facing : this.targetX > this.x ? 1 : -1;
        if (desiredDir !== this.facing) {
          this._beginTurn(desiredDir, 'WALK');
        } else {
          this._beginWalk();
        }
        return;
      }
      if (this.arrivalFacing !== null && this.arrivalFacing !== this.facing) {
        const faceTarget = this.arrivalFacing;
        this.arrivalFacing = null;
        this._beginTurn(faceTarget, 'IDLE');
        return;
      }
      this.arrivalFacing = null;
      this._enterClip(STATES.IDLE, 'idle');
    }

    _consumePendingAction() {
      const action = this.pendingAction;
      if (!action) {
        this._enterClip(STATES.IDLE, 'idle');
        return;
      }
      if (action.targetFacing !== null && action.targetFacing !== this.facing) {
        this._beginTurn(action.targetFacing, 'ACTION');
        return;
      }
      this.pendingAction = null;
      this.activeAction = action;
      if (action.enterClip && this.clips[action.enterClip]) {
        this._enterClip(STATES.ACTION_ENTER, action.enterClip);
      } else {
        this._enterClip(STATES.ACTION_LOOP, action.loopClip);
      }
    }

    _advanceTimedClip(dt) {
      const clip = this.getCurrentClip();
      this.frameElapsed += dt;

      let completed = false;
      while (this.frameElapsed >= clip.frames[this.frameIndex].duration) {
        this.frameElapsed -= clip.frames[this.frameIndex].duration;
        if (this.frameIndex + 1 < clip.frames.length) {
          this.frameIndex += 1;
        } else if (clip.loop) {
          this.frameIndex = 0;
        } else {
          completed = true;
          this.frameElapsed = 0;
          break;
        }
        this._refreshSockets(Math.min(dt, clip.frames[this.frameIndex].duration));
        this._emitFrameReleaseEvent(clip.frames[this.frameIndex]);
      }
      return completed;
    }

    _emitFrameReleaseEvent(frame) {
      if (!frame.releaseEvent) {
        return;
      }
      const ev = frame.releaseEvent;
      const released = this.releaseProp(ev.propId, ev.impulse);
      if (released && this.activeAction && this.activeAction.onRelease) {
        this.activeAction.onRelease(released);
      }
    }

    _refreshSockets(dt) {
      const names = ['foot', 'hip', 'shoulder', 'head', 'handR', 'handL'];
      const frame = this.getCurrentFrame();
      for (let i = 0; i < names.length; i += 1) {
        const name = names[i];
        const nextPos = this.getSocketWorldPosition(name, frame);
        const prevPos = this.socketWorldPos[name];
        if (prevPos && dt > 0) {
          const rawVx = (nextPos.x - prevPos.x) / dt;
          const rawVy = (nextPos.y - prevPos.y) / dt;
          const prevVel = this.socketVelocity[name] || { vx: rawVx, vy: rawVy };
          // Light smoothing reduces frame-quantization spikes without lagging release velocity.
          this.socketVelocity[name] = {
            vx: prevVel.vx * 0.35 + rawVx * 0.65,
            vy: prevVel.vy * 0.35 + rawVy * 0.65
          };
        } else if (!this.socketVelocity[name]) {
          this.socketVelocity[name] = { vx: 0, vy: 0 };
        }
        this.socketWorldPos[name] = nextPos;
      }
    }

    update(dtSeconds) {
      const dt = Number.isFinite(dtSeconds) ? Math.min(.25, Math.max(0, dtSeconds)) : 0;
      if (dt === 0) {
        return;
      }

      switch (this.state) {
        case STATES.IDLE: {
          this._advanceTimedClip(dt);
          if (this.pendingAction) {
            this._consumePendingAction();
          } else if (this.targetX !== null) {
            const desiredDir = this.targetX === this.x ? this.facing : this.targetX > this.x ? 1 : -1;
            if (desiredDir !== this.facing) {
              this._beginTurn(desiredDir, 'WALK');
            } else {
              this._beginWalk();
            }
          }
          break;
        }

        case STATES.TURN: {
          const done = this._advanceTimedClip(dt);
          const count = this.getCurrentClip().frames.length;
          if (count >= 3 && this.frameIndex >= Math.ceil(count/2) && this.pendingFacing !== null) {
            this.facing = this.pendingFacing;
          }
          if (done) {
            this._completeTurn();
          }
          break;
        }

        case STATES.WALK_START: {
          const walkFrame = this.getCurrentFrame();
          this._stepMovement(dt * walkFrame.moveFactor);
          const done = this._advanceTimedClip(dt);
          if (this.targetX === null) {
            this._beginStopPlant(walkFrame);
          } else if (done) {
            const startIndex = this.clips.walk_loop.frames.length > 1 ? 1 : 0;
            this.walkCyclePhase = startIndex / this.clips.walk_loop.frames.length;
            this._enterClip(STATES.WALK_LOOP, 'walk_loop');
            this.frameIndex = startIndex;
          }
          break;
        }

        case STATES.WALK_LOOP: {
          const walkFrame = this.getCurrentFrame();
          let pace = 1;
          if (this.restPhase !== null && this.easeDistance > 0) {
            const nearest = Math.min(this.legTravelled, this.legDistance - this.legTravelled);
            pace = clamp(.4 + .6 * nearest / this.easeDistance, .4, 1);
          }
          const movedDist = this._stepMovement(dt * pace);
          this.legTravelled += movedDist;
          const stride = this.restPhase === null ? this.stridePixelsPerCycle : this.legStride;
          const loopClip = this.getCurrentClip();
          if (loopClip && loopClip.frames.length > 0 && stride > 0) {
            // Lock animation phase strictly to horizontal distance covered so feet do not slide.
            this.walkCyclePhase = (this.walkCyclePhase + movedDist / stride) % 1;
            this.frameIndex = Math.floor(this.walkCyclePhase * loopClip.frames.length) % loopClip.frames.length;
          }
          if (this.targetX === null) {
            this._beginStopPlant(walkFrame);
          }
          break;
        }

        case STATES.STOP_PLANT: {
          // Hold foot world position fixed throughout weight settle.
          this.x = this.plantedFootX;
          this.y = this.plantedFootY;
          const done = this._advanceTimedClip(dt);
          if (done) {
            this._completeStopPlant();
          }
          break;
        }

        case STATES.ACTION_ENTER: {
          const done = this._advanceTimedClip(dt);
          if (done && this.activeAction) {
            this._enterClip(STATES.ACTION_LOOP, this.activeAction.loopClip);
          }
          break;
        }

        case STATES.ACTION_LOOP: {
          const done = this._advanceTimedClip(dt);
          if (done) {
            this.endAction();
          }
          break;
        }

        case STATES.ACTION_EXIT: {
          const done = this._advanceTimedClip(dt);
          if (done) {
            this.activeAction = null;
            this.plantedFootX = this.x;
            this.plantedFootY = this.y;
            this._completeStopPlant();
          }
          break;
        }

        default:
          this._enterClip(STATES.IDLE, 'idle');
          break;
      }

      this._refreshSockets(dt);
    }

    // Which way this piece of the leg goes. The planted foot is held back along it.
    _head(x, y) {
      const dx = x - this.x, dy = y - this.y, left = Math.hypot(dx, dy);
      this.legHeading = left ? { x: dx / left, y: dy / left } : { x: 0, y: 0 };
    }

    _stepMovement(dt) {
      if (this.targetX === null) {
        return 0;
      }
      if (this.bends.length) {
        const [bendX, bendY] = this.bends[0];
        const left = Math.hypot(bendX - this.x, bendY - this.y);
        const step = this.walkSpeed * dt;
        if (step < left) {
          this.x += (bendX - this.x) * step / left;
          this.y += (bendY - this.y) * step / left;
          return step;
        }
        this.x = bendX;
        this.y = bendY;
        this.bends.shift();
        this._head(...(this.bends[0] || [this.targetX, this.targetY !== null ? this.targetY : this.y]));
        return left;
      }
      const dx = this.targetX - this.x;
      const dy = (this.targetY !== null ? this.targetY : this.y) - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= this.arriveThreshold) {
        this.x = this.targetX;
        this.y = this.targetY !== null ? this.targetY : this.y;
        this.targetX = null;
        this.targetY = null;
        return dist;
      }

      const maxStep = this.walkSpeed * dt;
      if (maxStep >= dist) {
        this.x = this.targetX;
        this.y = this.targetY !== null ? this.targetY : this.y;
        this.targetX = null;
        this.targetY = null;
        return dist;
      }

      const ratio = maxStep / dist;
      this.x += dx * ratio;
      this.y += dy * ratio;
      return maxStep;
    }

    render(ctx, options) {
      const opts = options || {};
      const frame = this.getCurrentFrame();
      const sheet = this.sheets[frame.sheetId];
      if (!sheet) {
        return false;
      }

      const scale = this.getFrameScale(frame);
      const foot = frame.anchors.foot;

      ctx.save();
      const at = this.getDrawPosition();
      ctx.translate(at.x, at.y);
      ctx.scale(this.facing * scale, scale);
      const dressed = typeof dressedFrame === 'function' ? dressedFrame(sheet, frame) : null;
      if (dressed) ctx.drawImage(dressed.image, -foot.x - dressed.pad, -foot.y, dressed.w, dressed.h);
      else ctx.drawImage(
        sheet,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        -foot.x,
        -foot.y,
        frame.sw,
        frame.sh
      );
      ctx.restore();

      if (opts.debugAnchors) {
        this._renderDebugAnchors(ctx, frame);
      }
      return true;
    }

    _renderDebugAnchors(ctx, frame) {
      const points = [
        { name: 'foot', color: '#00ff66' },
        { name: 'hip', color: '#ffcc00' },
        { name: 'shoulder', color: '#33ccff' },
        { name: 'head', color: '#ff66cc' },
        { name: 'handR', color: '#ff3333' },
        { name: 'handL', color: '#ffffff' }
      ];
      ctx.save();
      for (let i = 0; i < points.length; i += 1) {
        const p = this.getSocketWorldPosition(points[i].name, frame);
        ctx.fillStyle = points[i].color;
        ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
      }
      ctx.restore();
    }

    getTelemetry() {
      const frame = this.getCurrentFrame();
      return {
        state: this.state,
        clipName: this.clipName,
        frameIndex: this.frameIndex,
        facing: this.facing,
        x: this.x,
        y: this.y,
        scale: this.getFrameScale(frame),
        hipWorld: this.getSocketWorldPosition('hip', frame),
        headWorld: this.getSocketWorldPosition('head', frame),
        footWorld: this.getSocketWorldPosition('foot', frame)
      };
    }
  }

  return {
    STATES: STATES,
    CastawayController: CastawayController
  };
});
