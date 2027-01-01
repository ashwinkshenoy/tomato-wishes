const card = document.querySelector('.card');
const tomato = document.querySelector('.tomato');
const greeting = document.querySelector('.greeting');
const heading = document.querySelector('#greeting-title');
const theme = document.querySelector('meta[name="theme-color"]');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const artworkSize = 1254;
const cropSize = 56;
const impactDelay = 225;

function seedClip(major, minor, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const points = Array.from({ length: 16 }, (_, index) => {
    const phase = index * Math.PI / 8;
    const x = Math.cos(phase) * major;
    const y = Math.sin(phase) * minor;
    return `${50 + (x * cos - y * sin) * 100 / cropSize}% ${50 + (x * sin + y * cos) * 100 / cropSize}%`;
  });
  return `polygon(${points.join(', ')})`;
}

function createSeed([x, y, major, minor, angle]) {
  const seed = document.createElement('i');
  seed.className = 'seed';
  seed.style.left = `${x * 100 / artworkSize}%`;
  seed.style.top = `${y * 100 / artworkSize}%`;
  seed.style.width = `${cropSize * 100 / artworkSize}%`;
  seed.style.backgroundSize = `${artworkSize * 100 / cropSize}%`;
  seed.style.backgroundPosition = [x, y]
    .map(center => `${(center - cropSize / 2) * 100 / (artworkSize - cropSize)}%`)
    .join(' ');
  seed.style.clipPath = seedClip(major, minor, angle * Math.PI / 180);
  return seed;
}

function cubic(from, first, second, to, t) {
  const remaining = 1 - t;
  return from.map((value, axis) =>
    remaining ** 3 * value
    + 3 * remaining ** 2 * t * first[axis]
    + 3 * remaining * t ** 2 * second[axis]
    + t ** 3 * to[axis]
  );
}

function seedFrames(x, y) {
  const angle = Math.atan2(y - 590, x - 627) + (Math.random() - .5) * 2.8;
  const horizontal = Math.cos(angle);
  const vertical = Math.sin(angle);
  const distance = 275 + Math.random() * 205;
  const bend = (Math.random() < .5 ? -1 : 1) * (38 + Math.random() * 94);
  const start = [627 + horizontal * 77, 607 + vertical * 62];
  const end = [x, y];
  const crest = [627 + horizontal * distance, 607 + vertical * distance * .92];
  const launchControl = [start[0] + horizontal * 160, start[1] + vertical * 145];
  const turnIn = [crest[0] + vertical * bend, crest[1] - horizontal * bend];
  const turnOut = [crest[0] - vertical * bend, crest[1] + horizontal * bend];
  const landingControl = [x - vertical * bend * .9, y + horizontal * bend * .9];
  const spin = (Math.random() - .5) * 530;
  const turnaround = .36;
  const steps = 25;

  return Array.from({ length: steps }, (_, index) => {
    const progress = index / (steps - 1);
    const outbound = progress < turnaround;
    const phase = outbound ? progress / turnaround : (progress - turnaround) / (1 - turnaround);
    const ease = phase * phase * (3 - 2 * phase);
    const [px, py] = outbound
      ? cubic(start, launchControl, turnIn, crest, 1 - (1 - phase) ** 2)
      : cubic(crest, turnOut, landingControl, end, ease);
    const travel = Math.sin(Math.PI * progress) ** 2;
    const rotation = spin * travel;
    const scale = .52 + .48 * Math.min(progress * 6, 1) + travel * .16;
    const dx = (px - x) * 100 / cropSize;
    const dy = (py - y) * 100 / cropSize;

    return {
      transform: `translate3d(${dx}%, ${dy}%, 0) rotate(${rotation}deg) scale(${scale})`,
      opacity: Math.min(1, progress * 12),
    };
  });
}

function clearFlight() {
  const layer = card.querySelector('.seed-flight');
  if (!layer) return;
  const animations = layer.getAnimations({ subtree: true });
  layer.remove();
  animations.forEach(animation => animation.cancel());
}

function settle() {
  document.body.classList.add('is-settled');
}

function showSeeds() {
  const layer = document.createElement('div');
  layer.className = 'seed-flight';
  layer.setAttribute('aria-hidden', 'true');

  const seeds = seedLayout.map(seed => createSeed(seed));
  layer.append(...seeds);
  card.append(layer);

  if (motion.matches) {
    settle();
    return;
  }

  const animations = seeds.map((seed, index) => {
    const [x, y] = seedLayout[index];
    const rowDelay = y > 585 ? 145 : 0;
    const duration = 1450 + rowDelay + (x / artworkSize) * 235 + Math.random() * 160;

    return seed.animate(seedFrames(x, y), {
      delay: impactDelay + Math.random() * 90,
      duration,
      // After landing, each seed's layout position matches its last frame.
      fill: 'backwards',
    });
  });

  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (layer.isConnected) settle();
  });
}

function reveal() {
  tomato.inert = true;
  greeting.inert = false;
  document.body.classList.add('is-open');
  theme.content = '#231112';
  heading.focus({ preventScroll: true });

  showSeeds();
}

function replay() {
  clearFlight();
  document.body.classList.remove('is-open', 'is-settled');
  greeting.inert = true;
  tomato.inert = false;
  theme.content = '#f8f4e9';
  tomato.focus({ preventScroll: true });
}

motion.addEventListener('change', () => {
  if (!motion.matches) return;
  const layer = card.querySelector('.seed-flight');
  layer?.getAnimations({ subtree: true }).forEach(animation => animation.finish());
});

tomato.addEventListener('click', reveal);
document.querySelector('.replay').addEventListener('click', replay);
