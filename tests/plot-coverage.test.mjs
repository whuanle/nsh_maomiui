import { test } from "node:test";
import assert from "node:assert/strict";
import { comboLayout, plotTimePositions, plotWindow } from "../src/extensions/plot/analysis.ts";
import { histogramBins, waterfallSteps, violinDensity, vennDistance } from "../src/extensions/plot/statistics.ts";
import { packHierarchy, partitionHierarchy, wordLayout } from "../src/extensions/plot/layouts.ts";
import { flowLayout, forceLayout, treeLayout } from "../src/extensions/plot/graphLayout.ts";

test("histograms have one owner per boundary, exclude invalid values and close the last bin", () => {
  const data = [-1,0,1,2,3,4,5,null,NaN,Infinity];
  const bins = histogramBins(data, { domain: [0,4], bins: 4 });
  assert.deepEqual(bins.map(b => b.count), [1,1,1,2]);
  assert.deepEqual(bins.map(b => b.fraction), [.2,.2,.2,.4]);
  assert.equal(histogramBins([5,5,5]).reduce((s,b) => s+b.count,0),3);
  assert.deepEqual(histogramBins([NaN,undefined]),[]);
  assert.deepEqual(histogramBins([], { domain: [0,5] }),[]);
  assert.equal(histogramBins([.3], {domain:[0,1],bins:10})[3].count,1);
  assert.throws(() => histogramBins(data, { bins: 0 }), RangeError);
  assert.throws(() => histogramBins(data, { domain: [4,1] }), RangeError);
});

test("waterfalls preserve a signed running balance through missing values and subtotals", () => {
  const data = [{value:5},{value:-9},{total:true},{value:NaN},{value:6},{total:true}];
  const steps = waterfallSteps(data);
  assert.deepEqual(steps.map(s => [s.from,s.to]), [[0,5],[5,-4],[0,-4],[-4,-4],[-4,2],[0,2]]);
  assert.ok(steps[3].missing);
  assert.equal(data[0].from, undefined);
});

test("density is normalized, finite on a constant sample and symmetric around its center", () => {
  const a = violinDensity([4,4,4,null]);
  assert.equal(a.length,65);
  assert.ok(a[32].density > a[0].density);
  assert.ok(Math.abs(a[24].density-a[40].density) < 1e-10);
  const integral = a.reduce((s,r) => s+r.density,0)*(a[1].value-a[0].value);
  assert.ok(integral>.99 && integral<1.01);
  assert.throws(() => violinDensity([1],0),RangeError);
  assert.deepEqual(violinDensity([NaN]),[]);
});

test("two-set areas support disjoint, identical, contained and intermediate intersections", () => {
  assert.equal(vennDistance(Math.PI,Math.PI,0),2);
  assert.equal(vennDistance(Math.PI,Math.PI,Math.PI),0);
  assert.equal(vennDistance(4*Math.PI,Math.PI,Math.PI),1);
  assert.ok(Math.abs(vennDistance(Math.PI,Math.PI,2*Math.PI/3-Math.sqrt(3)/2)-1) < 1e-10);
  assert.throws(() => vennDistance(50,10,11),RangeError);
});

test("stacks independently normalize visible areas, bars, axes and signs", () => {
  const data = [{ values: { a:30,b:70,c:-8,d:20,e:50,f:null } }];
  const series = "abcdef".split("").map(key => ({ key, stack:"volume", axis:key === "d" ? "right" : "left",
    kind:key === "e" ? "bar" : "area" }));
  const all = comboLayout(data,series,[],{ percent:true });
  assert.deepEqual(all.points[0].map(p => p?.end), [30,100,-100,100,100,undefined]);
  assert.equal(all.groups,1);
  const filtered = comboLayout(data,series,["b"],{ percent:true });
  assert.equal(filtered.points[0][0].end,100);
  assert.equal(data[0].values.a,30);
  const log = comboLayout(data,[{ key:"c",kind:"line" }],[],{ logarithmic:true });
  assert.equal(log.points[0][0],null);
  assert.deepEqual(log.domain.left,[1,10]);
  assert.throws(() => comboLayout(data,series,[],{ logarithmic:true }),RangeError);
});

