# 开发与发布

本仓库交付预编译的服务端，不需要 TypeScript 构建步骤。

| 路径 | 用途 |
| --- | --- |
| `dist/` | Node.js 服务端入口、协议和业务模块 |
| `src/data/`、`src/proto/` | 游戏数据、场景配置及协议定义 |
| `runtime/kcp/`、`runtime/client/` | Python KCP 适配器和客户端脚本 |
| `tools/` | 安装、启动、停止、环境检查及打包工具 |
| `runtime/node/`、`runtime/python/`、`node_modules/` | 本地运行环境，不提交 |
| `release/`、`logs/` | 发布包和运行日志，不提交 |

## 本机验证

从仓库根目录运行。先准备 Python 3.10+，首次使用运行 `install.bat`。
需要仅监听本机时，复制 `server.config.example.json` 为 `server.config.json`，不要覆盖已有配置。
以下命令不启动代理或游戏。启动脚本会清理配置端口的监听进程，请先确认端口空闲。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/run.ps1 -NoGame
Invoke-WebRequest http://127.0.0.1:21000/ -UseBasicParsing
Get-NetUDPEndpoint -LocalPort 23301
.\stop.bat
```

使用自定义端口时同步调整验证命令。HTTP 应返回 200，并且游戏端口应有 UDP 监听。
启动失败先查看终端和 `logs/startup-stderr.log`，再查看 `logs/server.log`。

## 打包 Windows x64 便携版

1. 使用干净的 Git 工作区，准备完整的 Windows x64 CPython 3.14.7。
2. 将 Node.js **24.21.0 x64** 官方 Windows ZIP 内含 `node.exe`、`npm.cmd` 的目录解压为 `runtime/node/`。普通安装脚本可能复用系统版本，不保证符合打包版本。
3. 在 PowerShell 执行：

```powershell
$env:Path = "$PWD\runtime\node;$env:Path"
.\runtime\node\npm.cmd ci --omit=dev --ignore-scripts --no-audit --no-fund
python tools/package-portable.py
```

便携包使用 `docs/portable.md` 作为根目录 README，仅打包启动、停止、配置与 KCP 检查工具，不包含仓库安装脚本、打包脚本或开发文档。

输出为 `release/SilentAutumnSR-4.8.51-win-x64.zip`。构建器读取 Git 跟踪文件的工作区内容，并额外收集 Node、依赖和 Python 标准库。不要在依赖目录存放私人文件。
发布前解压到新目录，跳过安装步骤，执行上面的本机验证。不要提交个人存档、代理证书、诊断记录或本机配置。
