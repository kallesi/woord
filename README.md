# Woord

Use Node 22.13+ and run `npm ci`, then `npm run build` and `npm run preview`. Deploy the contents of dist to a stable HTTPS origin for production. Development mode uses `npm run dev` without offline caching. Run `npm test` after building with Chromium installed at /usr/bin/chromium. Regenerate art with `node art.mjs`.

On iPhone, use Safari → Share → Add to Home Screen. Open the installed app online before using offline. Speech uses the device's Dutch voice and may require connectivity. Export a JSON backup from Settings before changing sites, moving between Safari and the installed app, or clearing data. Progress uses localStorage with a best-effort persistent storage request. No server sync. Each learner should use one tab at a time.

## Data

deck.json contains Dutch word form, short English gloss, original rank (one-based), and corpus count. Adapted from [Hermit Dave, FrequencyWords, OpenSubtitles 2018 Dutch](https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt), filtered to remove selected names, noise and foreign tokens, with English glosses added. The adapted deck remains under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The source is dialogue from subtitles and includes adult language. Inflections count separately. Glosses are illustrative and have not undergone native-speaker review. Preserve row order for existing progress IDs.

## Study design

Spaced retrieval with introductory cards in batches of four. Each daily session prioritizes due words and fills remaining slots in frequency order. One retry follows a miss. Mastery requires five successful scheduled recalls. The exact schedule is heuristic. See [Cepeda et al. 2006](https://doi.org/10.1037/0033-2909.132.3.354) and [Roediger & Karpicke 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x).
