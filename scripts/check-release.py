"""Test staging, backup, preservation and repeat deployment in a temporary website."""
import runpy
from pathlib import Path
import tempfile
from unittest.mock import patch
import os

scripts = Path(__file__).resolve().parent
install = runpy.run_path(str(scripts/"publish-static.py"))["install"]
source = scripts.parent/"dist"
with tempfile.TemporaryDirectory() as tmp:
    d = Path(tmp)
    root = d/"site"
    backup = d/"backups"
    root.mkdir()
    (root/"index.html").write_text("BOOMER OFF old")
    (root/"other.txt").write_text("keep")
    (root/"robots.txt").write_text("old rules")
    (root/".well-known").mkdir()
    (root/".well-known/custom").write_text("verify")
    install(source, root, backup)
    assert not backup.exists()
    replace = os.replace
    def fail(src, dest):
        if dest == root/"sitemap.xml":
            raise IOError("test interruption")
        return replace(src, dest)
    with patch("os.replace", fail):
        try:
            install(source, root, backup, True)
            raise AssertionError("Expected installation to stop")
        except IOError as error:
            assert str(error) == "test interruption"
    assert (root/"index.html").read_text() == "BOOMER OFF old"
    assert (root/"robots.txt").read_text() == "old rules"
    assert not (root/"ja/index.html").exists()
    install(source, root, backup, True)
    install(source, root, backup, True)
    assert len(list(backup.iterdir())) == 2
    assert (root/"other.txt").read_text() == "keep"
    assert (root/".well-known/custom").read_text() == "verify"
    assert (root/"index.html").read_bytes() == (source/"index.html").read_bytes()
    assert next(backup.glob("*/index.html")).read_text() == "BOOMER OFF old"
    assert (root/"sitemap.xml").read_bytes() == (source/"sitemap.xml").read_bytes()
    print("Release simulation passed")
