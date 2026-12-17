# 「人生重开 · 今日投胎」v3 全栈分支版 · 详细工程施工图

> 适用对象：独立开发者 / 全栈开发 Agent / 美术资产制作管线  
> 部署形态：前后端分离 Web 应用（手机竖屏优先，兼容 QQ / 微信内置浏览器）+ 自建云服务器（Docker Compose）+ AstrBot `.jrrp` 插件联动  
> 核心玩法变更：**不使用跨局动态降权机制**。采用「同一天固定运数天赋开局 → 玩家通过属性分配、关键节点抉择与隐藏剧情链主动分流 → 解锁 50+ 不同结局 + 大模型个性化终局评价」。

## 1. 总体架构与技术选型

### 1.1 系统架构拓扑

```text
QQ 群 (.jrrp)
   │  AstrBot 插件计算运数，生成带签名的免输链接 (Token)
   ▼
[Nginx 反向代理 / 静态资源 CDN]
   ├──► 前端 SPA (Vue 3 + TypeScript + Pinia + PixiJS v8)
   │      ├─ UI 层 (DOM)：入场、捏脸加点、选择卡、背包、图鉴、结局战报
   │      └─ 渲染层 (PixiJS WebGL)：4 层场景拼装器 + 12 层纸娃娃小人 + 粒子/昼夜滤镜
   │
   └──► 后端 API (FastAPI + Python 3.11)
          ├─ 鉴权与配额服务 (Token 校验 / QQ+MD5 兜底 / 每日 3 命)
          ├─ 人生叙事引擎 (选择驱动状态机 / Storylet 剧情链 / 55 结局判定)
          ├─ 大模型评价服务 (SSE 流式输出 / 结构化 JSON / 超时本地降级)
          ├─ PostgreSQL (用户、对局历史、结局图鉴)
          └─ Redis (每日次数、LLM 限流、内容热缓存)
```

### 1.2 核心技术栈清单

| 层级 | 选型 | 说明 |
|---|---|---|
| 前端框架 | Vue 3 + Vite + TypeScript + Pinia | 负责复杂交互界面、状态管理与路由，打包体积小 |
| 2D 渲染引擎 | PixiJS v8 | 负责场景 4 层拼装、12 层纸娃娃合成、Shader 昼夜/天气滤镜与帧动画，手机端 60fps |
| 后端框架 | FastAPI + Pydantic v2 + SQLAlchemy 2.0 | 与 AstrBot 同属 Python 生态，原生支持异步与 SSE 流式接口 |
| 数据库与缓存 | PostgreSQL 16 + Redis 7 | PG 用 `JSONB` 存相貌 DNA、对局轨迹与图鉴；Redis 管配额与接口限流 |
| 大模型接入 | OpenAI 兼容接口（推荐 DeepSeek-V3 / Qwen-Plus / Gemini Flash） | 单局仅在结局调用 1 次，成本约 ¥0.002–0.005/局 |
| 容器部署 | Docker Compose + Nginx | 单台 2C4G 云服务器即可流畅承载千人级日活 |

## 2. 完整游戏文件目录排布（Monorepo）

建议采用单一仓库管理前端、后端、内容数据、美术生图管线与机器人插件，避免数据定义不同步。

