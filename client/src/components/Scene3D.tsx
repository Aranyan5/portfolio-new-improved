import { useEffect, useRef, useState } from 'react';
import type { Theme } from '../lib/types';

/**
 * Immersive graphite 3D hero scene. three.js is dynamically imported inside
 * the effect (its own lazy chunk, never in the main bundle). Config comes
 * from theme.scene3d with theme.threeD aliases:
 *   { enabled, quality|performance: auto|low|high, speed, rotation, easing,
 *     objects: [{type: sphere|torus|icosahedron|box|ring|panel|glass,
 *                enabled, color, size, position, rotationSpeed,
 *                metalness, roughness, opacity}] | {sphere: true, ...},
 *     particles: boolean|{enabled,count,color,size,opacity},
 *     grid: boolean|{enabled,color,opacity},
 *     lights: {ambient, directional, point, intensity, shadow, reflection},
 *     camera: {position, fov, movement}, mouseParallax, scrollCamera,
 *     hover, clickImpulse }
 * Reduced-motion / disabled / WebGL failure => static CSS fallback.
 * The canvas never captures pointer events; parallax/raycast/click listen
 * on the hero section so text and buttons stay fully usable.
 */

type Rec = Record<string, any>;
const asRec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
const num = (v: unknown, fb: number): number => {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : fb;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const str = (v: unknown, fb = ''): string => (typeof v === 'string' && v.trim() ? v : fb);
const vec3 = (v: unknown, fb: [number, number, number]): [number, number, number] => {
  if (Array.isArray(v)) return [num(v[0], fb[0]), num(v[1], fb[1]), num(v[2], fb[2])];
  const r = asRec(v);
  if (Object.keys(r).length) return [num(r.x, fb[0]), num(r.y, fb[1]), num(r.z, fb[2])];
  return fb;
};

interface ObjCfg {
  type: string; color: string; size: number; pos: [number, number, number];
  rotSpeed: number; metalness: number; roughness: number; opacity: number; url?: string; material?: string;
}

export function sceneEnabled(theme: Theme): boolean {
  const t = theme as unknown as Rec;
  const scene = asRec(t.scene3d);
  if (scene.enabled === false) return false;
  if (asRec(t.settings).reducedMotion === true) return false;
  return true;
}

function objectConfigs(theme: Theme, mobile: boolean, low: boolean): ObjCfg[] {
  const t = theme as unknown as Rec;
  const scene = asRec(t.scene3d);
  const palette = [str(t.accent, '#B6C2CE'), str(t.accent2, '#728CA5'), str(t.accent3, '#B18C68'), '#8E9BA8', '#5B6B7C'];
  const defaults: ObjCfg[] = [
    { type: 'sphere', color: palette[0], size: 1.05, pos: [2.35, 0.55, -0.4], rotSpeed: 0.25, metalness: 0.92, roughness: 0.24, opacity: 1 },
    { type: 'torus', color: palette[2], size: 0.72, pos: [3.35, -0.85, 0.35], rotSpeed: 0.4, metalness: 0.9, roughness: 0.3, opacity: 1 },
    { type: 'icosahedron', color: palette[1], size: 0.62, pos: [1.15, -1.25, 0.55], rotSpeed: 0.5, metalness: 0.85, roughness: 0.34, opacity: 1 },
    { type: 'ring', color: palette[0], size: 1.5, pos: [2.4, 0.45, -1.15], rotSpeed: 0.16, metalness: 0.88, roughness: 0.28, opacity: 0.9 },
    { type: 'panel', color: palette[1], size: 1.15, pos: [3.7, 1.25, -0.9], rotSpeed: 0.12, metalness: 0.15, roughness: 0.08, opacity: 0.2 },
    { type: 'box', color: palette[3], size: 0.42, pos: [0.55, 1.35, -0.7], rotSpeed: 0.55, metalness: 0.9, roughness: 0.26, opacity: 1 },
    { type: 'sphere', color: palette[2], size: 0.3, pos: [4.15, 0.1, 0.7], rotSpeed: 0.6, metalness: 0.92, roughness: 0.22, opacity: 1 },
    { type: 'panel', color: palette[0], size: 0.85, pos: [-3.6, 1.5, -1.6], rotSpeed: 0.1, metalness: 0.15, roughness: 0.08, opacity: 0.14 },
  ];
  let list: ObjCfg[] = defaults;
  const raw = scene.objects;
  if (Array.isArray(raw) && raw.length) {
    list = raw.filter((o) => asRec(o).enabled !== false || typeof o === 'string').map((o, i) => {
      const r = typeof o === 'string' ? { type: o } : asRec(o);
      const d = defaults[i % defaults.length];
      return {
        type: str(r.type, str(r.kind, str(r.shape, d.type))).toLowerCase(),
        color: str(r.color, d.color),
        size: clamp(num(r.size, num(r.scale, d.size)), 0.05, 4),
        pos: (r.position || r.pos) ? vec3(r.position ?? r.pos, d.pos) : [num(r.positionX, num(r.x, d.pos[0])), num(r.positionY, num(r.y, d.pos[1])), num(r.positionZ, num(r.z, d.pos[2]))],
        url: str(r.url, ''), material: str(r.material, ''),
        rotSpeed: num(r.rotationSpeed, num(r.speed, d.rotSpeed)),
        metalness: clamp(num(r.metalness, d.metalness), 0, 1),
        roughness: clamp(num(r.roughness, d.roughness), 0, 1),
        opacity: clamp(num(r.opacity, d.opacity), 0.03, 1),
      };
    });
  } else if (raw && typeof raw === 'object') {
    const toggles = asRec(raw);
    list = defaults.filter((d) => {
      const key = d.type === 'panel' ? (toggles.panel ?? toggles.glass ?? toggles.panels) : toggles[d.type] ?? toggles[`${d.type}s`];
      return key !== false;
    });
  }
  if (mobile) list = list.slice(0, 5);
  if (low) list = list.slice(0, 4);
  return list;
}

export default function Scene3D({ theme, className = '' }: { theme: Theme; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const t = theme as unknown as Rec;
  const reduce = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const enabled = sceneEnabled(theme) && theme.animationsEnabled !== false && !reduce;
  // Rebuild only when the scene-relevant config actually changes.
  const cfgKey = JSON.stringify({
    s: t.scene3d ?? null, p: asRec(t.threeD).performance ?? null,
    a: [t.accent, t.accent2, t.accent3, t.bg, t.border], on: enabled,
  });

  useEffect(() => {
    if (!enabled || failed) return;
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      let THREE: typeof import('three');
      try {
        THREE = await import('three');
      } catch { if (!disposed) setFailed(true); return; }
      if (disposed || !hostRef.current) return;
      try {
        cleanup = build(THREE, host, theme);
      } catch { if (!disposed) setFailed(true); }
    })();

    return () => { disposed = true; cleanup?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfgKey, failed]);

  if (!enabled || failed) {
    return <div aria-hidden className={`scene3d scene3d-fallback ${className}`} />;
  }
  return <div ref={hostRef} aria-hidden className={`scene3d ${className}`} data-scene3d="webgl" />;
}

function build(THREE: typeof import('three'), host: HTMLDivElement, theme: Theme): () => void {
  const t = theme as unknown as Rec;
  const cfg = asRec(t.scene3d);
  const threeD = asRec(t.threeD);
  const lights = asRec(cfg.lights);
  const cameraCfg = asRec(cfg.camera);
  const mobile = window.innerWidth < 768;
  const qualityRaw = str(cfg.quality, str(threeD.performance, str(cfg.performance, 'auto'))).toLowerCase();
  const saveData = Boolean((navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData);
  const low = qualityRaw === 'low' || (qualityRaw === 'auto' && (saveData || (navigator.hardwareConcurrency || 8) <= 4));
  const high = qualityRaw === 'high';
  const speed = clamp(num(cfg.speed, num(threeD.speed, 1)), 0, 3);
  const rotation = clamp(num(cfg.rotation, num(threeD.rotationIntensity, 1)), 0, 3);
  const easingName = str(cfg.easing, 'ease-out').toLowerCase();
  const lerpK = easingName.includes('linear') ? 0.16 : easingName.includes('spring') ? 0.09 : 0.055;
  const shadowOn = !low && lights.shadow !== false && cfg.shadow !== false;
  const reflection = clamp(num(lights.reflection, num(cfg.reflection, 0.85)), 0, 1.5);

  const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : low ? 1 : high ? 1.75 : 1.5));
  renderer.shadowMap.enabled = shadowOn;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camPos = vec3(cameraCfg.position ?? cfg.cameraPosition, [0, 0.15, 7.2]);
  const camera = new THREE.PerspectiveCamera(clamp(num(cameraCfg.fov, 42), 20, 80), 1, 0.1, 60);
  camera.position.set(...camPos);

  // Procedural studio environment (canvas gradients) for metallic reflections.
  const envCanvases = ['#d7dee6', '#5b6b7c', '#2a333f', '#b18c68', '#131820', '#728ca5'].map((c, i) => {
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = 64;
    const g = cvs.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, i % 2 ? '#0b0e12' : c);
    grad.addColorStop(0.55, c);
    grad.addColorStop(1, '#0b0e12');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return cvs;
  });
  const envTex = new THREE.CubeTexture(envCanvases);
  envTex.needsUpdate = true;
  scene.environment = envTex;

  const intensity = clamp(num(lights.intensity, 1), 0, 3);
  const ambientCfg = asRec(lights.ambient);
  scene.add(new THREE.AmbientLight(
    str(ambientCfg.color, '#aeb9c6'),
    num(ambientCfg.intensity, num(lights.ambientIntensity, 0.55)) * intensity,
  ));
  const dirCfg = asRec(lights.directional);
  const dir = new THREE.DirectionalLight(
    str(dirCfg.color, '#eef2f6'),
    num(dirCfg.intensity, num(lights.directionalIntensity, 2.1)) * intensity,
  );
  dir.position.set(...vec3(dirCfg.position, [4, 6, 5]));
  dir.castShadow = shadowOn;
  if (shadowOn) { dir.shadow.mapSize.set(1024, 1024); dir.shadow.bias = -0.0004; }
  scene.add(dir);
  const pointCfg = asRec(lights.point);
  const point = new THREE.PointLight(
    str(pointCfg.color, str(t.accent3, '#b18c68')),
    num(pointCfg.intensity, num(lights.pointIntensity, 14)) * intensity, 22, 1.8,
  );
  point.position.set(...vec3(pointCfg.position, [-4.5, 1.5, 3.5]));
  scene.add(point);
  const rim = new THREE.PointLight(str(t.accent2, '#728ca5'), 9 * intensity, 20, 1.8);
  rim.position.set(5.5, -2, 2.5);
  scene.add(rim);

  // Spatial grid floor + soft shadow catcher.
  const gridCfg = cfg.grid === false ? { enabled: false } : asRec(cfg.grid);
  let grid: InstanceType<typeof THREE.GridHelper> | null = null;
  if (gridCfg.enabled !== false) {
    grid = new THREE.GridHelper(26, low ? 26 : 52,
      new THREE.Color(str(gridCfg.color, str(t.border, '#2a333f'))),
      new THREE.Color(str(t.border, '#2a333f')));
    const gm = grid.material as InstanceType<typeof THREE.LineBasicMaterial>;
    gm.transparent = true; gm.opacity = clamp(num(gridCfg.opacity, 0.16), 0, 0.6);
    grid.position.y = -2.35;
    scene.add(grid);
  }
  if (shadowOn) {
    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: clamp(num(lights.shadowIntensity, 0.28), 0, 0.7) }),
    );
    catcher.rotation.x = -Math.PI / 2; catcher.position.y = -2.34;
    catcher.receiveShadow = true;
    scene.add(catcher);
  }

  // Objects.
  type Item = {
    mesh: InstanceType<typeof THREE.Mesh>; baseY: number; baseScale: number;
    rotSpeed: number; phase: number; impulse: number; impulseV: number; hoverK: number;
    mat: InstanceType<typeof THREE.MeshPhysicalMaterial>;
  };
  const items: Item[] = [];
  const geoFor = (type: string, s: number) => {
    switch (type) {
      case 'torus': return new THREE.TorusGeometry(s * 0.78, s * 0.3, low ? 14 : 24, low ? 36 : 64);
      case 'ring': return new THREE.TorusGeometry(s, s * 0.035, 12, low ? 48 : 96);
      case 'icosahedron': case 'icosa': return new THREE.IcosahedronGeometry(s, 0);
      case 'box': case 'cube': return new THREE.BoxGeometry(s, s, s);
      case 'panel': case 'glass': case 'plane': return new THREE.BoxGeometry(s * 1.25, s * 1.6, 0.045);
      case 'sphere': default: return new THREE.SphereGeometry(s, low ? 24 : 48, low ? 18 : 32);
    }
  };
  objectConfigs(theme, mobile, low).forEach((o, i) => {
    const glass = o.type === 'panel' || o.type === 'glass' || o.type === 'plane' || o.material === 'glass' || o.material === 'frosted-glass' || o.material === 'transparent';
    const matPreset: Record<string,[number,number,number]> = { chrome:[1,0.08,1],'brushed-metal':[0.95,0.38,1],'matte-metal':[0.75,0.62,1],glass:[0.1,0.06,0.28],'frosted-glass':[0.1,0.42,0.55],ceramic:[0.05,0.32,1],plastic:[0.05,0.5,1],stone:[0.02,0.85,1],wood:[0.02,0.72,1],transparent:[0.1,0.1,0.22] };
    const mp = matPreset[o.material || '']; if (mp) { o.metalness = mp[0]; o.roughness = mp[1]; o.opacity = Math.min(o.opacity, mp[2]); }
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(o.color),
      metalness: glass ? o.metalness : o.metalness * reflection,
      roughness: o.roughness,
      transparent: o.opacity < 1,
      opacity: o.opacity,
      envMapIntensity: reflection,
      clearcoat: glass ? 0.7 : 0.25,
      clearcoatRoughness: 0.25,
      flatShading: o.type === 'icosahedron' || o.type === 'icosa',
      emissive: new THREE.Color(o.color),
      emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(geoFor(o.type, o.size), mat);
    mesh.position.set(...o.pos);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.35);
    mesh.castShadow = shadowOn && !glass;
    scene.add(mesh);
    if (o.type === 'glb' && o.url) {
      import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
        new GLTFLoader().load(o.url!, (gltf) => {
          const model = gltf.scene; model.scale.setScalar(o.size);
          model.position.copy(mesh.position); model.rotation.copy(mesh.rotation);
          model.traverse((n) => { const m = n as InstanceType<typeof THREE.Mesh>; if (m.isMesh) m.castShadow = shadowOn; });
          scene.remove(mesh); scene.add(model);
          const item = items.find((it) => it.mesh === mesh); if (item) (item as unknown as Rec).mesh = model;
        }, undefined, () => { /* fallback: keep placeholder sphere */ });
      }).catch(() => { /* fallback placeholder */ });
    }
    items.push({
      mesh, baseY: o.pos[1], baseScale: 1, rotSpeed: o.rotSpeed,
      phase: i * 1.37, impulse: 0, impulseV: 0, hoverK: 0, mat,
    });
  });

  // Particles.
  const pCfg = cfg.particles === false ? { enabled: false } : asRec(cfg.particles);
  let particles: InstanceType<typeof THREE.Points> | null = null;
  if (pCfg.enabled !== false && !(cfg.particles === undefined && t.particlesEnabled === false)) {
    const count = Math.round(clamp(
      num(pCfg.count, mobile ? 260 : low ? 320 : high ? 1400 : 850), 0, 3000));
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.32) * 15;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = -3.5 + Math.random() * 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    particles = new THREE.Points(geo, new THREE.PointsMaterial({
      color: new THREE.Color(str(pCfg.color, str(t.accent, '#b6c2ce'))),
      size: clamp(num(pCfg.size, 0.035), 0.005, 0.2),
      transparent: true, opacity: clamp(num(pCfg.opacity, 0.5), 0, 1),
      depthWrite: false,
    }));
    scene.add(particles);
  }

  // Interaction: listen on the hero section, never block content.
  const section = host.closest('section') || host.parentElement || host;
  const pointer = { x: 0, y: 0, active: false };
  const parallaxOn = cfg.mouseParallax !== false && threeD.mouseParallax !== false;
  const parallaxAmt = clamp(num(cfg.mouseSensitivity, num(threeD.mouseSensitivity, 0.55)), 0, 2);
  const hoverOn = cfg.hover !== false;
  const clickOn = cfg.clickImpulse !== false;
  const onPointerMove = (e: PointerEvent) => {
    const r = section.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
    pointer.active = true;
  };
  const onPointerLeave = () => { pointer.active = false; };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered: Item | null = null;
  const pick = (): Item | null => {
    if (!pointer.active) return null;
    ndc.set(pointer.x, pointer.y);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(items.map((i) => i.mesh), false)[0];
    return hit ? items.find((i) => i.mesh === hit.object) || null : null;
  };
  const onClick = (e: MouseEvent) => {
    if (!clickOn) return;
    if ((e.target as HTMLElement).closest('a, button, input, select, textarea, [role="button"]')) return;
    const target = pick();
    if (target) target.impulseV += 2.6;
    else items.forEach((i, idx) => { i.impulseV += 0.7 + (idx % 3) * 0.25; });
  };
  section.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
  section.addEventListener('pointerleave', onPointerLeave);
  section.addEventListener('click', onClick as EventListener);

  const resize = () => {
    const w = Math.max(1, host.clientWidth); const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep objects beside the text on wide screens, behind it on narrow.
    camera.position.x = camPos[0] + (w < 768 ? 1.15 : 0);
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let raf = 0; let running = false; let visible = true;
  const clock = new THREE.Clock();
  const camTarget = new THREE.Vector3(...camPos);
  const scrollOn = cfg.scrollCamera !== false;
  const movement = clamp(num(cameraCfg.movement, num(cfg.cameraMovement, 0.7)), 0, 3);
  let frame = 0;

  const tick = () => {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;
    frame++;
    if (hoverOn && frame % 2 === 0) hovered = pick();

    // Scroll depth: hero leaving the viewport drifts the camera down/around.
    let scrollK = 0;
    if (scrollOn) {
      const r = section.getBoundingClientRect();
      scrollK = clamp(-r.top / Math.max(1, r.height), 0, 1);
    }
    const px = parallaxOn && pointer.active ? pointer.x * parallaxAmt : 0;
    const py = parallaxOn && pointer.active ? pointer.y * parallaxAmt * 0.6 : 0;
    camTarget.set(
      camPos[0] + (host.clientWidth < 768 ? 1.15 : 0) + px * movement,
      camPos[1] + py * movement - scrollK * 1.15 * movement,
      camPos[2] - scrollK * 0.9 * movement,
    );
    camera.position.lerp(camTarget, lerpK);
    camera.lookAt(1.15 + px * 0.35, -scrollK * 0.5, 0);

    for (const item of items) {
      item.mesh.rotation.y += dt * item.rotSpeed * speed * rotation;
      item.mesh.rotation.x += dt * item.rotSpeed * 0.45 * speed * rotation;
      // Click impulse spring.
      item.impulseV += (-item.impulse * 42 - item.impulseV * 5.2) * dt;
      item.impulse += item.impulseV * dt;
      const floatY = Math.sin(elapsed * (0.55 + item.rotSpeed * 0.4) * speed + item.phase) * 0.14;
      item.mesh.position.y = item.baseY + floatY + item.impulse * 0.22 - scrollK * 0.35;
      const targetK = hovered === item ? 1 : 0;
      item.hoverK += (targetK - item.hoverK) * Math.min(1, dt * 9);
      const s = item.baseScale * (1 + item.hoverK * 0.13 + Math.abs(item.impulse) * 0.05);
      item.mesh.scale.setScalar(s);
      item.mat.emissiveIntensity = item.hoverK * 0.16;
    }
    if (particles) {
      particles.rotation.y = elapsed * 0.016 * speed;
      particles.position.y = Math.sin(elapsed * 0.22) * 0.16 - scrollK * 0.7;
    }
    if (grid) grid.position.z = (elapsed * 0.14 * speed) % 0.5;
    renderer.render(scene, camera);
  };
  const start = () => {
    if (running || !visible || document.hidden) return;
    running = true; clock.start(); raf = requestAnimationFrame(tick);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start(); else stop();
  }, { rootMargin: '120px' });
  io.observe(host);
  const onVisibility = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return () => {
    stop(); io.disconnect(); ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    section.removeEventListener('pointermove', onPointerMove as EventListener);
    section.removeEventListener('pointerleave', onPointerLeave);
    section.removeEventListener('click', onClick as EventListener);
    scene.traverse((obj) => {
      const o = obj as InstanceType<typeof THREE.Mesh>;
      o.geometry?.dispose?.();
      const m = o.material as InstanceType<typeof THREE.Material> | InstanceType<typeof THREE.Material>[] | undefined;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else m?.dispose?.();
    });
    envTex.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
