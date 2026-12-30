'use strict';

function material(r, g, b) {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  if (b > r * 1.10 && b > g * 1.06 && b > 48) return 0;
  if (r > g * 1.65 && g > b * 1.09 && chroma > 55) return 1;
  if (r > 135 && g > 105 && g > r * .72 && b < g * .90) return 2;
  if (r > 120 && g > r * .40 && g < r * .72 && b < g * .78) return 3;
  return -1;
}

function gradeSheet(data, stride, poses) {
  const targets = [[65, 73, 100], [158, 61, 43], [208, 174, 125], [194, 113, 67]];
  const samples = targets.map(() => [0, 0, 0, 0]);
  for (const pose of poses) {
    for (let y = pose.top; y < pose.top + pose.height; y += 2) {
      for (let x = pose.left; x < pose.left + pose.width; x += 2) {
        const i = (y * stride + x) * 4;
        if (data[i + 3] < 200) continue;
        const group = material(data[i], data[i + 1], data[i + 2]);
        if (group < 0) continue;
        samples[group][0] += data[i];
        samples[group][1] += data[i + 1];
        samples[group][2] += data[i + 2];
        samples[group][3]++;
      }
    }
  }
  const shifts = samples.map(([r, g, b, n], group) => [r, g, b].map((value, c) =>
    n < 30 ? 0 : Math.max(-22, Math.min(22, (targets[group][c] - value / n) * .76))));
  for (const pose of poses) {
    for (let y = pose.top; y < pose.top + pose.height; y++) {
      for (let x = pose.left; x < pose.left + pose.width; x++) {
        const i = (y * stride + x) * 4;
        if (data[i + 3] < 110) continue;
        const group = material(data[i], data[i + 1], data[i + 2]);
        if (group < 0) continue;
        for (let c = 0; c < 3; c++) data[i + c] += shifts[group][c];
      }
    }
  }
}

// The painted sheets carry a faint veil around him, from the tool that cut them out. Anything see-through that is more
// than a few pixels from solid paint is not part of him. Soft edges and the tips of his hair are closer than that.
// A sheet with a thicker veil than that is badly cut out. Cut it out again, do not filter it here: his line goes too.
function clearVeil(data, width, height, reach = 3) {
  const solid = 110, clear = [];
  const ring = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
    if ((x || y) && x * x + y * y <= reach * reach + 1) ring.push([x, y]);
  }
  for (let y = 0, i = 3; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const a = data[i];
      if (a === 0 || a >= solid) continue;
      let near = false;
      if (a > 7) for (const [dx, dy] of ring) {
        const u = x + dx, v = y + dy;
        if (u >= 0 && v >= 0 && u < width && v < height && data[(v * width + u) * 4 + 3] >= solid) { near = true; break; }
      }
      if (!near) clear.push(i);
    }
  }
  for (const i of clear) data[i] = 0;
}

// Five materials, told apart by hue. Unlike material() it knows his hair from his sash.
function paintKind(r, g, b) {
  if (b > r * 1.1 && b > g * 1.06 && b > 48) return 4;
  if (r > 90 && r > g * 2.7 && g < b * 1.75) return 2;
  if (r > 135 && g > r * .72 && b < g * .9) return 3;
  if (r > 150 && g > r * .4 && g < r * .72 && b < g * .85) return 0;
  if (r > 50 && r <= 140 && g > r * .35 && g < r * .62) return 1;
  return -1;
}

// The brighter side of each material on some pictures: how it is lit differs less there than in the shade.
function readPalette(data, stride, poses) {
  const counts = Array.from({ length: 5 }, () => [0, 1, 2].map(() => new Uint32Array(256))), totals = [0, 0, 0, 0, 0];
  for (const { left, top, width, height } of poses) {
    for (let y = top; y < top + height; y += 2) for (let x = left; x < left + width; x += 2) {
      const i = (y * stride + x) * 4;
      if (data[i + 3] < 250) continue;
      const kind = paintKind(data[i], data[i + 1], data[i + 2]);
      if (kind < 0) continue;
      totals[kind]++;
      for (let c = 0; c < 3; c++) counts[kind][c][data[i + c]]++;
    }
  }
  return counts.map((channels, kind) => totals[kind] < 60 ? null : channels.map(count => {
    let left = totals[kind] * .75, value = 0;
    while (left > 0 && value < 256) left -= count[value++];
    return value - 1;
  }));
}