```text
life-restart-v3/
├─ README.md
├─ docker-compose.yml                # 一键编排 nginx + backend + postgres + redis
├─ .env.example                      # 环境变量模板（DB、Redis、LLM Key、Bot 共享密钥）
│
├─ frontend/                         # 前端项目 (Vue 3 + Vite + PixiJS v8)
│  ├─ index.html
│  ├─ package.json
│  ├─ tsconfig.json
│  ├─ vite.config.ts
│  ├─ public/
│  │  ├─ fonts/                      # 自托管字体子集（如 fusion-pixel-12.woff2）
│  │  └─ assets/                     # 构建后同步过来的压缩美术资源（见第 5 章）
│  │     ├─ scenes/                  # 36 张基础场景底图 (.webp/.png)
│  │     ├─ props/                   # 场景道具精灵图集 (props.png + props.json)
│  │     ├─ avatar/                  # 纸娃娃零件图集 (按部位拆包 + manifest.json)
│  │     ├─ icons/                   # 物品/属性/勋章图标图集 (icons.png + icons.json)
│  │     └─ ui/                      # 4 套皮肤 9 宫格边框与宝箱素材
│  └─ src/
│     ├─ main.ts
│     ├─ App.vue
│     ├─ api/                        # 后端请求封装（含 SSE 流式读取）
│     │  ├─ client.ts
│     │  ├─ game.ts
│     │  └─ llm.ts
│     ├─ stores/                     # Pinia 状态管理
│     │  ├─ auth.ts                  # QQ、Token、今日剩余次数
│     │  ├─ avatar.ts                # 相貌 DNA、魅力实时修饰参数
│     │  ├─ run.ts                   # 当前局年龄、属性、旗标、背包、事件流
│     │  └─ collection.ts            # 已解锁结局图鉴、历史战报
│     ├─ pixi/                       # PixiJS 渲染核心（与 Vue 解耦）
│     │  ├─ StageApp.ts              # 画布初始化、整数/高清缩放、昼夜心跳
│     │  ├─ SceneComposer.ts         # 4 层场景拼装器（底图+滤镜+道具槽+NPC）
│     │  ├─ AvatarRenderer.ts        # 12 层纸娃娃合成、7 阶段缩放、魅力修饰器
│     │  ├─ AnimController.ts        # 小人动作状态机（idle/walk/cheer/sad/work...）
│     │  ├─ FxManager.ts             # 飘字、物品掉落抛物线、升级光柱、天气粒子
│     │  └─ WeatherShaders.ts        # 昼夜滤色、雨雪、赛博扫描线、仙雾效果
│     ├─ audio/
│     │  └─ synth.ts                 # WebAudio 8-bit 合成音效（零音频文件，默认静音）
│     ├─ components/
│     │  ├─ HudBar.vue               # 红心血量、4 属性格、年龄进度条
│     │  ├─ ChoiceCard.vue           # 多选项选择卡（支持 2–4 选项、条件锁提示）
│     │  ├─ InventoryModal.vue       # 16 格人生背包弹窗
│     │  ├─ LevelUpOverlay.vue       # 跨阶段 / 切世界线变身演出
│     │  ├─ SharePoster.vue          # Canvas 合成可保存/发群的结局长图
│     │  └─ minigames/               # 6 个单手小游戏组件
│     │     ├─ ZhuazhouGame.vue      # 1 岁抓周拖拽
│     │     ├─ SprintGame.vue        # 10 岁运动会连点
│     │     ├─ GaokaoGame.vue        # 18 岁高考答题
│     │     ├─ BlindDateGame.vue     # 28 岁相亲对话
│     │     ├─ BargainGame.vue       # 32 岁买房砍价
│     │     └─ ThunderGame.vue       # 修仙线渡雷劫躲雷
│     └─ views/
│        ├─ GateView.vue             # S0 入场页（Token 自动登录 / 手动输入）
│        ├─ TalentView.vue           # S1 宝箱开启与天赋揭晓
│        ├─ CreateCharView.vue       # S2 捏脸随机 + 属性分配（拖动魅力实时变脸）
│        ├─ PlayView.vue             # S3 主游戏画面
│        ├─ EndingView.vue           # S4 结局墓碑/特殊图 + 相册 + 背包 + AI 锐评
│        └─ CodexView.vue            # S5 结局图鉴与今日三局战报回看
│
├─ backend/                          # 后端项目 (FastAPI)
│  ├─ Dockerfile
│  ├─ requirements.txt
│  ├─ app/
│  │  ├─ main.py                     # FastAPI 入口、CORS、启动预加载内容库
│  │  ├─ config.py                   # Pydantic Settings
│  │  ├─ db/
│  │  │  ├─ session.py               # AsyncSession (PostgreSQL)
│  │  │  ├─ models.py                # ORM 模型
│  │  │  └─ redis.py                 # Redis 客户端
│  │  ├─ routers/
│  │  │  ├─ auth.py                  # /api/auth/verify, /api/auth/token
│  │  │  ├─ run.py                   # /api/run/start, /step, /choice, /minigame, /finish
│  │  │  ├─ review.py                # /api/run/{id}/ai-review (SSE 流式接口)
│  │  │  └─ codex.py                 # /api/codex/endings, /api/codex/today
│  │  ├─ engine/                     # 核心游戏逻辑（纯 Python，无 HTTP 依赖，可离线跑模拟）
│  │  │  ├─ loader.py                # 启动时加载并校验 content/ 全部 JSON
│  │  │  ├─ conditions.py            # 结构化条件求值器（禁止 eval）
│  │  │  ├─ state.py                 # 单局运行态（属性、flags、routes、storylets、items）
│  │  │  ├─ runner.py                # 逐年推进、选择结算、剧情链推进、死亡判定
│  │  │  ├─ template_fill.py         # 参数化模板事件变量填充
│  │  │  ├─ ending_resolver.py       # 55+ 结局优先级匹配与评分计算
│  │  │  └─ avatar_gen.py            # 高随机相貌 DNA 生成与校验
│  │  └─ services/
│  │     ├─ jrrp_verifier.py         # 复刻插件 MD5 算法 & HMAC Token 验签
│  │     └─ llm_reviewer.py          # 压缩人生轨迹、拼 Prompt、调 LLM、超时兜底
│  └─ migrations/                    # Alembic 数据库迁移脚本
│
├─ content/                          # 独立内容仓库（策划/文案只改这里）
│  ├─ talents.json                   # 100 个天赋（1 黑 ~ 100 彩）
│  ├─ origins.json                   # 初始出身背景（可选或开局二选一）
│  ├─ choices/                       # 关键抉择节点（按阶段拆文件，方便维护）
│  │  ├─ childhood.json              # 1–12 岁节点
│  │  ├─ youth.json                  # 13–25 岁节点
│  │  ├─ adulthood.json              # 26–59 岁节点
│  │  ├─ senior.json                 # 60+ 岁节点
│  │  └─ worlds.json                 # 修仙 / 星际 / 异世界专属节点
│  ├─ storylets/                     # 30–40 条独立隐藏故事链（每条一个文件，清晰不打架）
│  │  ├─ band_underground.json       # 例：地下乐队奇遇链
│  │  ├─ stock_rollercoaster.json    # 例：股海沉浮链
│  │  ├─ folklore_mountain.json      # 例：山村异闻链
│  │  └─ ...                         # 其余隐藏链
│  ├─ events/                        # 普通事件、极端属性事件、死亡事件与模板池
│  │  ├─ normal_0_5.json
│  │  ├─ normal_6_12.json
│  │  ├─ normal_13_18.json
│  │  ├─ normal_19_25.json
│  │  ├─ normal_26_40.json
│  │  ├─ normal_41_60.json
│  │  ├─ normal_61_plus.json
│  │  ├─ extreme_stats.json          # 极端加点反差事件（如高颜低智、满财低体）
│  │  ├─ templates.json              # 150+ 参数化事件模板 + 变量词库
│  │  ├─ daily_ticker.json           # 各阶段日常滚动短句
│  │  ├─ death.json                  # 死因池
│  │  └─ world_*.json                # 三大世界线专属事件
│  ├─ endings.json                   # 55+ 结局定义（条件、称号、专属画面、保底墓志铭）
│  ├─ items.json                     # 60–80 个人生物品（含被动效果与触发剧情链钥匙）
│  ├─ scenes.json                    # 36 个底图槽位坐标 + 500+ 场景组合预设表
│  ├─ avatar_parts.json              # 相貌零件元数据（层级、魅力档位权重、色板）
│  └─ ui_text.json                   # 全部界面固定文案
│
├─ art-pipeline/                     # 美术离线生图与打包工作流（不部署到生产环境）
│  ├─ prompts/
│  │  ├─ scenes_prompts.yaml         # 36 张基础底图完整提示词
│  │  ├─ props_prompts.yaml          # 100 个透明道具提示词
│  │  ├─ avatar_spec.yaml            # 纸娃娃零件绘制规范与锚点表
│  │  └─ icons_prompts.yaml          # 80 个图标提示词
│  ├─ workflows/                     # ComfyUI JSON 工作流（底图流、道具去背流）
│  ├─ raw/                           # AI 原始出图（加入 .gitignore）
│  └─ scripts/
│     ├─ process_scenes.py           # 裁剪对齐地平线、统一色板、转 WebP/PNG
│     ├─ process_props.py            # 自动去背、裁白边、按锚点打包精灵图集
│     └─ pack_atlas.py               # 生成 PixiJS 可直接加载的 JSON 图集
│
├─ bot-plugin/                       # AstrBot 插件联动补丁
│  └─ life_restart_link.py           # 生成 HMAC 签名入场链接 + 群内天赋卡片
│
├─ deploy/
│  └─ nginx.conf                     # 静态缓存 + /api 转发 + SSE 关闭缓冲配置
│
└─ tools/                            # 内容质检与平衡测试脚本
   ├─ validate_text.py               # 文案禁词与字数长度校验（必须 0 警告）
   ├─ check_reachability.py          # 静态图分析：检查死链、未定义 flag、不可达结局
   └─ simulate_paths.py              # 模拟不同加点与选择组合，输出 55 结局可达率报告
```

