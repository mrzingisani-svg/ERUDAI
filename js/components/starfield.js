const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const liteOn = () => document.documentElement.dataset.lite === 'on';

function themeDark() {
  return document.documentElement.dataset.theme === 'dark';
}

export function mountStarfield() {
  const existing = document.getElementById('starfield');
  if (existing?.dataset.ready === 'true') return;
  const canvas = existing || document.createElement('canvas');
  canvas.id = 'starfield';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.ready = 'true';
  if (!existing) document.body.prepend(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  let stars = [];
  let frame = 0;
  let width = 0;
  let height = 0;
  let running = false;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    seed();
    draw(0);
  }

  function seed() {
    const count = Math.round(Math.min(780, Math.max(280, (width * height) / 2200)));
    stars = Array.from({ length: count }, (_, index) => {
      const alongBand = index % 4 !== 0;
      const t = Math.random();
      const bandX = t * (width + 80) - 40;
      const bandY = height * 0.08 + t * height * 0.78 + (Math.random() - 0.5) * height * 0.22;
      const bright = Math.random() > 0.92;
      return {
        x: alongBand ? bandX : Math.random() * width,
        y: alongBand ? bandY : Math.random() * height,
        r: bright ? Math.random() * 1.8 + 1.3 : alongBand ? Math.random() * 1.7 + 0.45 : Math.random() * 1.3 + 0.35,
        speed: 0.05 + Math.random() * 0.16,
        twinkle: Math.random() * Math.PI * 2,
        band: alongBand,
        bright
      };
    });
  }

  function draw(time) {
    const dark = themeDark();
    context.clearRect(0, 0, width, height);
    const sky = context.createLinearGradient(0, 0, width, height);
    if (dark) {
      sky.addColorStop(0, '#02030a');
      sky.addColorStop(0.45, '#070914');
      sky.addColorStop(1, '#000000');
    } else {
      sky.addColorStop(0, '#c5d0ea');
      sky.addColorStop(0.5, '#b7c4e4');
      sky.addColorStop(1, '#d5def0');
    }
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const drawGalaxy = (alpha, thickness) => {
      context.save();
      context.translate(width * 0.5, height * 0.48);
      context.rotate(-0.52);
      const milky = context.createLinearGradient(0, -thickness, 0, thickness);
      if (dark) {
        milky.addColorStop(0, 'rgb(180 200 255 / 0)');
        milky.addColorStop(0.35, `rgb(190 205 255 / ${alpha * 0.55}%)`);
        milky.addColorStop(0.5, `rgb(255 255 255 / ${alpha}%)`);
        milky.addColorStop(0.65, `rgb(190 205 255 / ${alpha * 0.55}%)`);
        milky.addColorStop(1, 'rgb(180 200 255 / 0)');
      } else {
        milky.addColorStop(0, 'rgb(28 36 88 / 0)');
        milky.addColorStop(0.35, `rgb(36 46 110 / ${alpha * 0.55}%)`);
        milky.addColorStop(0.5, `rgb(22 30 84 / ${alpha}%)`);
        milky.addColorStop(0.65, `rgb(36 46 110 / ${alpha * 0.55}%)`);
        milky.addColorStop(1, 'rgb(28 36 88 / 0)');
      }
      context.fillStyle = milky;
      context.fillRect(-width, -thickness, width * 2, thickness * 2);
      context.restore();
    };
    drawGalaxy(dark ? 48 : 28, height * 0.34);
    drawGalaxy(dark ? 82 : 58, height * 0.16);

    for (const star of stars) {
      const glow = reduceMotion() || liteOn() ? 0.9 : 0.55 + Math.sin(time / 700 + star.twinkle) * 0.4;
      context.beginPath();
      if (star.bright) {
        context.fillStyle = dark
          ? `rgb(255 255 255 / ${Math.max(0.55, glow)})`
          : `rgb(18 22 40 / ${Math.max(0.45, glow * 0.8)})`;
        context.arc(star.x, star.y, star.r + 0.6, 0, Math.PI * 2);
      } else {
        context.fillStyle = dark
          ? `rgb(255 255 255 / ${Math.max(0.4, glow)})`
          : `rgb(18 22 40 / ${Math.max(0.32, glow * 0.75)})`;
        context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      }
      context.fill();
    }
  }

  function tick(time) {
    if (!running) return;
    if (!reduceMotion() && !liteOn()) {
      for (const star of stars) {
        star.x += star.speed;
        star.y += star.speed * 0.18;
        if (star.x > width + 4) star.x = -4;
        if (star.y > height + 4) star.y = -4;
      }
    }
    draw(time);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
    draw(0);
  }

  resize();
  if (reduceMotion() || liteOn()) draw(0);
  else start();

  window.addEventListener('resize', resize);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    if (reduceMotion() || liteOn()) stop();
    else start();
  });
  const observer = new MutationObserver(() => {
    if (reduceMotion() || liteOn()) stop();
    else start();
    draw(0);
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-lite'] });
}
