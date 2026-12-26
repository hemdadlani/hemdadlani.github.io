import { syncRange } from './range';
import type { Frame, Overlap } from './fractal.worker';

const minZoom = 0.5, maxZoom = 4096;

// Keep only the most recent pending view during a drag or zoom.
function renderer(canvas: HTMLCanvasElement, signal: AbortSignal, animateZoom = false) {
  // Interleave scan lines so the expensive boundary pixels are shared evenly.
  const count = animateZoom ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)) : 1;
  const workers = Array.from({ length: count }, () =>
    new Worker(new URL('./fractal.worker.ts', import.meta.url), { type: 'module' }));
  signal.addEventListener('abort', () => workers.forEach(worker => worker.terminate()));
  const context = canvas.getContext('2d')!;
  // Cache the sharp render separately so interpolation never resamples a
  // previously scaled frame. Zoom out from the incoming, wider view.
  const buffer = document.createElement('canvas');
  const source = buffer.getContext('2d')!;
  let backing: Frame | undefined, displayed: Frame | undefined, target: Frame | undefined;
  const detail = document.createElement('canvas');
  const detailContext = detail.getContext('2d')!;
  let closer: Frame | undefined;
  let animation = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  signal.addEventListener('abort', () => cancelAnimationFrame(animation));

  function paint(view: Frame) {
    if (!backing) return;
    const { w, h, unit } = view;
    const scale = backing.unit / unit;
    const bw = buffer.width * scale, bh = buffer.height * scale;
    // Stop at the last available pixel if a fast drag outruns the margin.
    const left = Math.max(w-bw, Math.min(0, (w-bw)/2 + (backing.x-view.x)/unit));
    const top = Math.max(h-bh, Math.min(0, (h-bh)/2 + (view.y-backing.y)/unit));
    context.drawImage(buffer, left, top, bw, bh);
    if (closer) {
      const ratio = closer.unit / unit;
      context.drawImage(detail, (w-detail.width*ratio)/2 + (closer.x-view.x)/unit,
        (h-detail.height*ratio)/2 + (view.y-closer.y)/unit, detail.width*ratio, detail.height*ratio);
      if (unit <= closer.unit) {
        if (buffer.width !== detail.width || buffer.height !== detail.height) {
          buffer.width = detail.width;
          buffer.height = detail.height;
        }
        source.drawImage(detail, 0, 0);
        backing = closer;
        closer = undefined;
      }
    }
    displayed = view;
  }

  // Move the camera independently of the calculation. For zooming out,
  // wait for a wider image so the edges never shrink into empty space.
  function moveTo(frame: Frame) {
    cancelAnimationFrame(animation);
    const from = displayed;
    if (!from || !backing || from.w !== frame.w || from.h !== frame.h ||
        from.julia !== frame.julia || backing.unit < frame.unit) return;
    if (from.unit === frame.unit || reduced.matches) {
      paint(frame);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = 1 - (1 - Math.min(1, Math.max(0, now-start)/115)) ** 3;
      if (t >= 1) {
        paint(frame);
        return;
      }
      paint({ ...frame, x: from.x + (frame.x-from.x)*t,
        y: from.y + (frame.y-from.y)*t, unit: from.unit + (frame.unit-from.unit)*t });
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
  }

  function present(frame: Frame, image: ImageData) {
    const { w, h } = frame;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      displayed = undefined;
    }
    if (!animateZoom) {
      context.putImageData(image, 0, 0);
      return;
    }
    if (displayed && displayed.julia === frame.julia && displayed.unit > frame.unit &&
        target && target.unit <= frame.unit) {
      // Fill in the central detail without interrupting a zoom already in progress.
      if (detail.width !== image.width || detail.height !== image.height) {
        detail.width = image.width;
        detail.height = image.height;
      }
      detailContext.putImageData(image, 0, 0);
      closer = frame;
      return;
    }
    closer = undefined;
    if (buffer.width !== image.width || buffer.height !== image.height) {
      buffer.width = image.width;
      buffer.height = image.height;
    }
    source.putImageData(image, 0, 0);
    backing = frame;
    if (!displayed || displayed.julia !== frame.julia) paint(frame);
    else moveTo(target ?? frame);
  }
  type Job = { view: Frame; padded: Frame };
  let active: Job | undefined, queued: Job | undefined;
  let last: Frame | undefined, previous: ImageData | undefined;
  let image: ImageData;
  let remaining = 0;
  let cached: Overlap | undefined;
  let prefetch = 0;

  function submit(job: Job) {
    if (active) {
      queued = job;
      return;
    }
    const frame = job.padded;
    const { w, h, unit } = frame;
    cached = undefined;
    if (animateZoom && last && previous && last.unit === unit && last.limit === frame.limit &&
        last.julia === frame.julia && (!frame.julia || (last.re === frame.re && last.im === frame.im))) {
      // Align the new raster to the old pixel grid. The camera keeps its exact
      // coordinates, so rounding here never accumulates over successive drags.
      const dx = Math.round((frame.x-last.x)/unit);
      const dy = Math.round((last.y-frame.y)/unit);
      frame.x = last.x + dx*unit;
      frame.y = last.y - dy*unit;
      const sx = dx + (last.w-w)/2, sy = dy + (last.h-h)/2;
      const left = Math.max(0,-sx), right = Math.min(w,last.w-sx);
      const top = Math.max(0,-sy), bottom = Math.min(h,last.h-sy);
      if (Number.isInteger(sx) && Number.isInteger(sy) && right > left && bottom > top) {
        if (right-left === w && bottom-top === h && backing && !closer &&
            backing.unit === unit && backing.x === last.x && backing.y === last.y) return;
        cached = { left, right, top, bottom };
        image = new ImageData(w,h);
        for (let row = top; row < bottom; row++) {
          const offset = ((row+sy)*last.w+left+sx)*4;
          image.data.set(previous.data.subarray(offset, offset+(right-left)*4), (row*w+left)*4);
        }
      }
    }
    if (!cached) image = new ImageData(w,h);
    active = job;
    remaining = Math.min(workers.length, h);
    for (let first = 0; first < remaining; first++) {
      workers[first].postMessage({ frame, first, stride: remaining, cached });
    }
  }
  workers.forEach((worker, first) => {
    worker.onmessage = ({ data }: MessageEvent<Uint8ClampedArray<ArrayBuffer>>) => {
      const { view, padded } = active!;
      const rowBytes = padded.w * 4;
      for (let i = 0, row = first; i < data.length; i += rowBytes, row += workers.length) {
        const offset = row * rowBytes;
        if (cached && row >= cached.top && row < cached.bottom) {
          const start = cached.right * 4;
          if (cached.left) image.data.set(data.subarray(i,i+cached.left*4), offset);
          if (start < rowBytes) image.data.set(data.subarray(i+start,i+rowBytes), offset+start);
        } else image.data.set(data.subarray(i, i+rowBytes), offset);
      }
      if (--remaining) return;
      previous = image;
      last = padded;
      if (!queued || (queued.view.julia === view.julia && queued.view.w === view.w &&
          queued.view.h === view.h && queued.view.unit <= view.unit)) {
        present({ ...view, x: padded.x, y: padded.y }, image);
      }
      active = undefined;
      if (queued) {
        const next = queued;
        queued = undefined;
        submit(next);
      }
    };
  });
  signal.addEventListener('abort', () => clearTimeout(prefetch));
  return (frame: Frame) => {
    const pan = animateZoom && target && target.unit === frame.unit &&
      target.julia === frame.julia && (target.x !== frame.x || target.y !== frame.y);
    target = frame;
    if (animateZoom) moveTo(frame);
    clearTimeout(prefetch);
    const margin = Math.min(128, Math.ceil(Math.min(frame.w, frame.h)*0.2));
    const padded = { ...frame, w: frame.w+2*margin, h: frame.h+2*margin };
    if (pan) {
      if (!active && backing && backing.unit === frame.unit && !closer &&
          Math.abs(frame.x-backing.x)/frame.unit < (buffer.width-frame.w)/4 &&
          Math.abs(frame.y-backing.y)/frame.unit < (buffer.height-frame.h)/4) return;
      submit({ view: frame, padded });
    } else {
      submit({ view: frame, padded: { ...frame } });
      // Render the margin only after zooming has stopped.
      if (animateZoom) prefetch = window.setTimeout(() => submit({ view: frame, padded }), 120);
    }
  };
}

