# Academic release browser evidence

Run the static server from the repository root:

```sh
python3 -m http.server 8770 --bind 127.0.0.1 --directory main
```

`verify-browser.js` and `verify-interactions.js` each contain an async Playwright function accepted by the browser tool. They create fresh isolated contexts and close them afterward. Adjust the evidence output directory if checking out elsewhere. No Playwright/runtime package is added to the application; these browser checks are separate from Node CI.

Observed on 13 November 2026: both harnesses completed successfully in Chromium. `verify-browser.js` exercises all eight respondent forms, persistence failure/retry, cross-browser isolation, delete/cancel, template preview/create, builder save/preview, insight values, a real 320-record CSV download, malformed storage and 40 viewport/theme/screen combinations. `verify-interactions.js` checks keyboard/pointer chart inspection, dashboard source switching, exact date and form drill-down, failed template creation/retry, reset/cancel, blocked storage, 200% text enlargement, 320px reflow and reduced motion. The viewport assertions are not a screen-reader audit or physical device test.

Before: [previous dashboard](../dashboard-workspace/evidence/dashboard-light.png). After:

- [Dashboard light desktop](evidence/dashboard-light-1440.png) / [dark desktop](evidence/dashboard-dark-1440.png) / [phone](evidence/dashboard-dark-390.png)
- [Keyboard-selected activity, dark](evidence/dashboard-interactive-dark.png) / [light](evidence/dashboard-interactive-light.png)
- [Templates desktop](evidence/templates-light-1440.png) / [phone](evidence/templates-dark-390.png)
- [Insights desktop](evidence/insights-light-1440.png) / [phone](evidence/insights-dark-390.png)
- [Responses desktop](evidence/responses-light-1440.png) / [phone](evidence/responses-dark-390.png)

All captures use fictional bundled examples in fresh browser contexts. Additional light/dark variants are in `evidence/`. No owner's forms, contact details or responses were captured. See [release handoff](../../docs/academic-release.md) for architecture, numerical fixtures, limitations, demo and deployment settings.