// Brings a sheet to the colors he has on the standing picture.
function matchPalette(data, stride, poses, palette) {
  const found = readPalette(data, stride, poses), goal = ['skin', 'hair', 'sash', 'shirt', 'trousers'].map(name => palette[name]);
  const gains = found.map((color, kind) => color ? color.map((value, c) => Math.max(.78, Math.min(1.28, goal[kind][c] / value))) : [1, 1, 1]);
  for (const { left, top, width, height } of poses) {
    for (let y = top; y < top + height; y++) for (let x = left; x < left + width; x++) {
      const i = (y * stride + x) * 4;
      if (data[i + 3] < 110) continue;
      const r = data[i], kind = paintKind(r, data[i + 1], data[i + 2]);
      if (kind < 0) continue;
      // Eased in where one material shades into another, so no edge shows.
      const amount = kind === 1 ? Math.min(1, (r - 50) / 25, (140 - r) / 25) : kind === 0 ? Math.min(1, (r - 150) / 25) :
        kind === 2 ? Math.min(1, (r - 90) / 25) : kind === 3 ? Math.min(1, (r - 135) / 25) : Math.min(1, (data[i + 2] - 48) / 20);
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c] * (1 + (gains[kind][c] - 1) * amount);
    }
  }
}

// How dark he is at his outline, by the number of pixels in from the edge. The line is part of the paint, so two sheets
// with the same colors still look like two men when it is black on one and faint on the other.
function outlineDepths(data, stride, { left, top, width, height }, reach) {
  const depth = new Uint8Array(width * height), solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && data[((y + top) * stride + x + left) * 4 + 3] >= 128;
  let ring = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) { depth[y * width + x] = 1; ring.push(x, y); }
  }
  for (let level = 2; level <= reach; level++) {
    const next = [];
    for (let i = 0; i < ring.length; i += 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = ring[i] + dx, y = ring[i + 1] + dy;
      if (solid(x, y) && !depth[y * width + x]) { depth[y * width + x] = level; next.push(x, y); }
    }
    ring = next;
  }
  return depth;
}
// The standard line in the pixels of a sheet that is painted larger or smaller than the standing one.
function outlineAt({ scale, light }, own) {
  const count = Math.max(2, Math.round(light.length * scale / own));
  return Array.from({ length: count }, (_, k) => {
    const at = Math.max(0, Math.min(light.length - 1, (k + .5) * own / scale - .5)), low = Math.floor(at);
    return light[low] + (light[Math.min(light.length - 1, low + 1)] - light[low]) * (at - low);
  });
}
function matchOutline(data, stride, poses, goal) {
  const light = i => .3 * data[i] + .59 * data[i + 1] + .11 * data[i + 2], ink = [52, 30, 18], inkLight = .3 * 52 + .59 * 30 + .11 * 18;
  const sums = goal.map(() => 0), counts = goal.map(() => 0);
  const depths = poses.map(pose => outlineDepths(data, stride, pose, goal.length));
  const each = visit => poses.forEach(({ left, top, width }, n) => depths[n].forEach((level, at) => {
    if (level) visit(level - 1, ((top + Math.floor(at / width)) * stride + left + at % width) * 4);
  }));
  each((k, i) => { sums[k] += light(i); counts[k]++; });
  const found = sums.map((sum, k) => sum / Math.max(1, counts[k]));
  each((k, i) => {
    const gain = goal[k] / found[k], lift = Math.max(0, goal[k] - found[k]) / inkLight;
    for (let c = 0; c < 3; c++) data[i + c] = gain < 1 ? data[i + c] * gain : data[i + c] + ink[c] * lift;
  });
  return found;
}

// Takes the outermost pixels off a sheet whose line is too thick, and leaves a soft edge.
function peelOutline(data, stride, poses, pixels) {
  for (const pose of poses) {
    const depths = outlineDepths(data, stride, pose, pixels + 1);
    depths.forEach((level, at) => {
      const i = ((pose.top + Math.floor(at / pose.width)) * stride + pose.left + at % pose.width) * 4 + 3;
      if (data[i] < 128 || level && level < pixels) data[i] = 0;
      else if (level) data[i] = level === pixels ? 45 : 170;
    });
  }
}

