# SilentAutumnSR 4.8.51 beta · Windows x64 便携版

适用于 Windows 10 及以上的 64 位系统。已带 Node.js、Python 和运行依赖，无需安装。

1. 完整解压到新的可写目录，不要直接在压缩包内运行。
2. 双击 `run.bat` 启动服务端和 FireFly 代理，确认启动成功后手动打开游戏。代理会修改 Windows 系统代理设置。
3. 双击 `stop.bat` 停止服务端。代理是独立程序，请通过代理自身的退出功能关闭。

默认端口：HTTP 21000，游戏 TCP/UDP 23301。启动前请确保端口空闲，启动脚本会清理占用端口的进程。
仅在本机使用时，可在首次启动前将 `server.config.example.json` 复制为 `server.config.json`，以限制监听地址为本机回环地址。

启动失败时查看终端提示、`logs/startup-stderr.log` 和 `logs/server.log`。如文件缺失，请重新完整解压。更新前请备份个人存档和配置。

FireFly 代理与 Guardian 来自 [FireflySR.Tool.Proxy v2.0.0](https://github.com/YYHEggEgg/FireflySR.Tool.Proxy/tree/v2.0.0)，适用 [GPL-3.0](runtime/kcp/LICENSE-GPL-3.0.txt)。
