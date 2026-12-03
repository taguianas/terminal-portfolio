"""Remove the old resume and refresh portfolio files in the published ext2 image."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import math
import struct
import subprocess
import time
import urllib.request

BASE = "https://taguianas.github.io/terminal-portfolio/kali/"
IMAGE = Path("/tmp/kali.ext2")
CHUNK_SIZE = 128 * 1024


def download(name):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(BASE + name, timeout=60) as response:
                return response.read()
        except Exception:
            if attempt == 3:
                raise
            time.sleep(attempt + 1)


size = int(download("kali.ext2.meta"))
if not 0 < size < 1024**3:
    raise RuntimeError("Unexpected image size")
with IMAGE.open("wb") as image:
    image.truncate(size)


def fetch_chunk(index):
    data = download(f"kali.ext2.c{index:06d}.txt")
    if len(data) != min(CHUNK_SIZE, size - index * CHUNK_SIZE):
        raise RuntimeError("Incomplete image chunk")
    with IMAGE.open("r+b") as image:
        image.seek(index * CHUNK_SIZE)
        image.write(data)


with ThreadPoolExecutor(max_workers=24) as pool:
    list(pool.map(fetch_chunk, range(math.ceil(size / CHUNK_SIZE))))


def debug(command, write=False):
    args = ["debugfs"] + (["-w"] if write else []) + ["-R", command, str(IMAGE)]
    return subprocess.run(args, check=True, capture_output=True, text=True)


with IMAGE.open("rb") as image:
    image.seek(1024 + 24)
    block_size = 1024 << struct.unpack("<I", image.read(4))[0]


def erase_file(path, required=False):
    result = debug(f"stat {path}")
    if "File not found" in result.stderr:
        if required:
            raise RuntimeError("Expected old resume was not found")
        return
    blocks = [int(value) for value in debug(f"blocks {path}").stdout.split()]
    # Unlink while the indirect block pointers are intact, then clear freed blocks
    # before any new allocation can reuse them.
    debug(f"rm {path}", write=True)
    with IMAGE.open("r+b") as image:
        for block in blocks:
            image.seek(block * block_size)
            image.write(bytes(block_size))
    with IMAGE.open("rb") as image:
        for block in blocks:
            image.seek(block * block_size)
            if image.read(block_size) != bytes(block_size):
                raise RuntimeError("Old file blocks were not cleared")


erase_file("/home/kali/resume.pdf", required=True)
source = Path("kali-vm/home")
for path in sorted(source.rglob("*")):
    target = "/home/kali/" + path.relative_to(source).as_posix()
    if path.is_dir():
        debug(f"mkdir {target}", write=True)
    elif path.is_file():
        erase_file(target)
        debug(f'write "{path}" "{target}"', write=True)
        debug(f"set_inode_field {target} uid 1000", write=True)
        debug(f"set_inode_field {target} gid 1000", write=True)
        dumped = debug(f"cat {target}").stdout
        if dumped != path.read_text():
            raise RuntimeError("Portfolio file verification failed")

if "File not found" not in debug("stat /home/kali/resume.pdf").stderr:
    raise RuntimeError("Resume is still present")
subprocess.run(["e2fsck", "-fn", str(IMAGE)], check=True)
print("Published image sanitized and filesystem checked; old resume blocks cleared.")