// Brings the head of one painting to the standard size (headWarp in frame-standard.js). The frame keeps its feet and gets room for more
// hair. It is done on the painting at its full size, which is finer than any screen shows it, and with sixteen points for each
// new one, so the head stays as sharp as the rest of him.
function growHead(data, sheetWidth, sheetHeight, pose, head, footX, footY, unit) {
  const { left, top, width, height } = pose, room = 6, [hx, hy] = head, reach = 27 / unit;
  const old = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) old.set(data.subarray(((top + y) * sheetWidth + left) * 4, ((top + y) * sheetWidth + left + width) * 4), y * width * 4);
  // Catmull-Rom: how much each of four neighbours counts, "f" of the way from the second to the third.
  const near = f => [((2 - f) * f - 1) * f / 2, ((3 * f - 5) * f * f + 2) / 2, ((4 - 3 * f) * f + 1) * f / 2, (f - 1) * f * f / 2];
  const midX = footX + hx / unit, midY = footY + hy / unit;
  let x0 = left, y0 = top, x1 = left + width - 1;
  for (let y = Math.max(0, top - room, Math.floor(midY - reach)); y < Math.min(top + height, midY + reach); y++)
    for (let x = Math.max(0, left - room, Math.floor(midX - reach)); x < Math.min(sheetWidth, left + width + room, midX + reach); x++) {
      const toX = (x + .5 - footX) * unit, toY = (y + .5 - footY) * unit;
      // Which spot of the painting ends up here. The way is short and smooth, so it settles at once.
      let from = [toX, toY];
      for (let turn = 0; turn < 4; turn++) { const [wx, wy] = headWarp(head, from); from = [from[0] + toX - wx, from[1] + toY - wy]; }
      if (Math.hypot(from[0] - toX, from[1] - toY) < .002) continue;
      const sx = from[0] / unit + footX - left - .5, sy = from[1] / unit + footY - top - .5, X = Math.floor(sx), Y = Math.floor(sy), across = near(sx - X), down = near(sy - Y);
      let a = 0, r = 0, g = 0, b = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const px = X + i - 1, py = Y + j - 1;
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const o = (py * width + px) * 4, part = old[o + 3] * across[i] * down[j];
        a += part; r += old[o] * part; g += old[o + 1] * part; b += old[o + 2] * part;
      }
      const i = (y * sheetWidth + x) * 4;
      if (a < 1) { if (x >= left && y >= top && x < left + width) data[i + 3] = 0; continue; }
      if (a >= 110) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); }
      data[i] = r / a; data[i + 1] = g / a; data[i + 2] = b / a; data[i + 3] = a;
    }
  Object.assign(pose, { left: x0, top: y0, width: x1 - x0 + 1, height: top + height - y0 });
}

