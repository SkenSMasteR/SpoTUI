# Plugin Development

The SpoTUI plugin API is in development and may change. This page documents the API as it exists at the time of writing.

Plugins run JavaScript in Spotify. The `SpoTUI` object is available when a plugin starts.

## Register a command

```js
SpoTUI.registerCommand("hello", ({ echo }) => {
    echo("Hello from a plugin");
}, "Show a plugin greeting.");
```

`registerCommand` adds a command to SpoTUI and `/help`. Its handler receives `{ command, args, echo }` and can be asynchronous. Built-in commands take priority. The call returns a function that unregisters the command.

## API methods

| Method | Behavior |
|--------|----------|
| `registerCommand(name, handler, description = "")` | Register a command and help description. Returns an unregister function. |
| `on(event, handler)` | Subscribe to a SpoTUI event. The handler receives the event detail and the call returns an unsubscribe function. |
| `echo(text)` | Show a SpoTUI message. |
| `runCommand(text)` | Run a SpoTUI command. Returns a promise. |
| `openLyrics()` | Open the SpoTUI lyrics panel. |
| `getAccentColor()` | Get the current SpoTUI accent color. |
| `closePane()` | Close the active SpoTUI pane. |

## Events

### `command`

Fires when a command is passed to plugins. Its detail is `{ command, args, echo }`.

### `paneclose`

Fires when a SpoTUI pane closes. Its detail is the pane's CSS class name, such as `spotui-help-panel`.

```js
SpoTUI.on("paneclose", pane => {
    console.log("Closed pane:", pane);
});
```
