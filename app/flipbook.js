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
    context.putImageData(pixels, 0, 0);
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
      drawScale: scale,
      anchors,
    };
  });

  const draw = (context2d, index) => {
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
  draw.sheet = sheet;
  draw.scale = scale;
  draw.frames = frames;
  return draw;
}