async function loadFlipbook(source, boundaries, pivots, bodyFraction = null, rows = [0, 1], options = {}) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const sheet = document.createElement('canvas');
  sheet.width = image.naturalWidth;
  sheet.height = image.naturalHeight;
  const context = sheet.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, sheet.width, sheet.height);
  const { data } = pixels;
  clearVeil(data, sheet.width, sheet.height);
  const poses = [];
  for (let row = 0; row < rows.length - 1; row++) {
    for (let i = 0; i < boundaries.length - 1; i++) {
      const from = Math.round(boundaries[i] * sheet.width);
      const to = Math.round(boundaries[i + 1] * sheet.width);
      let left = to, right = from, top = sheet.height, bottom = 0;
      const fragments=options.fragments?.[poses.length];
      const rowTop=Math.round(rows[row]*sheet.height);
      const rowBottom=Math.round(rows[row+1]*sheet.height);
      for(const [sx,sy,sw,sh] of fragments ?? [[from,rowTop,to-from,rowBottom-rowTop]]) {
        for(let y=sy;y<Math.min(sheet.height,sy+sh);y++) {
          for(let x=sx;x<Math.min(sheet.width,sx+sw);x++) {
            if (data[(y * sheet.width + x) * 4 + 3] < 110) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
      }
      if (left >= right || top >= bottom) throw new Error('Empty pose ' + i + ' in ' + source);
      poses.push({ left, top, width: right - left + 1, height: bottom - top + 1 });
    }
  }
  if (options.grade !== false) {
    gradeSheet(data, sheet.width, poses);
    if (options.palette) matchPalette(data, sheet.width, poses, options.palette);
  }

  const landmarks = options.landmarks || [];
  const stageHeight = options.stageHeight ?? 84;
  let refHeight;
  if (typeof options.referenceBodyHeight === 'number' && options.referenceBodyHeight > 0) {
    refHeight = options.referenceBodyHeight;
  } else if (options.referencePoseIndex != null && landmarks[options.referencePoseIndex]?.bodyHeightPx) {
    refHeight = landmarks[options.referencePoseIndex].bodyHeightPx;
  } else if (options.referencePoseIndex != null) {
    refHeight = poses[options.referencePoseIndex].height;
  } else {
    refHeight = bodyFraction ? sheet.height * bodyFraction : Math.max(...poses.map(pose => pose.height));
  }
  const scale = stageHeight / refHeight;
  if (options.peel) peelOutline(data, sheet.width, poses, options.peel);
  if (options.outline) matchOutline(data, sheet.width, poses, outlineAt(options.outline, scale));
  for(const [index,head] of Object.entries(options.heads ?? {})) {
    const foot=landmarks[index]?.foot, pose=poses[index];
    growHead(data,sheet.width,sheet.height,pose,head,foot?.x ?? pivots[index]*sheet.width,foot?.y ?? pose.top+pose.height,scale*(options.painted?.[index] ?? 1));
  }
  context.putImageData(pixels, 0, 0);

  const frames = poses.map(({ left, top, width, height }, index) => {
    const lm = landmarks[index] || null;
    const foot = lm?.foot
      ? { x: lm.foot.x - left, y: lm.foot.y - top }
      : { x: pivots ? pivots[index] * sheet.width - left : width / 2, y: height };
    const hip = lm?.hip
      ? { x: lm.hip.x - left, y: lm.hip.y - top }
      : { x: foot.x, y: foot.y - (stageHeight * 0.5) / scale };
    const anchors = { foot, hip };
    if (lm?.head) anchors.head = { x: lm.head.x - left, y: lm.head.y - top };
    if (lm?.shoulder) anchors.shoulder = { x: lm.shoulder.x - left, y: lm.shoulder.y - top };
    if (lm?.handR) anchors.handR = { x: lm.handR.x - left, y: lm.handR.y - top };
    if (lm?.handL) anchors.handL = { x: lm.handL.x - left, y: lm.handL.y - top };
    return {
      sx: left,
      sy: top,
      sw: width,
      sh: height,
      drawScale: scale * (options.painted?.[index] ?? 1),
      anchors,
    };
  });

  // The painting as it was made, in the units its hands and outlines were measured in.
  const painted = (context2d, index) => {
    const f = frames[index % frames.length];
    const fragments=options.fragments?.[index % frames.length];
    if(fragments) {
      context2d.save();
      context2d.beginPath();
      for(const [left,top,width,height] of fragments) {
        context2d.rect((left-f.sx-f.anchors.foot.x)*f.drawScale,(top-f.sy-f.anchors.foot.y)*f.drawScale,
          width*f.drawScale,height*f.drawScale);
      }
      context2d.clip();
    }
    const dressed=typeof dressedFrame==='function' ? dressedFrame(sheet,f) : null;
    if(dressed) context2d.drawImage(dressed.image,
      -(f.anchors.foot.x+dressed.pad) * f.drawScale, -f.anchors.foot.y * f.drawScale,
      dressed.w * f.drawScale, dressed.h * f.drawScale);
    else context2d.drawImage(
      sheet, f.sx, f.sy, f.sw, f.sh,
      -f.anchors.foot.x * f.drawScale, -f.anchors.foot.y * f.drawScale,
      f.sw * f.drawScale, f.sh * f.drawScale
    );
    if(fragments) context2d.restore();
  };
  // The same at his standard size and on his feet (frame-standard.js).
  const draw = (context2d, index) => {
    const [wide, tall, shift] = options.fits?.[index % frames.length] ?? [1, 1, 0];
    if (wide === 1 && tall === 1 && !shift) return painted(context2d, index);
    context2d.save();
    context2d.translate(shift, 0);
    context2d.scale(wide, tall);
    painted(context2d, index);
    context2d.restore();
  };
  draw.painted = painted;
  draw.sheet = sheet;
  draw.scale = scale;
  draw.frames = frames;
  return draw;
}
