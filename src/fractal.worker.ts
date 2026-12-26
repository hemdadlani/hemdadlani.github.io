export type Overlap = { left: number; right: number; top: number; bottom: number };
export type Frame = {
  w: number; h: number; x: number; y: number; unit: number;
  re: number; im: number; julia: boolean; limit: number;
  paper: number[]; blue: number[]; purple: number[]; ink: number[];
};

// Smooth escape time, with a palette that resolves to the site's background.
function raster({ w, h, x, y, unit, re, im, julia, limit, paper, blue, purple, ink }: Frame, first = 0, stride = 1, cached?: Overlap) {
  const pixels = new Uint8ClampedArray(w * Math.ceil((h - first) / stride) * 4);
  const stops = [paper, blue, purple, ink, purple, blue];
  const colors = new Uint8ClampedArray(1025 * 4);
  for (let i = 0; i <= 1024; i++) {
    const t = i / 1024 * (stops.length - 1);
    const a = Math.min(Math.floor(t), stops.length - 2);
    for (let k = 0; k < 3; k++) colors[i*4+k] = stops[a][k] + (t-a)*(stops[a+1][k]-stops[a][k]);
    colors[i*4+3] = 255;
  }
  const palette = new Uint32Array(colors.buffer);
  const output = new Uint32Array(pixels.buffer);
  for (let row = first; row < h; row += stride) {
    const skip = cached && row >= cached.top && row < cached.bottom;
    const py = y + (h/2 - row - 0.5)*unit;
    for (let col = 0; col < w; col++) {
      if (skip && col === cached.left) {
        col = cached.right - 1;
        continue;
      }
      const px = x + (col + 0.5 - w/2)*unit;
      const cr = julia ? re : px, ci = julia ? im : py;
      let r = julia ? px : 0, i = julia ? py : 0;
      let n = 0;
      // Skip the main cardioid and period-two bulb.
      const q = (cr-0.25)**2 + ci*ci;
      if (!julia && (q*(q+cr-0.25) <= ci*ci/4 || (cr+1)**2+ci*ci <= 1/16)) n = limit;
      while (n < limit && r*r+i*i < 256) {
        const next = r*r-i*i+cr;
        i = 2*r*i+ci;
        r = next;
        n++;
      }
      let color = 0;
      if (n < limit) {
        const escape = n + 1 - Math.log2(Math.log(r*r+i*i)/2);
        const t = Math.max(0, Math.log2(1 + Math.max(0, escape-1.3)*0.26));
        color = Math.floor(1024 * (t < 3 ? t/5 : 0.6 + 0.4*Math.sin((t-3)*1.3)));
      }
      output[(row-first)/stride*w+col] = palette[color];
    }
  }
  return pixels;
}

self.onmessage = ({ data }: MessageEvent<{ frame: Frame; first: number; stride: number; cached?: Overlap }>) => {
  const pixels = raster(data.frame, data.first, data.stride, data.cached);
  self.postMessage(pixels, { transfer: [pixels.buffer] });
};
