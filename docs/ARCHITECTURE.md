# ErudAI architecture

**Live entry point (v2.1.0):** `index.html` is the complete product SPA served by `scripts/serve.mjs`. The modular `js/` and `css/` trees are a foundation/migration layer and must not be treated as a second concurrent UI.


ErudAI v0.1 is a lightweight static application using browser-native ES modules. React was deliberately deferred: the working baseline is a vanilla JavaScript application and a framework migration would add a toolchain, memory use and regression risk before feature boundaries are proven.

## Layers and data flow

`index.html → js/app.js → core/components/services → feature and data modules → DOM/local browser storage`.

- `css/` contains the visual contract: tokens, reset, layout, components, themes and responsive adjustments. `legacy.css` preserves the v0.8.9 presentation during migration.
- `js/core/` is application infrastructure: configuration, storage compatibility, state, routing helpers and error reporting.
- `js/components/` owns reusable shell behavior.
- `js/services/` contains I/O boundaries. The AI service has no browser credential path.
- `js/data/` holds declarative starter data and scope statements.
- `js/features/` is the destination for progressively extracted product capabilities. The first tutor and curriculum boundaries prevent unsupported product claims.
- `js/legacy/app.js` is the complete, functionally preserved v0.8.9 renderer. It is a temporary anti-corruption layer, not the future destination for new functionality.

## Storage compatibility

The existing keys `qondaProgress`, `qondaTheme`, and `qondaEngagement` are deliberately read and written unchanged in v0.1. This protects learners who used QONDA AI. A future account migration must be versioned, reversible, tested with realistic data and only then introduce ErudAI-owned storage keys.

## Migration order

1. Extract theme and notification code into components.
2. Extract progress and XP repositories behind `learning-service.js`.
3. Extract each page into a named feature with focused tests.
4. Introduce the router page-by-page.
5. Replace legacy CSS rules with component-owned tokenized rules after visual regression testing.
