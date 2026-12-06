import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { evaluate, TYPE_INFO, OPENISH } from '../../../shared/engine.js';
import { STYLES } from './ElevationView.jsx';
import { addFurniture } from '../lib/furniture3d.js';
import { api } from '../lib/api.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ElevationView from './ElevationView.jsx';

// The front elevation drawing as a PNG data URL: a second reference for the AI render (exact storeys, windows, roof line).
async function elevationPng(script, req, style) {
  const svg = renderToStaticMarkup(createElement(ElevationView, { script, req, style: style === 'cad' ? 'modern' : style }));
  const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const w = m ? +m[1] : 1200, h = m ? +m[2] : 800, k = Math.min(1, 1400 / w);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg.replace('<svg ', `<svg width="${w}" height="${h}" `)], { type: 'image/svg+xml' }));
  try {
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = url; });
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

// Furniture heights and colours (feet).
const FURN = {
  queen_bed: [2, 0xefe9de], single_bed: [2, 0xefe9de], wardrobe: [7, 0x9a6b45], side_table: [2, 0x9a6b45], dressing: [2.6, 0x9a6b45],
  sofa_3: [2.6, 0x7b6250], sofa_2: [2.6, 0x7b6250], armchair: [2.6, 0x7b6250], coffee_table: [1.4, 0x6e4a2f], tv_console: [1.8, 0x3a3a3a],
  dining_6: [2.5, 0x8a5a36], dining_4: [2.5, 0x8a5a36], counter: [3, 0xdedad2], fridge: [6, 0xe9ecef], wc: [1.5, 0xffffff], basin: [2.8, 0xffffff],
  shower: [0.2, 0xd6e2ea], car: [2.4, 0xb23a3a], desk: [2.5, 0x8a5a36], bookshelf: [6, 0x8a5a36], washing_machine: [3, 0xf2f2f2], prayer_mat: [0.06, 0x2f6e5a],
};

