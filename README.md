# SilentAutumnSR

《崩坏：星穹铁道》本地私服，当前发布 **4.8.51 beta**（`package.json` 版本 `4.8.0-beta`）。
启动后用任意账号名和密码登录游戏即可。

## 快速开始

```
1. Windows x64 便携包：完整解压到可写目录；源码包：先安装 Python 3.10+ 并运行 install.bat
2. 双击 run.bat          启动服务端与 FireFly 代理（随后手动启动游戏）
   双击 stop.bat         停止服务端
```

[便携版使用说明](docs/portable.md) · 便携包不含安装和开发脚本。

Windows 10+ x64 便携包内置 Node.js 24.21.0、Python 3.14.7 和 npm 依赖，无需运行安装脚本。
KCP 使用 SASR_PYTHON 指定的解释器，否则优先 runtime/python/python.exe，最后尝试 PATH 的 python。
启动前检查 bridge.py 导入，启动异常见 logs/startup-stderr.log（每次启动覆盖）和 logs/server.log。
开发目录、配置示例和便携包构建步骤见[开发与发布](docs/development.md)。
仓库版可用 `install.bat -Force` 重新安装 Node.js 依赖。便携版如有损坏，请重新解压到新目录。

发布版已编译，启动时无需构建。FireFly 代理随仓库提供，不包含原包的公开私钥证书。服务端需从项目根目录启动。

`run.bat` 以代理模式启动服务端与 FireFly 代理，会修改系统代理；FireFly 代理是独立程序，
停止时需关闭其窗口。日志写入 `logs/`。默认监听地址：HTTP `0.0.0.0:21000`，游戏 `0.0.0.0:23301`。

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
