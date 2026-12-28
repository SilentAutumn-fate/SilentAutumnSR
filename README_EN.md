# SilentAutumnSR

**Supported versions: 4.8.5X** · Windows portable edition · [简体中文](README.md)

This package uses the 4.8.51 protocol. Compatibility may vary across other patches in the same series.

## 1. One-click startup

1. Extract the entire package to a folder you can write to.
2. Double-click `run.bat` and wait for the server and proxy to start. The proxy changes the Windows system proxy settings.
3. Launch a compatible game client manually and sign in.

**To shut down**, close the game, then double-click `stop.bat` to stop the server. Exit the proxy separately from its own window.

## 2. JSON files and battle selection

**Edit character builds in the profile. Choose battles in the game.** Back up your profile before editing or replacing it. After saving, send `/sync` outside combat to reload it.

| File | Purpose |
|---|---|
| `src/data/freesr-data.json` | Character levels, Eidolons, Light Cones, and Relics |
| `src/data/data-in-game.json` | Local game state, including the current scene and team lineups |
| `server.config.json` | Server runtime settings |

Open the mode in the game, select a stage or difficulty, then follow the prompts to form teams, choose buffs, and start. To play another season, use the commands below and reopen the mode. The stage determines enemies and waves. No JSON edits are needed, and the old `battle_config` setting is ignored.

## 3. In-game commands

Send private messages to the **server contact (UID 2000)**. Send `/help` for help. The numbers below are **season IDs**, not floor numbers.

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

## 4. Private server features

- **Memory of Chaos, Pure Fiction, and Apocalyptic Shadow:** Start on the highest floor available that season without clearing earlier floors. The respective maximums are 12, 4, and 4. Three-team mode is immediately available in supported seasons.
- **Anomaly Arbitration:** Both Normal and Plight King challenges are unlocked.
- **Journey (我见奇旅):** Season 4001 includes four difficulties. You can start at the highest difficulty, but still progress node by node, with branching paths and backtracking.
- **Currency Wars:** Enter through the in-game menu. The highest division and Overclock are unlocked. New saves start with maximum season EXP and all talents unlocked.

Unlocking a stage does not count as clearing it. Stars, scores, and rewards depend on your results. Progress is stored by UID in `src/data/progress/`. See the [battle and season guide (Chinese)](docs/战斗与赛季.md).

## 5. Disclaimer

This package is for personal, local study, testing, and technical discussion only. Commercial use is prohibited. SilentAutumnSR is an unofficial project, unaffiliated with and neither sponsored nor endorsed by miHoYo or HoYoverse. Game names, trademarks, and assets belong to their respective owners.

Use a legally obtained, compatible client. Do not redistribute this package in original or modified form. Reposting, mirroring, repackaging for release, resale, and paid hosting are prohibited.
