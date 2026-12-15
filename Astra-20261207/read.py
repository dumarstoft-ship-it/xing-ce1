"""Open selected authenticated packs in a private temporary directory."""
import argparse
import base64
import getpass
import io
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

BASE = Path(__file__).resolve().parent
URL = "https://raw.githubusercontent.com/dumarstoft-ship-it/xing-ce1/{}/Astra-20261207/{}"
COUNT = {"00": 1, "01": 1, "02": 1, "03": 8, "04": 8, "05": 8, "06": 8, "07": 8}
FILES = {"01": 5, "02": 12, "03": 165, "04": 304, "05": 303, "06": 302, "07": 303}
NODE = """
const c = require('crypto'), d = require('fs').readFileSync(0);
const g = c.createDecipheriv('aes-256-gcm', d.subarray(0,32), d.subarray(32,44));
g.setAAD(Buffer.from(process.argv[1]));
g.setAuthTag(d.subarray(-16));
const value = Buffer.concat([g.update(d.subarray(44,-16)), g.final()]);
process.stdout.write(value);
"""


def decryptor(key):
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    except ImportError:
        node = shutil.which("node") or shutil.which("nodejs")
        if not node:
            raise SystemExit("需要 Python 的 cryptography 包或 Node.js，任选其一。")
        def decrypt(name, data):
            return subprocess.run([node, "-e", NODE, name], input=key + data,
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                  check=True).stdout
        return decrypt
    aes = AESGCM(key)
    return lambda name, data: aes.decrypt(data[:12], data[12:], name.encode("ascii"))


def load(name, ref):
    p = BASE / name
    if p.is_file():
        return p.read_bytes()
    if ref is None:
        raise SystemExit(f"缺少 {name}。可以用 --ref 加 40 位提交号读取远端文件。")
    # Only file names and the public commit identifier enter the request.
    for attempt in range(3):
        try:
            with urllib.request.urlopen(URL.format(ref, name), timeout=120) as r:
                return r.read(25_000_000)
        except OSError as err:
            if attempt == 2:
                raise SystemExit(f"下载 {name} 失败，{err}")
            time.sleep(2 ** attempt)


def unpack(blob, out, number):
    with zipfile.ZipFile(blob, "r") as z:
        entries = z.infolist()
        if len(entries) != FILES[number]:
            raise SystemExit("包内文件数有误。")
        for item in entries:
            path = PurePosixPath(item.filename)
            if (path.is_absolute() or ".." in path.parts or "\\" in item.filename
                    or ":" in item.filename or stat.S_ISLNK(item.external_attr >> 16)):
                raise SystemExit("压缩包中存在不安全路径。")
            target = out.joinpath(*path.parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            with z.open(item) as src, target.open("xb") as dst:
                shutil.copyfileobj(src, dst, 1024 * 1024)


def main():
    p = argparse.ArgumentParser(description="解密指定包，在新临时目录中读取。默认选 01。")
    p.add_argument("packs", nargs="*", metavar="编号", help="00 至 07，可用空格分开。all 表示 01 至 07。")
    p.add_argument("--zip", action="store_true", help="只还原独立 ZIP，保留压缩。")
    p.add_argument("--ref", help="本机缺少文件时，从指定的 40 位 Git 提交读取。")
    opts = p.parse_args()
    numbers = list(dict.fromkeys(opts.packs or ["01"]))
    if numbers == ["all"]:
        numbers = list(FILES)
    if any(n not in COUNT for n in numbers):
        p.error("用 00 至 07 的两位编号，或单独使用 all。")
    if opts.ref and not re.fullmatch("[0-9a-f]{40}", opts.ref):
        p.error("--ref 需要 40 位提交号。")
    os.umask(0o077)
    code = (getpass.getpass("密钥（不回显） ") if sys.stdin.isatty() else sys.stdin.readline()).strip()
    if not re.fullmatch("[a-zA-Z0-9_-]{43}", code):
        raise SystemExit("密钥格式有误。")
    decrypt = decryptor(base64.urlsafe_b64decode(code + "="))
    out = Path(tempfile.mkdtemp(prefix="astra-"))
    print(out, flush=True)
    for n in numbers:
        buf = io.BytesIO()
        for i in range(1, COUNT[n] + 1):
            name = f"{n}-{i:02}-{COUNT[n]:02}.gcm"
            data = load(name, opts.ref)
            try:
                buf.write(decrypt(name, data))
            except Exception:
                raise SystemExit(f"{name} 认证失败，请核对密钥和文件。") from None
        buf.seek(0)
        if n == "00" or opts.zip:
            target = out / ("index.json" if n == "00" else n + ".zip")
            with target.open("xb") as f:
                shutil.copyfileobj(buf, f, 1024 * 1024)
        else:
            unpack(buf, out, n)
        buf.close()
        print(f"{n} 完成", flush=True)


if __name__ == "__main__":
    main()
