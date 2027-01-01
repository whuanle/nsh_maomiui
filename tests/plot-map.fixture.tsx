import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { RegionMap, type MapRegion } from "maomi-ui-plot";

const regions: MapRegion[] = [
  { key: "lake", label: "Lake", value: 4, labelAt: [0, 0], rings: [[[-2, -2], [2, -2], [2, 2], [-2, 2]]] },
  { key: "island", label: "Island", value: 6, labelAt: [0, 4], rings: [
    [[-5, -5], [5, -5], [5, 5], [-5, 5]], [[-2, -2], [2, -2], [2, 2], [-2, 2]],
  ] },
];
mount(() => {
  const region = signal("island");
  return <Window id="main"><View style={{ flex: 1, padding: 20 }}>
    <RegionMap summary="Select a zone" testID="donut" regions={regions} height={320}
      color={r => r.key === "lake" ? "#1476cd" : "#99c285"} selected={region()} onSelect={region.set} />
    <Text>{"Selected " + region()}</Text>
  </View></Window>;
});