function build(script, req, upto, roofOn, styleKey, basementView = false) {
  const ev = evaluate(script, req);
  const L = ev.layout;
  const st = STYLES[styleKey] || STYLES.modern;
  const site = req?.site || { width: L.W, depth: L.D, front: 0, rear: 0, side: 0 };
  const Hs = req?.heights || { plinth: 2.5, storey: 11, parapet: 3.5, mumty: 9 };
  const WALL = Hs.storey - 1, SLAB = 1;
  const g = new THREE.Group();
  const P = (x, y) => [-site.width / 2 + (site.side || 0) + x, site.depth / 2 - (site.front || 0) - y];
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...extra });
  const wallMat = mat(0xf4f1ea), extMat = st.glassWall ? mat(0x6f94b3, { roughness: 0.1, metalness: 0.5 }) : mat(new THREE.Color(styleKey === 'cad' ? '#ece8df' : st.wall));
  const glass = mat(0x8fb7d9, { roughness: 0.15, transparent: true, opacity: 0.7 });
  const doorMat = mat(0x6b4426);
  const box = (w, h, d, x, y, z, m) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.05), Math.max(h, 0.05), Math.max(d, 0.05)), m);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
  };

  const B = req?.boundary || { wall: true, height: 7, gate: 'sliding' };
  // site: ground, front lawn, footpath verge, road (basement view: an excavation instead)
  if (basementView && L.basement) {
    box(site.width + 10, 0.4, site.depth + 22, 0, -Hs.storey - 0.2, 4, mat(0x8a7f6c));
    box(site.width + 10, 0.44, 8, 0, -0.17, site.depth / 2 + 9, mat(0x4f4d49));
  } else {
  box(site.width + 10, 0.4, site.depth + 22, 0, -0.2, 4, mat(0xd8d2c4));
  box(site.width, 0.42, site.front || 0.01, 0, -0.18, site.depth / 2 - (site.front || 0) / 2, mat(0x93c47d));
  box(site.width + 10, 0.43, 5, 0, -0.17, site.depth / 2 + 2.5, mat(0xbfb8aa)); // footpath with tree verge
  box(site.width + 10, 0.44, 8, 0, -0.17, site.depth / 2 + 9, mat(0x4f4d49));
  }
  // gate position: in front of the porch / entrance
  const gr = L.floors[0].rooms.find((r) => r.type === 'porch' && r.y < 0.05) || L.floors[0].rooms.find((r) => r.y < 0.05 && /reception|lobby/.test(r.type)) || L.floors[0].rooms[0];
  const gw = Math.min(gr.w, 16), g0 = (site.side || 0) + gr.x, g1 = g0 + gw, fz = site.depth / 2;
  // street trees on the footpath verge outside the wall, clear of the gate and the drive
  const tree = (tx, tz, s) => {
    box(0.5 * s, 5 * s, 0.5 * s, tx, 2.5 * s, tz, mat(0x6b4f35));
    [[0, 6.6, 0, 2.4], [-0.9, 5.8, 0.5, 1.7], [1, 6, -0.4, 1.8], [0.2, 7.8, 0.2, 1.5]].forEach(([dx, dy, dz, r], k) => {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), mat([0x557f45, 0x5f8f4e, 0x6b9a57, 0x4d7540][k], { flatShading: true }));
      c.position.set(tx + dx * s, dy * s, tz + dz * s); c.castShadow = true; g.add(c);
    });
  };
  if (!basementView) {
    const n = Math.max(1, Math.floor(site.width / 22));
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * site.width) / n;
      const clear = u < g0 - 4 || u > g1 + 4;
      if (clear) tree(-site.width / 2 + u, fz + 2.5, 1);
    }
    // a garden tree in a large back lawn, clear of the pool
    L.floors[0].rooms.filter((r) => r.type === 'open' && r.w >= 10 && r.h >= 10 && !/DECK|COURT/i.test(r.name)).slice(0, 1).forEach((r) => { const [tx, tz] = P(r.x + r.w - 3, r.y + r.h - 3); tree(tx, tz, 0.8); });
  }
  if (B.wall !== false && !basementView) {
    const bh = Math.max(4, Math.min(9, +B.height || 7)), bm = mat(new THREE.Color(styleKey === 'cad' || st.glassWall ? '#d8d2c6' : st.wall));
    [[-1, 0], [1, 0]].forEach(([sx]) => box(0.6, bh, site.depth, sx * site.width / 2, bh / 2, 0, bm));
    box(site.width, bh, 0.6, 0, bh / 2, -site.depth / 2, bm);
    // front wall with a gate opening in front of the porch / entrance
    [[0, g0], [g1, site.width]].forEach(([u0, u1]) => { if (u1 - u0 > 0.5) box(u1 - u0, bh * 0.75, 0.6, -site.width / 2 + (u0 + u1) / 2, (bh * 0.75) / 2, fz, bm); });
    const gate = mat(0x2f3338, { metalness: 0.6, roughness: 0.4 });
    if (B.gate === 'swing') { box(gw / 2 - 0.1, bh * 0.8, 0.2, -site.width / 2 + g0 + gw / 4, (bh * 0.8) / 2, fz, gate); box(gw / 2 - 0.1, bh * 0.8, 0.2, -site.width / 2 + g0 + (3 * gw) / 4, (bh * 0.8) / 2, fz, gate); }
    else for (let k = 0; k <= Math.floor(gw / 0.7); k++) box(0.12, bh * 0.8, 0.12, -site.width / 2 + g0 + k * 0.7, (bh * 0.8) / 2, fz, gate);
    box(gw, 0.3, 0.3, -site.width / 2 + g0 + gw / 2, bh * 0.8, fz, gate);
    if (B.guardRoom) box(7, 9, 7, -site.width / 2 + Math.min(site.width - 4, g1 + 4), 4.5, fz - 4, bm);
  }
  // plinth (ground floor footprint)
  const [px, pz] = P(L.W / 2, L.D / 2);
  if (!basementView) box(L.W, Hs.plinth, L.D, px, Hs.plinth / 2, pz, mat(0x9b978f));

  const levels = basementView && L.basement ? [[L.basement, -1]] : L.floors.map((f, i) => [f, i]);
  levels.forEach(([f, fi]) => {
    if (fi > upto) return;
    const base = fi === -1 ? -Hs.storey : Hs.plinth + fi * Hs.storey;
    const seen = new Set();
    f.rooms.forEach((r) => {
      const [cx, cz] = P(r.x + r.w / 2, r.y + r.h / 2);
      if (OPENISH.has(r.type)) {
        if (fi === 0 && r.type === 'open') box(r.w, 0.2, r.h, cx, base + 0.1, cz, /DECK/i.test(r.name) ? mat(0xd9cdb4) : mat(0x8fbf72));
        if (fi === 0 && r.type === 'pool') {
          // recessed pool: stone coping, tiled shell, water a little below the coping
          const cope = mat(0xe6dfd0), tile = mat(0x3f8fb8), water = mat(0x3fa7d6, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.82 });
          box(r.w, 0.35, 1, cx, base + 0.17, cz - r.h / 2 + 0.5, cope); box(r.w, 0.35, 1, cx, base + 0.17, cz + r.h / 2 - 0.5, cope);
          box(1, 0.35, r.h - 2, cx - r.w / 2 + 0.5, base + 0.17, cz, cope); box(1, 0.35, r.h - 2, cx + r.w / 2 - 0.5, base + 0.17, cz, cope);
          box(r.w - 2, 0.06, r.h - 2, cx, base + 0.03, cz, tile); // shell edge tone under the water
          box(r.w - 2.4, 0.08, r.h - 2.4, cx, base + 0.1, cz, water); // water sits below the coping, so it reads as recessed
          box(2.6, 0.2, 0.9, cx - r.w / 2 + 2.3, base + 0.1, cz - r.h / 2 + 1.45, cope); // entry step
        }
        return;
      }
      box(r.w, 0.3, r.h, cx, base + 0.15, cz, mat(new THREE.Color(TYPE_INFO[r.type]?.color || '#ddd')));
      const tall = r.type === 'terrace' || r.type === 'wash' ? Hs.parapet : WALL;
      [[r.x, r.y, r.x + r.w, r.y], [r.x, r.y + r.h, r.x + r.w, r.y + r.h], [r.x, r.y, r.x, r.y + r.h], [r.x + r.w, r.y, r.x + r.w, r.y + r.h]].forEach(([x1, y1, x2, y2], i) => {
        const key = [x1, y1, x2, y2].map((v) => v.toFixed(1)).join();
        if (seen.has(key)) return;
        seen.add(key);
        const outer = (i === 0 && y1 < 0.05) || (i === 1 && Math.abs(y1 - f.depth) < 0.05) || (i === 2 && x1 < 0.05) || (i === 3 && Math.abs(x1 - L.W) < 0.05);
        if (r.type === 'porch' && i === 0 && outer) return;
        const t = outer ? 0.75 : 0.4;
        const [ax, az] = P(x1, y1), [bx, bz] = P(x2, y2);
        const len = Math.hypot(bx - ax, bz - az);
        const vertical = Math.abs(ax - bx) < 0.01;
        box(vertical ? t : len + t, tall, vertical ? len + t : t, (ax + bx) / 2, base + 0.3 + tall / 2, (az + bz) / 2, outer ? extMat : wallMat);
      });
      if (r.type === 'stair') {
        const n = 10;
        for (let k = 0; k < n; k++) {
          const along = r.h >= r.w;
          const sw = along ? r.w / 2 - 0.2 : (r.w * 0.8) / n, sd = along ? (r.h * 0.8) / n : r.h / 2 - 0.2;
          const [sx, sz] = along ? P(r.x + r.w * 0.25, r.y + 0.3 + ((r.h * 0.8) * (k + 0.5)) / n) : P(r.x + 0.3 + ((r.w * 0.8) * (k + 0.5)) / n, r.y + r.h * 0.25);
          box(sw, (k + 1) * (WALL / 2 / n), sd, sx, base + ((k + 1) * (WALL / 2 / n)) / 2, sz, mat(0xbdb6aa));
        }
      }
    });
    const opening = (o, m, y0, h, thick) => {
      const [ax, az] = P(o.x1, o.y1), [bx, bz] = P(o.x2, o.y2);
      const len = Math.hypot(bx - ax, bz - az);
      const vertical = Math.abs(ax - bx) < 0.01;
      box(vertical ? thick : len, h, vertical ? len : thick, (ax + bx) / 2, base + 0.3 + y0 + h / 2, (az + bz) / 2, m);
    };
    ev.windows.filter((w) => w.floor === fi).forEach((w) => opening(w, glass, 3, 4.5, 0.95));
    ev.doors.filter((d) => d.floor === fi && f.rooms.find((r) => r.name === d.room)?.type !== 'porch').forEach((d) => opening(d, doorMat, 0, 7, d.into === 'STREET' ? 0.95 : 0.55));
    // furniture (detailed models, oriented to the wall they stand against)
    ev.furniture.filter((it) => it.floor === fi).forEach((it) => addFurniture(g, it, P, base));
    // porch roof slab when nothing is shown above it
    if (fi === upto || fi === L.floors.length - 1) {
      if (roofOn) {
        f.rooms.filter((r) => !OPENISH.has(r.type) && r.type !== 'terrace' && r.type !== 'wash').forEach((r) => {
          const [cx, cz] = P(r.x + r.w / 2, r.y + r.h / 2);
          box(r.w + 0.4, SLAB, r.h + 0.4, cx, base + Hs.storey - SLAB / 2, cz, mat(0xb9b2a4));
        });
        if (fi === L.floors.length - 1) {
          const top = base + Hs.storey;
          const [a, b] = P(0, 0), [c, d] = P(L.W, f.depth);
          box(L.W, Hs.parapet, 0.5, (a + c) / 2, top + Hs.parapet / 2, b, extMat);
          box(L.W, Hs.parapet, 0.5, (a + c) / 2, top + Hs.parapet / 2, d, extMat);
          box(0.5, Hs.parapet, f.depth, a, top + Hs.parapet / 2, (b + d) / 2, extMat);
          box(0.5, Hs.parapet, f.depth, c, top + Hs.parapet / 2, (b + d) / 2, extMat);
          f.rooms.filter((r) => r.type === 'stair').forEach((r) => {
            const [sx, sz] = P(r.x + r.w / 2, r.y + r.h / 2);
            box(r.w, Hs.mumty, r.h, sx, top + Hs.mumty / 2, sz, extMat);
            box(r.w + 1, 0.6, r.h + 1, sx, top + Hs.mumty + 0.3, sz, mat(0x8a8478));
            box(4, 3.5, 3, sx, top + Hs.mumty + 2.35, sz, mat(0x2f64a8));
          });
        }
      } else if (fi === 0) {
        f.rooms.filter((r) => r.type === 'porch').forEach((r) => {
          const above = L.floors[1]?.rooms.some((u) => !OPENISH.has(u.type) && u.x < r.x + r.w - 0.1 && u.x + u.w > r.x + 0.1 && u.y < r.y + r.h - 0.1 && u.y + u.h > r.y + 0.1);
          if (!above || upto === 0) { const [cx, cz] = P(r.x + r.w / 2, r.y + r.h / 2); box(r.w, 0.6, r.h, cx, base + Hs.storey - 0.3, cz, extMat); }
        });
      }
    }
  });
  return { group: g, L, site };
}