test("timestamps preserve irregular spacing and zoom windows never run past the available rows", () => {
  assert.deepEqual(plotTimePositions([{time:10},{time:12},{time:18}]),[.1,.3,.9]);
  assert.throws(() => plotTimePositions([{time:10},{time:10}]), RangeError);
  const rows = Array.from({length:24},(_,i) => ({key:String(i)}));
  const zoom = plotWindow(rows,null,"in");
  assert.deepEqual(zoom.interval,{from:"6",to:"17"});
  const next = plotWindow(rows,zoom.interval,"right");
  assert.deepEqual(next.interval,{from:"7",to:"18"});
  assert.equal(plotWindow(rows,next.interval,"out").interval,null);
  assert.equal(plotWindow(rows.slice(0,3),next.interval).interval,null);
  assert.equal(plotWindow([],null,"left").end,0);
});

const root = {key:"project", children:[
  {key:"design", value:999, children:[{key:"A",value:5},{key:"B",value:10}]},
  {key:"code", children:[{key:"C",value:4},{key:"D",value:1}]},
]};
test("sunbursts recompute parent totals and rebase drilldowns without mutating the tree", () => {
  const rows = partitionHierarchy(root.children);
  assert.deepEqual(rows.slice(0,3).map(r => [r.value,r.start,r.end]),[[15,0,.75],[5,0,.25],[10,.25,.75]]);
  assert.deepEqual(partitionHierarchy([root],"design").map(r => r.key),["A","B"]);
  assert.equal(root.children[0].value,999);
  assert.throws(() => partitionHierarchy([root,root]),RangeError);
});

test("packed disks keep area ratios and cannot escape or overlap a sibling", () => {
  const disks = packHierarchy([root]);
  const leaves = disks.filter(d => !d.children.length);
  const area = leaves[0].r**2/leaves[0].value;
  for (const d of disks) {
    assert.ok(Math.hypot(d.x,d.y)+d.r <= 1+1e-10);
    if (!d.children.length) assert.ok(Math.abs(d.r**2/d.value-area)<1e-10);
    for (const o of disks) {
      const distance = Math.hypot(d.x-o.x,d.y-o.y);
      if (d.children.some(c => c.key === o.key)) assert.ok(distance+o.r <= d.r+1e-10);
      if (d.key !== o.key && d.depth === o.depth) assert.ok(distance >= d.r+o.r-1e-10);
    }
  }
});

test("word boxes fit inside the canvas without colliding", () => {
  const words = Array.from({length:50},(_,i) => ({label:"word"+i,value:i+1}));
  const boxes = wordLayout(words,540,300,(word,n) => word.length*n*.53);
  assert.ok(boxes.length > 6);
  for (const b of boxes) {
    assert.ok(b.x-b.w/2>=0 && b.x+b.w/2<=540 && b.y-b.h/2>=0 && b.y+b.h/2<=300);
    for (const c of boxes) if (c.index!==b.index)
      assert.ok(Math.abs(b.x-c.x)*2>=b.w+c.w || Math.abs(b.y-c.y)*2>=b.h+c.h);
  }
});

test("tree layouts keep node keys and hide only descendants of collapsed parents", () => {
  for (const mode of ["organization","mindmap","fishbone","indented","dendrogram"]) {
    const rows = treeLayout(root,mode,["design"]);
    assert.deepEqual(rows.map(n=>n.key),["project","design","code","C","D"]);
    assert.equal(rows[1].folded,true);
    assert.ok(rows.every(n=>n.x>=0 && n.x<=1 && n.y>=0 && n.y<=1));
    assert.deepEqual(treeLayout(root,mode,["project"]).map(n=>n.key),["project"]);
  }
});

test("flow diagrams follow dependency order and force layouts also handle cycles", () => {
  const nodes = ["a","b","c","d"].map(key=>({key}));
  const edges = [{from:"a",to:"b"},{from:"a",to:"c"},{from:"b",to:"d"},{from:"c",to:"d"}];
  const {points,lines} = flowLayout(nodes,edges);
  assert.ok(lines.every(l=>points[l.a].x < points[l.b].x));
  assert.notEqual(points[1].y,points[2].y);
  edges.push({from:"d",to:"a"});
  assert.throws(()=>flowLayout(nodes,edges),RangeError);
  const network = forceLayout(nodes,edges);
  assert.ok(network.every(p=>p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1));
  assert.deepEqual(network,forceLayout(nodes,edges));
});