## 3. 选择驱动的叙事与多结局引擎（无动态降权）

放弃跨局动态降权后，**「同一天同一天赋，玩 3 遍打出 3 种截然不同的结局」**完全由玩家自己的**开局加点 + 关键抉择 + 剧情链选择**决定。

### 3.1 四层分流机制（如何让一个开局裂变出几十条路）

1. **第一层分流：开局属性分配与出身抉择（0 岁）**
   - 玩家拿到今日固定天赋后，分配 100 点属性（颜值/智力/体质/家境）。不同的加点策略直接决定中后期能看到的**属性锁选项**（例如 `智力 ≥ 65` 才会在选择卡里解锁「走科研竞赛」或「自主研发」按钮）。
   - 1 岁抓周小游戏 + 6 岁兴趣班选择，直接打下首批核心 `flags`（例如 `flag:piano`、`flag:olympiad`、`flag:street_smart`）。
2. **第二层分流：12–15 个主干关键抉择节点（Choice Nodes）**
   - 不再只是简单的二选一，关键节点支持 **2–4 个选项**（基础 2 项常驻，满足特定属性、天赋、物品或前置 `flag` 时，额外亮出第 3、4 个金色/紫色隐藏选项）。
   - 例：18 岁高考节点，基础选项为「按分数报志愿」「复读一年」，若持有 `flag:band_member` 会亮出「退学组乐队南下」，若家境 ≥ 70 会亮出「出国留学」，若持有「残破剑谱」会亮出「弃考进深山寻道」。
3. **第三层分流：30–40 条独立剧情链（Storylets）**
   - 剧情链是包含 **4–10 个连续步骤**的迷你剧本，独立存放在 `content/storylets/`。
   - 当玩家在某次选择中做出特定决定（或达成特定属性组合），该剧情链进入 `active` 状态。此后每隔 1–3 年自动插入该剧情链的下一步，且链内包含 **决定结局走向的关键二选一**（比如「坚持初心 vs 拿资本投资」「独自扛下 vs 举报合伙人」）。
   - 同一局允许最多同时激活 2 条剧情链，避免剧情过于杂乱。
4. **第四层分流：极端属性事件 + 模板随机事件**
   - 常规年份填充主干事件、极端属性反差事件和槽位模板事件，确保即便前期走同一条路，沿途的日常细节和突发奇遇依然充满变化。

### 3.2 核心数据结构（JSON Schema 规范）

