"""Install a BOOMER OFF static release on its existing Linux host. Default is a dry run."""
from pathlib import Path
import argparse
import os
import shutil
import tempfile
from xml.etree import ElementTree

WEBROOT = Path("/var/www/boomeroff")


def install(source, target, backups, apply=False):
    if target.is_symlink() or (target/"index.html").is_symlink() or "BOOMER OFF" not in (target/"index.html").read_text(encoding="utf-8").upper():
        raise ValueError("The existing BOOMER OFF website was not found. Aborting.")
    urls = [el.text for el in ElementTree.parse(source/"sitemap.xml").iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    if not urls or set(urls) != set((source/"sitemap.txt").read_text().splitlines()):
        raise ValueError("Sitemaps must agree")
    for url in urls:
        if not url.startswith("https://boomeroff.com/") or ".." in url or not url.endswith("/"):
            raise ValueError("Invalid website URL")
        page = source / url[len("https://boomeroff.com/"):] / "index.html"
        if ('rel="canonical" href="' + url + '"') not in page.read_text(encoding="utf-8"):
            raise ValueError("Wrong canonical for " + url)
    # Do not touch the app deep link, .well-known proofs, or any unrelated files.
    allowed = {"en", "zh", "ja", "ko", "ru", "zh-hant", "en-media", "gallery", "assets",
               "index.html", "robots.txt", "sitemap.xml", "sitemap.txt", "favicon.ico", "placeholder.svg"}
    keys = list(source.glob("[a-f0-9]" * 32 + ".txt"))
    if len(keys) != 1 or keys[0].read_text().strip() != keys[0].stem:
        raise ValueError("Missing IndexNow proof")
    allowed.add(keys[0].name)
    updates = []
    for f in source.rglob("*"):
        p = f.relative_to(source)
        if f.is_symlink():
            raise ValueError("Unexpected release symlink")
        if p.parts[0] not in allowed or not f.is_file():
            continue
        dest = target/p
        if any((target/x).is_symlink() for x in [p, *p.parents]):
            raise ValueError("Refusing to overwrite a symlink: " + str(p))
        if dest.exists() and dest.read_bytes() == f.read_bytes():
            continue
        updates.append(p)
    last = {Path("index.html"):2, Path("sitemap.txt"):3, Path("sitemap.xml"):4}
    updates.sort(key=lambda p: last.get(p, int(p.suffix == ".html")))
    print("Checked", len(urls), "URLs.", len(updates), "files to update.")
    if not apply or not updates:
        return
    backups.mkdir(mode=0o700, parents=True, exist_ok=True)
    snapshot = Path(tempfile.mkdtemp(prefix="release-", dir=backups))
    print("Backup outside web root:", snapshot)
    for p in updates:
        if (target/p).exists():
            (snapshot/p).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target/p, snapshot/p)
    def replace(src, dest):
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as temp:
            tmp = Path(temp.name)
        try:
            shutil.copyfile(src, tmp)
            tmp.chmod(0o644)
            os.replace(tmp, dest)
        finally:
            if tmp.exists():
                tmp.unlink()
    installed = []
    try:
        for p in updates:
            replace(source/p, target/p)
            installed.append(p)
            if (source/p).read_bytes() != (target/p).read_bytes():
                raise IOError("Read-back mismatch")
    except BaseException:
        for p in reversed(installed):
            if (snapshot/p).is_file():
                replace(snapshot/p, target/p)
            elif (target/p).read_bytes() == (source/p).read_bytes():
                (target/p).unlink()
        raise
    print("Installed. Verify public URLs before requesting indexing.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    install(Path(__file__).resolve().parents[1]/"dist", WEBROOT,
            Path("/var/backups/boomeroff"), args.publish)
