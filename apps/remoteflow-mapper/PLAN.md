# RemoteFlow Mapper

## Goal

For anyone who saw "use an idle Apple TV remote for voice coding" and wants to feel the idea before buying or pairing anything. Open the gallery card, press a button on an on-screen controller, and watch it dictate, send, undo and approve in a mock coding assistant. Then remap any button, or bind a real key, macro pad, clicker or gamepad to it. Done means all of that works in a static page with no account, server or key.

## Sources

- Post: https://x.com/openmys/status/2138179820043501652 (@openmys, RemoteFlow)
- Quoted post: https://x.com/openmys/status/2137852280418468260 (@openmys, DJI Mic 3 as a walkie-talkie for Codex)
- RemoteFlow repo: https://github.com/JosssphZhou/RemoteFlow (GPL-3.0; the GitHub profile lists @openmys as its X handle)
- dji-vibe-mic by @misakagogogo: https://github.com/Misakago/dji-vibe-mic, and the @openmys fork: https://github.com/JosssphZhou/dji-vibe-mic

This demo shares the idea only. It copies no code or artwork from those repos, and its presets are not RemoteFlow's recommended layout.

## In scope

1. **Virtual controller.** An on-screen remote with a touchpad, select, back, TV, play/pause and volume. Dragging the touchpad moves a virtual cursor on a mock desktop, labeled as a simulation. Select clicks what is under the cursor.
2. **Real input.** Keyboard events and the Gamepad API drive the same buttons. A "press a key to bind" flow captures a key, a key combination or a gamepad button. A gamepad's left stick moves the cursor.
3. **Mapping editor.** Every button has a single, double and long press. Actions: dictation, send, undo, new line, approve, switch app, click at cursor, or a batch macro (ordered steps with waits). Double and long press timing is adjustable.
4. **Mock assistant.** Dictation uses the Web Speech API where available and falls back to labeled sample text. Send, undo, new line and approve act on the conversation. Replies are scripted and labeled.
5. **Event log.** Every input, its gesture, the action and the result, including unbound keys and macro steps.
6. **Presets.** "DJI mic style (2 buttons)", "Apple TV remote", "Macro pad 6 keys".
7. **Export, import, persistence.** Mapping as JSON (copy, download, paste, file), validated on import. Edits persist in `localStorage`, per preset.
8. **Footer.** Credits, source links, and "unofficial demo, not RemoteFlow itself".
9. **Tests.** `bun test` covers gesture timing, the macro runner and mapping import/export validation, plus input normalization and the mock assistant.
10. **Responsive.** Works at desktop and phone widths.

## Out of scope

- Reading a real Apple TV remote or DJI mic. A browser cannot, unless the device already sends keystrokes or shows up as a gamepad.
- Controlling anything outside the page: other apps, the real cursor, a real assistant.
- Calling a model. There is no API key.
- RemoteFlow's own features such as its wheel, per-app profiles and remote microphone.
- Nested macros, and more than one macro at a time.

## Stack

- Bun, Vite, React, TypeScript, plain CSS, `lucide-react` icons and self-hosted fonts.
- `bun run build` type-checks and emits static files to `dist/` with Vite `base: './'`.

## UX

- **First screen:** controller, mock desktop and mapping editor side by side, with the Apple TV remote preset loaded and the assistant empty. The empty state says which button to press first.
- **Main interaction:** press a button, see the assistant change and the log explain why.
- **Phone:** desktop first, controller directly under it, then the editor and log.
- **Empty and error states:** empty assistant, editor app, terminal and log; "nothing to send/undo/approve" results; microphone denied or unavailable falls back to sample text and says so; import errors list each problem and leave the current mapping alone.
- **Accessibility:** controller buttons work with Enter and Space, and bound keys do not hijack typing or keyboard navigation. Reduced motion is respected.
- No API key is needed.

## File structure

```
apps/remoteflow-mapper/
  PLAN.md  demo.json  package.json  bun.lock  bunfig.toml
  index.html  vite.config.ts  tsconfig.json
  public/favicon.svg
  src/
    main.tsx  App.tsx  styles.css  vite-env.d.ts
    engine.ts               wires inputs -> gestures -> actions -> log, outside React
    lib/types.ts            shared types and labels
    lib/gestures.ts         single / double / long detection
    lib/macro.ts            batch runner with waits and cancel
    lib/mapping.ts          presets, validation, import/export
    lib/inputs.ts           key and gamepad normalization
    lib/assistant.ts        mock assistant state machine
    lib/dictation.ts        Web Speech with sample-text fallback
    lib/storage.ts          localStorage
    lib/*.test.ts  lib/fakeClock.ts
    components/icons.tsx  Device.tsx  Desktop.tsx  Editor.tsx  EventLog.tsx  TransferDialog.tsx
```

## Tasks

1. **Core logic and tests.** Acceptance: `bun test` passes for gesture boundaries, macro order, waits and cancel, and rejects malformed mappings with a path in each error. Depends on: nothing.
2. **Mock assistant and desktop.** Acceptance: on-screen send, undo and approve visibly change the conversation, and approved changes appear in the mock editor. Depends on: 1.
3. **Virtual controllers.** Acceptance: pressing a button fires its mapped action, and dragging the touchpad moves the cursor without firing select. Depends on: 1, 2.
4. **Real input and bind flow.** Acceptance: a captured key or gamepad button triggers the same mapping, and typing in a field does not. Depends on: 3.
5. **Mapping editor and macros.** Acceptance: changing an action takes effect on the next press, and a macro runs its steps in order with waits. Depends on: 3.
6. **Presets, import, export, persistence.** Acceptance: a reload keeps edits, an exported file imports back identically, and a bad file changes nothing. Depends on: 5.
7. **Event log, footer, responsive pass.** Acceptance: every input produces a line, and there is no horizontal scroll at 390 px. Depends on: 3 to 6.
8. **Verify the build from a subpath.** Acceptance: `dist/` served under `/tech-demos/remoteflow-mapper/` loads with no console errors. Depends on: 7.

## Risks

- **Absolute asset paths break GitHub Pages.** Use `base: './'` and test from the real subpath.
- **Web Speech differs by browser, and some browsers send audio to a speech service.** Say so in the UI, offer sample text, and fall back on any error.
- **Pads and clickers may send an instant key down and up**, so a long press never registers. Say so next to the binding.
- **Browsers and operating systems reserve some shortcuts and media keys.** Unbound keys show in the log so people can see what their device sends.
- **Bound keys could trap keyboard users.** Tab and Escape cannot be bound, and typing takes priority in text fields.

## demo.json (draft)

- `title`: RemoteFlow Mapper
- `description`: Turn any controller into a voice-coding remote. Press an on-screen remote, or bind a macro pad, clicker or gamepad, and map single, double and long presses to dictate, send, undo, approve or a batch macro in a mock assistant.
- `date`: 2026-12-31
- `sourceUrl`: https://x.com/openmys/status/2138179820043501652