#### 1. 关键抉择节点（`content/choices/*.json`）
```json
{
  "id": "CHOICE_23_CAREER",
  "age": 23,
  "world": "normal",
  "title": "毕业十字路口",
  "scene_preset": "campus_gate_dusk",
  "prompt": "学位服刚脱下来，手机里躺着三条完全不同的消息。",
  "options": [
    {
      "id": "opt_civil",
      "label": "回老家考公",
      "style": "green",
      "require": [],
      "check": { "attr": "INT", "dc": 45, "tag": "exam" },
      "on_success": {
        "text": "笔试面试双第一，你捧上了铁饭碗。",
        "effect": { "SPR": 10, "MNY": 5 },
        "add_flags": ["job_civil_servant"],
        "set_route": "civil",
        "give_item": "thermos_early"
      },
      "on_fail": {
        "text": "差了零点五分进面，你决定先找份班上。",
        "effect": { "SPR": -8 },
        "add_flags": ["exam_failed_23"]
      }
    },
    {
      "id": "opt_startup",
      "label": "跟学长去车库创业",
      "style": "orange",
      "require": [{ "any": [{ "attr": "INT", "op": ">=", "value": 55 }, { "attr": "MNY", "op": ">=", "value": 50 }] }],
      "on_success": {
        "text": "你们租了间没窗户的地下室，写下了第一行代码。",
        "effect": { "MNY": -10, "SPR": 12 },
        "start_storylet": "tech_startup_chain",
        "set_route": "entrepreneur"
      }
    },
    {
      "id": "opt_band_tour",
      "label": "背上吉他去全国巡演",
      "style": "purple",
      "hidden_until_met": true,
      "require": [{ "flag": "band_formed" }],
      "on_success": {
        "text": "你们买了一辆二手面包车，第一站开往成都。",
        "effect": { "MNY": -15, "SPR": 20 },
        "start_storylet": "band_underground"
      }
    }
  ]
}
```

#### 2. 剧情链（`content/storylets/band_underground.json`）
```json
{
  "id": "band_underground",
  "name": "地下乐队传奇",
  "max_concurrent": 1,
  "steps": [
    {
      "step": 1,
      "delay_years": [1, 2],
      "scene_preset": "livehouse_night",
      "text": "台下只有七个观众，其中四个是场地保安。",
      "effect": { "SPR": 5, "MNY": -5 },
      "next_step": 2
    },
    {
      "step": 2,
      "delay_years": [2, 3],
      "type": "choice",
      "scene_preset": "studio_neon",
      "prompt": "一档爆款音综递来合约，要求把你的主打歌改成口水歌。",
      "options": [
        {
          "id": "sell_out",
          "label": "签！先恰饭再谈理想",
          "on_success": { "effect": { "MNY": 35, "SPR": -10 }, "add_flags": ["band_commercial"], "next_step": 3 }
        },
        {
          "id": "stay_indie",
          "label": "撕掉合同，继续唱自己的",
          "on_success": { "effect": { "SPR": 15, "CHR": 10 }, "add_flags": ["band_pure"], "next_step": 4 }
        }
      ]
    }
  ]
}
```

### 3.3 55 个结局矩阵规划（`content/endings.json`）

结局按「优先级」从高到低匹配，保证玩家辛辛苦苦走出的隐藏选择不会被普通评级结局覆盖：

| 结局大类 | 数量 | 优先级 | 典型结局示例 |
|---|---:|---:|---|
| **特殊彩蛋与 100 号重开线** | 6 | 100 | 两世为人、孤星长寿（1号黑天赋）、百岁铁人、天选锦鲤王、抓周定终身、一事无成但极乐 |
| **三大隐藏世界线结局** | 9 | 90 | 修仙（白日飞升 / 心魔入魔 / 散修坐化）、星际（银河议长 / 星海流浪者 / 归乡老人）、异世界（屠龙勇者 / 魔王合伙人 / 史莱姆之友） |
| **独立隐藏奇遇链结局** | 12 | 80 | 摇滚教父、地下传奇、股神神话、天台风云、深山守夜人、AI 造物主、非遗传承人、跨国大亨、环球航海家、民俗怪谈记录者、顶流塌房又翻红、神秘遗产继承人 |
| **职业巅峰结局** | 12 | 60 | 诺奖得主、代码宗师、厅级干部、商业巨头、影帝/影后、奥运冠军、三甲名医、金牌律师、畅销书作家、米其林主厨、电竞世界冠军、知名画师 |
| **职业翻车与现实转折结局** | 8 | 50 | 负债跑路人、全职儿女、中年转行送外卖、考公钉子户、大厂毕业开奶茶店、佛系包租公、铁饭碗躺平王、自由职业数字游民 |
| **极端属性与通用评级结局** | 8 | 10 | 靠脸吃饭的传说（高颜低智）、钞能力玩家、孤独天才、平凡而温暖的一生（S/A/B/C/D 兜底） |
| **合计** | **55** | — | 全部录入个人「结局图鉴」，未解锁显示剪影与解锁线索 |

## 4. 高随机性相貌系统（捏属性联动魅力值）

### 4.1 设计目标
- 每次开局生成独一无二的 **Avatar DNA**，在「属性分配页」支持点击「换张脸」免费重随机。
- 玩家拖动 **魅力值（`CHR`）** 滑块时，不改变角色的基因底子（例如不会把单眼皮女孩突然变成大胡子壮汉），而是实时改变五官和谐度、发型打理状态、眼神高光、皮肤瑕疵和氛围特效。

### 4.2 Avatar DNA 结构与 12 层渲染顺序

PixiJS `AvatarRenderer` 严格按以下 12 层从下到上合成（单帧逻辑画布建议 **64×96** 高清像素风或 **256×384** Q 版手绘风，脚底中心为锚点）：

