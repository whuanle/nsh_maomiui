# Performance and data-surface benchmarks

运行基准时必须记录：机器、CPU、内存、DPI、DPI scale、后端、平台、版本和数据规模。

- `data-table/scroll.fixture.tsx`：10k / 100k / 1M 行数据生成夹具。
- `data-table/scroll.test.tsx`：NSH 官方 `nsh/test` 回归入口骨架。

基准不得伪造跨平台结论；缺少真实目标设备时，在 `23-implementation-status.md` 中标记为未验证。

