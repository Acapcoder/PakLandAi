import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const FACADES = {
  modern: { label: 'Modern', wall: 0xffffff, accent: 0xc8371e, trim: 0x1b1a17 },
  brick: { label: 'Brick', wall: 0xf4f1ea, accent: 0x9e341f, trim: 0x3b2c23 },
  spanish: { label: 'Spanish', wall: 0xf7ecd9, accent: 0xc66b3d, trim: 0x5c3c24 },
};

export default function ScrollHouse3D({ progress = 0 }) {
  const hostRef = useRef(null);
  const explodeRef = useRef(false);
  const nightRef = useRef(false);
  const carOutRef = useRef(false);
  const facadeRef = useRef('modern');

  const [exploded, setExploded] = useState(false);
  const [night, setNight] = useState(false);
  const [carOut, setCarOut] = useState(false);
  const [facade, setFacade] = useState('modern');
  const [webglError, setWebglError] = useState(false);

  explodeRef.current = exploded;
  nightRef.current = night;
  carOutRef.current = carOut;
  facadeRef.current = facade;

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

    const isMobile = (el.clientWidth || window.innerWidth) < 640;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(el.clientWidth || 360, el.clientHeight || 320);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.touchAction = 'pan-y';
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      (el.clientWidth || 540) / (el.clientHeight || 480),
      0.1,
      200
    );
    camera.position.set(19.5, 13.5, 21.5);

    // Smooth mouse drag-to-orbit (scroll stays free for the page)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.65;
    controls.target.set(0, 3.6, -0.5);

    // Architectural studio lighting
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x3b352c, 1.05);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff3de, 1.55);
    sun.position.set(18, 28, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    sun.shadow.bias = -0.0004;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xd9e8f5, 0.35);
    fill.position.set(-16, 12, -14);
    scene.add(fill);

    // Warm architectural evening lights (porch + balcony)
    const porchLight = new THREE.PointLight(0xffb454, 0, 26);
    porchLight.position.set(2.2, 4.1, 4.6);
    scene.add(porchLight);

    const balconyLight = new THREE.PointLight(0xffc978, 0, 20);
    balconyLight.position.set(-2.2, 7.0, 5.2);
    scene.add(balconyLight);

    // Materials
    const mat = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.76, ...extra });
    const mPaper = mat(0xf4f1ea, { roughness: 0.72 });
    const mPlaster = mat(FACADES.modern.wall, { roughness: 0.58 });
    const mAccent = mat(FACADES.modern.accent, { roughness: 0.55 });
    const mTrim = mat(FACADES.modern.trim, { roughness: 0.42, metalness: 0.25 });
    const mWood = mat(0x9a6238, { roughness: 0.72 });
    const mStone = mat(0x8e877c, { roughness: 0.85 });
    const mLawn = mat(0x2f7a45, { roughness: 0.92 });
    const mGlass = mat(0x93c5e6, { roughness: 0.08, metalness: 0.28, transparent: true, opacity: 0.74 });
    const mWindowGlow = new THREE.MeshStandardMaterial({
      color: 0xffd79a,
      emissive: 0xffa63b,
      emissiveIntensity: 0.28,
      roughness: 0.3,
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

    // Clean smooth studio shadow base (zero grid)
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(12.8, 13.3, 0.55, 64),
      mat(0x24221e, { roughness: 0.85 })
    );
    ped.position.y = -0.62;
    ped.receiveShadow = true;
    root.add(ped);

    // 1. SITE & PLINTH
    const siteGroup = new THREE.Group();
    root.add(siteGroup);

    addBox(siteGroup, 13.5, 0.5, 19.5, 0, -0.1, 0, mat(0xd8d2c4));
    addBox(siteGroup, 7.2, 0.54, 4.4, -2.9, -0.08, 7.2, mLawn);
    addBox(siteGroup, 5.2, 0.54, 4.8, 3.6, -0.08, 7.1, mStone);
    // Stone stepping path to entrance
    for (let p = 0; p < 3; p++) {
      addBox(siteGroup, 1.5, 0.56, 0.7, -0.2, -0.07, 5.6 + p * 1.15, mPaper);
    }
    addBox(siteGroup, 11.4, 0.7, 13.4, 0, 0.35, -1.6, mStone);

    // Boundary wall + sliding steel gate
    addBox(siteGroup, 0.35, 2.0, 19.2, -6.6, 1.0, 0, mPaper);
    addBox(siteGroup, 0.35, 2.0, 19.2, 6.6, 1.0, 0, mPaper);
    addBox(siteGroup, 13.5, 2.0, 0.35, 0, 1.0, -9.6, mPaper);
    addBox(siteGroup, 7.4, 1.6, 0.35, -2.9, 0.8, 9.6, mPaper);
    for (let i = 0; i < 9; i++) {
      addBox(siteGroup, 0.1, 1.75, 0.1, 1.3 + i * 0.56, 0.9, 9.6, mTrim);
    }
    addBox(siteGroup, 5.1, 0.16, 0.16, 3.6, 1.75, 9.6, mTrim);

    // Stylized trees & planter bushes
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

    // Brick-red car in porch
    const carGroup = new THREE.Group();
    carGroup.position.set(3.5, 0.25, 4.0);
    siteGroup.add(carGroup);
    addBox(carGroup, 2.1, 0.65, 4.1, 0, 0.55, 0, mAccent);
    addBox(carGroup, 1.75, 0.58, 2.1, 0, 1.12, -0.25, mGlass);
    addBox(carGroup, 0.4, 0.2, 0.1, -0.65, 0.58, 2.06, mHeadlight);
    addBox(carGroup, 0.4, 0.2, 0.1, 0.65, 0.58, 2.06, mHeadlight);
    [[-0.95, 1.2], [0.95, 1.2], [-0.95, -1.2], [0.95, -1.2]].forEach(([wx, wz]) => {
      addBox(carGroup, 0.32, 0.52, 0.52, wx, 0.26, wz, mTrim);
    });

    // 2. GROUND FLOOR
    const groundGroup = new THREE.Group();
    root.add(groundGroup);

    addBox(groundGroup, 11.0, 0.2, 13.0, 0, 0.78, -1.6, mRoomFloor);
    addBox(groundGroup, 6.2, 3.2, 4.8, -2.4, 2.45, 2.2, mPlaster);
    addBox(groundGroup, 11.0, 3.2, 8.2, 0, 2.45, -4.1, mPaper);
    addBox(groundGroup, 0.65, 3.3, 0.65, 5.1, 2.45, 4.2, mAccent);
    addBox(groundGroup, 3.4, 1.8, 0.18, -2.5, 2.55, 4.62, mWindowGlow);
    // Window mullions
    addBox(groundGroup, 0.08, 1.82, 0.22, -2.5, 2.55, 4.64, mTrim);
    addBox(groundGroup, 3.6, 0.14, 0.55, -2.5, 3.55, 4.78, mTrim);
    addBox(groundGroup, 1.4, 2.4, 0.16, 1.2, 2.0, 0.05, mWood);

    // Interior room walls revealed when exploded
    const interiorG = new THREE.Group();
    groundGroup.add(interiorG);
    addBox(interiorG, 10.6, 1.25, 0.18, 0, 4.08, -3.5, mAccent);
    addBox(interiorG, 0.18, 1.25, 5.0, -0.3, 4.08, -5.8, mTrim);
    addBox(interiorG, 0.18, 1.25, 4.2, -2.4, 4.08, -1.4, mTrim);
    for (let s = 0; s < 5; s++) {
      addBox(interiorG, 1.6, 0.22, 0.45, 3.8, 3.6 + s * 0.22, -1.2 - s * 0.45, mWood);
    }

    // 3. UPPER FLOOR
    const upperGroup = new THREE.Group();
    root.add(upperGroup);

    addBox(upperGroup, 11.6, 0.38, 13.6, 0, 4.24, -1.4, mTrim);
    addBox(upperGroup, 11.2, 3.2, 12.2, 0, 6.02, -1.6, mPlaster);
    addBox(upperGroup, 5.2, 3.35, 0.35, 3.0, 6.05, 4.6, mAccent);
    addBox(upperGroup, 4.4, 2.5, 0.4, 3.0, 6.05, 4.62, mWindowGlow);
    addBox(upperGroup, 0.08, 2.52, 0.44, 3.0, 6.05, 4.64, mTrim);
    for (let l = 0; l < 6; l++) {
      addBox(upperGroup, 0.14, 2.8, 0.25, -4.4 + l * 0.45, 6.0, 4.65, mWood);
    }
    addBox(upperGroup, 4.8, 0.95, 0.1, -2.2, 4.9, 5.3, mGlass);
    addBox(upperGroup, 4.8, 0.08, 0.14, -2.2, 5.4, 5.3, mTrim);

    // 4. ROOF & MUMTY
    const roofGroup = new THREE.Group();
    root.add(roofGroup);

    addBox(roofGroup, 11.6, 0.35, 12.8, 0, 7.8, -1.5, mPaper);
    addBox(roofGroup, 11.6, 0.75, 0.28, 0, 8.32, 4.76, mPaper);
    addBox(roofGroup, 11.6, 0.75, 0.28, 0, 8.32, -7.76, mPaper);
    addBox(roofGroup, 0.28, 0.75, 12.8, -5.66, 8.32, -1.5, mPaper);
    addBox(roofGroup, 0.28, 0.75, 12.8, 5.66, 8.32, -1.5, mPaper);
    addBox(roofGroup, 3.2, 2.4, 4.0, 3.6, 9.15, -3.5, mPlaster);
    addBox(roofGroup, 3.5, 0.22, 4.3, 3.6, 10.42, -3.5, mAccent);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 16), mTrim);
    tank.position.set(3.6, 11.08, -4.1);
    tank.castShadow = true;
    roofGroup.add(tank);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 2.0), mat(0x1f3a5f, { metalness: 0.6, roughness: 0.2 }));
    solar.position.set(-2.2, 8.45, -3.2);
    solar.rotation.x = 0.28;
    roofGroup.add(solar);

    // Mouse interactivity: drag to orbit + playful hover follow + double-click to explode
    let interacting = false;
    controls.addEventListener('start', () => { interacting = true; controls.autoRotate = false; });
    controls.addEventListener('end', () => { interacting = false; });

    let mx = 0, my = 0;
    const onWindowMove = (e) => {
      if (interacting) return;
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onDblClick = () => setExploded((v) => !v);
    window.addEventListener('pointermove', onWindowMove, { passive: true });
    el.addEventListener('dblclick', onDblClick);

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
    let lastFacade = 'modern';

    const animate = () => {
      raf = requestAnimationFrame(animate);

      if (facadeRef.current !== lastFacade) {
        lastFacade = facadeRef.current;
        const f = FACADES[lastFacade] || FACADES.modern;
        mPlaster.color.setHex(f.wall);
        mAccent.color.setHex(f.accent);
        mTrim.color.setHex(f.trim);
      }

      const targetExplode = explodeRef.current ? 1 : 0;
      smoothExplode += (targetExplode - smoothExplode) * 0.09;
      upperGroup.position.y = smoothExplode * 3.8;
      roofGroup.position.y = smoothExplode * 7.2;
      interiorG.visible = smoothExplode > 0.04;
      interiorG.scale.y = Math.max(0.01, Math.min(1, smoothExplode * 1.3));

      const targetNight = nightRef.current ? 1 : 0;
      smoothNight += (targetNight - smoothNight) * 0.08;
      sun.intensity = 1.55 - smoothNight * 1.25;
      hemi.intensity = 1.05 - smoothNight * 0.7;
      porchLight.intensity = smoothNight * 34;
      balconyLight.intensity = smoothNight * 22;
      mWindowGlow.emissiveIntensity = 0.25 + smoothNight * 2.0;
      mHeadlight.emissiveIntensity = 0.2 + smoothNight * 2.4;

      const targetCarZ = carOutRef.current ? 7.2 : 4.0;
      smoothCarZ += (targetCarZ - smoothCarZ) * 0.08;
      carGroup.position.z = smoothCarZ;

      // Playful responsive mouse tilt across the hero
      root.rotation.y += ((mx * 0.28) - root.rotation.y) * 0.05;
      root.rotation.x += ((my * 0.07) - root.rotation.x) * 0.05;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onWindowMove);
      el.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={`relative flex h-[310px] w-full flex-col overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-500 sm:h-[400px] lg:h-[500px] ${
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

      {/* Clean interactive controls at bottom */}
      <div className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-ink/85 p-1.5 text-[11px] text-white backdrop-blur sm:inset-x-4 sm:bottom-4 sm:gap-2 sm:p-2 sm:text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              exploded ? 'bg-brick text-white' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {exploded ? 'Assemble' : 'Explode'}
          </button>
          <button
            type="button"
            onClick={() => setNight((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              night ? 'bg-amber-500 text-ink' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {night ? 'Day' : 'Night'}
          </button>
          <button
            type="button"
            onClick={() => setCarOut((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              carOut ? 'bg-ok text-white' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {carOut ? 'Park Car' : 'Drive Car'}
          </button>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-bold">
          {Object.entries(FACADES).map(([k, v]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFacade(k)}
              className={`rounded-md px-2 py-1 transition ${facade === k ? 'bg-brick text-white' : 'text-white/70 hover:text-white'}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