| 层级 | 图层名 | 决定来源 | 随机/动态规则 |
|---:|---|---|---|
| 1 | `aura_back` | 魅力 / 世界线 | `CHR ≥ 85` 出现柔光/星屑光环；修仙线出现剑气/阵法 |
| 2 | `shadow` | 固定 | 脚底椭圆像素阴影 |
| 3 | `hair_back` | DNA + 年龄 | 15 种后发 × 12 种发色（50 岁渐灰，70 岁变白） |
| 4 | `body` | 阶段 + 体质 | 7 个年龄阶段底版；青年/中年按 `STR` 分瘦/匀称/壮/发福 4 档 |
| 5 | `outfit_bottom` | 阶段 / 职业 / 路线 | 默认阶段下装，进入职业或世界线后替换 |
| 6 | `outfit_top` | 阶段 / 职业 / 家境 | 默认上装；`MNY ≥ 80` 自动切换高定配色纹理 |
| 7 | `head_base` | DNA | 6 种脸型 × 8 种肤色 |
| 8 | `face_marks` | DNA + 魅力 | 雀斑、泪痣、酒窝、疤痕；`CHR < 20` 概率叠加黑眼圈/痘痘 |
| 9 | `eyes_brows` | DNA + 魅力 + 快乐 | 15 种眼型 × 10 种眉形；`SPR` 控制默认开心/平静/丧气；`CHR ≥ 65` 叠加精致高光层 |
| 10 | `nose_mouth` | DNA + 动作 | 8 种鼻型 × 10 种嘴型，说话/开心/哭泣时切动作帧 |
| 11 | `hair_front` | DNA + 魅力 | 15 种前刘海；`CHR < 20` 强制启用「凌乱呆毛变体」，`CHR ≥ 65` 启用「高光顺滑变体」 |
| 12 | `accessories_hand` | 属性 / 年龄 / 物品 | `INT ≥ 70` 戴眼镜；75 岁手持拐杖；职业道具（笔记本、保温杯、吉他、飞剑） |

```json
{
  "seed": 8492017,
  "gender_style": "neutral_a",
  "skin_palette": 3,
  "hair_color": 5,
  "eye_color": 2,
  "face_shape": "oval_02",
  "hair_front": "fringe_09",
  "hair_back": "long_04",
  "eyes": "almond_11",
  "brows": "soft_03",
  "nose": "small_02",
  "mouth": "smile_05",
  "marks": ["tear_mole_left"]
}
```

### 4.3 魅力值（`CHR`）实时修饰规则表

| 魅力区间 | 名称 | 渲染器实时调整项 |
|---|---|---|
| 0–19 | 抽象潦草 | 启用 `messy` 发型变体、关闭瞳孔高光、眼距/嘴部微调夸张偏移、叠加随机黑眼圈或痘痘 |
| 20–39 | 朴素路人 | 标准基础零件、无高光、低饱和度默认衣色 |
| 40–64 | 清秀顺眼 | 开启基础瞳孔高光、清理负面皮肤贴图、衣服配色正常明亮 |
| 65–84 | 颜值出众 | 启用 `styled` 精致发型与发丝高光、增加睫毛与腮红层、瞳孔双高光 |
| 85–100 | 自带滤镜 | 开启 `aura_back` 柔和星光/花瓣粒子特效、面部柔光提亮、解锁高颜专属配饰 |

## 5. 美术资产清单与 AI 生图施工表

**核心原则**：严禁在游戏运行时调用 AI 实时生图。所有视觉资产全部在**开发期离线批量生成 + 统一后处理打包**，运行时通过 **4 层场景拼装器** 组合出数百个不同场景。

### 5.1 画风与分辨率规格（二选一，建议定死后再开生图）

| 方案 | 画风定位 | 场景画布尺寸 | 角色单帧尺寸 | 优点 |
|---|---|---|---|---|
| **方案 A（推荐）** | **高清像素风（HD-2D / 泰拉瑞亚升级版）** | 逻辑 270×480，导出 540×960 | 48×72 | 延续 v2 基因，像素量化后 AI 生图瑕疵几乎看不出来，最容易统一画风 |
| **方案 B** | **Q 版手绘 / 现代休闲手游风** | 逻辑 390×844，导出 780×1688 | 192×288 | 捏脸五官细节更丰富，魅力变化更直观，但需要更严格的 LoRA 风格锁定 |

下面清单以 **9:16 竖屏、地平线统一固定在画面下方 20% 处** 为标准（无论选方案 A 还是 B 均通用）。

### 5.2 需要 AI 生成的资源总清单（共 4 大类）

#### A. 基础场景底图清单（共 36 张，空场景、无人物、无文字商标）

每张底图在 `scenes.json` 中标定 4 个道具锚点坐标（`slot_left`、`slot_center_back`、`slot_right`、`slot_ceiling`）。

| 分类 | 数量 | `scene_id` 与画面内容清单 |
|---|---:|---|
| **家庭与居住** | 7 | `hospital_birth`（产房）、`home_village`（乡下老院子）、`home_old_apt`（90年代筒子楼）、`home_modern`（现代单元客厅）、`home_villa`（独栋别墅大厅）、`rent_room`（城中村/小出租屋）、`home_new`（精装新房阳台） |
| **校园与成长** | 6 | `kindergarten`（幼儿园活动室）、`primary_playground`（小学操场）、`middle_classroom`（中学教室）、`exam_hall`（考场/教室特写）、`univ_dorm`（大学宿舍）、`univ_campus`（大学林荫道/校门） |
| **职场与商业** | 7 | `office_cubicle`（开放式格子间）、`office_ceo`（高层落地窗总裁室）、`gov_office`（体制内机关办公室）、`garage_startup`（创业地下室/车库）、`factory_workshop`（工厂/技工车间）、`hospital_ward`（医院病房/诊室）、`court_meeting`（会议室/谈判厅） |
| **城市与休闲** | 9 | `old_street`（老街胡同）、`night_market`（夜市大排档）、`cbd_street`（繁华金融街）、`livehouse`（地下音乐现场/酒吧）、`cyber_cafe`（老式网吧/电竞房）、`park_chess`（公园凉亭象棋摊）、`seaside`（海边栈道）、`airport_station`（高铁站/机场大厅）、`cemetery_hill`（安静山坡墓园） |
| **隐藏世界线** | 7 | `xiuxian_mountain`（云雾仙山）、`xiuxian_sect`（宗门大殿/洞府）、`xiuxian_thunder`（渡劫雷云祭坛）、`star_bridge`（星舰舰桥）、`star_colony`（外星基地）、`isekai_town`（奇幻冒险者小镇）、`isekai_demon_castle`（魔王城大殿） |

