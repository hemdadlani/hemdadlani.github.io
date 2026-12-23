const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const figure = canvas.closest('figure')!;
const pause = document.querySelector<HTMLButtonElement>('#btn-pause')!;
const expand = document.querySelector<HTMLButtonElement>('#btn-expand')!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let running = !motion.matches;
let yaw = .56, pitch = -.22;
let x = 1, y = 1, z = 1;
type Point = [number, number, number];
const points: Point[] = [];

// Midpoint integration of the Lorenz equations.
function step() {
  const dt = .006;
  const a = x + dt * 5 * (y-x);
  const b = y + dt/2 * (x*(28-z)-y);
  const c = z + dt/2 * (x*y-8*z/3);
  x += dt * 10 * (b-a);
  y += dt * (a*(28-c)-b);
  z += dt * (a*b-8*c/3);
  points.push([x,y,z-25]);
}
function reset(){
  yaw=.56; pitch=-.22;
  x=y=z=1;
  points.length=0;
  for(let i=0;i<16800;i++) step();
  points.splice(0,800);
  draw();
}
function draw(){
  const {width:w,height:h}=canvas;
  ctx.resetTransform();
  ctx.clearRect(0,0,w,h);
  ctx.translate(w/2,h/2);
  ctx.rotate(-.16);
  const scale=Math.min(w/62,h/48);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const blue=getComputedStyle(figure.querySelector('span')!).color;
  ctx.strokeStyle=blue;
  ctx.fillStyle=blue;
  ctx.lineWidth=Math.max(.65,scale*.082);
  let u=0,v=0;
  for(let i=0;i<points.length;i++){
    const [a,b,c]=points[i];
    if(i%400===0){
      ctx.beginPath();
      if(i)ctx.moveTo(u,v);
      ctx.globalAlpha=.24+.66*i/points.length;
    }
    u=scale*(a*cy+b*sy);
    v=scale*((b*cy-a*sy)*sp-c*cp);
    ctx.lineTo(u,v);
    if(i%400===399 || i===points.length-1)ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.beginPath();
  ctx.arc(u,v,scale*.45,0,Math.PI*2);
  ctx.fill();
}
new ResizeObserver(()=>{
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(canvas.clientWidth*ratio);
  canvas.height=Math.round(canvas.clientHeight*ratio);
  draw();
}).observe(canvas);
new MutationObserver(draw).observe(document.documentElement,{attributes:true});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
let frame=0,last=0;
function tick(time:number){
  if(time-last>=32){
    last=time;
    points.splice(0,6);
    for(let i=0;i<6;i++)step();
    draw();
  }
  frame=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(frame);
  pause.title=running?'Pause':'Play';
  pause.setAttribute('aria-label',pause.title);
  pause.querySelector('use')!.setAttribute('href',running?'#pause':'#play');
  if(running) frame=requestAnimationFrame(tick);
}
pause.onclick=()=>{running=!running;sync()};
motion.onchange=()=>{running=!motion.matches;sync()};
document.querySelector('#btn-reset')!.addEventListener('click',reset);
expand.hidden=!document.fullscreenEnabled;
expand.onclick=()=>document.fullscreenElement?document.exitFullscreen():figure.requestFullscreen();
document.onfullscreenchange=()=>{
  expand.title=document.fullscreenElement?'Exit full screen':'Expand';
  expand.setAttribute('aria-label',expand.title);
};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw+=e.movementX*.01;
  pitch+=e.movementY*.01;
  draw();
};
canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  yaw+=e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0;
  pitch+=e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0;
  draw();
};
reset();
sync();
