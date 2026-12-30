# 微信异形红包封面创作 Skill & 百款双权限交互画廊

> 本项目基于 [Return7-T/wechat-hongbao](https://github.com/Return7-T/wechat-hongbao)（MIT License）深度二次开发与全面扩展。致谢原作者提供优秀的微信红包模板坐标规范、底层校验工具链与创意基座！

一款覆盖**全年 365 天全场景**、同时支持 **「开放平台完整权限（真透明异形三件套 + 5 层真 PSD）」** 与 **「普通用户（单图拟异形，0 粉丝免费自用）」** 的微信红包封面创作 Skill，附带 **100 款风格 × 2 种权限 = 200 套**经硬校验的纯 AI 实装成品与交互式微信拆红包模拟器。

[在线画廊（GitHub Pages）](https://mnbvcxzz1375.github.io/wechat-hongbao/) · [在线画廊（Google Cloud 亚洲节点）](https://wechat-hongbao-861875935567.asia-east1.run.app/) · [下载 Skill 安装包](https://raw.githubusercontent.com/mnbvcxzz1375/wechat-hongbao/main/dist/wechat-hongbao.zip) · [相比原版的优化](#相比原版的核心优化) · [100 款成品展示](#精选成品展示) · [Agent 安装 Skill](#方式一给-ai-agent-安装本-skill) · [豆包/千问/ChatGPT 直接出图](#方式二纯对话直接出图豆包--通义千问--chatgpt--即梦) · [微信权限要求](#微信平台权限要求对照) · [赞赏支持](#赞赏支持)

---

## 相比原版的核心优化

在完整保留 [Return7-T/wechat-hongbao](https://github.com/Return7-T/wechat-hongbao) 官方坐标规范、Alpha 气泡禁区硬检与测试体系的基础上，本仓库进行了六大维度的深度升级：

| 优化维度 | 原版 [Return7-T/wechat-hongbao](https://github.com/Return7-T/wechat-hongbao) | 本仓库二次开发优化 |
| :--- | :--- | :--- |
| **外框与背景美学** | 以规整盒体/常规贴边挂件为主 | **反保守外框引擎**：新增「全出血丰富景深主题世界 + 四边疯狂不对称有机破边」双层打包管线（[pack_wild_v9.mjs](scripts/pack_wild_v9.mjs)），彻底告别雷同直壁展柜与纯黑空白底 |
| **权限双轨分治** | 聚焦开放平台完整三件套 | 严格区分 **完整权限（三件套真破边）** 与 **普通用户（仅单张封面图、0 挂件）**，为普通用户单独设计画内拟破边 3D 投影与强「开」钮互动策略 |
| **默认 5 层真 PSD** | 交付上传三件套 + 预览 | 完整权限打包**默认自动生成标准 5 层 Adobe `.psd` 源文件**（[psd.mjs](skills/wechat-hongbao/scripts/psd.mjs) + [bundle.mjs](skills/wechat-hongbao/scripts/bundle.mjs)），含独立中文图层，供 Photoshop / Photopea 微调与微信后台「证明材料」提审 |
| **场景与视觉库** | 以春节贺岁与常规插画为主 | 扩展至 **全年 365 天 8 大场景**（日常请客、整活、萌宠、浪漫、情侣、生日、祈福、高定）与 **20 大视觉引擎**（泡泡玛特六大材质、裸眼 3D 机关、发光彩云光雨、巴洛克鎏金等） |
| **实装成品规模** | 19 套示例 | **100 款风格 × 2 种权限 = 200 套**全验证纯 AI 成品，在线画廊全部内置高清原图，支持浏览器零后端实时打包下载高清三件套 + 5 层 PSD |
| **微信真实拆包模拟** | 静态双图试装预览 | 极简高级交互画廊（[index.html](index.html)），1:1 复刻 **聊天气泡收包 → 点开弹性放大 → 金币 3D 翻转 → 弧形上下裂开进入金额页** 完整动效，支持实时切换对比双权限 |

> 同时修复了 `pack.mjs` 在高细节 PNG 调色板量化时偶发丢失全透明像素（`alpha=0 -> 1`）的底层问题。

---

## 精选成品展示

### 1. 无框狂野不对称破边 + 丰富主题景深背景（12 款旗舰置顶）

彻底告别千篇一律的方盒子与纯黑底：整顶融化冰淇淋瀑布、琉璃赤金巨龙盘绕、深海荧光水母章鱼、单侧炽天使金翼、热血日漫碎屏、巨型胖橘猫扒顶卷尾、浮世绘狂浪跃巨鲤、赛博机械巨爪……

![无框狂野破边第 1 组：毛绒怪兽狂野抱包、融化冰淇淋瀑布、琉璃赤金巨龙、荧光水母章鱼、不对称炽天使金翼、热血日漫碎屏](media/showcase-v9-wild1.jpg)

![无框狂野破边第 2 组：巨型胖橘猫扒顶卷尾、暗黑哥特玫瑰荆棘、惊喜炸裂气球礼盒、浮世绘狂浪跃巨鲤、奶油蓬松小熊蝴蝶结、赛博机械巨爪](media/showcase-v9-wild2.jpg)

### 2. 双权限 1:1 实装对照 + 非盒子有机气泡挂件

左列为 **开放平台完整权限（真破框三件套 + 有机异形气泡）**，右列为 **普通用户单图（仅传 1 张图，画内拟破边 + 真实 3D 阴影）**：

![无框狂野破边双权限 1:1 对照实拍](media/showcase-v9-dual-wild.jpg)

### 3. 泡泡玛特盲盒 · 硬核浮夸机关 · 美食甜品 · 小红书爆款（百款节选）

![泡泡玛特六大材质盲盒系列](media/showcase-v8-popmart1.jpg)

![硬核浮夸机关与科技系列](media/showcase-v8-kinetic1.jpg)

![浮夸美食与甜品暴击系列](media/showcase-v8-food1.jpg)

> 前往 **[在线百款双权限交互画廊](https://mnbvcxzz1375.github.io/wechat-hongbao/)** 浏览全部 100 款（200 套），点击任意封面直接体验微信拆红包全流程动画并免费下载高清素材与 5 层 PSD。

---

## 微信平台权限要求对照

| 权限分级 | 微信平台准入条件 | 可上传素材与默认交付物 | 使用与费用 |
| :--- | :--- | :--- | :--- |
| **完整权限**<br>（开放平台 `cover.weixin.qq.com`） | **满足以下任意一项即可注册定制**：<br>1. 个人公众号有效粉丝 **≥ 100**<br>2. 个人视频号粉丝 **≥ 100**<br>3. 视频号绑定微信表情开放平台且专辑下载 **≥ 200 次**<br>4. 企业 / 组织认证的公众号或视频号（**无粉丝门槛**） | **默认全套自动生成**：<br>• `upload/封面图.jpg`（957×1278 ≤500KB）<br>• `upload/封面挂件.png`（1053×1746 ≤300KB）<br>• `upload/气泡挂件.png`（480×384 ≤300KB）<br>• `proof/分层源文件.psd`（5 层真 Adobe PSD）<br>• `optional/bubble-background.jpg`（720×264）<br>• `report.json` + `说明.txt` + `preview.html` | 电脑端开放平台提审，1 元/个（自用买 1 个即可给所有人发），支持批量发放，领用有效期 3 个自然月 |
| **普通用户**<br>（不达上述条件的用户） | **未满足上述粉丝数 / 表情下载量 / 企业认证门槛**的普通个人微信号 | **仅单张封面图**：<br>• `upload/封面图.jpg`（957×1278）<br>• **不支持**封面挂件与气泡挂件（通过画内拟破边 + 3D 阴影还原立体感） | 微信聊天页 `＋ → 红包 → 红包封面 → 制作我的封面`；**0 粉丝、0 认证、0 元免费自用**，有效期 3 个自然月 |

---

## 快速上手：让 AI 直接帮你出图与打包

### 方式一：给 AI Agent 安装本 Skill（自动出图 + 抠图 + 校验 + 三件套 + 5 层 PSD）

兼容 **Antigravity / Codex / Claude Code / Cursor / OpenClaw** 等所有支持 `SKILL.md` 的 AI Agent。需要 Node.js 20+。

**1. 下载并安装 Skill**

- **方式 A（推荐，直接下安装包）**：下载 [`dist/wechat-hongbao.zip`](https://raw.githubusercontent.com/mnbvcxzz1375/wechat-hongbao/main/dist/wechat-hongbao.zip) 解压到对应 Agent 的 `skills/` 目录。
- **方式 B（Git 克隆）**：

```sh
git clone https://github.com/mnbvcxzz1375/wechat-hongbao.git
# 按你使用的 Agent 任选其一复制：
cp -r wechat-hongbao/skills/wechat-hongbao ~/.gemini/antigravity/skills/
# Codex:       cp -r wechat-hongbao/skills/wechat-hongbao ~/.codex/skills/
# Claude Code: cp -r wechat-hongbao/skills/wechat-hongbao ~/.claude/skills/
# Cursor:      cp -r wechat-hongbao/skills/wechat-hongbao ~/.cursor/skills/

# 安装图片处理依赖并运行自检测试：
cd ~/.gemini/antigravity/skills/wechat-hongbao
npm ci --no-fund --no-audit
node scripts/test.mjs && node scripts/test-auto.mjs
```

**2. 直接跟 Agent 对话出图（支持纯文字或直接拖入宠物 / 照片 / 动漫图）**

```text
用 wechat-hongbao 帮我做一款【完整权限 / 普通用户】微信红包封面：
主题是【把我家胖橘猫做成扒在红包顶部偷看、长尾巴垂在右侧的立体破边，背景是深夜灯笼街与金黄鲷鱼烧】。
不要保守方框和空白纯黑底，做四边不对称有机破边 + 丰富景深背景，自动校验并输出三件套、5 层 PSD 与预览图。
```

本地单独补齐某作品的全套交付包（含 5 层真 PSD + 可选气泡底图 + 说明）：

```sh
node skills/wechat-hongbao/scripts/bundle.mjs <作品目录>
```

---

### 方式二：纯对话直接出图（豆包 / 通义千问 / ChatGPT / 即梦 / Gemini）

**不需要装任何插件或代码环境**，把下面对应模板复制到任意带生图能力的聊天 AI，把 `【...】` 替换成你的想法（或同时上传一张你的照片）即可直接出图：

<details open>
<summary><strong>📱 普通用户单图万能提示词（0 粉丝直接上传微信「制作我的封面」）</strong></summary>

```text
请生成一张 3:4 竖版高清微信红包封面图（严禁任何文字、数字、水印和界面按钮）：
1. 主体构图：画面中下部（高度 42%–82%）绘制【填入主题，例如：一只戴红色贝雷帽的毛绒胖橘猫抱着金元宝，或基于我上传的照片保留主角特征】，质感精致立体，主体底部贴近画面 80% 高度，方便与微信金色「开」按钮形成互动。
2. 丰富主题背景（不要空白纯黑底）：背景铺满契合主题的景深微缩世界（如暖光灯笼街、发光蘑菇森林、星光烟花 bokeh），但画面中上部 18%–36% 区域保持柔和深暗色调，确保微信浅金色昵称和祝福语清晰可读。
3. 内沿 3D 拟破边：在画面顶部与左右内沿叠加不对称的 3D 立体装饰元素（如耳朵、卷尾、飘带、花瓣、糖浆）并投下自然立体阴影，拒绝死板方框。
4. 底部融红：画面最底部 14% 自然过渡为暖朱红色光晕，无缝衔接微信底部红袋。
```

> 出图后直接存相册 → 打开微信聊天页 `＋ → 红包 → 红包封面 → 制作我的封面` 上传即可免费自用。

</details>

<details>
<summary><strong>🔓 完整权限双层无框破边提示词（生两张图后用本仓库脚本一键切三件套 + 5 层 PSD）</strong></summary>

```text
请分两次为我生成微信异形红包双层素材（均严禁出现任何文字与水印）：

【图 1 · 全出血底图（3:4 竖版）】
绘制无边框全出血的【填入主题】丰富景深场景，主角位于中下部 42%–82%，上方 16%–36% 柔和压暗衬托微信浅金祝福语，最底部 16% 自然过渡为朱红色。

【图 2 · 四边不对称破边挂件层（9:16 竖版）】
纯平 #FFFFFF 纯白背景，画面中央（宽 20%–80%、高 22%–84%）必须保持大片完全空白纯白镂空（不要直线矩形内框与对称木脚！），仅在四周外沿绘制极度夸张、左右不对称的 3D 破框元素：顶部占宽 90% 不对称探出，左右两侧各自独立攀爬或垂落元素，底部用浪花/云朵/尾巴/礼盒代替底座，边缘锐利、白底零投影。
```

拿到两张图后，运行本仓库一行命令即可自动抠图、避让微信安全区、生成三件套 + 5 层 PSD + 普通用户单图双版本：

```sh
node scripts/pack_wild_v9.mjs 图1底图.jpg 图2破边层.jpg 输出目录-完整权限 输出目录-普通用户 "你的祝福语"
```

</details>

---

## 仓库目录说明

```text
.
├── index.html                  # 百款双权限交互画廊（内置微信四段拆包动效 + 前端实时打包高清 ZIP 与 5 层 PSD）
├── skills/wechat-hongbao/      # 完整升级版 Agent Skill（含 psd.mjs / bundle.mjs / pack.mjs / 全套参考手册）
├── dist/wechat-hongbao.zip     # 一键可安装的 Skill 压缩包
├── assets/uploads/             # 全部 100 款 × 2 权限 = 200 套微信高清合规原图与自检报告
├── media/                      # 展示总览图与赞赏码
├── scripts/                    # 批量构建与无框破边打包工具链
├── Dockerfile & nginx.conf     # Google Cloud Run 一键静态容器部署配置
└── LICENSE                     # MIT 开源许可
```

---

## 开源致谢与许可

- 本项目基于 [**Return7-T/wechat-hongbao**](https://github.com/Return7-T/wechat-hongbao) 进行二次开发与大幅扩展，向原作者及所有贡献者致以诚挚感谢。
- 代码与文档沿用 [MIT License](LICENSE) 开源。所有示例仅供学习交流与本地测试，正式提审微信红包封面开放平台请务必使用本人原创或取得合法授权的素材，并遵守平台最新规范。

---

## 赞赏支持

如果这套 Skill、100 款双权限封面或在线拆包模拟器帮到了你，欢迎点个 **Star ⭐** 或请作者喝杯咖啡 ☕，支持持续更新更多高脑洞模板与 AI 工具！

| 微信支付（Andrew） | USDT（TRON / TRC20） |
| :---: | :---: |
| <img src="media/sponsor/wechat-pay.png" width="280" alt="微信支付赞赏码"> | <img src="media/sponsor/usdt-trc20.jpg" width="280" alt="USDT TRC20 收款码"> |
| 微信扫一扫赞赏支持 | 仅支持 TRON 资产<br>`TH7s1jHqdLMhbQwHaW2S7fGWJPXhfEQ9Hs` |
