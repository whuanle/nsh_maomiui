# 在浏览器里操作 Maomi UI

在项目根目录使用 Node.js 和 NSH 0.11.1 构建，再通过 HTTP 打开网页。

```powershell
node scripts/build-web-docs.mjs
python -m http.server 4276 --bind 127.0.0.1 --directory output/web-docs
```

访问 [交互文档](http://127.0.0.1:4276/)。选择滑块后拖动滑块，进度条和百分比会同步更新。打开「禁用滑块」后再拖动，数值会保持原值。「重置」重新加载当前示例。每个示例都有独立地址，例如 [对话框文档](http://127.0.0.1:4276/#Dialog) 和 [独立对话框演示](http://127.0.0.1:4276/runtime/Dialog.html)。

发布时将整个 `output/web-docs/` 放到静态站点，服务器需要以 `application/wasm` 返回 `.wasm` 文件。假设挂载目录为 `/maomi-ui/`，文章中可用下列 HTML 嵌入滑块。

```html
<iframe src="/maomi-ui/runtime/Slider.html" title="滑块与进度联动"
        width="100%" height="240" loading="lazy" style="border:0"></iframe>
```

示例源码来自 [cases/web](../../cases/web)，引用项目公开入口。新增示例时，在该目录创建 TSX 文件，在 [App.tsx](../../cases/web/App.tsx) 中注册，再在 [examples.json](./examples.json) 中填写同名条目、演示高度、说明和常用属性。重新构建后，网页会展示参与构建的 TSX 源码。浏览器使用 NSH Web 后端，桌面窗口、输入法及系统辅助功能仍需在目标平台验证。
