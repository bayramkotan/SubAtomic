"""Builds the desktop window against a stand-in for QtWebEngine, so menus and the
settings dialog are exercised even where WebEngine is not installed."""
import os
import sys
import types

import pytest

pytest.importorskip("PySide6.QtWidgets")
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")


def test_window_builds_and_pushes_prefs():
    from PySide6.QtCore import QObject, Signal
    from PySide6.QtWidgets import QApplication, QWidget

    core = types.ModuleType("PySide6.QtWebEngineCore")

    class Page(QObject):
        class JavaScriptConsoleMessageLevel:
            InfoMessageLevel = 0

        def __init__(self, parent=None):
            super().__init__(parent)
            self.js = []

        def setBackgroundColor(self, c):
            pass

        def runJavaScript(self, code):
            self.js.append(code)

    class View(QWidget):
        loadFinished = Signal(bool)

        def __init__(self, parent=None):
            super().__init__(parent)
            self._page = None

        def setPage(self, p):
            self._page = p

        def page(self):
            return self._page

        def setUrl(self, u):
            self.url = u

    core.QWebEnginePage = Page
    widgets = types.ModuleType("PySide6.QtWebEngineWidgets")
    widgets.QWebEngineView = View
    saved = {k: sys.modules.get(k) for k in ("PySide6.QtWebEngineCore", "PySide6.QtWebEngineWidgets", "subatomic.app")}
    sys.modules["PySide6.QtWebEngineCore"] = core
    sys.modules["PySide6.QtWebEngineWidgets"] = widgets
    sys.modules.pop("subatomic.app", None)
    try:
        import subatomic.app as app_mod

        qt = QApplication.instance() or QApplication([])
        w = app_mod.Window()
        w._apply({"theme": "paper"})
        w._goto("feyn")
        assert any('"theme": "paper"' in j for j in w.page_.js)
        assert any('"page": "feyn"' in j for j in w.page_.js)
        titles = [a.menu().title() for a in w.menuBar().actions()]
        assert all(not t.startswith("menu_") for t in titles), titles
        assert app_mod.Settings(w, w.prefs).values()["theme"] == "paper"
        w.close()
        assert qt is not None
    finally:
        for k, v in saved.items():
            if v is None:
                sys.modules.pop(k, None)
            else:
                sys.modules[k] = v
