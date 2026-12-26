# 双热源分布

运行 [graphics-case.tsx](../cases/graphics-case.tsx) 可对比同一组参数在 Shader 和 Canvas 中的画面。

```powershell
nsh run cases/graphics-case.tsx --target windows
```

1. 选择「主热源移至右侧」，主峰从图宽的 30% 移到 70%，次峰移到另一侧。右上角和图像的无障碍名称会一起更新。
2. 选择「扩大半径」，主峰的扩散半径从图宽的 20% 增至 35%。红色区域变宽，两峰之间的强度升高。
3. 选择「仅用 Canvas」，等值线切换为 48 × 24 个采样格。缩放窗口，观察热源仍处于原来的相对位置。选择「重置热源」恢复左侧、20%，保留当前绘图方式。

## 绘制与降级

Canvas 和 PlatformGate 从 `maomi-ui/platform` 导入。仅绘制 Canvas 时无需着色器包。启用着色器时从 `maomi-ui-shader` 导入 Shader 与 canMountShader，向守卫传入 `feature={canMountShader}`。

图中强度是两个高斯峰的和，上限为 100%，次峰的权重为 0.66。图例从深蓝到红色，每隔 25% 设置一个色标。坐标按 2∶1 的模拟区域归一化，再铺满可用空间，窗口宽高比会影响峰的形状。数据用于演示相对强度，不代表实测温度。

- Shader 使用固定 WGSL 源码，更新 `uniforms.center` 和 `uniforms.radius`，在 10% 至 90% 之间每隔 10% 画一条等值线。时钟保持暂停。
- Canvas 在 `draw` 中读取同一组信号及当前宽高，按网格中心采样，查表取整到百分之一。调整参数或尺寸会触发重绘。图例也由 Canvas 绘制。
- [PlatformGate](../src/framework/platform.tsx) 在禁止 Shader 或宿主报告不可用时切换到 Canvas。两者都不可用时保留热源位置和半径的文字说明。
- NSH 0.8.1（98b97b1）的 Web 测试宿主允许挂载 Shader，实测截图中绘图区却是白色。该示例在 Web 上固定使用 Canvas，禁用绘制方式开关。此版本的 `ShaderProps` 未声明 `onError`，其他宿主若预检通过但绘图区空白，可手动选择「仅用 Canvas」。未验证设备丢失后的恢复。

## 验证

```powershell
nsh check
nsh test tests/graphics.test.tsx
nsh test tests/graphics.test.tsx --target windows
nsh test tests/graphics.test.tsx --target web
```

[行为测试](../tests/graphics.test.tsx) 覆盖参数、无障碍名称、重置、渲染分支与尺寸。Headless 不绘制像素。Windows 实测截图中，将主峰从左侧移至右侧，并把扩散半径从 20% 扩大至 35% 后，图上相对坐标 (0.30, 0.44) 的色值从 `#eb5139` 变为 `#91cd8d`，(0.70, 0.44) 变为 `#eb5139`。窗口从 900 × 560 缩至 640 × 460 时，绘图区从 820 × 328 缩至 560 × 228。Windows 的 Shader 和 Canvas、Web 的 Canvas 均已核对截图。截图可以确认实际出图，无法区分硬件与软件渲染。