**底图生图通用后缀模板（ComfyUI / Flux / SDXL）**：
> `[具体场景英文描述], 2D side-view game background, unified style with clean outlines and warm lighting, flat walkable ground line strictly at the bottom 20% of the frame, empty room/place, NO characters, NO people, NO text, NO UI, NO brand logos, NO flags, 9:16 vertical aspect ratio.`

#### B. 场景道具贴图清单（共 96 个透明底 PNG，打包进 2 张精灵图集）

通过往 36 张底图里动态塞入道具，配合 **6 种代码滤镜（白天 / 黄昏 / 夜晚 / 雨天 / 下雪 / 怀旧泛黄）**，轻松拼出 **500+ 种视觉完全不同的事件场景**。

| 道具分类 | 数量 | 具体清单示例 |
|---|---:|---|
| 家庭生活与成长 | 20 | 婴儿床、抓周红布、老式CRT电视、奖状墙、作业堆、游戏机、行李箱、婚纱照、搬家纸箱、按摩椅、轮椅、老式收音机、花盆、婴儿推车、麻将桌、春联灯笼、蛋糕桌、外卖堆、吉他架、画架 |
| 职场与财富状态 | 20 | 三连屏电脑、泡面塔、咖啡机、打卡机、红头文件柜、股票K线大屏、银行催款单、豪车车头、破旧电动车、直播补光灯与麦克风、工地安全帽架、手术灯、实验烧杯台、奖杯陈列柜、合同堆、破产封条、奶茶摊车、外卖箱、金条保险柜、地球仪 |
| 宠物与陪伴元素 | 10 | 橘猫、中华田园犬、柯基、猫爬架、鱼缸、鸟笼、扫地机器人、盆栽多肉、自行车、露营帐篷 |
| 情感与社交道具 | 16 | 情书信箱、玫瑰花束、相亲咖啡桌、婚戒盒、房产证展台、录取通知书立牌、体检报告架、彩票机、舞台聚光灯、电影摄影机、领奖台、红毯背景板、象棋残局、太极扇、广场舞音响、旅游路标 |
| 隐藏世界线道具 | 30 | 炼丹炉、剑冢石碑、灵石堆、仙鹤、聚灵阵、渡劫天雷柱、全息星图、休眠舱、激光炮台、外星晶体、机甲腿、传送门、任务布告栏、宝箱堆、史莱姆群、魔法阵、魔王王座、屠龙剑架、民俗红灯笼、古旧牌坊、山神庙香炉等 |

#### C. 角色纸娃娃零件清单（约 180–200 个透明底组件）

**重要施工建议**：角色零件**不要纯靠 AI 散装乱生**（因为 AI 很难保证 15 个发型和 6 个脸型严丝合缝对齐）。标准做法是：
1. 先用 AI 生成 1 张**标准姿势比例模板图**（T-Pose 或正侧面标准站姿），定死头部中心坐标 `(cx, cy)` 和肩线位置。
2. 制作统一画布尺寸的透明网格模板，由 AI 局部重绘（Inpainting）或像素画师/工具（如 Aseprite）按模板对齐拆分零件，最后由 `art-pipeline/scripts/pack_atlas.py` 自动打包成图集。

| 零件类目 | 数量 | 说明 |
|---|---:|---|
| 基础身体底版 | 13 | 婴儿(1)、幼儿(1)、儿童(1)、少年(1)、青年(瘦/中/壮/胖 4)、中年(瘦/中/壮/胖 4)、老年(1)；每套含 `idle/walk/cheer/sad` 基础帧 |
| 脸型与五官 | 49 | 脸型(6)、眼型(15)、眉形(10)、鼻型(8)、嘴型(10) |
| 发型（前+后） | 45 | 前刘海(15) + 后发(15) + 凌乱/精致特殊变体(15)，颜色通过 PixiJS 着色器或调色板置换实现 12 色，无需重复画 |
| 面部特征与配饰 | 25 | 雀斑/泪痣/酒窝/黑眼圈/胡茬/伤疤/眼镜(4种)/墨镜/耳环/帽子/耳机/口罩等 |
| 服装套装 | 28 | 7 阶段默认装(7) + 12 职业装(公务员、程序员、大厂、医生、明星、运动员、科学家、老板、乐手、外卖员、工人、高定富豪) + 9 世界线/奇遇装（道袍、魔修袍、宇航服、星际礼服、勇者甲、黑袍、民俗衣、摇滚皮衣、病号服） |
| 手持物与特效 | 20 | 拐杖、保温杯、笔记本、吉他、飞剑、光剑、木剑、法杖、话筒、奖杯、书本、公文包、魅力光环粒子等 |

