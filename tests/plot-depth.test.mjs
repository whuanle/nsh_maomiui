import { test } from "node:test";
import assert from "node:assert/strict";
import { brushBounds, clusterPoints, lineIndices, plotTimePositions, plotWindow } from "../src/extensions/plot/analysis.ts";
import { vennRegions } from "../src/extensions/plot/statistics.ts";

test("display sampling preserves first, last, both extremes and every gap, in original order", () => {
  const values = [3,4,99,-12,6,5,null,NaN,0,null,2,-3,9,4];
  const path = lineIndices(values.length, i => values[i], 1);
  assert.deepEqual(path,[0,2,3,5,-1,8,-1,10,11,12,13]);
  assert.deepEqual(lineIndices(values.length,i => values[i],1,undefined,true),[0,2,3,13]);
  assert.deepEqual(lineIndices(4, i => [null,1,null,null][i],120),[1]);
  assert.deepEqual(lineIndices(3,() => null,1),[]);
  assert.throws(() => lineIndices(1,() => 1,0),RangeError);
});

test("large traces retain spikes for every screen bucket and use original row indices", () => {
  const values = Array.from({length:10000}, (_,i) => i%1200 === 39 ? 96 : i%1600 === 63 ? 5 : 40+9*Math.sin(i/16));
  const path = lineIndices(values.length,i => values[i],360);
  assert.ok(path.length <= 4*360);
  assert.equal(path[0],0);
  assert.equal(path.at(-1),9999);
  assert.ok(path.every((i,j) => !j || i>path[j-1]));
  const included = new Set(path);
  for (const [i,n] of values.entries()) if (n === 96 || n === 5) assert.ok(included.has(i));
  const positions = [.01,.02,.03,.04,.05,.06,.07,.95,.96];
  assert.deepEqual(lineIndices(9,i => i,4,positions),[0,6,7,8]);
});

test("reverse brushes meet at the exact hit boundary on an irregular axis", () => {
  const pos = plotTimePositions([{time:0},{time:2},{time:8}]);
  assert.deepEqual(brushBounds(3,0,1,pos),[0,.6]);
  assert.deepEqual(brushBounds(3,1,0,pos),[0,.6]);
  assert.deepEqual(brushBounds(3,2,2,pos),[.6,1]);
  assert.deepEqual(brushBounds(4,2,1),[.25,.75]);
  assert.equal(brushBounds(4,1,-1),null);
  const rows = Array.from({length:24},(_,i) => ({key:String(i)}));
  const zoom = plotWindow(rows,{from:"8",to:"12"});
  assert.deepEqual([zoom.start,zoom.end],[8,13]);
  assert.equal(plotWindow(rows.slice(15),zoom.interval).interval,null);
});

test("three-set counts decompose the inclusive overlaps into seven exclusive areas", () => {
  const values = vennRegions(100,80,60,30,24,18,10);
  assert.deepEqual(values.map(v => v.value),[56,42,20,28,14,8,10]);
  for (const [mask,expected] of [178,100,80,30,60,24,18,10].entries()) {
    assert.equal(values.filter(v => (v.mask & mask) === mask).reduce((s,v) => s+v.value,0),expected);
  }
  assert.deepEqual(vennRegions(1,1,1,1,1,1,1).map(v => v.value),[0,0,0,0,0,0,1]);
  assert.throws(() => vennRegions(4,5,6,4,3,2,1),RangeError);
  assert.throws(() => vennRegions(4,5,6,2,3,1,2),RangeError);
  assert.throws(() => vennRegions(4,5,NaN,2,3,2,1),RangeError);
});

test("map groups cross grid seams and expand with zoom, without counting any member twice", () => {
  const points = [{x:9,y:9},{x:11,y:11},{x:-2,y:2},{x:0,y:2},{x:11,y:11},{x:NaN,y:10}];
  assert.deepEqual(clusterPoints(points,10),[[0,1,4],[2,3]]);
  assert.deepEqual(clusterPoints(points.map(({x,y}) => ({x:x*10,y:y*10})),10),[[0],[1,4],[2],[3]]);
  assert.deepEqual(clusterPoints([{x:0,y:0},{x:12,y:0},{x:6,y:0}],6),[[0,2],[1]]);
  assert.deepEqual(clusterPoints([],10),[]);
  assert.throws(() => clusterPoints(points,-1),RangeError);
});
