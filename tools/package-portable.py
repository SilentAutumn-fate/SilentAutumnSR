"""Build the Windows x64 offline distribution from a prepared Git checkout."""
import os
import shutil
import subprocess
import sys
import sysconfig
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
os.chdir(root)
py = Path(sys.base_prefix)
if sys.version_info[:3] != (3, 14, 7) or sysconfig.get_platform() != "win-amd64":
    sys.exit("Use full Windows x64 CPython 3.14.7")
node = root / "runtime/node/node.exe"
if subprocess.check_output([node, "-p", "process.version+'-'+process.arch"]).strip() != b"v24.21.0-x64":
    sys.exit("Expected runtime/node v24.21.0-x64")
subprocess.run([node, "-e", "require('./dist/app.module')"], check=True)
files = set(subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0"))
# Ship runtime files, not internal docs or developer workspaces.
top_level = {"run.bat", "stop.bat", "package.json", "server.config.example.json",
             "tools/kcp-check.ps1", "tools/run.ps1", "tools/server-config.js", "tools/stop.js"}
prefixes = ("dist/", "runtime/client/", "runtime/kcp/", "src/data/", "src/proto/",
            "FireFly.Proxy.v2/")
files = {f for f in files if f in top_level or f.startswith(prefixes)}
if not (top_level | {"dist/main.js", "runtime/kcp/bridge.py"}) <= files:
    sys.exit("Missing tracked runtime files; check git status")
out = root / "release"
out.mkdir(exist_ok=True)
target = out / "SilentAutumnSR-4.8.51-win-x64.zip"
with tempfile.TemporaryDirectory(dir=out) as tmp:
    stage = Path(tmp)
    runtime = stage / "runtime/python"
    runtime.mkdir(parents=True)
    # Isolate from the host's site-packages; bridge.py imports sibling modules.
    (runtime / "python314._pth").write_text("python314.zip\n.\n../kcp\n", encoding="ascii")
    with ZipFile(runtime / "python314.zip", "w", ZIP_DEFLATED) as lib:
        for file in (py / "Lib").rglob("*.py"):
            rel = file.relative_to(py / "Lib")
            if rel.parts[0] not in {"site-packages", "test", "idlelib", "tkinter", "turtledemo", "ensurepip"}:
                lib.write(file, rel)
    for name in ("python.exe", "python3.dll", "python314.dll", "vcruntime140.dll", "vcruntime140_1.dll", "LICENSE.txt"):
        shutil.copyfile(py / name, runtime / name)
    for file in (py / "DLLs").iterdir():
        if file.suffix in {".pyd", ".dll"} and not file.name.startswith(("_test", "_ctypes_test", "tcl", "_tkinter")):
            shutil.copyfile(file, runtime / file.name)
    shutil.copytree("runtime/kcp", stage / "runtime/kcp", ignore=shutil.ignore_patterns("__pycache__"))
    subprocess.run([runtime / "python.exe", stage / "runtime/kcp/bridge.py", "--help"], check=True)
    with ZipFile(stage / target.name, "w", ZIP_DEFLATED, compresslevel=3) as z:
        z.write("docs/portable.md", "README.md")
        for name in sorted(files):
            z.write(name)
        for folder in (Path("runtime/node"), Path("node_modules"), runtime):
            for file in folder.rglob("*"):
                if file.is_file() and file.name not in {".npmrc", ".env"}:
                    z.write(file, file.relative_to(stage) if folder == runtime else file)
    (stage / target.name).replace(target)
print(target)