#### D. UI 与背包物品图标清单（约 80 个图标）
- **背包物品图标（64 个）**：统一 32×32（或 64×64）正方形透明底，覆盖抓周、学业、职场、情感、奇遇、世界线道具。
- **HUD 与系统图标（16 个）**：红心（满/半/空）、颜值镜、智力书、家境币、快乐笑脸、4 种宝箱（破木/铁/金/彩虹）、结局勋章底框。

### 5.3 离线美术处理管线（`art-pipeline/scripts/`）

1. **`process_scenes.py`**：读取 `raw/scenes/` → 按 9:16 居中裁切并核验地平线位置 → 若选像素风则执行 `PIL.Image.quantize(colors=64)` 统一色板 → 压缩输出 WebP（单张控制在 35–60KB，36 张合计 < 2MB）。
2. **`process_props.py`**：调用开源去背模型（如 `rembg`）抠掉白底 → 裁剪多余透明边缘并记录相对锚点 → 写入 `props_manifest.json`。
3. **`pack_atlas.py`**：使用 MaxRects 算法将散装道具、图标和角色零件分别打成 `2048×2048` 以内的 PixiJS Spritesheet JSON，减少前端 HTTP 请求数（全站图片请求控制在 10 个以内）。

## 6. 数据库、后端接口与大模型终局评价设计

### 6.1 PostgreSQL 核心表结构

```sql
-- 1. 用户表（以 QQ 号为主键）
CREATE TABLE users (
    qq VARCHAR(20) PRIMARY KEY,
    nickname VARCHAR(64),
    skin VARCHAR(20) DEFAULT 'forest',
    unlocked_endings JSONB DEFAULT '[]'::jsonb,   -- 已解锁的结局 ID 列表
    unlocked_storylets JSONB DEFAULT '[]'::jsonb, -- 已触发过的隐藏故事线
    total_runs INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 单局人生记录表
CREATE TABLE game_runs (
    id UUID PRIMARY KEY,
    qq VARCHAR(20) REFERENCES users(qq),
    play_date DATE NOT NULL,                      -- Asia/Shanghai 当天日期
    run_index SMALLINT NOT NULL,                  -- 今日第 1/2/3 局
    talent_id SMALLINT NOT NULL,                  -- 1-100 今日运数天赋
    avatar_dna JSONB NOT NULL,                    -- 开局随机相貌 DNA
    init_stats JSONB NOT NULL,                    -- 玩家分配的初始属性
    final_stats JSONB,                            -- 终局属性
    final_age SMALLINT,
    world_line VARCHAR(20) DEFAULT 'normal',
    ending_id VARCHAR(50),                        -- 结算的 55 结局之一
    grade VARCHAR(5),                             -- SSS / SS / S / A / B / C / D
    score INT,
    key_timeline JSONB DEFAULT '[]'::jsonb,       -- 关键转折事件（给相册和 LLM 用）
    inventory JSONB DEFAULT '[]'::jsonb,          -- 本局获得的物品 ID 列表
    ai_review JSONB,                              -- 大模型生成的评价、外号与墓志铭
    status VARCHAR(20) DEFAULT 'playing',         -- playing / finished
    created_at TIMESTAMPTZ DEFAULT NOW(),
    finished_at TIMESTAMPTZ
);

CREATE INDEX idx_runs_qq_date ON game_runs(qq, play_date);
```

### 6.2 核心 REST & SSE 接口设计

| 方法与路径 | 作用 | 关键请求/响应 |
|---|---|---|
| `POST /api/auth/verify` | 入场鉴权 | 支持传 `token`（AstrBot 签名免输）或 `{qq, jrrp}`（MD5 复算），返回 JWT、今日天赋详情、剩余次数 |
| `POST /api/run/avatar/roll` | 随机生成相貌 | 返回一份全新的 `avatar_dna` JSON，前端实时渲染 |
| `POST /api/run/start` | 确认加点并开局 | 扣减今日 1 次配额（Redis 原子自增防并发连点），写入 `game_runs`，返回 `run_id` 与初始状态 |
| `POST /api/run/{id}/advance` | 推进年份 | 后端跑引擎直到遇到「关键选择卡 / 小游戏 / 升级变身 / 死亡」，**一次批量返回这几年的事件列表**（减少网络往返，前端按节奏播放动画） |
| `POST /api/run/{id}/decide` | 提交选择或小游戏结果 | 接收 `{node_id, option_id}` 或 `{minigame_id, score}`，后端结算判定、更新 `flags`/`storylets` 并返回结果事件 |
| `GET /api/run/{id}/ai-review` | **SSE 流式获取大模型评价** | 结局时调用，流式推送 `persona_tag`、`commentary`、`epitaph`、`next_life_hint` 并持久化到 `game_runs.ai_review` |
| `GET /api/codex` | 获取图鉴与今日战报 | 返回 55 结局解锁进度 + 今日已完成对局摘要 |

> **关键性能设计**：`POST /advance` 不是「每 1 岁发一次 HTTP 请求」，而是后端一口气算到下一个需要玩家交互的节点（比如从 1 岁算到 6 岁兴趣班选择卡，打包返回 5 年的事件数组），前端用定时器逐年播动画和气泡。这样一局 80 岁只需要发 **10–15 次请求**，服务器压力极低且前端零卡顿。

### 6.3 大模型终局评价方案（Prompt 与降级）

