# Actions (Deprecated)

> ⚠️ **Actions are deprecated and were removed from SpoTUI core in v3.0.0.** The built-in commands below are for `spotui@2.3.3` through `spotui@2.8.0` only.

For SpoTUI 3.0.0 and later, install **Actions Reborn** from `/plugins` to restore action functionality. It is maintained separately from SpoTUI core, so updates and compatibility depend on community contributions. It may stop working as SpoTUI changes.

## Built-in Actions in SpoTUI 2.3.3 through 2.8.0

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

## Actions Reborn commands

After installing Actions Reborn, use its plugin command:

```text
/actions create <name>
/actions "<name>" "<listener>" "<command>"
/actions list
/actions enable <name>
/actions disable <name>
/actions delete <name>
```

Action definitions use local storage. Actions Reborn reuses definitions saved by the old built-in system when they are available.

## Action targets

Actions Reborn supports pane-close listeners. Targets can be combined with `|`:

| Target | Description |
|--------|-------------|
| `actions:spotui@pane_close` | Fires when any SpoTUI pane closes |
| `actions:spotui@pane_close>help` | Fires when the help pane closes |
| `actions:spotui@pane_close>about` | Fires when the about pane closes |
| `actions:spotui@pane_close>playlist` | Fires when the playlist pane closes |
| `actions:spotui@pane_close>add2list` | Fires when the add-to-playlist pane closes |
| `actions:spotui@pane_close>queue` | Fires when the queue pane closes |
| `actions:spotui@pane_close>theme` | Fires when the theme pane closes |
| `actions:spotui@pane_close>lyrics` | Fires when the lyrics pane closes |
| `actions:spotui@pane_close>search` | Fires when the search pane closes |
| `actions:spotui@pane_close>!<pane>` | Fires when any pane except `<pane>` closes |
| `actions:spotui@pane_close><pane> \| spotui@pane_close><pane>` | Fires when either listed pane closes |
| `actions:spotui@pane_close>!<pane> \| spotui@pane_close>!<pane>` | Fires when neither listed pane closes |
