"""Desktop application: a native window (menu bar, settings dialog, About, update check)
hosting the shared SubAtomic web interface in QtWebEngine.

Requires PySide6:  pip install "subatomic[gui]"
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request

import threading
import webbrowser

# Many Linux GPU/driver combinations show a blank QtWebEngine window; software
# rendering is plenty for this UI.  Set SUBATOMIC_GPU=1 to keep GPU rendering.
if sys.platform.startswith("linux") and not os.environ.get("SUBATOMIC_GPU"):
    _flags = os.environ.get("QTWEBENGINE_CHROMIUM_FLAGS", "")
    if "--disable-gpu" not in _flags:
        os.environ["QTWEBENGINE_CHROMIUM_FLAGS"] = (_flags + " --disable-gpu --no-sandbox" if os.geteuid() == 0 else _flags + " --disable-gpu").strip()
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

try:  # the desktop window needs QtWebEngine (PySide6-Addons)
    from PySide6.QtCore import QSettings, QUrl, Qt
    from PySide6.QtGui import QAction, QActionGroup, QColor, QDesktopServices, QKeySequence
    from PySide6.QtWebEngineCore import QWebEnginePage
    from PySide6.QtWebEngineWidgets import QWebEngineView
    HAS_WEBENGINE = True
except ImportError:
    HAS_WEBENGINE = False
    from PySide6.QtCore import QSettings, QUrl, Qt
    from PySide6.QtGui import QAction, QActionGroup, QColor, QDesktopServices, QKeySequence
from PySide6.QtWidgets import (QApplication, QCheckBox, QComboBox, QDialog, QDialogButtonBox, QFormLayout, QLabel,
                               QMainWindow, QMessageBox, QSlider, QVBoxLayout)

from . import core
from .core import Data

REPO = "bayramkotan/SubAtomic"
WEB_DIR = os.path.join(os.path.dirname(__file__), "web")
PAGES = [("sm", "nav_sm"), ("quark", "nav_quark"), ("feyn", "nav_feyn"), ("lab", "nav_lab"), ("sim", "nav_sim"), ("det", "nav_det")]
DEFAULTS = {"lang": "tr", "theme": "bubble", "font": "editorial", "fs": 1.0, "simple": False, "page": "sm"}
THEMES = ["bubble", "paper", "classic", "contrast"]
FONTS = ["editorial", "teknik", "system"]


def tr(lang: str, key: str) -> str:
    t = Data.get("i18n")
    return t.get(lang, {}).get(key) or t["en"].get(key, key)


if HAS_WEBENGINE:
    class ConsolePage(QWebEnginePage):
        """Print JavaScript errors to the terminal so a blank window can be diagnosed."""

        def javaScriptConsoleMessage(self, level, message, line, source):
            if level != QWebEnginePage.JavaScriptConsoleMessageLevel.InfoMessageLevel:
                print(f"[js] {message} ({source}:{line})", file=sys.stderr)


class Settings(QDialog):
    def __init__(self, parent, prefs):
        super().__init__(parent)
        L = prefs["lang"]
        self.setWindowTitle(tr(L, "settings"))
        form = QFormLayout(self)
        self.lang = QComboBox()
        for code in Data.get("i18n"):
            self.lang.addItem(Data.get("i18n")[code]["_name"], code)
        self.lang.setCurrentIndex(max(0, self.lang.findData(prefs["lang"])))
        self.theme = QComboBox()
        for t in THEMES:
            self.theme.addItem(tr(L, "theme_" + t), t)
        self.theme.setCurrentIndex(THEMES.index(prefs["theme"]))
        self.font = QComboBox()
        for f in FONTS:
            self.font.addItem(tr(L, "font_" + f), f)
        self.font.setCurrentIndex(FONTS.index(prefs["font"]))
        self.size = QSlider(Qt.Horizontal)
        self.size.setRange(85, 150)
        self.size.setValue(int(prefs["fs"] * 100))
        self.simple = QCheckBox(tr(L, "simple_mode"))
        self.simple.setChecked(bool(prefs["simple"]))
        form.addRow(tr(L, "language"), self.lang)
        form.addRow(tr(L, "theme"), self.theme)
        form.addRow(tr(L, "font"), self.font)
        form.addRow(tr(L, "font_size"), self.size)
        form.addRow(self.simple)
        box = QDialogButtonBox(QDialogButtonBox.Ok | QDialogButtonBox.Cancel)
        box.accepted.connect(self.accept)
        box.rejected.connect(self.reject)
        form.addRow(box)

    def values(self):
        return {"lang": self.lang.currentData(), "theme": self.theme.currentData(), "font": self.font.currentData(),
                "fs": self.size.value() / 100.0, "simple": self.simple.isChecked()}


class Window(QMainWindow):
    def __init__(self):
        super().__init__()
        self.store = QSettings("SubAtomic", "SubAtomic")
        self.prefs = dict(DEFAULTS)
        saved = self.store.value("prefs", "")
        if saved:
            try:
                self.prefs.update(json.loads(saved))
            except ValueError:
                pass
        else:
            import locale
            lang = (locale.getdefaultlocale()[0] or "tr") if hasattr(locale, "getdefaultlocale") else "tr"
            self.prefs["lang"] = "tr" if lang.startswith("tr") else "en"
        self.resize(1440, 900)
        self.server, self.base_url = start_server()
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.view = QWebEngineView(self)
        self.setCentralWidget(self.view)
        self.page_ = ConsolePage(self.view)
        self.view.setPage(self.page_)
        self.page_.setBackgroundColor(QColor("#0b1020"))
        self.view.loadFinished.connect(self._loaded)
        self.view.setUrl(self._url())
        self._menus()
        self.setWindowTitle(f"SubAtomic {core.VERSION}")

    def _url(self):
        return QUrl(self.base_url + "?embed=1")

    def _loaded(self, ok):
        if not ok:
            print("SubAtomic: the page failed to load:", self.base_url, file=sys.stderr)
        self._push(ok)

    def _t(self, key):
        return tr(self.prefs["lang"], key)

    # ------------------------------------------------------------------ menus
    def _menus(self):
        bar = self.menuBar()
        bar.clear()
        m = bar.addMenu("&SubAtomic")
        quit_ = QAction(self._t("menu_quit"), self)
        quit_.setShortcut(QKeySequence.Quit)
        quit_.triggered.connect(self.close)
        m.addAction(quit_)

        v = bar.addMenu(self._t("menu_view"))
        grp = QActionGroup(self)
        for i, (pid, key) in enumerate(PAGES, 1):
            a = QAction(self._t(key), self, checkable=True)
            a.setShortcut(f"Ctrl+{i}")
            a.setChecked(self.prefs["page"] == pid)
            a.triggered.connect(lambda _=False, p=pid: self._goto(p))
            grp.addAction(a)
            v.addAction(a)
        v.addSeparator()
        simple = QAction(self._t("simple_mode"), self, checkable=True)
        simple.setChecked(bool(self.prefs["simple"]))
        simple.setShortcut("Ctrl+E")
        simple.toggled.connect(lambda on: self._apply({"simple": on}))
        v.addAction(simple)
        zin = QAction(self._t("menu_zoom_in"), self)
        zin.setShortcut(QKeySequence.ZoomIn)
        zin.triggered.connect(lambda: self._apply({"fs": min(1.5, round(self.prefs["fs"] + 0.05, 2))}))
        zout = QAction(self._t("menu_zoom_out"), self)
        zout.setShortcut(QKeySequence.ZoomOut)
        zout.triggered.connect(lambda: self._apply({"fs": max(0.85, round(self.prefs["fs"] - 0.05, 2))}))
        full = QAction(self._t("menu_fullscreen"), self)
        full.setShortcut("F11")
        full.triggered.connect(lambda: self.showNormal() if self.isFullScreen() else self.showFullScreen())
        for a in (zin, zout, full):
            v.addAction(a)

        s = bar.addMenu(self._t("settings"))
        sa = QAction(self._t("settings") + "…", self)
        sa.setShortcut(QKeySequence.Preferences)
        sa.triggered.connect(self._settings)
        s.addAction(sa)

        h = bar.addMenu(self._t("menu_help"))
        about = QAction(self._t("about"), self)
        about.triggered.connect(self._about)
        upd = QAction(self._t("check_update"), self)
        upd.triggered.connect(self._update)
        gh = QAction("GitHub", self)
        gh.triggered.connect(lambda: QDesktopServices.openUrl(QUrl(f"https://github.com/{REPO}")))
        h.addAction(about)
        h.addAction(upd)
        h.addSeparator()
        h.addAction(gh)

    # ------------------------------------------------------------------ state
    def _push(self, ok=True):
        self.view.page().runJavaScript(f"window.SubAtomicApp && SubAtomicApp.set({json.dumps(self.prefs)})")

    def _apply(self, patch):
        self.prefs.update(patch)
        self.store.setValue("prefs", json.dumps(self.prefs))
        self.view.page().runJavaScript(f"SubAtomicApp.set({json.dumps(patch)})")

    def _goto(self, page):
        self._apply({"page": page})

    def _settings(self):
        dlg = Settings(self, self.prefs)
        if dlg.exec():
            before = self.prefs["lang"]
            self._apply(dlg.values())
            if before != self.prefs["lang"]:
                self._menus()

    def _about(self):
        L = self.prefs["lang"]
        QMessageBox.about(self, self._t("about"),
                          f"<h3>SubAtomic {core.VERSION}</h3><p>{tr(L, 'about_text')}</p><p>{tr(L, 'about_family')}</p>"
                          f"<p><a href='https://github.com/{REPO}'>github.com/{REPO}</a></p><small>{tr(L, 'about_license')}</small>")

    def _update(self):
        L = self.prefs["lang"]
        try:
            req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases/latest",
                                         headers={"Accept": "application/vnd.github+json", "User-Agent": "SubAtomic"})
            with urllib.request.urlopen(req, timeout=6) as r:
                tag = json.load(r).get("tag_name", "").lstrip("v")
            newer = tuple(int(x) for x in tag.split(".")) > tuple(int(x) for x in core.VERSION.split("."))
            msg = tr(L, "upd_new").format(v=tag) if newer else tr(L, "upd_current").format(v=core.VERSION)
        except urllib.error.HTTPError as e:
            msg = tr(L, "upd_none") if e.code == 404 else tr(L, "upd_fail")
        except Exception:
            msg = tr(L, "upd_fail")
        QMessageBox.information(self, self._t("check_update"), msg)

    def closeEvent(self, e):
        self.store.setValue("geometry", self.saveGeometry())
        self.server.shutdown()
        self.view.setPage(QWebEnginePage(self.view))  # release our page before the profile goes away
        self.page_.deleteLater()
        super().closeEvent(e)


class _Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server(port=0):
    """Serve the bundled web UI on 127.0.0.1 and return (server, base_url)."""
    srv = ThreadingHTTPServer(("127.0.0.1", port), partial(_Quiet, directory=WEB_DIR))
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/index.html"


def serve_in_browser(port=0):
    """Fallback without QtWebEngine: serve the web UI locally and open the default browser."""
    srv, url = start_server(port)
    print(f"SubAtomic {core.VERSION}: QtWebEngine not found, serving {url} (Ctrl+C to stop)")
    threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


def main(argv=None):
    if not HAS_WEBENGINE:
        return serve_in_browser()
    app = QApplication(argv if argv is not None else sys.argv)
    app.setApplicationName("SubAtomic")
    w = Window()
    geo = w.store.value("geometry")
    if geo:
        w.restoreGeometry(geo)
    w.show()
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
