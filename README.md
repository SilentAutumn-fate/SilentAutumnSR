# SilentAutumnSR

《崩坏：星穹铁道》本地私服，当前发布 **4.8.51 beta**（`package.json` 版本 `4.8.0-beta`）。
启动后用任意账号名和密码登录游戏即可。

## 快速开始

```
1. 双击 install.bat      仅首次需要（需联网，约几分钟）
2. 双击 run.bat          启动服务端与 FireFly 代理（随后手动启动游戏）
   双击 stop.bat         停止服务端
```

需要 Windows 10 或更新版本。安装脚本可准备 Node.js；4.8.51 的 KCP 适配器还需要 Python 3。
`install.bat -Force` 可完全重装。

发布版已编译，启动时无需构建。FireFly 代理随仓库提供，不包含原包的公开私钥证书。服务端需从项目根目录启动。

`run.bat` 以代理模式启动服务端与 FireFly 代理，会修改系统代理；FireFly 代理是独立程序，
停止时需关闭其窗口。日志写入 `logs/`。默认监听地址：HTTP `0.0.0.0:21000`，游戏 `0.0.0.0:23301`。

## 仓库结构

本仓库采用发布版布局：只保留编译产物与运行所需的数据、协议和脚本，TypeScript 源码与测试不在仓库内。

| 路径 | 说明 |
| --- | --- |
| `dist/` | 已编译的服务端入口与运行文件（发布版直接运行，无需构建） |
| `src/data/` | 服务数据、资源表与 FreeSR 配置（`freesr-data.json`、`version.json`） |
| `src/proto/4.8.51/` | 当前 4.8.51 协议表：`schema.json`、`CmdId.json`、`handler-commands.json` |
| `src/proto/4.7.51/` | 4.7.51 协议表（保留，不用于当前服务端） |
| `runtime/kcp/` | KCP（UDP）适配器与握手实现（Python，GPL-3.0） |
| `runtime/client/` | 客户端 Lua 补丁（皮肤入口、私聊入口） |
| `FireFly.Proxy.v2/` | FireFly 流量代理与配置 |
| `tools/` | 安装、启动、停止与服务配置脚本 |
| `logs/` | 运行日志（不入库） |

## 游戏内命令

| 命令 | 作用 |
|---|---|
| `/help` | 列出全部命令 |
| `/tp <entryId> [planeId] [floorId]` | 传送到地图入口 |
| `/unstuck` | 回到安全点 |
| `/sync` | 重新读取账号档案 |
| `/refill` | 补满秘技点 |
| `/id …` | 自定义挑战关卡与 buff |
| `/node` | 切换挑战节点 |
| `/set standard\|rateup 5\|rateup 4 …` | 重写卡池 |
| `/funmode on\|off\|hp <n>` | 娱乐模式血量 |
| `/test` | 回显测试 |

## 说明

仅供学习与个人离线使用，与 HoYoverse 无关联；请使用合法获取的客户端，不要重新
分发游戏资源或第三方程序。

FireFly 代理和 Guardian 来自 [FireflySR.Tool.Proxy v2.0.0](https://github.com/YYHEggEgg/FireflySR.Tool.Proxy/tree/v2.0.0)，适用 [GPL-3.0](runtime/kcp/LICENSE-GPL-3.0.txt)。
