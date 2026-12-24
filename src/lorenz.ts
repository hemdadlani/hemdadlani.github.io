import { syncRange } from './range';
type Point = [number, number, number];

export function openLorenz(dialog: HTMLDialogElement) {
  const canvas = dialog.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const play = dialog.querySelector<HTMLButtonElement>('[data-play]')!;
  const sliders = [...dialog.querySelectorAll('input')];
  const values = dialog.querySelectorAll('strong');
  const coords = dialog.querySelectorAll('b');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  let running = !motion.matches;
  let yaw = 0.56, pitch = -0.22, zoom = 1;
  let sigma = 10, rho = 28, beta = 8 / 3;
  let x = 1, y = 1, z = 1;
  const points: Point[] = [];
  const length = 16000;

  // Midpoint integration of the Lorenz equations.
  function step() {
    const dt = 0.005;
    const a = x + dt / 2 * sigma * (y - x);
    const b = y + dt / 2 * (x * (rho - z) - y);
    const c = z + dt / 2 * (x * y - beta * z);
    x += dt * sigma * (b - a);
    y += dt * (a * (rho - c) - b);
    z += dt * (a * b - beta * c);
    points.push([x, y, z - rho + 3]);
  }

  let lastReadout = -Infinity;
  function updateReadout() {
    lastReadout = performance.now();
    coords.forEach((node, i) => node.textContent = [x, y, z][i].toFixed(2));
  }

  function draw() {
    const { width, height } = canvas;
    const scale = Math.min(width / 62, height / 49) * zoom * 28 / rho;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-0.16);
    const blue = getComputedStyle(canvas).color;
    const purple = getComputedStyle(coords[0]).color;
    ctx.fillStyle = purple;
    ctx.lineWidth = Math.max(0.8, Math.min(scale * 0.08, 2));
    let u = 0, v = 0;
    for (let i = 0; i < points.length; i++) {
      const [a, b, c] = points[i];
      if (i % 400 === 0) {
        ctx.beginPath();
        if (i) ctx.moveTo(u, v);
        ctx.globalAlpha = 0.18 + 0.82 * i / length;
        // Keep older loops blue, then blend toward the moving point.
        const weight = Math.max(0, (i + 400) / length * 2 - 1);
        ctx.strokeStyle = weight ? `color-mix(in srgb, ${blue}, ${purple} ${weight * 100}%)` : blue;
      }
      u = scale * (a * cy + b * sy);
      v = scale * ((b * cy - a * sy) * sp - c * cp);
      ctx.lineTo(u, v);
      if (i % 400 === 399) ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(u, v, Math.max(3, width / 240), 0, Math.PI * 2);
    ctx.fill();
    if (performance.now() - lastReadout >= 500) updateReadout();
  }

  function regenerate() {
    sliders.forEach(syncRange);
    [sigma, rho, beta] = sliders.map(input => input.valueAsNumber);
    // Use the classic exact value at the default slider position.
    if (beta === 2.67) beta = 8 / 3;
    values.forEach((node, i) => node.textContent = sliders[i].value);
    if (beta === 8 / 3) values[2].textContent = '8/3';
    x = y = z = 1;
    points.length = 0;
    for (let i = 0; i < length + 800; i++) step();
    points.splice(0, 800);
    draw();
  }

  function reset() {
    yaw = 0.56;
    pitch = -0.22;
    zoom = 1;
    sliders.forEach(input => input.value = input.defaultValue);
    regenerate();
    updateReadout();
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }

  let frame = 0, last = 0;
  function tick(time: number) {
    if (time - last >= 32) {
      last = time;
      points.splice(0, 8);
      for (let i = 0; i < 8; i++) step();
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    play.textContent = running ? 'Pause' : 'Play';
    updateReadout();
    if (running) frame = requestAnimationFrame(tick);
  }
  function magnify(factor: number) {
    zoom = Math.max(0.4, Math.min(4, zoom * factor));
    draw();
  }

  play.addEventListener('click', () => { running = !running; sync(); }, { signal });
  dialog.querySelector('[data-reset]')!.addEventListener('click', reset, { signal });
  dialog.querySelector('[data-in]')!.addEventListener('click', () => magnify(1.2), { signal });
  dialog.querySelector('[data-out]')!.addEventListener('click', () => magnify(1 / 1.2), { signal });
  sliders.forEach(input => {
    input.addEventListener('input', regenerate, { signal });
    input.addEventListener('change', updateReadout, { signal });
  });
  motion.addEventListener('change', () => { running = !motion.matches; sync(); }, { signal });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw, { signal });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.001));
  }, { passive: false, signal });
  let px = 0, py = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    px = e.clientX;
    py = e.clientY;
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw += (e.clientX - px) * 0.01;
    pitch += (e.clientY - py) * 0.01;
    px = e.clientX;
    py = e.clientY;
    draw();
  }, { signal });
  dialog.addEventListener('keydown', e => {
    if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowLeft': yaw -= 0.1; break;
      case 'ArrowRight': yaw += 0.1; break;
      case 'ArrowUp': pitch -= 0.1; break;
      case 'ArrowDown': pitch += 0.1; break;
      case '+': case '=': magnify(1.2); break;
      case '-': magnify(1 / 1.2); break;
      default: return;
    }
    e.preventDefault();
    // Keep keyboard rotation from highlighting the last clicked control.
    if (e.target instanceof HTMLButtonElement) dialog.focus({ preventScroll: true });
    draw();
  }, { signal });

  const observer = new ResizeObserver(resize);
  function dispose() {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    dialog.close();
  }
  dialog.addEventListener('close', dispose, { signal });
  document.addEventListener('astro:before-swap', dispose, { signal });
  dialog.showModal();
  observer.observe(canvas);
  reset();
  sync();
}
