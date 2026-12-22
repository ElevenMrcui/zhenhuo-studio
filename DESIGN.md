# DESIGN.md — 帧火 Web 工作台（ZhenHuo Studio）

## 1. 模式与定位（Gate 0.5 & Gate 2）

- **Mode**: `production`
- **Register**: `product-app`（实体门店短视频智剪工作台，非营销落地页；严禁 Bento 宣传块、双 CTA 大横幅、重复特性图标三栏）
- **Redesign Class**: `overhaul`（面向桌面大屏重构微信小程序「帧火」，打破手机端 5 个割裂底部 Tab 的局限，以任务流重组为 3 个清晰工作区）
- **Reference Anchors**:
  - 信息密度、顶栏秩序与键盘体验锚定 **Linear + Notion**（克制留白、清晰层级、零干扰）
  - 商家端大白话引导、容错表单与单主按钮层级锚定 **Shopify Polaris**
  - 品牌色与暖调纸感延续 **帧火小程序**（暖杏宣纸浅底 + 深焙炭墨文字 + 烈焰朱红主色）

## 2. 三大第一性原理落地契约

1. **用户第一性原理**：实体门店老板唯一诉求是「1 分钟内把门店照片与优惠做成可发抖音/视频号的竖屏成片」。因此全站围绕「选爆款 → 做视频（3 步向导 + 右侧实时成片监看）→ 导出发帖」单主轴构建，门店信息一次填写、全站自动代入。
2. **注意力第一性原理**：每个屏幕仅保留 **1 个视觉主角** 与 **1 个烈焰朱红主按钮**。
   - 「选爆款」采用左静右动分栏剧场（左侧安静的静态卡片清单，右侧唯一动态 9:16 实时舞台），杜绝多卡片同时闪烁。
   - 「做视频」采用「一次只展开当前 1 步」的渐进式 1→2→3 向导，已完成步骤折叠为 1 行可点击摘要，右侧固定 9:16 实时监看。
3. **用户傻瓜式操作原理**：
   - 全站大白话，零技术黑话（不出现 Canvas/FPS/编码/API/IndexedDB 等术语）。
   - 默认即最优：进入即带默认门店与完整可预览脚本，不上传照片也能先看效果；支持一次拖入多张照片自动按 4 个分镜填入并智能竖屏裁切。
   - 容错与可撤回：删除素材、删除成片均支持 5 秒「撤销」恢复；所有异步步骤展示明确进度与取消入口；空状态诚实呈现并给出一键起步引导（严格遵循零 Mock 铁律）。

## 3. 设计 Tokens（Gate 3 · OKLCH）

| Token | OKLCH Value | 用途 |
|---|---|---|
| `--bg` | `oklch(0.980 0.006 68)` | 应用主画布（暖杏宣纸白，非纯白） |
| `--surface` | `oklch(0.996 0.003 68)` | 卡片与面板底色 |
| `--surface-subtle` | `oklch(0.955 0.010 62)` | 次级容器、输入框浅底、未激活槽位 |
| `--surface-tint` | `oklch(0.960 0.024 40)` | 选中项淡暖高亮 |
| `--fg` | `oklch(0.205 0.014 42)` | 主文字（深焙炭墨，对比度 > 13:1） |
| `--fg-muted` | `oklch(0.465 0.014 48)` | 次级说明文字（对比度 > 5.8:1） |
| `--fg-subtle` | `oklch(0.555 0.012 52)` | 辅助标签与时间（对比度 >= 4.5:1） |
| `--border` | `oklch(0.902 0.010 60)` | 默认 1px 细描边 |
| `--border-strong` | `oklch(0.825 0.014 54)` | 悬停与聚焦边界 |
| `--accent` | `oklch(0.575 0.205 30)` | 帧火烈焰朱红主色（配白字对比度 > 4.6:1） |
| `--accent-hover` | `oklch(0.525 0.210 29)` | 主按钮悬停态 |
| `--accent-soft` | `oklch(0.945 0.036 38)` | 主色浅底胶囊 |
| `--stage-bg` | `oklch(0.155 0.012 38)` | 9:16 视频监看暗场舞台 |
| `--success` | `oklch(0.520 0.140 152)` | 成功与就绪态 |
| `--danger` | `oklch(0.545 0.195 25)` | 删除与错误警示态 |

### 字体（Typography）

- **Display / Headings**: `"Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif`（字重 `700 / 800`，紧凑字距 `-0.02em`）
- **Body**: `"Noto Sans SC", "Plus Jakarta Sans", "PingFang SC", sans-serif`（字重 `400 / 500 / 600`；禁止使用 Inter/Roboto/Arial）
- **Numeric**: `font-variant-numeric: tabular-nums`

### 间距 / 圆角 / 动效 / 无障碍

- **Spacing**: 4px 基准网格（`4 / 8 / 12 / 16 / 24 / 32px`）
- **Radius**: `10px`（按钮/输入框/标签）、`16px`（卡片/面板）、`24px`（9:16 舞台与弹窗）
- **Motion**: `120ms` 微反馈、`200ms` 常规切换、`320ms` 抽屉/弹窗；曲线 `cubic-bezier(0.22, 1, 0.36, 1)`；严格支持 `prefers-reduced-motion: reduce`
- **Accessibility**: WCAG 2.2 AA、`:focus-visible` 2px 清晰聚焦环、`>=44px` 核心交互热区、完整 `<header>/<nav>/<main>` 地标、每视图唯一 `<h1>`、所有输入框绑定 `<label>`、`aria-live="polite"` 状态播报、严禁使用 Emoji 充当 UI 图标（全部使用 Lucide Icons）。
