# UX implementation contract

This contract applies to the user-friendliness pass that began in December 2026. It is intentionally small. New UI work should follow these rules so the main assessment flow remains coherent.

## Product priorities

1. A new operator must be able to reach a runnable first assessment without guessing which system page to visit.
2. The first viewport should answer what needs attention, what is running, and what action comes next.
3. Operational data must distinguish loading, empty, stale, and failed states. A request failure must never look like an empty dataset.
4. Core assessment actions stay visible. Advanced configuration stays available without competing with the core flow.

## Interaction rules

- Use native links and buttons for actions. Do not make a card, table row, or plain `div` impersonate a button.
- Give icon-only controls a contextual accessible name.
- Keep focus indicators visible. Reveal hover actions on `focus-within` and on touch layouts.
- At narrow widths, prefer a compact card or priority-column layout over a horizontally clipped desktop table.
- Destructive controls must be visually separated from filters and routine actions, with confirmation for irreversible changes.
- Use inline validation next to the field. Toasts may confirm outcomes, but must not be the only place a user learns how to fix a form.

## State model

Async collections and dashboard sources should represent these cases explicitly:

- `loading`: no successful response yet.
- `ready`: the latest request succeeded, including a genuine empty result.
- `stale`: prior data remains visible after a refresh failure.
- `error`: the initial request failed and there is no data to show.

Show a retry action for `error` and `stale`. For polled data, show the last successful refresh time when updates pause.

## Test seams

Behavior tests belong at public seams:

- readiness derived from API-visible configuration;
- route-to-navigation state;
- URL-backed task-detail section parsing and serialization.

Do not test component internals or duplicate implementation logic in assertions.

## Verification

Run from `web/`:

```bash
npm run check
npm run build
npm run test:i18n
npx biome lint --only=lint/a11y src
```

For layout changes, inspect `/dashboard`, `/function/tasks`, `/function/tasks/detail`, and `/function/findings` at 1440 by 1000 and 390 by 844.

## Workstream fences

- Onboarding owns auth setup, login, readiness UI, LLM first-profile flow, and matching documentation.
- Core workflow owns navigation, dashboard, task list, task creation, and task-detail information architecture.
- Accessibility owns semantics, labels, focus behavior, credential controls, and shared async-state presentation.

Coordinate before editing a file outside the assigned workstream.