#### 1. 传给大模型的压缩上下文（约 450 tokens）
```json
{
  "talent": "过目不忘（蓝·51）",
  "appearance": "白发、戴眼镜、高颜值清瘦老人",
  "stats_summary": "颜值 72→78, 智力 45→86, 体质 20→0, 家境 15→64, 快乐 25→70",
  "lifespan": 82,
  "world": "normal",
  "ending": "地下传奇（S级）",
  "key_choices": [
    "1岁抓周选了玩具吉他",
    "18岁放弃报志愿，背着吉他南下巡演",
    "26岁拒绝了音综把主打歌改成口水歌的合同",
    "35岁独立专辑意外爆火，买下老街一间排练房",
    "60岁退休后在公园教小朋友弹吉他"
  ],
  "items": ["抓周吉他", "破旧面包车钥匙", "黑胶母带", "老街房本"],
  "death_cause": "在排练房的沙发上听着黑胶睡着了"
}
```

#### 2. System Prompt 约束规范
- 角色设定：你是一位嘴毒心软、观察极细的「人生档案评议员」。
- 强约束：
  1. 必须至少点名引用输入数据里的 **3 个具体事件或物品**，禁止写放之四海而皆准的空话和鸡汤。
  2. 严格禁止使用破折号、说教口吻、以及「游戏」「玩家」「模拟」等出戏词。
  3. 必须返回严格 JSON：`{"persona_tag": "4-8字外号", "commentary": "120-160字总评", "epitaph": "25字内墓志铭", "next_life_hint": "结合本局未选分支的一句下辈子提示"}`。
- **降级与风控**：
  - 同一 `run_id` 只允许生成 1 次，结果存入数据库，刷新页面直接读库不重复花钱。
  - Redis 限制单用户每分钟最多请求 2 次；若大模型超时（> 8 秒）或返回格式非法，自动回退读取 `endings.json` 中对应结局的预置评语与墓志铭。

### 6.4 AstrBot `.jrrp` 插件对接

在 `bot-plugin/life_restart_link.py` 中与后端共享一个 `APP_SECRET`：
1. 玩家在群里发 `.jrrp` 算出 `roll`（1–100）和当天上海日期 `YYYYMMDD`。
2. 构造载荷 `payload = f"{qq}:{YYYYMMDD}:{roll}"`，计算 `sig = hmac_sha256(APP_SECRET, payload)[:16]`。
3. 拼出链接 `https://你的域名/?q={qq}&d={YYYYMMDD}&r={roll}&s={sig}`，附在群聊回复卡片底部。
4. 前端打开链接后把参数交给 `/api/auth/verify` 验签，通过即跳过输入框直达 S1 宝箱页；如果玩家直接打开主域名，则显示手动输入 QQ 号和运数的表单，后端用原版 `md5(qq + YYYYMMDD)` 校验。

## 7. 开发里程碑与质量验收

### 7.1 六阶段施工排期

| 阶段 | 核心交付物 | 验收标准 |
|---|---|---|
| **M1 工程骨架与鉴权** | Docker Compose 环境、FastAPI + PG/Redis、Vue 3 + PixiJS 骨架、AstrBot 签名与 MD5 双模式入场 | 8 组 MD5 测试用例全过；手机微信/QQ 浏览器打开首屏 < 1.5 秒 |
| **M2 捏脸与场景拼装器** | `AvatarRenderer` 12 层合成 + 魅力实时修饰器、`SceneComposer` 4 层拼装器（先用占位素材跑通） | 拖动魅力滑块 0→100 实时无卡顿变脸；同一底图切换 3 组道具与昼夜滤镜正常 |
| **M3 分支叙事引擎** | `backend/app/engine/` 全套（条件求值、选择节点、Storylet 剧情链、模板填充、55 结局结算）+ 首批试玩内容 | 同一天赋下通过不同加点和选择，能稳定走出 5 条完全不同的结局 |
| **M4 美术资产量产** | 完成 36 张底图、96 个道具、约 190 个纸娃娃零件、80 个图标的生成、去背、色板统一与图集打包 | 全站资源打包后无白边、无商标文字、地平线对齐误差 ≤ 4px |
| **M5 海量内容与小游戏** | 6 个单手小游戏、100 天赋、30+ 隐藏剧情链、800+ 事件、150+ 模板、55 结局与图鉴系统 | `validate_text.py` 0 警告；`check_reachability.py` 0 死链、55 个结局全部可达 |
| **M6 AI 评价与社交裂变** | SSE 流式大模型锐评、超时降级、Canvas 一键生成分享长图、今日三局战报回看、压测上线 | 结局页秒开且 AI 锐评 3 秒内开始流式输出；断网/超时自动无缝降级 |

### 7.2 必配自动化质检脚本（`tools/`）

1. **`tools/validate_text.py`**：扫描 `content/` 下所有 JSON，检查字数上限（气泡 ≤ 26 字、选择卡 ≤ 30 字）与禁词规则，必须 **0 警告**。
2. **`tools/check_reachability.py`**：静态校验所有 `next_step`、`start_storylet`、`give_item`、`scene_preset`、`ending_id` 引用是否存在拼写错误，确保没有任何孤立事件或永远无法触发的结局。
3. **`tools/simulate_paths.py`**：不依赖前端，直接导入后端 `engine`，模拟「固定同一天赋 + 不同加点策略（极端智力/颜值/家境/体质/均衡）× 不同选择偏好」，输出各结局可达率热力图，验证**不靠动态降权，玩家仅凭主动选择就能在三局内稳定体验到丰富分支与不同结局**。
