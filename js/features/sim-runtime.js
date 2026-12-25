const TWO_PI = Math.PI * 2;

function resizeCanvas(canvas) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth || 640;
  const height = canvas.clientHeight || 280;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}

function drawBackdrop(ctx, width, height) {
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, width, height);
}

export function drawSimulation2d(id, canvas, time, params = {}) {
  const { ctx, width, height } = resizeCanvas(canvas);
  drawBackdrop(ctx, width, height);
  ctx.strokeStyle = '#f2f2f2';
  ctx.fillStyle = '#cfcfcf';
  ctx.lineWidth = 2;
  const t = time / 1000;
  const amount = Number(params.amount);
  const level = Number.isFinite(amount) ? amount : 50;

  if (id === 'projectile') {
    const lift = 0.7 + (level / 100) * 1.2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 4) {
      const u = x / width;
      const y = height - 30 - (u * (1 - u) * height * lift);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    const u = (t * 0.25) % 1;
    ctx.beginPath();
    ctx.arc(u * width, height - 30 - (u * (1 - u) * height * lift), 8, 0, TWO_PI);
    ctx.fill();
    return;
  }

  if (id === 'pendulum') {
    const angle = Math.sin(t * 2) * 0.7;
    const ox = width / 2;
    const oy = 36;
    const length = Math.min(height - 70, 70 + level * 1.2);
    const x = ox + Math.sin(angle) * length;
    const y = oy + Math.cos(angle) * length;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, TWO_PI);
    ctx.fill();
    return;
  }

  if (id === 'waves') {
    for (const [amp, phase, color] of [[28, 0, '#f2f2f2'], [18, 1.2, '#cfcfcf']]) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 3) {
        const y = height / 2 + Math.sin(x * 0.03 + t * 2 + phase) * amp;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return;
  }

  if (id === 'bohr') {
    const cx = width / 2;
    const cy = height / 2;
    ctx.fillStyle = '#cfcfcf';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, TWO_PI); ctx.fill();
    [40, 70, 100].forEach((radius, index) => {
      ctx.strokeStyle = '#f2f2f2';
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, TWO_PI); ctx.stroke();
      const a = t * (1.4 - index * 0.3);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 5, 0, TWO_PI); ctx.fill();
    });
    return;
  }

  if (id === 'dna-helix') {
    ctx.strokeStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.strokeStyle = '#cfcfcf';
    for (let y = 20; y < height - 20; y += 10) {
      const x1 = width / 2 + Math.sin(y * 0.05 + t) * 50;
      const x2 = width / 2 + Math.sin(y * 0.05 + t + Math.PI) * 50;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(x1 - 3, y - 3, 6, 6);
      ctx.fillStyle = '#cfcfcf'; ctx.fillRect(x2 - 3, y - 3, 6, 6);
    }
    return;
  }

  if (id === 'chloroplast') {
    ctx.strokeStyle = '#f2f2f2';
    ctx.beginPath(); ctx.ellipse(width / 2, height / 2, 140, 80, 0, 0, TWO_PI); ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? '#d0d0d0' : '#cfcfcf';
      ctx.fillRect(width / 2 - 70 + i * 28, height / 2 - 24 + Math.sin(t + i) * 4, 20, 48);
    }
    return;
  }

  if (id === 'circuit') {
    ctx.strokeRect(width / 2 - 120, height / 2 - 50, 240, 100);
    ctx.fillStyle = `rgba(217, 174, 85, ${0.45 + Math.sin(t * 4) * 0.25})`;
    ctx.beginPath(); ctx.arc(width / 2 + 120, height / 2, 16, 0, TWO_PI); ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(width / 2 - 130, height / 2 - 16, 16, 32);
    return;
  }

  if (id === 'magnet') {
    ctx.fillStyle = '#f5f5f5'; ctx.fillRect(width / 2 - 70, height / 2 - 20, 70, 40);
    ctx.fillStyle = '#8a8a8a'; ctx.fillRect(width / 2, height / 2 - 20, 70, 40);
    ctx.strokeStyle = '#cfcfcf';
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(width / 2, height / 2, 90 + i * 18, 40 + i * 12, 0, Math.PI, TWO_PI);
      ctx.stroke();
    }
    return;
  }

  if (id === 'cell') {
    ctx.strokeStyle = '#f2f2f2';
    ctx.beginPath(); ctx.ellipse(width / 2, height / 2, 130, 90, 0, 0, TWO_PI); ctx.stroke();
    ctx.fillStyle = '#cfcfcf';
    ctx.beginPath(); ctx.arc(width / 2 - 10, height / 2, 24, 0, TWO_PI); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(width / 2 + 50, height / 2 + 20, 10, 0, TWO_PI); ctx.fill();
    ctx.beginPath(); ctx.arc(width / 2 - 55, height / 2 + 28, 8, 0, TWO_PI); ctx.fill();
    return;
  }

  if (id === 'orbits') {
    const cx = width / 2;
    const cy = height / 2;
    ctx.fillStyle = '#cfcfcf';
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, TWO_PI); ctx.fill();
    ctx.strokeStyle = '#f2f2f2';
    ctx.beginPath(); ctx.ellipse(cx, cy, 110, 60, 0.3, 0, TWO_PI); ctx.stroke();
    const a = t;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 110, cy + Math.sin(a) * 60, 8, 0, TWO_PI); ctx.fill();
    return;
  }

  if (id === 'titration') {
    const mix = (Math.sin(t * 0.6) + 1) / 2;
    const shade = Math.round(70 + mix * 140);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(width / 2 - 40, height / 2 - 20, 80, 90);
    ctx.strokeStyle = '#cfcfcf';
    ctx.strokeRect(width / 2 - 40, height / 2 - 20, 80, 90);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(width / 2 - 4, 30, 8, 50 + mix * 20);
    return;
  }

  ctx.strokeStyle = '#f2f2f2';
  ctx.beginPath();
  const a = 0.12 + Math.sin(t * 0.4) * 0.04;
  for (let x = 0; x <= width; x += 3) {
    const nx = (x - width / 2) / 40;
    const y = height - 40 - (a * nx * nx * 40 + 40);
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export async function mountSimulation3d(id, canvas, controls = { speed: 1, paused: false }) {
  const THREE = await import('../../assets/vendor/three.module.min.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111111');
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0.4, 4.2);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const light = new THREE.DirectionalLight(0xffffff, 0.8);
  light.position.set(2, 3, 4);
  scene.add(light);
  const group = new THREE.Group();
  scene.add(group);

  const teal = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xcfcfcf });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff });

  const movers = [];
  if (id === 'dna-helix') {
    for (let i = 0; i < 18; i += 1) {
      const y = (i - 9) * 0.16;
      const a = i * 0.45;
      const left = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), teal);
      const right = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), gold);
      left.position.set(Math.cos(a) * 0.55, y, Math.sin(a) * 0.55);
      right.position.set(Math.cos(a + Math.PI) * 0.55, y, Math.sin(a + Math.PI) * 0.55);
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8), white);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -a;
      group.add(left, right, rung);
    }
  } else if (id === 'bohr') {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), gold));
    [0.6, 1, 1.4].forEach((radius, index) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.015, 8, 48), teal);
      ring.rotation.x = Math.PI / 2.4;
      const electron = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), white);
      group.add(ring, electron);
      movers.push({ type: 'orbit', mesh: electron, radius, speed: 1.3 - index * 0.25 });
    });
  } else if (id === 'quadratic-fn') {
    const points = [];
    for (let x = -2; x <= 2; x += 0.1) points.push(new THREE.Vector3(x, 0.25 * x * x - 0.4, 0));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xf2f2f2 })));
  } else if (id === 'pendulum') {
    const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), gold);
    pivot.position.y = 1.2;
    const arm = new THREE.Group();
    arm.position.y = 1.2;
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), white);
    string.position.y = -0.8;
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), teal);
    bob.position.y = -1.6;
    arm.add(string, bob);
    group.add(pivot, arm);
    movers.push({ type: 'pendulum', mesh: arm });
  } else if (id === 'projectile') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), gold);
    group.add(ball);
    const path = [];
    for (let i = 0; i <= 24; i += 1) {
      const u = i / 24;
      path.push(new THREE.Vector3((u - 0.5) * 3.2, Math.sin(u * Math.PI) * 1.3 - 0.6, 0));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), new THREE.LineBasicMaterial({ color: 0xf2f2f2 })));
    movers.push({ type: 'projectile', mesh: ball });
  } else if (id === 'waves') {
    for (let i = 0; i < 18; i += 1) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), i % 2 ? teal : gold);
      bead.position.x = (i - 8.5) * 0.18;
      group.add(bead);
      movers.push({ type: 'wave', mesh: bead, index: i });
    }
  } else if (id === 'chloroplast') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), teal);
    body.scale.set(1.3, 0.75, 0.9);
    group.add(body);
    for (let i = 0; i < 5; i += 1) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 12), gold);
      stack.position.set((i - 2) * 0.32, 0, 0);
      group.add(stack);
    }
  } else if (id === 'circuit') {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 8, 48), white);
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.18), teal);
    battery.position.set(-1.05, 0, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), gold.clone());
    lamp.position.set(1.05, 0, 0);
    group.add(loop, battery, lamp);
    movers.push({ type: 'lamp', mesh: lamp });
  } else if (id === 'magnet') {
    const north = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0xc44536 }));
    const south = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0x3b6ea5 }));
    north.position.x = -0.35;
    south.position.x = 0.35;
    group.add(north, south);
    [1.1, 1.45, 1.8].forEach(radius => {
      const field = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.015, 8, 48), gold);
      field.rotation.x = Math.PI / 2;
      group.add(field);
    });
  } else if (id === 'cell') {
    const membrane = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), teal);
    membrane.material = teal.clone();
    membrane.material.transparent = true;
    membrane.material.opacity = 0.35;
    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), gold);
    group.add(membrane, nucleus);
  } else if (id === 'orbits') {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), gold));
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), teal);
    group.add(planet);
    movers.push({ type: 'orbit', mesh: planet, radius: 1.4, speed: 0.8 });
  } else if (id === 'titration') {
    const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.1, 20), white);
    flask.material = white.clone();
    flask.material.transparent = true;
    flask.material.opacity = 0.35;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.55, 20), teal.clone());
    liquid.position.y = -0.2;
    group.add(flask, liquid);
    movers.push({ type: 'titration', mesh: liquid });
  } else {
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), teal));
  }

  let frame = 0;
  let running = true;
  let last = performance.now();
  let elapsed = 0;
  function resize() {
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 280;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  function tick(now) {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    const speed = Number(controls.speed) || 1;
    const dt = (now - last) / 1000;
    last = now;
    if (!controls.paused) elapsed += dt * speed;
    const t = elapsed;
    if (!controls.paused && (id === 'dna-helix' || id === 'chloroplast' || id === 'cell' || id === 'magnet')) group.rotation.y += 0.008 * speed;
    movers.forEach(item => {
      if (item.type === 'pendulum') item.mesh.rotation.z = Math.sin(t * 2) * 0.7;
      if (item.type === 'orbit') {
        item.mesh.position.set(Math.cos(t * item.speed) * item.radius, Math.sin(t * item.speed) * item.radius * 0.35, Math.sin(t * item.speed) * item.radius);
      }
      if (item.type === 'projectile') {
        const u = (t * 0.25) % 1;
        item.mesh.position.set((u - 0.5) * 3.2, Math.sin(u * Math.PI) * 1.3 - 0.6, 0);
      }
      if (item.type === 'wave') item.mesh.position.y = Math.sin(t * 3 + item.index * 0.45) * 0.35;
      if (item.type === 'lamp') item.mesh.material.emissive = new THREE.Color(0xcfcfcf);
      if (item.type === 'lamp') item.mesh.material.emissiveIntensity = 0.4 + Math.sin(t * 4) * 0.3;
      if (item.type === 'titration') item.mesh.material.color.setHSL(0, 0, 0.35 + ((Math.sin(t * 0.6) + 1) / 2) * 0.4);
    });
    renderer.render(scene, camera);
  }
  resize();
  tick(performance.now());
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return () => {
    running = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    renderer.dispose();
  };
}
