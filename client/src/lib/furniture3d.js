import * as THREE from 'three';

// Detailed low-poly furniture for the 3D model. Each item is built in a local frame:
// "along" runs parallel to the wall it stands against, "away" points into the room.
const C = {
  wood: 0x8a5a36, darkWood: 0x5e3b22, oak: 0xb48a5a, white: 0xf7f5f0, linen: 0xeee8dc, fabric: 0x6f7d8c, sofa: 0x8b6f5a,
  cushion: 0xc9b79c, blanket: 0x5f7fa3, metal: 0x9aa3ad, dark: 0x2d3035, black: 0x18191b, green: 0x5d8a4b, pot: 0xb5643c,
  steel: 0xc7ccd1, glass: 0x9fc6de, mint: 0x7fb7a4, red: 0xb23a3a, mat: 0x2f6e5a, rubber: 0x24262a,
};
const cache = new Map();
const mat = (c, o = {}) => {
  const k = `${c}-${o.roughness ?? ''}-${o.metalness ?? ''}-${o.opacity ?? ''}`;
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o, ...(o.opacity ? { transparent: true } : {}) }));
  return cache.get(k);
};

export function addFurniture(g, it, P, base) {
  const horiz = it.wall === 'N' || it.wall === 'S' || !it.wall;
  const L = horiz ? it.w : it.h, D = horiz ? it.h : it.w; // along, away
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  // unit vectors in plan (x right, y back from street)
  const [ax, ay, bx, by] = { S: [1, 0, 0, 1], N: [1, 0, 0, -1], W: [0, 1, 1, 0], E: [0, 1, -1, 0] }[it.wall || 'S'];
  const y0 = base + 0.3;
  // part: offset u along, v away (from the item centre), size l (along) x d (away) x h, lifted z above the floor
  const part = (u, v, l, d, h, z, m, geo) => {
    const px = cx + u * ax + v * bx, py = cy + u * ay + v * by;
    const sx = horiz ? l : d, sz = horiz ? d : l;
    const [wx, wz] = P(px, py);
    const mesh = new THREE.Mesh(geo || new THREE.BoxGeometry(Math.max(sx, 0.04), Math.max(h, 0.04), Math.max(sz, 0.04)), m);
    mesh.position.set(wx, y0 + z + h / 2, wz);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const cyl = (u, v, r, h, z, m, seg = 16) => part(u, v, 0, 0, h, z, m, new THREE.CylinderGeometry(r, r, h, seg));
  const legs = (l, d, h, m, inset = 0.25, r = 0.12) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => cyl(i * (l / 2 - inset), j * (d / 2 - inset), r, h, 0, m, 8));
  const back = -D / 2; // the wall side
  const chair = (u, v, face = 1, m = mat(C.dark)) => { part(u, v, 1.5, 1.5, 0.25, 1.4, m); legs2(u, v); part(u, v - face * 0.68, 1.5, 0.15, 1.6, 1.6, m); };
  const legs2 = (u, v) => [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([i, j]) => cyl(u + i, v + j, 0.06, 1.4, 0, mat(C.metal), 6));

  switch (it.key) {
    case 'queen_bed': case 'single_bed': {
      part(0, 0, L, D, 0.9, 0.35, mat(C.wood)); legs(L, D, 0.35, mat(C.darkWood), 0.3, 0.15);
      part(0, 0.1, L - 0.3, D - 0.4, 0.75, 1.25, mat(C.white, { roughness: 0.95 }));
      part(0, D * 0.18, L - 0.2, D * 0.62, 0.18, 2.0, mat(C.blanket, { roughness: 1 }));
      const n = it.key === 'queen_bed' ? 2 : 1;
      for (let k = 0; k < n; k++) part(n === 1 ? 0 : (k - 0.5) * (L / 2), back + 1.1, L / n - 0.6, 1.2, 0.45, 2.0, mat(C.linen, { roughness: 1 }));
      part(0, back + 0.15, L + 0.2, 0.3, 3.4, 0.35, mat(C.darkWood));
      break;
    }
    case 'hospital_bed': {
      part(0, 0, L, D, 0.25, 1.6, mat(C.steel, { metalness: 0.5, roughness: 0.4 })); legs(L, D, 1.6, mat(C.metal), 0.3, 0.08);
      part(0, 0, L - 0.3, D - 0.4, 0.5, 1.85, mat(C.white, { roughness: 0.95 }));
      part(0, D * 0.15, L - 0.2, D * 0.55, 0.12, 2.35, mat(C.mint, { roughness: 1 }));
      part(0, back + 0.8, L - 0.8, 1, 0.35, 2.35, mat(C.white));
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.05), 0.4, 0.08, D * 0.5, 0.6, 2.4, mat(C.metal)));
      part(0, back + 0.1, L, 0.12, 2.2, 1.6, mat(C.metal));
      break;
    }
    case 'sofa_3': case 'sofa_2': case 'armchair': {
      part(0, 0.1, L, D - 0.2, 1.2, 0.3, mat(C.sofa));
      part(0, back + 0.4, L, 0.8, 2.6, 0.3, mat(C.sofa));
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.3), 0.1, 0.6, D - 0.2, 2.1, 0.3, mat(C.sofa)));
      const seats = it.key === 'sofa_3' ? 3 : it.key === 'sofa_2' ? 2 : 1;
      const sw = (L - 1.2) / seats;
      for (let k = 0; k < seats; k++) { part(-L / 2 + 0.6 + sw * (k + 0.5), 0.35, sw - 0.1, D - 1.1, 0.5, 1.5, mat(C.cushion, { roughness: 1 })); part(-L / 2 + 0.6 + sw * (k + 0.5), back + 1.0, sw - 0.3, 0.45, 1.5, 1.6, mat(C.cushion, { roughness: 1 })); }
      legs(L, D, 0.3, mat(C.black), 0.2, 0.08);
      break;
    }
    case 'coffee_table': case 'side_table': case 'bedside_locker': {
      const h = it.key === 'coffee_table' ? 1.4 : 2;
      part(0, 0, L, D, 0.15, h - 0.15, mat(it.key === 'coffee_table' ? C.oak : C.wood));
      if (it.key === 'bedside_locker') part(0, 0, L - 0.1, D - 0.1, h - 0.15, 0, mat(C.white)); else legs(L, D, h - 0.15, mat(C.darkWood), 0.2, 0.07);
      break;
    }
    case 'tv_console': {
      part(0, 0, L, D, 1.6, 0.2, mat(C.darkWood)); part(0, back + 0.15, L * 0.8, 0.12, 2.6, 2.6, mat(C.black, { roughness: 0.3 }));
      break;
    }
    case 'dining_6': case 'dining_4': case 'cafe_table': case 'reading_table': {
      const round = it.key === 'cafe_table';
      const tl = round ? L * 0.55 : L * 0.62, td = round ? D * 0.55 : D * 0.5;
      if (round) { cyl(0, 0, tl / 2, 0.12, 2.4, mat(C.white)); cyl(0, 0, 0.12, 2.4, 0, mat(C.metal)); }
      else { part(0, 0, tl, td, 0.15, 2.35, mat(it.key === 'reading_table' ? C.oak : C.wood)); legs(tl, td, 2.35, mat(C.darkWood), 0.3, 0.1); }
      const per = it.key === 'dining_6' ? 3 : it.key === 'reading_table' ? Math.max(2, Math.floor(tl / 2)) : round ? 1 : 2;
      for (let k = 0; k < per; k++) { const u = -tl / 2 + (tl / per) * (k + 0.5); chair(u, -td / 2 - 0.8, -1, mat(C.wood)); chair(u, td / 2 + 0.8, 1, mat(C.wood)); }
      break;
    }
    case 'wardrobe': case 'locker': {
      const m = it.key === 'locker' ? mat(0x5c7a99, { metalness: 0.3, roughness: 0.5 }) : mat(C.wood);
      const h = it.key === 'locker' ? 6.5 : 7;
      part(0, 0, L, D, h, 0, m);
      const n = Math.max(2, Math.round(L / (it.key === 'locker' ? 1.2 : 1.6)));
      for (let k = 1; k < n; k++) part(-L / 2 + (L / n) * k, D / 2, 0.05, 0.04, h - 0.4, 0.2, mat(C.black));
      for (let k = 0; k < n; k++) part(-L / 2 + (L / n) * (k + 0.5) + 0.3, D / 2 + 0.03, 0.06, 0.06, 0.6, h / 2, mat(C.steel, { metalness: 0.8 }));
      break;
    }
    case 'dressing': part(0, 0, L, D, 2.6, 0, mat(C.wood)); part(0, back + 0.1, L * 0.6, 0.08, 2.4, 3, mat(C.glass, { roughness: 0.05, metalness: 0.6 })); break;
    case 'counter': case 'basin_counter': {
      part(0, 0, L, D, 2.8, 0, mat(C.white)); part(0, 0.05, L + 0.05, D + 0.1, 0.2, 2.8, mat(0x3b3b3b, { roughness: 0.3 }));
      if (it.key === 'counter') { part(0, back + 0.6, L, 1.2, 2.2, 4.8, mat(C.white)); part(L * 0.2, 0, 1.6, 1.2, 0.1, 2.95, mat(C.steel, { metalness: 0.8 })); part(-L * 0.25, 0, 1.8, 1.4, 0.15, 2.95, mat(C.black)); }
      else for (let k = 0; k < Math.max(1, Math.floor(L / 2.5)); k++) cyl(-L / 2 + 1.25 + k * 2.5, 0, 0.6, 0.15, 3, mat(C.white));
      break;
    }
    case 'fridge': part(0, 0, L, D, 6, 0, mat(0xdfe3e7, { metalness: 0.4, roughness: 0.35 })); part(0, D / 2, L - 0.1, 0.03, 0.05, 4, mat(C.dark)); break;
    case 'wc': part(0, 0.2, L * 0.7, D * 0.6, 1.3, 0, mat(C.white, { roughness: 0.2 })); part(0, back + 0.3, L * 0.8, 0.6, 2.4, 0, mat(C.white, { roughness: 0.2 })); break;
    case 'basin': cyl(0, 0, 0.3, 2.6, 0, mat(C.white)); cyl(0, 0, L * 0.45, 0.4, 2.6, mat(C.white, { roughness: 0.2 })); part(0, back + 0.05, L, 0.05, 2, 3.4, mat(C.glass, { metalness: 0.7, roughness: 0.05 })); break;
    case 'shower': part(0, 0, L, D, 0.15, 0, mat(0xd6e2ea)); part(L / 2, 0, 0.05, D, 6.5, 0.15, mat(C.glass, { opacity: 0.35, roughness: 0.05 })); cyl(0, back + 0.3, 0.35, 0.08, 6.6, mat(C.steel, { metalness: 0.8 })); break;
    case 'car': {
      part(0, 0, L * 0.92, D * 0.95, 1.9, 0.7, mat(C.red, { roughness: 0.3, metalness: 0.5 }));
      part(0, D * 0.05, L * 0.8, D * 0.5, 1.4, 2.6, mat(0x2b3440, { roughness: 0.1, metalness: 0.4 }));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => { const m = part(i * (L / 2 - 0.35), j * (D / 2 - 1.6), 0, 0, 0, 0, mat(C.rubber), new THREE.CylinderGeometry(0.85, 0.85, 0.6, 18)); m.position.y = y0 + 0.85; m.rotation[horiz ? 'z' : 'x'] = Math.PI / 2; });
      break;
    }
    case 'desk': case 'office_desk': case 'teacher_desk': case 'student_desk': {
      const small = it.key === 'student_desk';
      const dd = small ? D * 0.5 : D * 0.6;
      part(0, back + dd / 2, L, dd, 0.12, 2.4, mat(small ? C.oak : C.wood));
      if (small) legs(L, dd, 2.4, mat(C.metal), 0.15, 0.05), part(0, back + dd / 2, L, dd, 0, 0, mat(C.metal));
      else { part(-L / 2 + 0.1, back + dd / 2, 0.15, dd, 2.4, 0, mat(C.wood)); part(L / 2 - 0.1, back + dd / 2, 0.15, dd, 2.4, 0, mat(C.wood)); }
      if (!small) part(L * 0.15, back + 0.4, 1.8, 0.1, 1.2, 2.55, mat(C.black, { roughness: 0.3 }));
      const seats = small ? Math.max(1, Math.floor(L / 2)) : 1;
      for (let k = 0; k < seats; k++) chair(-L / 2 + (L / seats) * (k + 0.5), back + dd + 0.9, 1, mat(small ? 0x2f5f8a : C.dark));
      break;
    }
    case 'bookshelf': case 'shelf': {
      const h = 6.5; part(0, 0, L, D, h, 0, mat(C.wood));
      for (let k = 1; k < 5; k++) part(0, 0.05, L - 0.2, D - 0.1, 0.08, (h / 5) * k, mat(C.darkWood));
      const cols = [0x8b2e2e, 0x2e5a8b, 0xc79a3a, 0x3f7a4a];
      for (let k = 0; k < 4; k++) for (let j = 0; j < Math.floor(L / 0.9); j++) part(-L / 2 + 0.5 + j * 0.9, 0.1, 0.5, D * 0.6, 0.9, (h / 5) * k + 0.1, mat(cols[(j + k) % 4]));
      break;
    }
    case 'washing_machine': part(0, 0, L, D, 3, 0, mat(C.white)); { const m = cyl(0, D / 2, 0.8, 0.1, 1.5, mat(C.glass, { roughness: 0.1 })); m.rotation[horiz ? 'x' : 'z'] = Math.PI / 2; } break;
    case 'prayer_mat': part(0, 0, L, D, 0.05, 0, mat(C.mat, { roughness: 1 })); break;
    case 'whiteboard': part(0, back + 0.1, L, 0.12, 3.5, 3, mat(0xffffff, { roughness: 0.2 })); part(0, back + 0.1, L + 0.2, 0.16, 0.15, 2.9, mat(C.metal)); break;
    case 'lab_bench': {
      part(0, 0, L, D, 2.8, 0, mat(0xdfe5ea)); part(0, 0, L + 0.1, D + 0.1, 0.18, 2.8, mat(C.black, { roughness: 0.3 }));
      part(0, back + 0.2, L, 0.3, 1.6, 3, mat(0xdfe5ea));
      for (let k = 0; k < Math.floor(L / 2.5); k++) cyl(-L / 2 + 1.25 + k * 2.5, D / 2 + 1, 0.55, 0.15, 2.2, mat(C.dark));
      break;
    }
    case 'ot_table': {
      cyl(0, 0, 0.6, 2.6, 0, mat(C.steel, { metalness: 0.6 })); part(0, 0, L, D, 0.4, 2.6, mat(0x2f6e8a, { roughness: 0.5 }));
      cyl(0, 0, 1.6, 0.4, 8.5, mat(C.white, { emissive: 0xffffee, emissiveIntensity: 0.4 }));
      break;
    }
    case 'equipment': part(0, 0, L * 0.8, D * 0.8, 3, 0, mat(0xdfe3e7)); part(0, back + 0.3, L * 0.6, 0.15, 1.4, 3.2, mat(C.black, { emissive: 0x1a4a2a, emissiveIntensity: 0.6 })); break;
    case 'exam_couch': part(0, 0, L, D, 0.5, 2.2, mat(0x3b6e8a)); legs(L, D, 2.2, mat(C.steel), 0.2, 0.08); break;
    case 'reception_desk': case 'nurse_counter': {
      part(0, D / 2 - 0.25, L, 0.5, 3.6, 0, mat(it.key === 'nurse_counter' ? C.white : C.oak));
      part(0, D / 2 - 0.3, L + 0.2, 0.9, 0.15, 3.6, mat(C.white));
      part(0, 0, L - 0.4, D - 0.6, 0.12, 2.4, mat(C.white)); part(0, back + 0.4, L * 0.25, 0.1, 1, 2.5, mat(C.black));
      chair(0, back + 0.9, -1, mat(C.dark));
      break;
    }
    case 'chair_row': {
      part(0, 0, L, 0.3, 0.2, 1.3, mat(C.metal));
      for (let k = 0; k < Math.floor(L / 1.8); k++) { const u = -L / 2 + 0.9 + k * 1.8; part(u, 0.1, 1.6, 1.6, 0.25, 1.4, mat(0x2f5f8a)); part(u, back + 0.2, 1.6, 0.15, 1.6, 1.7, mat(0x2f5f8a)); }
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.3), 0, 0.2, 1.4, 1.3, 0, mat(C.metal)));
      break;
    }
    case 'treadmill': {
      part(0, 0.4, L, D - 1, 0.6, 0, mat(C.rubber)); part(0, 0.4, L - 0.6, D - 1.4, 0.05, 0.6, mat(C.dark));
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.2), back + 0.4, 0.2, 0.3, 4, 0, mat(C.metal)));
      part(0, back + 0.5, L, 0.8, 0.5, 4, mat(C.black));
      break;
    }
    case 'weight_rack': {
      part(0, 0, L, D, 0.2, 0.6, mat(C.dark)); part(0, 0, L, D, 0.2, 2, mat(C.dark));
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.1), 0, 0.2, D, 2.4, 0, mat(C.metal)));
      for (let k = 0; k < Math.floor(L / 0.8); k++) [0.85, 2.25].forEach((z) => cyl(-L / 2 + 0.5 + k * 0.8, 0, 0.3, 0.6, z, mat(C.black)));
      break;
    }
    case 'bench_press': {
      part(0, 0.5, 1.2, D - 1.5, 0.4, 1.4, mat(C.black)); legs(1.2, D - 1.5, 1.4, mat(C.metal), 0.1, 0.06);
      [-1, 1].forEach((s) => part(s * 1.6, back + 0.6, 0.25, 0.25, 4.5, 0, mat(C.metal)));
      const bar = cyl(0, back + 0.6, 0.08, L, 4.2, mat(C.steel, { metalness: 0.9 })); bar.rotation[horiz ? 'z' : 'x'] = Math.PI / 2;
      break;
    }
    case 'wc_cubicle': {
      [-1, 1].forEach((s) => part(s * (L / 2 - 0.05), 0, 0.1, D, 6.5, 0.5, mat(0x9fb3c8)));
      part(0, D / 2 - 0.05, L - 0.2, 0.08, 6, 0.5, mat(0xb8c7d6));
      part(0, back + 1.2, 1.4, 1.6, 1.3, 0, mat(C.white, { roughness: 0.2 }));
      break;
    }
    case 'plant': cyl(0, 0, 0.55, 1.4, 0, mat(C.pot)); part(0, 0, 0, 0, 0, 1.4, mat(C.green, { roughness: 1 }), new THREE.SphereGeometry(1.1, 12, 10)).position.y = y0 + 2.6; break;
    default: part(0, 0, L, D, 2, 0, mat(0xcccccc));
  }
}
