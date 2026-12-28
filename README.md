# SilentAutumnSR

[简体中文](#简体中文) · [English](#english)

## 简体中文

**支持版本：4.8.5X** · Windows 运行版

本运行包使用 4.8.51 协议。同系列其他补丁版本的兼容性可能有所不同。

### 1. 一键运行

1. 将运行包完整解压到有写入权限的目录。
2. 双击 `run.bat`，等待服务端和代理启动。代理会修改 Windows 系统代理设置。
3. 手动启动匹配版本的游戏客户端并登录。

**退出时**，先关闭游戏，再双击 `stop.bat` 停止服务端。代理需要在单独的代理窗口中退出。

### 2. JSON 文件与战斗选择

**角色配装在档案里改，战斗在游戏里选。** 修改或替换档案前先备份，保存后在战斗外发送 `/sync` 重新载入。

| 文件 | 用途 |
|---|---|
| `src/data/freesr-data.json` | 角色档案，包括等级、星魂、光锥和遗器 |
| `src/data/data-in-game.json` | 本地游戏状态，包括场景和编队 |
| `server.config.json` | 服务端运行设置 |

从游戏内的玩法入口进入，选择关卡或难度，再按页面提示编队、选择增益并开始挑战。要打其他赛季，先按下节指令切换，再重新打开玩法页面。敌人和波次由关卡决定，无需编辑 JSON，旧的 `battle_config` 不生效。

### 3. 游戏内指令

登录后私聊**服务端联系人（UID 2000）**。先回复 `1` 选择中文或 `2` 选择英文，再发送 `/help` 查看帮助。发送 `/lang` 可重新选择。下表中的数字是**赛季 ID**，不是楼层号。

| 玩法 | 切换示例 |
|---|---|
| 混沌回忆 | `/season moc 1039` |
| 虚构叙事 | `/season pf 2029` |
| 末日幻影 | `/season as 3024` |
| 异相仲裁 | `/season peak 13` |
| 我见奇旅 | `/season journey 4001` |

- `/season` 查看当前赛季和选路；`/season list` 列出可用赛季，`/season moc list` 只列混沌回忆。
- `/season moc prev`、`/season moc next`、`/season moc latest` 分别切到上一期、下一期、最新一期。
- `/season journey auto` 取消我见奇旅的手动指定。`/season reset` 清除全部赛季指定，恢复自动日期和完整挑战，保留已有记录。

**切换路线前**，先从战斗菜单退出战斗，再发 `/season leave` 退出当前挑战。发送 `/node` 查看设置，选路后从玩法页面重新开始。

| 指令 | 普通双路 | 星启三路 |
|---|---|---|
| `/node 1` | 只打上半 | 只打第一路 |
| `/node 2` | 只打下半 | 只打第二路 |
| `/node 3` | 完整挑战 | 只打第三路 |
| `/node 0` | 恢复完整挑战 | 恢复完整挑战 |

单路练习使用对应队伍和增益，不覆盖完整挑战成绩。若客户端已明确指定单路，以界面选择为准。

**找不到我见奇旅？** 我见奇旅 4001 与虚构叙事 2029 的开放时间不重叠，最后手动指定的玩法优先。发送 `/season journey 4001` 后重新打开玩法页面，仍未刷新就重新登录。切回虚构叙事用 `/season pf 2029`。

**其他常用指令：** `/sync` 重新载入角色档案，`/refill` 补充秘技点，`/tp` 传送，`/unstuck` 脱困，`/set` 设置跃迁卡池，`/funmode` 自定义娱乐编队。

### 4. 私服功能

- **混沌回忆、虚构叙事、末日幻影**：无需逐层通关，可直接挑战当期最高层，分别最高至第 12、4、4 层。支持星启的赛季可直接选择三路模式。
- **异相仲裁**：常规和绝境王棋均已解锁。
- **我见奇旅**：当前收录第 4001 期，四种难度任选。可直接选择最高难度，局内仍按节点推进，支持分支选路和回退。

解锁不等于通关，星级、成绩和奖励按挑战结果计算。`src/data/progress/` 按 UID 保存进度。

### 5. 声明

本运行包仅供个人在本地学习、测试与技术交流，禁止商业使用。SilentAutumnSR 是非官方项目，与米哈游或 HoYoverse 无隶属关系，未获其赞助或背书。游戏名称、商标及素材等权利归各自权利人所有。

请使用合法取得的兼容客户端。禁止以原版或修改版形式二次分发本运行包，包括转载、镜像上传、重新打包发布、转售或提供付费托管服务。

---

## English

**Supported versions: 4.8.5X** · Windows portable edition

This package uses the 4.8.51 protocol. Compatibility may vary across other patches in the same series.

### 1. One-click startup

1. Extract the entire package to a folder you can write to.
2. Double-click `run.bat` and wait for the server and proxy to start. The proxy changes the Windows system proxy settings.
3. Launch a compatible game client manually and sign in.

**To shut down**, close the game, then double-click `stop.bat` to stop the server. Exit the proxy separately from its own window.

### 2. JSON files and battle selection

**Edit character builds in the profile. Choose battles in the game.** Back up your profile before editing or replacing it. After saving, send `/sync` outside combat to reload it.

| File | Purpose |
|---|---|
| `src/data/freesr-data.json` | Character levels, Eidolons, Light Cones, and Relics |
| `src/data/data-in-game.json` | Local game state, including the current scene and team lineups |
| `server.config.json` | Server runtime settings |

Open the mode in the game, select a stage or difficulty, then follow the prompts to form teams, choose buffs, and start. To play another season, use the commands below and reopen the mode. The stage determines enemies and waves. No JSON edits are needed, and the old `battle_config` setting is ignored.

### 3. In-game commands

Send private messages to the **server contact (UID 2000)**. Reply `1` for Chinese or `2` for English, then send `/help` for help. Send `/lang` to switch languages. The numbers below are **season IDs**, not floor numbers.

| Mode | Example |
|---|---|
| Memory of Chaos | `/season moc 1039` |
| Pure Fiction | `/season pf 2029` |
| Apocalyptic Shadow | `/season as 3024` |
| Anomaly Arbitration | `/season peak 13` |
| Journey (我见奇旅) | `/season journey 4001` |

- `/season` shows current seasons and routes. `/season list` lists available seasons; `/season moc list` lists only Memory of Chaos seasons.
- `/season moc prev`, `/season moc next`, and `/season moc latest` select the previous, next, and latest season respectively.
- `/season journey auto` removes the Journey override. `/season reset` clears all season overrides and restores automatic dates and full runs without deleting records.

**Before switching routes**, exit combat through the battle menu, then send `/season leave` to leave the challenge. Check your selection with `/node`, choose a route, and restart from the mode screen.

| Command | Standard two-team mode | Three-team mode (星启) |
|---|---|---|
| `/node 1` | First half only | Route 1 only |
| `/node 2` | Second half only | Route 2 only |
| `/node 3` | Full run | Route 3 only |
| `/node 0` | Restore full runs | Restore full runs |

Single-route practice uses that route’s team and buffs without overwriting full-run records. An explicit route selection in the client takes priority.

**Journey missing?** Journey 4001 and Pure Fiction 2029 have non-overlapping schedules. The last mode you select manually takes priority. Send `/season journey 4001` and reopen the mode screen. If it still has not refreshed, sign in again. Use `/season pf 2029` to switch back to Pure Fiction.

**Other commands:** `/sync` reloads your profile, `/refill` restores Technique Points, `/tp` teleports, `/unstuck` frees a stuck character, `/set` selects a Warp banner, and `/funmode` lets you customize a team for casual play.

### 4. Private server features

- **Memory of Chaos, Pure Fiction, and Apocalyptic Shadow:** Start on the highest floor available that season without clearing earlier floors. The respective maximums are 12, 4, and 4. Three-team mode is immediately available in supported seasons.
- **Anomaly Arbitration:** Both Normal and Plight King challenges are unlocked.
- **Journey (我见奇旅):** Season 4001 includes four difficulties. You can start at the highest difficulty, but still progress node by node, with branching paths and backtracking.

Unlocking a stage does not count as clearing it. Stars, scores, and rewards depend on your results. Progress is stored by UID in `src/data/progress/`.

### 5. Disclaimer

This package is for personal, local study, testing, and technical discussion only. Commercial use is prohibited. SilentAutumnSR is an unofficial project, unaffiliated with and neither sponsored nor endorsed by miHoYo or HoYoverse. Game names, trademarks, and assets belong to their respective owners.

Use a legally obtained, compatible client. Do not redistribute this package in original or modified form. Reposting, mirroring, repackaging for release, resale, and paid hosting are prohibited.
