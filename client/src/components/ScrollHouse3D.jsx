import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function ScrollHouse3D({ progress = 0 }) {
  const hostRef = useRef(null);
  const progressRef = useRef(progress);
  const explodeRef = useRef(false);
  const nightRef = useRef(false);
  const carOutRef = useRef(false);

  const [exploded, setExploded] = useState(false);
  const [night, setNight] = useState(false);
  const [carOut, setCarOut] = useState(false);
  const [webglError, setWebglError] = useState(false);

  progressRef.current = progress;
  explodeRef.current = exploded;
  nightRef.current = night;
  carOutRef.current = carOut;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 540, el.clientHeight || 480);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      36,
      (el.clientWidth || 540) / (el.clientHeight || 480),
      0.1,
      200
    );
    camera.position.set(20, 14.5, 22);

    // Mouse drag-to-orbit (zoom disabled so page scrolling never gets trapped)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    controls.target.set(0, 3.4, -0.5);

    // Lighting (smoothly transitions between warm Day and cozy architectural Night)
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x3a362e, 1.0);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.45);
    sun.position.set(18, 28, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 80;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xc8371e, 0.25);
    rim.position.set(-18, 10, -14);
    scene.add(rim);

    // Warm porch & interior point light for Night mode
    const porchLight = new THREE.PointLight(0xffb454, 0, 26);
    porchLight.position.set(1.5, 4.2, 5.2);
    scene.add(porchLight);

    // Materials (Pakland.ai schema: #f4f1ea paper, #1b1a17 ink, #c8371e brick, #2f7a45 emerald)
    const mat = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, ...extra });
    const mPaper = mat(0xf4f1ea, { roughness: 0.72 });
    const mPlaster = mat(0xffffff, { roughness: 0.62 });
    const mInk = mat(0x1b1a17, { roughness: 0.45, metalness: 0.25 });
    const mBrick = mat(0xc8371e, { roughness: 0.58 });
    const mWood = mat(0x9a6238, { roughness: 0.75 });
    const mStone = mat(0x8e877c, { roughness: 0.85 });
    const mLawn = mat(0x2f7a45, { roughness: 0.9 });
    const mGlass = mat(0x8fc3e6, { roughness: 0.12, metalness: 0.22, transparent: true, opacity: 0.76 });
    const mWindowGlow = new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffa63b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const mHeadlight = new THREE.MeshStandardMaterial({
      color: 0xfff6d6,
      emissive: 0xffe49e,
      emissiveIntensity: 0.2,
    });
    const mRoomFloor = mat(0xe8e2d5, { roughness: 0.9 });

    const root = new THREE.Group();
    scene.add(root);

    const addBox = (parent, w, h, d2, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d2), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // Clean floating architectural pedestal (NO grid!)
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(12.6, 13.0, 0.55, 64),
      mat(0x26241f, { roughness: 0.85 })
    );
    ped.position.y = -0.62;
    ped.receiveShadow = true;
    root.add(ped);

    // 1. SITE & PLINTH GROUP
    const siteGroup = new THREE.Group();
    root.add(siteGroup);

    addBox(siteGroup, 13.5, 0.5, 19.5, 0, -0.1, 0, mat(0xd8d2c4));
    addBox(siteGroup, 7.2, 0.54, 4.4, -2.9, -0.08, 7.2, mLawn);
    addBox(siteGroup, 5.2, 0.54, 4.8, 3.6, -0.08, 7.1, mStone);
    addBox(siteGroup, 11.4, 0.7, 13.4, 0, 0.35, -1.6, mStone);

    // Boundary wall + sliding steel gate
    addBox(siteGroup, 0.35, 2.0, 19.2, -6.6, 1.0, 0, mPaper);
    addBox(siteGroup, 0.35, 2.0, 19.2, 6.6, 1.0, 0, mPaper);
    addBox(siteGroup, 13.5, 2.0, 0.35, 0, 1.0, -9.6, mPaper);
    addBox(siteGroup, 7.4, 1.6, 0.35, -2.9, 0.8, 9.6, mPaper);
    for (let i = 0; i < 9; i++) {
      addBox(siteGroup, 0.1, 1.75, 0.1, 1.3 + i * 0.56, 0.9, 9.6, mInk);
    }
    addBox(siteGroup, 5.1, 0.16, 0.16, 3.6, 1.75, 9.6, mInk);

    // Stylized trees
    const addTree = (tx, tz, s = 1) => {
      addBox(siteGroup, 0.28 * s, 1.8 * s, 0.28 * s, tx, 0.9 * s, tz, mWood);
      const foliage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.15 * s, 1),
        mat(0x2f7a45, { flatShading: true })
      );
      foliage.position.set(tx, 2.35 * s, tz);
      foliage.castShadow = true;
      siteGroup.add(foliage);
    };
    addTree(-5.0, 7.6, 0.95);
    addTree(-2.2, 8.2, 0.72);
    addTree(5.4, -7.8, 0.85);

    // Brick-red car in the porch
    const carGroup = new THREE.Group();
    carGroup.position.set(3.5, 0.25, 4.0);
    siteGroup.add(carGroup);
    addBox(carGroup, 2.1, 0.65, 4.1, 0, 0.55, 0, mBrick);
    addBox(carGroup, 1.75, 0.58, 2.1, 0, 1.12, -0.25, mGlass);
    // Headlights
    addBox(carGroup, 0.4, 0.2, 0.1, -0.65, 0.58, 2.06, mHeadlight);
    addBox(carGroup, 0.4, 0.2, 0.1, 0.65, 0.58, 2.06, mHeadlight);
    [[-0.95, 1.2], [0.95, 1.2], [-0.95, -1.2], [0.95, -1.2]].forEach(([wx, wz]) => {
      addBox(carGroup, 0.32, 0.52, 0.52, wx, 0.26, wz, mInk);
    });

    // 2. GROUND FLOOR GROUP
    const groundGroup = new THREE.Group();
    root.add(groundGroup);

    addBox(groundGroup, 11.0, 0.2, 13.0, 0, 0.78, -1.6, mRoomFloor);
    addBox(groundGroup, 6.2, 3.2, 4.8, -2.4, 2.45, 2.2, mPlaster);
    addBox(groundGroup, 11.0, 3.2, 8.2, 0, 2.45, -4.1, mPaper);
    addBox(groundGroup, 0.65, 3.3, 0.65, 5.1, 2.45, 4.2, mBrick);
    addBox(groundGroup, 3.4, 1.8, 0.18, -2.5, 2.55, 4.62, mWindowGlow);
    addBox(groundGroup, 3.6, 0.14, 0.55, -2.5, 3.55, 4.78, mInk);
    addBox(groundGroup, 1.4, 2.4, 0.16, 1.2, 2.0, 0.05, mWood);

    // Interior floor-plan walls revealed when exploded
    const interiorG = new THREE.Group();
    groundGroup.add(interiorG);
    addBox(interiorG, 10.6, 1.25, 0.18, 0, 4.08, -3.5, mBrick);
    addBox(interiorG, 0.18, 1.25, 5.0, -0.3, 4.08, -5.8, mInk);
    addBox(interiorG, 0.18, 1.25, 4.2, -2.4, 4.08, -1.4, mInk);
    for (let s = 0; s < 5; s++) {
      addBox(interiorG, 1.6, 0.22, 0.45, 3.8, 3.6 + s * 0.22, -1.2 - s * 0.45, mWood);
    }

    // 3. UPPER FLOOR GROUP
    const upperGroup = new THREE.Group();
    root.add(upperGroup);

    addBox(upperGroup, 11.6, 0.38, 13.6, 0, 4.24, -1.4, mInk);
    addBox(upperGroup, 11.2, 3.2, 12.2, 0, 6.02, -1.6, mPlaster);
    addBox(upperGroup, 5.2, 3.35, 0.35, 3.0, 6.05, 4.6, mBrick);
    addBox(upperGroup, 4.4, 2.5, 0.4, 3.0, 6.05, 4.62, mWindowGlow);
    for (let l = 0; l < 6; l++) {
      addBox(upperGroup, 0.14, 2.8, 0.25, -4.4 + l * 0.45, 6.0, 4.65, mWood);
    }
    addBox(upperGroup, 4.8, 0.95, 0.1, -2.2, 4.9, 5.3, mGlass);
    addBox(upperGroup, 4.8, 0.08, 0.14, -2.2, 5.4, 5.3, mInk);

    // 4. ROOF & MUMTY GROUP
    const roofGroup = new THREE.Group();
    root.add(roofGroup);

    addBox(roofGroup, 11.6, 0.35, 12.8, 0, 7.8, -1.5, mPaper);
    addBox(roofGroup, 11.6, 0.75, 0.28, 0, 8.32, 4.76, mPaper);
    addBox(roofGroup, 11.6, 0.75, 0.28, 0, 8.32, -7.76, mPaper);
    addBox(roofGroup, 0.28, 0.75, 12.8, -5.66, 8.32, -1.5, mPaper);
    addBox(roofGroup, 0.28, 0.75, 12.8, 5.66, 8.32, -1.5, mPaper);
    addBox(roofGroup, 3.2, 2.4, 4.0, 3.6, 9.15, -3.5, mPlaster);
    addBox(roofGroup, 3.5, 0.22, 4.3, 3.6, 10.42, -3.5, mBrick);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 16), mInk);
    tank.position.set(3.6, 11.08, -4.1);
    tank.castShadow = true;
    roofGroup.add(tank);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 2.0), mat(0x1f3a5f, { metalness: 0.6, roughness: 0.2 }));
    solar.position.set(-2.2, 8.45, -3.2);
    solar.rotation.x = 0.28;
    roofGroup.add(solar);

    // Pause auto-rotate briefly while user drags with mouse
    let interacting = false;
    controls.addEventListener('start', () => { interacting = true; controls.autoRotate = false; });
    controls.addEventListener('end', () => { interacting = false; });

    // Subtle hover tilt when moving mouse over canvas (without dragging)
    let mx = 0, my = 0;
    const onMove = (e) => {
      if (interacting) return;
      const r = el.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onLeave = () => { mx = 0; my = 0; controls.autoRotate = true; };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 540;
      const h = el.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let smoothExplode = 0;
    let smoothNight = 0;
    let smoothCarZ = 4.0;

    const animate = () => {
      raf = requestAnimationFrame(animate);

      const targetExplode = explodeRef.current ? 1 : 0;
      smoothExplode += (targetExplode - smoothExplode) * 0.09;
      upperGroup.position.y = smoothExplode * 3.8;
      roofGroup.position.y = smoothExplode * 7.2;
      interiorG.visible = smoothExplode > 0.04;
      interiorG.scale.y = Math.max(0.01, Math.min(1, smoothExplode * 1.3));

      const targetNight = nightRef.current ? 1 : 0;
      smoothNight += (targetNight - smoothNight) * 0.08;
      sun.intensity = 1.45 - smoothNight * 1.15;
      hemi.intensity = 1.0 - smoothNight * 0.65;
      porchLight.intensity = smoothNight * 32;
      mWindowGlow.emissiveIntensity = 0.25 + smoothNight * 1.8;
      mHeadlight.emissiveIntensity = 0.2 + smoothNight * 2.2;

      const targetCarZ = carOutRef.current ? 7.0 : 4.0;
      smoothCarZ += (targetCarZ - smoothCarZ) * 0.08;
      carGroup.position.z = smoothCarZ;

      // Subtle playful hover sway on the house root
      root.rotation.z += ((-mx * 0.03) - root.rotation.z) * 0.06;
      root.rotation.x += ((my * 0.025) - root.rotation.x) * 0.06;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={`relative flex h-[410px] w-full flex-col overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-500 lg:h-[500px] ${
        night
          ? 'border-white/15 bg-gradient-to-b from-[#11131a] via-[#191b24] to-[#131210]'
          : 'border-line bg-gradient-to-b from-[#ebe6dc] via-[#e2dcd0] to-[#d6cfc0]'
      }`}
    >
      {webglError ? (
        <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
          Interactive 3D house preview requires WebGL.
        </div>
      ) : (
        <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      )}

      {/* Top HUD */}
      <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-ok" />
          Live 3D · Drag with mouse
        </span>
        <span className="rounded-full bg-ok px-2.5 py-1 text-[11px] font-bold text-white shadow">
          ✓ 7/7 Checks
        </span>
      </div>

      {/* Fun interactive mouse controls */}
      <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-ink/85 p-2 text-xs text-white backdrop-blur">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              exploded ? 'bg-brick text-white' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {exploded ? 'Assemble Floors' : 'Explode Floors'}
          </button>
          <button
            type="button"
            onClick={() => setNight((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              night ? 'bg-amber-500 text-ink' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {night ? '☀ Day Mode' : '🌙 Night Lights'}
          </button>
          <button
            type="button"
            onClick={() => setCarOut((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              carOut ? 'bg-ok text-white' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {carOut ? '🚗 Park Car' : '🚗 Drive Out'}
          </button>
        </div>
        <span className="hidden pr-1 text-[11px] text-white/60 sm:inline">10 Marla · Interactive</span>
      </div>
    </div>
  );
}
