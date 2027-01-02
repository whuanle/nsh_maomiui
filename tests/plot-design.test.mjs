import { test } from "node:test";
import assert from "node:assert/strict";
import { createSeriesIndex, seriesWindow } from "../src/extensions/plot/indexed.ts";
import { layeredLayout, traceNetwork } from "../src/extensions/plot/graphLayout.ts";
import { createPlotConfig, parsePlotConfig, plotConfigTable, plotConfigProps, plotConfigCode } from "../src/extensions/plot/config.ts";

test("window summaries, earliest ties and peaks match a raw scan across block boundaries", () => {
  const input = Array.from({length:2051},(_,i) => i%41 < 2 ? NaN : i%13);
  input[1023] = -35; input[1024] = 65;
  const index = createSeriesIndex(input);
  for (const from of [0,1,2,62,63,64,65,120,511,1023,1024,2048]) {
    for (const size of [1,2,5,63,64,65,128,1000,3000]) {
      const to = Math.min(from+size-1,input.length-1);
      const raw = input.slice(from,to+1).filter(Number.isFinite);
      const count = raw.length, min = count ? Math.min(...raw) : null, max = count ? Math.max(...raw) : null;
      const sum = raw.reduce((a,b) => a+b,0);
      const stats = index.summary({from,to});
      assert.deepEqual(stats,{count,missing:to-from+1-count,min,max,sum,mean:count ? sum/count : null,
        minIndex:count ? input.indexOf(min,from) : null,maxIndex:count ? input.indexOf(max,from) : null});
      for (const width of [1,2,3,5,128]) {
        const retained = index.sample(width,{from,to});
        assert.ok(retained.length <= 4*width);
        if (!count) { assert.deepEqual(retained,[]); continue; }
        for (const pos of [stats.minIndex,stats.maxIndex]) assert.ok(retained.some(r => r.index === pos));
        retained.forEach(({index:i,value,breakBefore},j) => {
          assert.ok(i >= from && i <= to && (!j || retained[j-1].index<i));
          assert.equal(value,input[i]);
          assert.equal(breakBefore,j>0 && input.slice(retained[j-1].index,i).some(n => !Number.isFinite(n)));
        });
      }
    }
  }
});

test("immutable snapshots, empty and clamped windows", () => {
  const data = new Float64Array([NaN,4,5,6,Infinity,0,-1]);
  const index = createSeriesIndex(data);
  data.fill(0);
  assert.equal(index.valueAt(1),4);
  assert.equal(index.valueAt(-1),null);
  assert.equal(index.valueAt(4),null);
  assert.equal(index.summary().missing,2);
  assert.equal(index.summary({from:100,to:102}).count,0);
  assert.equal(createSeriesIndex([null,undefined,NaN]).summary().minIndex,null);
  assert.equal(createSeriesIndex([]).summary().mean,null);
  assert.deepEqual(createSeriesIndex([]).sample(1),[]);
  assert.deepEqual(seriesWindow(1_000_000,401,734321),{from:734121,to:734521});
  assert.deepEqual(seriesWindow(100,14,0),{from:0,to:13});
  assert.deepEqual(seriesWindow(100,14,99),{from:86,to:99});
  assert.equal(seriesWindow(0),null);
  assert.throws(() => index.sample(0),RangeError);
  assert.throws(() => index.summary({from:4,to:1}),RangeError);
  assert.throws(() => seriesWindow(10,NaN),RangeError);
});