export default function Viewer3D({ script, req, styleKey = 'modern' }) {
  const mount = useRef(null);
  const state = useRef({});
  const floors = script?.floors?.length || 1;
  const [upto, setUpto] = useState(floors - 1);
  const [roofOn, setRoofOn] = useState(false);
  const [spin, setSpin] = useState(true);
  const [render, setRender] = useState(null); // {loading, image, error, model}
  const [basementView, setBasementView] = useState(false);
  const hasBasement = !!script?.basement?.rows?.length;
  useEffect(() => { if (!hasBasement) setBasementView(false); }, [hasBasement]);

  useEffect(() => setUpto(floors - 1), [floors]);

  useEffect(() => {
    const el = mount.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.setClearColor(0xdfeaf3);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b5, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(-70, 130, 90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100 });
    scene.add(sun);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.05;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    let raf;
    const loop = () => { controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
    loop();
    state.current = { scene, camera, controls, renderer };
    return () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); el.innerHTML = ''; };
  }, []);

  useEffect(() => {
    const { scene, camera, controls } = state.current;
    if (!scene || !script) return;
    const { group, site } = build(script, req, upto, roofOn, styleKey, basementView && hasBasement);
    state.current.site = site;
    scene.add(group);
    if (!state.current.framed) {
      const s = Math.max(site.width, site.depth);
      camera.position.set(s * 1.05, s * 0.95 + floors * 8, s * 1.35);
      controls.target.set(0, floors * 4, 0);
      state.current.framed = true;
    }
    return () => { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); };
  }, [script, req, upto, floors, roofOn, styleKey, basementView, hasBasement]);

  useEffect(() => { if (state.current.controls) { state.current.controls.autoRotate = spin; state.current.controls.autoRotateSpeed = 0.7; } }, [spin]);

  const doRender = async () => {
    const { renderer, scene, camera, controls } = state.current;
    if (!renderer) return;
    setSpin(false);
    setRender({ loading: true });
    // whole building, roof on, from the street at eye level, front three-quarter: the view an architect renders
    setRoofOn(true); setUpto(floors - 1); setBasementView(false);
    await new Promise((r) => setTimeout(r, 400));
    const site = state.current.site || { width: 40, depth: 80 };
    const Hs = req?.heights || { plinth: 2.5, storey: 11 };
    const hgt = Hs.plinth + Hs.storey * floors;
    const back = Math.max(site.width * 1.25, hgt * 2.1);
    const keep = { pos: camera.position.clone(), tgt: controls.target.clone() };
    camera.position.set(site.width * 0.55, 5.5, site.depth / 2 + back);
    controls.target.set(0, hgt * 0.45, site.depth / 2 - (req?.site?.front || 0) - 10);
    controls.update(); renderer.render(scene, camera);
    const image = renderer.domElement.toDataURL('image/jpeg', 0.88);
    camera.position.copy(keep.pos); controls.target.copy(keep.tgt); controls.update();
    const elevation = await elevationPng(script, req, styleKey);
    try {
      const r = await api('/api/render', { method: 'POST', body: { image, elevation, req: { kind: req?.kind, building: req?.building, floors: req?.floors || floors, society: req?.society, city: req?.city, boundary: req?.boundary, facade: req?.facade, pool: req?.pool, basement: req?.basement }, style: styleKey } });
      setRender({ image: r.image, model: r.model });
    } catch (e) { setRender({ error: e.message }); }
  };
  const btn = (on) => `rounded-md border px-2.5 py-1.5 text-xs font-semibold ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white/90'}`;
  return (
    <div className="relative h-full w-full">
      <div ref={mount} className="absolute inset-0" />
      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
        {Array.from({ length: floors }, (_, i) => (
          <button key={i} onClick={() => setUpto(i)} className={btn(upto === i)}>Up to {['ground', 'first', 'second', 'third'][i]}</button>
        ))}
        <button onClick={() => setRoofOn(!roofOn)} className={btn(roofOn)}>{roofOn ? 'Roof on' : 'Roof off'}</button>
        {hasBasement && <button onClick={() => setBasementView(!basementView)} className={btn(basementView)}>{basementView ? 'Basement (showing)' : 'Basement'}</button>}
        <button onClick={() => setSpin(!spin)} className={btn(false)}>{spin ? 'Stop turning' : 'Turn'}</button>
        <button onClick={doRender} disabled={render?.loading} className="rounded-md border border-brick bg-brick px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-60">{render?.loading ? 'Rendering…' : '✦ AI photoreal render'}</button>
      </div>
      {render && !render.loading && (
        <div className="absolute inset-0 z-10 flex flex-col bg-black/80 p-4 text-white">
          <div className="flex items-center justify-between gap-2 text-sm">
            <b>AI render {render.model ? `· ${render.model}` : ''}</b>
            <div className="flex gap-2">
              {render.image && <a className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-ink" href={render.image} download="pakland-render.png">Download</a>}
              <button className="rounded-md border border-white/40 px-2.5 py-1 text-xs" onClick={() => setRender(null)}>Close</button>
            </div>
          </div>
          {render.image ? <img src={render.image} alt="AI render of the design" className="mt-3 min-h-0 flex-1 rounded-lg object-contain" /> : <p className="mt-6 text-sm text-red-200">{render.error}</p>}
          <p className="mt-2 text-[11px] text-white/70">How it works: the three.js model is snapshotted from the street (exact massing, floors, openings) together with the front elevation drawing, and both are sent with your facade style, society and boundary to Google Gemini's image model, which paints materials, light and context while keeping the geometry. Concept visual, not a construction drawing.</p>
        </div>
      )}
      <p className="pointer-events-none absolute bottom-3 left-3 text-xs text-muted">Drag to turn · scroll to zoom · right-drag to move · roof off shows the furniture</p>
    </div>
  );
}
