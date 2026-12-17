"""Package a static Vite bundle; verify hosted artifacts without extracting them."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import stat
import sys
import zipfile
from html.parser import HTMLParser
from urllib.parse import urlsplit

CAP = 32 * 1024 * 1024
SUFFIXES = set(".html .js .css .svg .ico .woff .woff2 .ttf .png .jpg .jpeg .webp .gif .avif".split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


class EntryPoints(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = []
        self.modules = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and attrs.get("type") == "module":
            self.modules += 1
            self.assets.append((attrs.get("src", ""), ".js"))
        if tag == "link" and "stylesheet" in attrs.get("rel", "").split():
            href = attrs.get("href", "")
            font_uri = urlsplit(href)
            if font_uri.scheme == "https" and font_uri.netloc == "fonts.googleapis.com":
                return  # External font styles are not packaged or fetched by preflight.
            self.assets.append((href, ".css"))


def validate(files, read):
    require("index.html" in files, "Missing index.html")
    require(len(files) <= 1024, "Too many entries")
    for name in files:
        require(all(re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]*", p)
                    for p in name.split("/")), "Unsafe bundle path")
        require(PurePosixPath(name).suffix.lower() in SUFFIXES, "Unexpected file type")
    parser = EntryPoints()
    parser.feed(read("index.html").decode("utf-8"))
    require(parser.modules >= 1, "Missing Vite script in index.html")
    for url, suffix in parser.assets:
        parsed = urlsplit(url)
        rel = parsed.path.lstrip("/")
        require(not parsed.scheme and not parsed.netloc and not url.startswith("//")
                and rel.startswith("assets/") and rel.endswith(suffix)
                and rel in files and read(rel), "Invalid or missing entry asset")


def entries(z):
    infos = z.infolist()
    require(len(infos) <= 1024, "Too many ZIP entries")
    require(sum(i.file_size for i in infos) <= CAP, "Oversize ZIP")
    files = {}
    for i in infos:
        mode = stat.S_IFMT(i.external_attr >> 16)
        require(not i.is_dir() and mode in (0, stat.S_IFREG) and i.filename not in files,
                "Unexpected or duplicate ZIP entry")
        files[i.filename] = i
    return files


def names(sha):
    require(re.fullmatch("[0-9a-f]{40}", sha), "Expected full Git SHA")
    return "erp-store-fe-preflight-" + sha + ".zip"


def pack(src, out, sha):
    paths = {}
    for p in src.rglob("*"):
        require(not p.is_symlink() and (p.is_dir() or p.is_file()), "Unexpected filesystem entry")
        if p.is_file():
            paths[p.relative_to(src).as_posix()] = p
    require(sum(p.stat().st_size for p in paths.values()) <= CAP, "Oversize build")
    validate(paths, lambda key: paths[key].read_bytes())
    out.mkdir()
    filename = names(sha)
    zip_path = out / filename
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for name, p in sorted(paths.items()):
            z.write(p, name)
    digest = hashlib.sha256(zip_path.read_bytes()).hexdigest()
    (out / "SHA256SUMS").write_text(f"{digest}  {filename}\n", encoding="ascii")
    print(f"Static smoke PASS; packaged {len(paths)} files, SHA-256 {digest}")


def verify(path, sha, digest):
    filename = names(sha)
    require(path.stat().st_size <= CAP, "Oversize artifact")
    outer = path.read_bytes()
    expected = "sha256:" + hashlib.sha256(outer).hexdigest()
    require(expected == digest, "GitHub ZIP digest mismatch")
    with zipfile.ZipFile(io.BytesIO(outer)) as z:
        require(set(entries(z)) == {filename, "SHA256SUMS"}, "Unexpected artifact layout")
        inner = z.read(filename)
        digest = hashlib.sha256(inner).hexdigest()
        require(z.read("SHA256SUMS") == f"{digest}  {filename}\n".encode(), "Bundle checksum mismatch")
        with zipfile.ZipFile(io.BytesIO(inner)) as bundle:
            validate(entries(bundle), bundle.read)
    print(f"Preflight PASS for {sha}; bundle SHA-256 {digest}; nothing deployed")


def select(run_path, list_path, sha, run_id):
    filename = names(sha)
    run = json.loads(run_path.read_text())
    repo = "noname163/erp-store-ui"
    require(run["id"] == int(run_id) and run["head_sha"] == sha
            and run["head_repository"]["full_name"] == repo
            and run["repository"]["full_name"] == repo
            and run["event"] == "push" and run["head_branch"] == "ci/erp-store-fe-preflight"
            and run["path"] == ".github/workflows/fe-preflight.yml"
            and run["status"] == "completed" and run["conclusion"] == "success",
            "Run does not match a successful FE preflight for this SHA")
    candidates = [a for a in json.loads(list_path.read_text())["artifacts"]
                  if a["name"] == filename[:-4] and a["expired"] is False]
    require(len(candidates) == 1, "Expected one non-expired artifact for the exact SHA")
    artifact = candidates[0]
    require(type(artifact["id"]) is int and artifact["id"] > 0
            and 0 < artifact["size_in_bytes"] <= CAP
            and re.fullmatch(r"sha256:[0-9a-f]{64}", artifact.get("digest") or ""),
            "Missing digest or invalid artifact metadata")
    print(artifact["id"], artifact["digest"])


if __name__ == "__main__":
    command, *args = sys.argv[1:]
    if command == "pack":
        pack(Path(args[0]), Path(args[1]), args[2])
    elif command == "verify":
        verify(Path(args[0]), args[1], args[2])
    elif command == "select":
        select(Path(args[0]), Path(args[1]), args[2], args[3])
    else:
        raise SystemExit("Expected pack, select or verify")