test("cycle condensation, isolated nodes, skipped ranks, loops and trace directions", () => {
  const nodes = [..."abcdefg"].map(key => ({key,label:key}));
  const edges = ["ab","bc","cb","cd","de","ae","ff","xb"].map(([from,to]) => ({from,to}));
  const graph = layeredLayout(nodes,edges);
  assert.equal(graph.levels,4);
  assert.deepEqual(graph.cycles.sort((a,b) => a[0]-b[0]),[[1,2],[5]]);
  assert.equal(graph.points[1].x,graph.points[2].x);
  assert.equal(graph.lines.length,7);
  assert.equal(graph.lines[5].via.length,2);
  assert.equal(new Set(graph.points.concat(graph.lines[5].via).map(p => [p.x,p.y].join())).size,9);
  assert.ok(graph.points.every(({x,y}) => x>=0 && x<=1 && y>=0 && y<=1));
  assert.deepEqual(traceNetwork(nodes,edges,"c","upstream"),["c","b","a"]);
  assert.deepEqual(traceNetwork(nodes,edges,"b","downstream"),["b","c","d","e"]);
  assert.deepEqual(traceNetwork(nodes,edges,"c","neighbors"),["c","b","d"]);
  assert.deepEqual(traceNetwork(nodes,edges,"f","neighbors"),["f"]);
  assert.deepEqual(traceNetwork(nodes,edges,"x","downstream"),[]);
  assert.throws(() => layeredLayout([nodes[0],nodes[0]],[]),RangeError);
  assert.deepEqual(layeredLayout([],[]).points,[]);
  assert.deepEqual(layeredLayout(nodes,edges).points,graph.points);
});

test("long dependency chains do not overflow the call stack", () => {
  const nodes = Array.from({length:12000},(_,i) => ({key:String(i),label:String(i)}));
  const edges = nodes.slice(1).map(({key},i) => ({from:nodes[i].key,to:key}));
  assert.equal(layeredLayout(nodes,edges).levels,nodes.length);
  assert.equal(traceNetwork(nodes,edges,"0","downstream").length,nodes.length);
});

test("quoted CSV, Excel tabs and JSON keep zeros, gaps and reordered styles", () => {
  const chart = createPlotConfig('\uFEFFX,"A, ""B""",D\r\n"New,\nTown",4.5,0\r\nB,,-1e2\r\n',"Quarter");
  assert.deepEqual(chart.categories,["New,\nTown","B"]);
  assert.equal(chart.series[0].label,'A, "B"');
  assert.deepEqual(chart.series[0].values,[4.5,null]);
  assert.deepEqual(chart.series[1].values,[0,-100]);
  assert.deepEqual(createPlotConfig(plotConfigTable(chart),chart.title),chart);
  const initial = {...chart,threshold:20,zoomable:true,series:[chart.series[0],
    {...chart.series[1],axis:"right",unit:"%",dashed:true,color:"#F29D38"}]};
  const reordered = createPlotConfig('X\tD\t"A, ""B"""\nA\t0\t\nB\t-100\t4.5',initial.title,initial);
  const restored = parsePlotConfig(JSON.stringify(reordered));
  assert.deepEqual(restored,reordered);
  const data = plotConfigProps(restored);
  assert.equal(data.series[0].axis,"right");
  assert.equal(data.series[0].dashed,true);
  assert.equal(data.series[0].unit,"%");
  assert.deepEqual(data.data[0].values,{s0:0,s1:null});
  assert.equal(data.annotations[0].value,20);
  assert.equal(data.zoomable,true);
});

test("malformed tables and JSON never become executable props", () => {
  for (const s of ["","X,Y","X,Y\nA,no","X,Y\nA,0xff","X,Y\nA,1e999","X,Y\nA,1,2","X,Y\n,1",'X,Y\n"bad,1',
    'X,Y\n"a"2,1',"X,Y,Y\nA,1,2","X,,Y\nA,1,2","X,Y\nA,4\nB"]) assert.throws(() => createPlotConfig(s,"T"));
  const chart = createPlotConfig("X,A\nMon,3",'</script>\n"\u2028{category}');
  for (const s of [null,{},{...chart,legend:1},{...chart,categories:[]},{...chart,threshold:"hi"},
    ...[{values:[]},{values:["4"]},{kind:"eval"},{axis:"x"},{color:"red"}].map(patch =>
      ({...chart,series:[{...chart.series[0],...patch}]}))]) assert.throws(() => parsePlotConfig(JSON.stringify(s)));
  assert.throws(() => parsePlotConfig("bad JSON"));
  const clean = parsePlotConfig(JSON.stringify({...chart,onSelect:"injected"}));
  assert.equal("onSelect" in clean,false);
  const code = plotConfigCode(clean);
  assert.ok(!code.includes("</script>"));
  assert.ok(code.includes("export function MyChart()"));
  const embedded = JSON.parse(code.split("const chart: ComboPlotProps = ")[1].split(";\n\nexport function")[0]);
  assert.equal(embedded.summary,chart.title);
});
