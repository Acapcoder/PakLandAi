import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, diff } from '../../shared/engine.js';
import { parseBrief } from '../../shared/brief.js';
import { templateScript } from '../../shared/templates.js';

const briefs = [
  '10 marla, 3 floors, 9 bedrooms with attached baths, car porch, drawing room',
  '1 kanal double storey 6 bedrooms, drawing room, car porch',
  '8 marla double storey 5 bedrooms no porch',
  '7 marla 2 floors 4 bed',
];
for (const b of briefs) for (const v of ['A', 'B']) {
  test(`template ${v}: ${b}`, () => {
    const req = parseBrief(b);
    const r = evaluate(templateScript(req, v), req);
    assert.ok(r.pass, r.issues.map((i) => i.msg).join('\n'));
  });
}

test('template reports a shortfall it cannot fit', () => {
  const req = parseBrief('5 marla single storey 3 bedrooms');
  const r = evaluate(templateScript(req), req);
  assert.ok(r.issues.some((i) => /asked for 3 bedrooms/.test(i.msg)));
});

test('brief parser', () => {
  const r = parseBrief('10 marla, 3 floors, 9 bedrooms, car porch, drawing room');
  assert.equal(r.marla, 10); assert.equal(r.floors, 3); assert.equal(r.bedrooms, 9);
  assert.equal(r.porch, true); assert.equal(r.drawing, true);
  assert.equal(parseBrief('5 marla 2 floors 3 bedrooms per floor').bedrooms, 6);
});

test('engine catches broken door and walk-through bedroom', () => {
  const s = { plot: { width: 30, depth: 30 }, floors: [{ rows: [
    { depth: 15, cols: [{ name: 'LOUNGE', type: 'lounge', width: 15, door: 'STREET' }, { name: 'BED ROOM 1', type: 'bedroom', width: 15, door: 'LOUNGE' }] },
    { depth: 15, cols: [{ name: 'KITCHEN', type: 'kitchen', width: 15, door: 'LOUNGE' }, { name: 'BED ROOM 2', type: 'bedroom', width: 15, door: 'BED ROOM 1' }] },
  ] }] };
  const r = evaluate(s, {});
  assert.ok(!r.pass);
  assert.ok(r.issues.some((i) => /walking through/.test(i.msg)));
  s.floors[0].rows[1].cols[0].door = 'BED ROOM 1';
  assert.ok(evaluate(s, {}).issues.some((i) => /no shared wall/.test(i.msg)));
});

test('diff lists resized rooms', () => {
  const req = parseBrief('5 marla single storey 2 bedrooms');
  const a = templateScript(req);
  const b = structuredClone(a);
  b.floors[0].rows[0].cols[0].width += 3;
  assert.ok(diff(a, b).length > 0);
});

test('line edits: resize takes width from the roomiest neighbour and keeps the house valid', async () => {
  const { applyOps, quickOps } = await import('../../shared/ops.js');
  const req = parseBrief('10 marla double storey 5 bedrooms car porch drawing room');
  const s = templateScript(req);
  const ops = quickOps('make LOUNGE 2 ft wider', s);
  assert.equal(ops[0].room, 'LOUNGE');
  const r = applyOps(s, ops);
  assert.ok(evaluate(r.script, req).pass);
  assert.ok(diff(s, r.script).some((c) => /LOUNGE/.test(c)));
});
