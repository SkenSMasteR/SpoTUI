<div align="center">
  <table>
    <tr>
      <td>
        <img src="assets/logo.png" alt="SpoTUI Logo" width="200"/>
      </td>
      <td>
        <img src="banner-gif.gif" alt="SpoTUI Banner"/>
      </td>
    </tr>
  </table>

  <h1>SpoTUI</h1>

  <p>
    SpoTUI is a terminal-inspired theme for Spotify that overlays a custom,<br>
    keyboard-driven interface directly inside the Spotify client.<br>
    It is built for <a href="https://spicetify.app/">Spicetify</a>.
  </p>
</div>

<p align="center">
  <a href="https://ko-fi.com/skens">
    <img src="https://img.shields.io/badge/Support-SpoTUI-ff8c42?style=for-the-badge&logo=ko-fi&logoColor=white&labelColor=101010" alt="Support SpoTUI on Ko-fi">
  </a>
</p>

![SpoTUI preview](https://img.ge/i/OJuvD46.png)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="https://img.ge/i/aZzwF75.png" alt="Installation">
    </td>
    <td align="center" width="50%">
      <a href="#linux">Linux</a><br><br>
      <a href="#windows">Windows</a><br><br>
      <a href="#marketplace">Marketplace</a>
    </td>
  </tr>
</table>

## Usage

Type `help` in the SpoTUI command bar to see a list of available commands.

| Command | Description |
|---------|-------------|
| `tui -l <on/off>` | Toggle ASCII logo visibility |
| `tui -l -a <on/off>` | Toggle ASCII animation |
| `tui -wp <url> [-o <opacity>]` | Set wallpaper (opacity 0-1) |
| `tui -t pull <theme_id> [-live]` | Apply a theme by its ID from the stable feed, or the live feed with `-live` (you can find the id on our website) |
| `tui bind "<Letter>" "<command>"` | Binds Alt+`<Letter>` to run a TUI command |
| `tui unbind "<Letter>"` | Remove the Alt+<Letter> keybind |
| `tui bind clear` | Remove all keybinds |
| `tui -wp off` | Remove wallpaper |
| `tui -ly -cp -active <#hex> -inactive <#hex> -near <#hex>` | Set lyrics colors |
| `tui -ly -cp off` | Reset lyrics colors |
| `tui -ly -animation <on/off>` | Toggle lyrics loader animation |
| `tui -ly -spacing <value>` | Controls vertical spacing between lines in lyrics |
| `tui -ly -spacing off` | Resets line spacing in lyrics |
| `tui -viz -color <#hex>` | Set visualizer bar color |
| `tui -viz -gap <px>` | Set gap between visualizer bars (0 = touching) |
| `tui -viz -gap off` | Reset visualizer bar gap |
| `tui -viz -bars <count>` | Set how many visualizer bars to show |
| `tui -viz -bars off` | Reset visualizer bar count |
| `tui -viz -smooth <1-100>` | Set visualizer bar smoothing |
| `tui -viz -smooth off` | Reset visualizer bar smoothing |
| `tui -viz -mode <adaptive/global>` | Set visualizer reaction mode |
| `tui -viz -mode off` | Reset visualizer reaction mode |
| `tui -viz off` | Reset visualizer bar color |
| `tui -bar -bg <#hex> -border <#hex> -text <#hex>` | Set player bar colors |
| `tui -bar -v <on/off>` | Toggle native play bar visibility |
| `tui -bar -c <on/off>` | Toggle custom TUI play bar |
| `tui -bar -c -progress <id>` | Set custom play bar progress style |
| `tui -bar off` | Reset player bar colors |
| `tui -progress -bg <#hex> -fg <#hex>` | Set progress bar colors |
| `tui -progress off` | Reset progress bar colors |
| `tui -inputs -bg <#hex> -bg-hover <#hex> -text <#hex> -border <#hex>` | Set input colors |
| `tui -inputs -buttons <on/off>` | Toggle bottom right buttons visibility |
| `tui -inputs off` | Reset input colors |
| `tui -panel -bg <#hex> -border <#hex> -text <#hex>` | Set help/playlist/theme/about panel colors |
| `tui -panel off` | Reset panel colors |
| `playlist` / `list` `<playlist-name>` | Open playlist viewer or play a specific playlist |
| `add2list` | Add the current song to a playlist |
| `queue` | View and reorder the play queue |
| `play` / `pause` / `p` | Toggle playback |
| `skip` | Next track |
| `back` | Previous track |
| `s` / `seek <mm:ss>` | Jump to a specific time |
| `v` / `volume <%>` | Set volume (0-100) |
| `shuffle` | Toggle shuffle |
| `loop` / `superloop` | Toggle repeat mode |
| `like` | Like/unlike current song |
| `lyrics` | Toggle lyrics panel |
| `visualizer` | Toggle audio visualizer |
| `dj` | Play the DJ playlist |
| `echo <text>` | Display a message |
| `search <query>` | Search Spotify |
| `about` | Show about panel |
| `theme` | Browse and apply themes |
| `discord` | Show the Discord update banner and re-enable it on boot |
| `standby` | Enter standby mode (any key to exit) |
| `jam create` | Start a listening jam and get a PIN |
| `jam join <pin>` | Join a jam by PIN (volume/lyrics only) |
| `jam leave` | Leave the current jam |
| `help` | Show the help panel |

## Plugin API

Installed plugins run as JavaScript on Spotify startup. Use `window.SpoTUI` from a plugin's `main.js`. For example, this adds a command with Tab completion:

```js
SpoTUI.registerCommand("my-track", ({ echo }) => {
    echo(Spicetify.Player.data?.item?.name || "No track selected");
});
```

| Method | Behavior |
| --- | --- |
| `registerCommand(name, handler, description = "")` | Adds a command with Tab completion and a /help entry, and returns an unregister function. The handler receives `{ command, args, echo }` and may be async. Built-in commands take priority. |
| `on(event, handler)` | Subscribes to an event and returns an unsubscribe function. The handler receives the event detail directly. |
| `echo(text)` | Displays a toast notification. |
| `runCommand(text)` | Runs a terminal command and returns a promise. |
| `openLyrics()` | Opens the SpoTUI lyrics panel. |
| `getAccentColor()` | Returns the active SpoTUI accent color. |
| `closePane()` | Closes the active SpoTUI pane. |

Plugins can subscribe to the `command` event or listen directly on `document` using the `spotui:command` event. The `paneclose` event fires when any SpoTUI pane closes; its detail is the pane's CSS class name.

<details>
  <summary>Deprecated Actions documentation</summary>

  <h2>⚠️ ACTIONS ARE DEPRECATED ⚠️</h2>

  **Actions were introduced in `spotui@2.3.3` and work through `spotui@2.8.0`. They are removed from later versions. Use plugins for event-driven features.**

  Actions run a command when a listener fires. Create one, then bind it:

  ```bash
  tui actions create autolyrics
  tui actions "autolyrics" "actions:spotui@pane_close>!lyrics" "lyrics on"
  ```

  | Command | Description |
  |---------|-------------|
  | `tui actions create <name>` | Create a named action |
  | `tui actions "<name>" "<listener>" "<command>"` | Bind an action to a listener |
  | `tui actions list` | List saved actions |
  | `tui actions enable <name>` | Enable an action |
  | `tui actions disable <name>` | Disable an action |
  | `tui actions delete <name>` | Delete an action |

  ### Action Targets

  | Target | Description |
  |--------|-------------|
  | `actions:spotui@pane_close` | Fires when any pane closes |
  | `actions:spotui@pane_close>help` | Fires when the help pane closes |
  | `actions:spotui@pane_close>about` | Fires when the about pane closes |
  | `actions:spotui@pane_close>playlist` | Fires when the playlist pane closes |
  | `actions:spotui@pane_close>theme` | Fires when the theme pane closes |
  | `actions:spotui@pane_close>lyrics` | Fires when the lyrics pane closes |
  | `actions:spotui@pane_close>search` | Fires when the search pane closes |
  | `actions:spotui@pane_close>!<pane>` | Fires when any pane except `<pane>` closes |
  | `actions:spotui@pane_close><pane> \| spotui@pane_close><pane>` | Fires when any listed pane closes |
  | `actions:spotui@pane_close>!<pane> \| spotui@pane_close>!<pane>` | Fires when the closed pane is none of the listed panes |
</details>

## Custom Play Bar Progress Styles

When the native Spotify play bar is hidden (`tui -bar -v off`), you can enable a custom, text-based TUI play bar (`tui -bar -c on`). This bar has a progress indicator with 14 different style presets.

To set a progress style, use the command: `tui -bar -c -progress <id>`

### Available Styles

| ID | Preview Example | Description |
|----|-----------------|-------------|
| `classic-block` | `████████░░░░░░░░` | Classic TUI block progress |
| `dark-block` | `▓▓▓▓▓▓▓▓░░░░░░░░` | Dark block progress |
| `gradient` | `██████▓▓▒▒░░░░░░` | Smooth block gradient |
| `thin` | `━━━━━━━━░░░░░░░░` | Bold thin line with empty blocks |
| `line` | `━━━━━━━━────────` | Smooth heavy and light line indicator |
| `square` | `■■■■■■■■□□□□□□□□` | Square bullet style |
| `circle` | `●●●●●●●●○○○○○○○○` | Circular bullet style |
| `diamond` | `◆◆◆◆◆◆◆◆◇◇◇◇◇◇◇◇` | Diamond bullet style |
| `chevron` | `>>>>>>>>░░░░░░░░` | Arrow / Chevron progress |
| `triangle` | `▶▶▶▶▶▶▶▶▷▷▷▷▷▷▷▷` | Solid and empty play-button triangles |
| `braille` | `⣿⣿⣿⣿⣿⣿⣿⣿⣀⣀⣀⣀⣀⣀⣀⣀` | Braille dot block progress |
| `retro` | `▰▰▰▰▰▰▰▰▱▱▱▱▱▱▱▱` | Retro segment blocks |
| `pixel` | `█▀█▀█▀█▀░░░░░░░░` | Checkerboard pixel progress |
| `dashed` | `━━━━━━━╸────────` | Dashed track with end handle |

## Bundling from Source

The theme's JavaScript lives as ES modules in `src/` and must be bundled into a single `theme.js` before it can be loaded by Spicetify.

From the theme root, run:

```bash
npx rollup src/main.js --file theme.js --format iife
```

This bundles `src/main.js` and outputs `theme.js` in the theme root (next to `manifest.json` and `user.css`).

## Contributing

You can add your own theme to the theme browser by visiting [spotui.root.sx](https://spotui.root.sx/).

**Note:** To help prevent broken themes and spam, you must sign in with GitHub to submit a theme.

**Note:** Do not commit the bundled `theme.js`. All PRs with the bundled JS will be closed.

---

<details>
  <summary>Stonks</summary>
  
[![Star History Chart](https://api.star-history.com/chart?repos=skensmaster/spotui&type=date&legend=bottom-right)](https://www.star-history.com/?repos=skensmaster%2Fspotui&type=date&legend=top-right)

</details>

---

<div align="center">

## Author

SkenS - https://github.com/SkenSMasteR

</div>

<div align="center">
  <img src="https://img.ge/i/tYsJn12.png" alt="End of file" width="45%" height="400px">
  <img src="https://img.ge/i/tYsJn12.png" alt="End of file" width="45%" height="400px">
</div>

---

<br><br><br><br><br><br><br><br><br><br><br>
<br><br><br><br><br><br><br><br><br><br><br>

<div align="center">
  <img src="https://img.ge/i/J1uPn48.png" alt="Install"/>
</div>

## Linux

<details>
  <summary>Linux</summary>

  <table>
    <tr>
      <td align="center" width="50%">
        <img src="https://img.ge/i/38eEU30.png" alt="Linux Installation" width="100%">
      </td>
      <td width="50%">
        1. Go in the <a href="https://spotui.root.sx/">SpoTUI Docs</a>.<br>
        2. Select <strong>"Getting Started"</strong>.<br>
        3. Follow the guide.
      </td>
    </tr>
  </table>
  > Note: If you are using Spicetify v3, follow the guide in the "spotui@&lt;version&gt;" release.
</details>

## Windows

<details>
  <summary>Windows</summary>

  <table>
    <tr>
      <td align="center" width="50%">
        <img src="https://img.ge/i/MgChs45.png" alt="Windows Installation" width="100%">
      </td>
      <td width="50%">
        1. Go in the <a href="https://spotui.root.sx/">SpoTUI Docs</a>.<br>
        2. Select <strong>"Getting Started"</strong>.<br>
        3. Follow the guide.
      </td>
    </tr>
  </table>
  > Note: If you are using Spicetify v3, follow the guide in the "spotui@&lt;version&gt;" release.
</details>

## Marketplace

<details>
  <summary>Marketplace</summary>

  <table>
    <tr>
      <td align="center" width="50%">
        <img src="https://img.ge/i/xMjX154.png" alt="Marketplace Installation" width="100%">
      </td>
      <td width="50%">
        1. In Spotify, go to the <strong>Spicetify Marketplace</strong>.<br>
        2. Select <strong>"Themes"</strong> and search for <code>SpoTUI</code>.<br>
        3. Install the theme.
      </td>
    </tr>
  </table>
  > Note: If you are using Spicetify v3, follow the guide in the "spotui@&lt;version&gt;" release.
</details>

## License

Copyright (C) 2026 SkenS (SkenSMasteR). SpoTUI is licensed under the GNU General Public License v2 (GPL-2.0). See the [LICENSE](license) file.
