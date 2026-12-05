# SubAtomic (Python)

Educational particle-physics simulator: Standard Model, quark workshop, Feynman diagrams, decay chains and detector events.

```bash
pip install "subatomic[gui]"     # desktop app + library
subatomic                        # open the window
subatomic check "n -> p + e- + anti_nu_e"
```

```python
from subatomic import parse_reaction, check_reaction
ins, outs, _ = parse_reaction("p -> e+ + pi0")
check_reaction(ins, outs)["violated"]     # ['B', 'Le']
```

Without the `gui` extra only the library and the command line are installed. Source and the web edition: <https://github.com/bayramkotan/SubAtomic>.

## Troubleshooting

If the window opens blank, run `subatomic` from a terminal: JavaScript errors are printed there. On Linux the app renders in software by default (blank windows are common with some GPU drivers); set `SUBATOMIC_GPU=1` to use the GPU instead. Without QtWebEngine the interface opens in your default browser.
