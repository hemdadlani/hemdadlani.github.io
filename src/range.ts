export function syncRange(input: HTMLInputElement) {
  const min = Number(input.min);
  const fraction = (input.valueAsNumber - min) / (Number(input.max) - min);
  // The thumb travels one diameter less than the full track width.
  input.style.setProperty('--fill', `calc(${fraction * 100}% + ${6 - fraction * 12}px)`);
}