export function openFractals(dialog: HTMLDialogElement) {
  const controller = new AbortController();
  const { signal } = controller;
  const [canvas, preview] = dialog.querySelectorAll('canvas');
  const inset = dialog.querySelector<HTMLElement>('.inset')!;
  const marker = dialog.querySelector<HTMLElement>('.parameter-point')!;
  const toggle = dialog.querySelector<HTMLButtonElement>('[data-switch]')!;
  const zoomIn = dialog.querySelector<HTMLButtonElement>('[data-in]')!;
  const zoomOut = dialog.querySelector<HTMLButtonElement>('[data-out]')!;
  const magnification = dialog.querySelector('output')!;
  const sliders = [...dialog.querySelectorAll('input')];
  const values = dialog.querySelectorAll('strong');
  const main = renderer(canvas, signal, true), mini = renderer(preview, signal);
  const rgb = (color: string) => color.match(/\d+/g)!.map(Number);
  const palette = {
    paper: rgb(getComputedStyle(dialog).backgroundColor),
    ink: rgb(getComputedStyle(dialog).color),
    blue: rgb(getComputedStyle(canvas).color),
    purple: rgb(getComputedStyle(preview).color),
  };
  const initial = (julia: boolean) => ({ x: julia ? 0 : -0.65, y: 0, zoom: 1 });
  const mandelbrot = initial(false), juliaView = initial(true);
  let julia = false, view = mandelbrot;
  let re = -0.8, im = 0.156, limit = 160, timer = 0;
  function unit() {
    return Math.max(3.6 / canvas.clientWidth, 2.65 / canvas.clientHeight) / view.zoom;
  }
  function markPoint() {
    const x = canvas.clientWidth / 2 + (re - view.x) / unit();
    const y = canvas.clientHeight / 2 - (im - view.y) / unit();
    marker.hidden = julia || x < 0 || y < 0 || x > canvas.clientWidth || y > canvas.clientHeight;
    if (!marker.hidden) marker.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function draw(fast = false) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    markPoint();
    clearTimeout(timer);
    // Bound the worst case when almost every pixel needs the full iteration count.
    const budget = Math.min(fast && julia ? 540000 : 1350000, 220000000 / limit);
    const scale = Math.min(devicePixelRatio, Math.sqrt(budget / (width * height)));
    const w = Math.round(width*scale), h = Math.round(height*scale);
    zoomIn.disabled = view.zoom === maxZoom;
    zoomOut.disabled = view.zoom === minZoom;
    magnification.value = Number(view.zoom.toFixed(2)) + '×' + (zoomIn.disabled ? ' max' : '');
    main({ ...palette, w, h, x: view.x, y: view.y, unit: unit()*width/w, julia, re, im, limit });
    if (fast && julia) timer = window.setTimeout(() => draw(), 140);
  }
  function sync() {
    markPoint();
    [re, im, limit].forEach((v, i) => {
      sliders[i].value = String(v);
      values[i].textContent = i === 2 ? String(v) : v.toFixed(3);
      syncRange(sliders[i]);
    });
    if (!julia) mini({ ...palette, w: 300, h: 200, x: 0, y: 0, unit: 0.013, julia: true, re, im, limit });
  }
  function showSet(next: boolean) {
    julia = next;
    view = julia ? juliaView : mandelbrot;
    dialog.querySelector('h2')!.firstChild!.textContent = julia ? 'Julia set' : 'Mandelbrot set';
    toggle.textContent = julia ? 'Mandelbrot' : 'Julia set';
    inset.hidden = julia;
    dialog.querySelector('p')!.textContent = (julia ? 'Adjust c below' : 'Click a point for Julia') + ' · Drag to pan · Scroll to zoom';
    sync();
    if (dialog.open) draw();
  }
  const on = (selector: string, action: () => void) =>
    dialog.querySelector(selector)!.addEventListener('click', action, { signal });
  on('[data-switch]', () => showSet(!julia));
  on('[data-reset]', () => {
    Object.assign(view, initial(julia));
    re = -0.8; im = 0.156; limit = 160;
    sync();
    draw();
  });
  sliders.forEach((slider, i) => slider.addEventListener('input', () => {
    if (i === 0) re = slider.valueAsNumber;
    if (i === 1) im = slider.valueAsNumber;
    if (i === 2) limit = slider.valueAsNumber;
    sync();
    if (julia || i === 2) draw(true);
  }, { signal }));

  function zoom(factor: number, dx = 0, dy = 0) {
    const before = unit();
    const next = Math.min(maxZoom, Math.max(minZoom, view.zoom * factor));
    if (next === view.zoom) return;
    view.zoom = next;
    view.x += dx * (before - unit());
    view.y -= dy * (before - unit());
    draw();
  }
  on('[data-in]', () => zoom(1.6));
  on('[data-out]', () => zoom(1/1.6));
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode ? 16 : 1);
    zoom(Math.exp(-Math.sign(delta)*Math.min(0.6, Math.abs(delta)*0.003)),
      e.offsetX-canvas.clientWidth/2, e.offsetY-canvas.clientHeight/2);
  }, { signal, passive: false });

  function select(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    re = view.x + (e.clientX-rect.left-rect.width/2)*unit();
    im = view.y - (e.clientY-rect.top-rect.height/2)*unit();
    sync();
  }
  let hover = 0;
  let drag: { x: number; y: number; moved: boolean } | undefined;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, moved: false };
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    if (!drag) {
      if (!julia && e.pointerType === 'mouse') {
        cancelAnimationFrame(hover);
        hover = requestAnimationFrame(() => { if (!drag && !julia) select(e); });
      }
      return;
    }
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy) < 4) return;
    view.x -= dx*unit();
    view.y += dy*unit();
    drag = { x: e.clientX, y: e.clientY, moved: true };
    draw();
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved && !julia) {
      select(e);
      Object.assign(juliaView, initial(true));
      showSet(true);
    }
    drag = undefined;
  }, { signal });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; }, { signal });
  dialog.addEventListener('keydown', e => {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = unit()*60;
    switch (e.key) {
      case 'ArrowLeft': view.x -= step; break;
      case 'ArrowRight': view.x += step; break;
      case 'ArrowUp': view.y += step; break;
      case 'ArrowDown': view.y -= step; break;
      case '+': case '=': case '-':
        e.preventDefault();
        zoom(e.key === '-' ? 1/1.6 : 1.6);
        return;
      default: return;
    }
    e.preventDefault();
    if (e.target instanceof HTMLButtonElement) dialog.focus({ preventScroll: true });
    draw();
  }, { signal });
  const observer = new ResizeObserver(() => draw());
  function dispose() {
    clearTimeout(timer);
    observer.disconnect();
    cancelAnimationFrame(hover);
    controller.abort();
    dialog.close();
  }
  document.addEventListener('astro:before-swap', dispose, { signal });
  dialog.addEventListener('close', dispose, { signal });
  showSet(false);
  dialog.showModal();
  observer.observe(canvas);
}
