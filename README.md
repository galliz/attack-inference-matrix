# ATT&CK Inference Matrix

Open [docs/index.html](docs/index.html) directly in a browser. The entire app lives in `docs/`. No installation, build, API key, web server, or CDN is needed. Selections stay in the current tab.

Search by technique name or ID, or use the side chevron in the matrix to expand sub-techniques. Select observations to highlight the strongest associations. **Matches** shows all co-occurring techniques with exact report counts. Use the **?** link on a technique to open its page on MITRE ATT&CK.

## Publish on GitHub Pages

1. Push the `docs/` folder and its contents to the `main` branch of a public GitHub repository.
2. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/docs**, then **Save**. GitHub shows the published URL on the Pages settings screen.

Subsequent pushes to that folder update the site. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Other static hosts can serve the contents of `docs/` directly.

## How it works

- Edit `index.html`, `style.css`, and `app.js` for the interface. Reload the page to see changes.
- The offline snapshot combines [Enterprise ATT&CK 20.1](https://github.com/mitre-attack/attack-stix-data/blob/master/enterprise-attack/enterprise-attack-20.1.json) with [TIE full-frequency data](https://github.com/center-for-threat-informed-defense/technique-inference-engine/blob/9dae1530056581c0400df76d3af140658413f210/data/combined_dataset_full_frequency.json). In `data.js`, each report stores the indexes of its distinct technique IDs in the catalog. Keep the arrays together when updating.
- **Family mode** includes a parent ID or any of its children when filtering and calculating percentages. Each matching report counts once per family. A report can name only the parent or several children, so child percentages need not sum to the family percentage. Hover over a family percentage for the counts with and without sub-techniques.
- **Exact IDs** counts only IDs explicitly recorded. Switching modes retains the selections and recalculates all percentages.
- **Require all** (the default) uses only reports containing every selection. **Allow partial** uses reports sharing at least one, weighted by the cube of the number shared, so its percentages are weighted shares rather than plain report ratios. Results are identical for a single selection.
- With Require all, both modes require all selections. In Family mode, selecting a child already satisfies its parent, so the parent is omitted from suggestions. Two selected children still require both. Selected cards show a checkmark. A white chevron background indicates a selected child.
- Of 706 IDs, 627 occur explicitly in the 6,269 records. Percentages describe this sample, which includes emulation plans and campaigns. They do not measure real-world event probabilities.
- Selected items stay first. The matrix and expanded lists promote entries at or above 5% in descending order. Lower values stay alphabetical. The cutoff uses unrounded percentages. Teal highlights start at 5%, 15% and 30%. The chevron uses the strongest child's highlight unless a child is selected. **Matches** keeps all positive overlaps in descending order. [Inter](https://rsms.me/inter/) is bundled under the [SIL Open Font License](docs/Inter-LICENSE.txt).

The original Vue project and model files remain in `src/tie-web-interface/` for reference. Its former workflows are archived in `.github/legacy-workflows/`. Neither directory is needed to host or edit the static site.

## Credits

This project builds upon:
- [Technique Inference Engine](https://github.com/center-for-threat-informed-defense/technique-inference-engine) by MITRE Center for Threat-Informed Defense
- [ATT&CK Navigator](https://github.com/mitre-attack/attack-navigator) by MITRE

## Notice

Copyright 2024 MITRE. Approved for public release. Document number CT0124.

Licensed under the Apache License, Version 2.0 (the "License"); you may not use this
file except in compliance with the License. You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, either express or implied. See the License for the specific language governing
permissions and limitations under the License.



