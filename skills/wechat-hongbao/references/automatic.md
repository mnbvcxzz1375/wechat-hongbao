# 从自然语言或任意图片到成品

下面的决策、文件和命令都由助手处理。在 Skill 根目录运行，输出指向用户项目里的新目录。使用 Node.js 20 以上，首次缺依赖执行 `npm ci --no-fund --no-audit`。

## 1. 根据输入先选制作路线

- **路线 1：AI 主体识别 + 3D 整物/全场景重构（首选，视觉冲击力最强）**
  - 收到任意文字或真人/宠物/动漫/游戏/名画图时，把原图作为视觉参考送入生图模型，锁死主体特征并打掉杂乱背景或游戏 HUD，将整个 3:5 红包重构成一件立体器物/微缩剧场。
  - **宽肩直身 + 侧翼限宽法则**：主体盒身在 `y≈114~200` 与 `y≈1580~1698` 须占满 `≥91%` 宽度；顶部破框可大胆升入 `y=0~114`（114px 空间），但左右侧突出物（灯笼/箱盖/火花）单侧悬出须控制在 `≤5%`（48px）以内，避免撑宽整体包围盒导致主体两侧露底。
- **路线 2：零相框 3D 浮动主体破框（`scripts/popout.mjs`，要求 100% 保留真实原图像素时首选）**
  - **严禁把原图硬塞进平庸方框！** 自动调用 macOS Apple Vision 神经网络（`VNGenerateForegroundInstanceMaskRequest`）或原生透明通道剥离主体，置于满幅光影剧场 + 立体投影 + 暖金背光上，让主体冲破左右边框，并直接用**主角真实头部/上半身**做聊天气泡探头挂件（或整物微缩立牌）：
    ```sh
    # theme 可选: crimson（绯红流金）| starlight（星夜靛蓝）| jade（青岚茶金）| velvet（绯樱丝绒）
    # bubble 可选: peek（主角本体探头气泡，默认）| standee（整物微缩立体气泡）
    node scripts/popout.mjs "/项目/实拍照片.jpg" "/项目/立体成品" --theme=crimson --bubble=peek --subject-scale=1.14
    ```
- **路线 3：原画延伸 / 独立分层（`cover` + `pendant` + `bubble`）**
  - 适合保留完整插画/动漫立绘/国风纸雕，主图满铺不透明，另配同画风透明破框元素。
- **辅助路线 4：显式相框装饰（`scripts/decorate.mjs` / `scripts/photo.mjs`，仅当用户明确点名要拍立得/杂志/Win98/痛包/麻将边框时使用）**
  - ```sh
    node scripts/decorate.mjs "/项目/照片.jpg" "/项目/装饰成品" polaroid --zoom=1.2 --offset-x=0 --offset-y=0
    ```

## 2. 把微信的边界带给生图模型

| 素材 | 导出目标 | 构图与背景注意 |
| --- | --- | --- |
| 主图 | `957 × 1278`，JPEG，≤ 500000 字节 | 背景满铺；`21%–35%` 中央留暗色安静区给昵称和祝福语 |
| 封面挂件 | `1053 × 1746`，透明 PNG，≤ 300000 字节 | 整物母图按 `3:5` 正视平视构思；开钮中心约在 `79%`；下部红色底袋会盖住中下细节 |
| 气泡挂件 | `480 × 384`，透明 PNG，≤ 300000 字节 | 顶部可用 `0–95` 行，底部可用 `312–383` 行，`y = 96–311` 必须全透明 |

- **真透明 vs 纯白底兜底**：若宿主生图工具支持真 Alpha PNG，直接输出真透明 PNG；若仅输出不透明 JPG/PNG，要求**纯平均匀 `#FFFFFF` 白底、零外投影、零地面、零棋盘格、外轮廓封闭清晰**（白色蒸汽/白毛外沿须带清晰描边，或改用纯色对比底配合 `--bg-color`）。随后用内置抠图脚本提取无白边透明 PNG：
  ```sh
  node scripts/cutout.mjs "/项目/source.jpg" "/项目/master.png"
  # 若顶部有中国结等微小封闭白洞，可安全清理（内置中性白+面积保护，不误伤奶油/蒸汽）：
  node scripts/cutout.mjs "/项目/source.jpg" "/项目/master.png" --clear-top-holes=0.22 --max-hole-area=240
  # 若外沿含大面积纯白，改用纯色背景生图并指定背景色：
  node scripts/cutout.mjs "/项目/source.jpg" "/项目/master.png" --bg-color=#2060c8
  ```

## 3. 自由创作任务记录

```sh
node scripts/auto.mjs idea "/项目/job" "用户的自然语言原话"
node scripts/auto.mjs idea "/项目/job2" "用户的自然语言原话" "/项目/照片.jpg"
node scripts/auto.mjs brief "/项目/job" "/项目/创意.json" ["/项目/照片.jpg"]
```

`idea` 和 `brief` 不调用远程模型，而是整理标准化 `request.json` 与去元数据/校正朝向的 `reference.png`。助手随后调用宿主生图工具，并按 `cutout.mjs`（如原图为不透明白底）获得真透明 `master.png` 与 `peek.png`。

## 4. 试排、自动审计与多轮自优化（关键闭环）

1. 先试排或构建：
   ```sh
   node scripts/auto.mjs proof "/项目/job" "/项目/master.png" "/项目/proof" ["/项目/layout.json"]
   # 或直接用 pack.mjs 构建自定义 plan.json：
   node scripts/pack.mjs build "/项目/plan.json" "/项目/result"
   node scripts/pack.mjs verify "/项目/result/upload"
   ```
2. **立即运行可视化自检审计**（生成 3 张高保真预览 PNG + 量化体检 JSON）：
   ```sh
   node scripts/audit.mjs "/项目"
   ```
   审计会输出 `audit-packet.png`、`audit-packet-long.png`、`audit-chat.png` 及 JSON 报告：
   - **`topCornerLeak` / `bottomCornerLeak` > 0**：说明矩形底袋四角从窄肩/拱顶外轮廓露出来了 → 调整 `box`、`guides` 把宽肩拉到 `y≈114`，或改为模式 B 满铺背景。
   - **`wishesBgLuma` 过高（> 155）**：浅金祝福语对比度偏弱 → 增大 `textShade`（`0.15~0.45`）或上移暗部区域。
   - **`whiteFringeRatio` 偏高**：挂件外沿有白边残留 → 调高 `cutout.mjs` 的 `--aa-dist`（如 `95`）重新抠图。
   - **`bubbleDuplicateRisk: true`**：独立气泡挂件下方的 `bubbleY` 恰好切在主图主体人脸段 → 把 `bubbleY` 调向顶部夜空（`5~20`）或底部红底（`78~92`）。
3. **助手必须实际看图检查三张审计 PNG**，确认无误后执行正式导出与打包。

## 5. 正式导出与交付

```sh
node scripts/auto.mjs finish "/项目/job" "/项目/master.png" "/项目/done" "/项目/peek.png" "/项目/layout.json"
# 独立分层项目：
node scripts/auto.mjs layers "/项目/分层成品"
```

交付 `preview.html`、`upload/`（`封面图.jpg`、`封面挂件.png`、`气泡挂件.png`）、`proof/分层源文件.psd`（默认自动生成标准 5 层 Adobe PSD）、`optional/bubble-background.jpg`（720×264 可选气泡底图）、`report.json`、`说明.txt`、审计预览图和一站式 `hongbao.zip`（可用 `node scripts/bundle.mjs <作品目录>` 一键补齐打包）。提醒用户在微信手机端复核四处预览位置与素材授权。
