# 哥布林恋爱试炼

[在线试玩](https://goblin-heart-trials.junsongchen716.chatgpt.site)

20 关可单人或同屏双人游玩，解锁记录和最高评级分别保存在当前浏览器。双人共享血量、长矛和技能次数；两名玩家独立移动、跳跃、滑铲和投矛。每关三段原画连续滚动，进入遭遇战后镜头锁定，取胜后平滑恢复跟随。打败大 Boss 后走进右侧传送门即可回到选关，不必答完题。评级按答对题数占本关题量的比例（60 分）与剩余生命（40 分）计算。

## 游戏截图

![月庭夜景与开始游戏按钮](screenshots/title.png)

| 单人／双人选择 | 20 关地图 |
| --- | --- |
| ![单人冒险和同屏双人的模式选择](screenshots/mode.png) | ![20 个关卡的像素场景方格](screenshots/atlas.png) |

| 风车田野 · 精灵来信 | 风车田野 · 怪物遭遇战 |
| --- | --- |
| ![第二关风车田野，男精灵的对话和答题选项](screenshots/dialogue.png) | ![哥布林对阵溪谷水怪和赤尾火狐](screenshots/battle.png) |

![月庭男精灵决斗：暂停出题，使用决斗长矛迎战](screenshots/duel.png)

## 本地运行

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1 --directory dist`，然后在浏览器打开 [本地游戏](http://127.0.0.1:8000/)。不需要安装前端依赖。1P 使用 WASD、F（或空格）投矛、Q/R 放技能；2P 使用方向键、L 投矛、O/P 放技能。按 1–4 接话，Esc 暂停。

## 加一关

`dist/campaign.js` 定义关卡场景、怪物数量与题量；`dist/platform-combat.js` 管理战斗；`dist/progress.js` 管理解锁与评级。`dist/questions.json` 和 `dist/questions-2.json` 是游戏运行所需的两辑题库，不包含原始 Word 文档。第一辑保留原配音，第二辑以文字显示。运行 `node check-platform.mjs` 和 `node check-voices.mjs` 检查玩法与配音逻辑。

原画以 [Pixelcore](https://github.com/xikhar/pixelcore) 样片为参考。第一版三关的 Pixelcore 引擎副本保留在 `dist/engine`。

## 许可证与二次开发

本项目的原创游戏代码及原创测试代码采用 [MIT 许可证](LICENSE)。欢迎 Fork、修改并发布自己的版本；分发时请保留适用的版权和许可证声明。

MIT 不覆盖场景原画、人物立绘、截图、配音和题库。它们可在此查看或随原版试玩，但不随代码获得再分发许可；发布改版前请替换这些资源或另行取得相应授权。第三方 Pixelcore 代码沿用其 [原许可证](dist/engine/LICENSE)。
