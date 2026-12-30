# @bayramkotan/subatomic-js

SubAtomic for Node.js: an educational particle-physics toolkit with a CLI, a conservation-law checker and the full web simulator (no dependencies).

```bash
npm install -g @bayramkotan/subatomic-js
subatomic serve                          # web UI on http://127.0.0.1:8080
subatomic check "n -> p + e- + anti_nu_e"
subatomic event higgs_gg 3000            # detector histogram
```

```js
const sa = require("@bayramkotan/subatomic-js");
const { ins, outs } = sa.parseReaction('p -> e+ + pi0');
sa.checkReaction(ins, outs).violated;   // ['B', 'Le']
```

Source: <https://github.com/bayramkotan/SubAtomic>.
