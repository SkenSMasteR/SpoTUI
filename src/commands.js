import { handleActionsCommand } from "./actions.js";
import { applyCustomBarState, applyInputButtonsVisibility, applyInputColors, applyLyricColors, applyPanelColors, applyPlayerBarColors, applyPlayerBarVisibility, applyProgressBarColors, applyLyricLineSpacing, applyVisualizerColor, applyVisualizerGap, handleColorArgs, toggleLogo, updateCustomBar } from "./appearance.js";
import { resetGrid } from "./ascii.js";
import { initUpdateBanner, showRestartPopup } from "./banner.js";
import { ACTIONS_STORAGE_KEY, ANIMATION_KEY, CUSTOM_BAR_ENABLED, CUSTOM_BAR_PROGRESS_STYLE, INPUT_BG, INPUT_BG_HOVER, INPUT_BORDER, INPUT_BUTTONS, INPUT_TEXT, KEYBIND_STORAGE_KEY, LAUNCHED_KEY, LYRICS_ANIMATION_KEY, LYRICS_COLOR_ACTIVE, LYRICS_COLOR_INACTIVE, LYRICS_COLOR_LIGHT_INACTIVE, LYRICS_LINE_SPACING, PANEL_BG, PANEL_BORDER, PANEL_TEXT, PLAYER_BAR_BG, PLAYER_BAR_BORDER, PLAYER_BAR_TEXT, PLAYER_BAR_VISIBLE, PROGRESS_BAR_BG, PROGRESS_BAR_FG, PROGRESS_STYLES, UPDATE_BANNER_KEY, VISUALIZER_BARS, VISUALIZER_COLOR, VISUALIZER_GAP, VISUALIZER_MODE, VISUALIZER_SMOOTH, WP_OPACITY_KEY, WP_URL_KEY } from "./constants.js";
import { getAllowedJamGuestCommands, jamCreate, jamJoin, jamLeave, jamSay } from "./jam.js";
import { getKeybinds, isRestrictedThemeCommand, saveKeybinds, stripCommandPrefix } from "./keybinds.js";
import { handleLyricsCommand, syncLyricsHighlight } from "./lyrics.js";
import { handleVisualizerCommand, refreshVisualizer } from "./visualizer.js";
import { getAllowedOnboardingCommands } from "./onboarding.js";
import { openAboutPanel, closeActivePanel, openHelpPanel, openPlaylistPanel, openAdd2listPanel, openThemePanel } from "./panels.js";
import { closeQueuePanel, openQueuePanel } from "./queue.js";
import { openPluginsPanel } from "./plugins.js";
import { dispatchPluginCommand } from "./spotui-api.js";
import { getPlaylists } from "./playlists.js";
import { openSearchPanel } from "./search.js";
import { app } from "./state.js";
import { storageClear, storageGet, storageRemove, storageSet } from "./storage.js";
import { applyThemeByName } from "./themes.js";
import { enterStandby } from "./standby.js";
import { playFresh } from "./utils.js";
import { setWallpaper } from "./wallpaper.js";

const playerMap = {
    play: { fn: () => { if (!Spicetify.Player.isPlaying()) Spicetify.Player.togglePlay(); }, name: "Play" },
    pause: { fn: () => { if (Spicetify.Player.isPlaying()) Spicetify.Player.togglePlay(); }, name: "Pause" },
    p: { fn: () => { const p = Spicetify.Player.isPlaying(); Spicetify.Player.togglePlay(); return p; }, name: "Play/PauseToggle" },
    skip: { fn: () => Spicetify.Player.next(), name: "Skip" },
    back: { fn: () => Spicetify.Player.back(), name: "Back" },
    shuffle: { fn: () => { const s = Spicetify.Player.getShuffle(); Spicetify.Player.setShuffle(!s); return s; }, name: "Shuffle" },
    like: { fn: async () => { const h = await Spicetify.Player.getHeart(); await Spicetify.Player.toggleHeart(); return h; }, name: "Like" }
};

export async function execute(cmd, opts = {}) {
    const cleanedCmd = stripCommandPrefix(cmd);
    const [rawCommand, ...args] = cleanedCmd.split(/\s+/);
    const command = (rawCommand || "").toLowerCase();
    const argText = args.join(" ").trim();
    if (opts.fromTheme && isRestrictedThemeCommand(cleanedCmd)) return;

    const allowedOnboardingCommands = opts.bypassOnboarding ? null : getAllowedOnboardingCommands();
    if (allowedOnboardingCommands && !allowedOnboardingCommands.has(command)) return;

    const allowedJamCommands = getAllowedJamGuestCommands();
    if (allowedJamCommands && !allowedJamCommands.has(command)) {
        jamSay("Commands limited to: `volume`, `lyrics`, `visualizer`, `jam leave`");
        return;
    }

    if (command === "tui") {
        const argsLower = args.map((a) => a.toLowerCase());
        if (argsLower.includes("-l") && argsLower.includes("-a")) {
            const state = (args[args.length - 1] || "").toLowerCase();
            if (state === "off") {
                app.asciiEnabled = false;
                resetGrid();
                storageSet(ANIMATION_KEY, "off");
            } else if (state === "on") {
                app.asciiEnabled = true;
                storageRemove(ANIMATION_KEY);
            }
            return;
        }
        if (argsLower[0] === "-l") {
            const state = (args[1] || "").toLowerCase();
            if (state === "on" || state === "off") {
                toggleLogo(state);
            }
            return;
        }
        if (argsLower.includes("-wp")) {
            const urlIdx = argsLower.indexOf("-wp") + 1;
            const url = args[urlIdx];
            if ((url || "").toLowerCase() === "off") {
                const wp = document.getElementById("spotui-wallpaper");
                if (wp) wp.remove();
                storageRemove(WP_URL_KEY);
                storageRemove(WP_OPACITY_KEY);
                return;
            }
            if (url) {
                let opacity = "1";
                const oIdx = argsLower.indexOf("-o");
                if (oIdx !== -1 && args[oIdx + 1]) opacity = args[oIdx + 1];
                setWallpaper(url, opacity);
            }
            return;
        }
        if (argsLower.includes("-t")) {
            const tIndex = argsLower.indexOf("-t");
            if (argsLower[tIndex+1] === "pull" && args[tIndex+2]) {
                const base64Name = args[tIndex+2];
                const channel = argsLower.includes("-live") ? "live" : "stable";
                try {
                    const bytes = Uint8Array.from(atob(base64Name), (byte) => byte.charCodeAt(0));
                    const themeName = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
                    await applyThemeByName(themeName, { channel });
                } catch (e) {}
            }
            return;
        }
        if (argsLower[0] === "bind") {
            if (argsLower[1] === "clear" && args.length === 2) {
                saveKeybinds({});
                return;
            }
            const bindMatch = cleanedCmd.match(/^tui\s+bind\s+"([A-Za-z])"\s+"([^"]+)"\s*$/i);
            if (bindMatch) {
                const combo = "Alt+" + bindMatch[1].toUpperCase();
                const binds = getKeybinds();
                binds[combo] = bindMatch[2];
                saveKeybinds(binds);
            }
            return;
        }
        if (argsLower[0] === "unbind") {
            const unbindMatch = cleanedCmd.match(/^tui\s+unbind\s+"([A-Za-z])"\s*$/i);
            if (unbindMatch) {
                const combo = "Alt+" + unbindMatch[1].toUpperCase();
                const binds = getKeybinds();
                delete binds[combo];
                saveKeybinds(binds);
            } else if (argsLower[1] === "all") {
                saveKeybinds({});
            }
            return;
        }
        if (argsLower[0] === "actions") {
            handleActionsCommand(cleanedCmd);
            return;
        }
        if (argsLower.includes("-ly") && argsLower.includes("-cp")) {
            handleColorArgs(args, {
                "-active": LYRICS_COLOR_ACTIVE,
                "-inactive": LYRICS_COLOR_INACTIVE,
                "-near": LYRICS_COLOR_LIGHT_INACTIVE,
            });
            applyLyricColors();
            return;
        }
        if (argsLower.includes("-viz")) {
            const filteredArgs = [];
            for (let i = 0; i < args.length; i++) {
                if (argsLower[i] === "-gap") {
                    const value = (args[i + 1] || "").toLowerCase();
                    if (value === "off") {
                        storageRemove(VISUALIZER_GAP);
                    } else if (/^\d+$/.test(value)) {
                        storageSet(VISUALIZER_GAP, String(Math.min(Number(value), 100)));
                    }
                    i++;
                } else if (argsLower[i] === "-bars") {
                    const value = (args[i + 1] || "").toLowerCase();
                    if (value === "off") {
                        storageRemove(VISUALIZER_BARS);
                    } else if (/^\d+$/.test(value)) {
                        storageSet(VISUALIZER_BARS, String(Math.min(Math.max(Number(value), 1), 256)));
                    }
                    i++;
                } else if (argsLower[i] === "-smooth") {
                    const value = (args[i + 1] || "").toLowerCase();
                    if (value === "off") {
                        storageRemove(VISUALIZER_SMOOTH);
                    } else if (/^\d+$/.test(value)) {
                        storageSet(VISUALIZER_SMOOTH, String(Math.min(Math.max(Number(value), 1), 100)));
                    }
                    i++;
                } else if (argsLower[i] === "-mode") {
                    const value = (args[i + 1] || "").toLowerCase();
                    if (value === "off") {
                        storageRemove(VISUALIZER_MODE);
                    } else if (value === "global" || value === "adaptive") {
                        storageSet(VISUALIZER_MODE, value);
                    }
                    i++;
                } else {
                    filteredArgs.push(args[i]);
                }
            }
            if (filteredArgs.length > 1 || (filteredArgs.length === 1 && filteredArgs[0].toLowerCase() === "off")) {
                handleColorArgs(filteredArgs, { "-color": VISUALIZER_COLOR });
                applyVisualizerColor();
            }
            applyVisualizerGap();
            refreshVisualizer();
            return;
        }
        if (argsLower.includes("-ly") && argsLower.includes("-animation")) {
            const idx = argsLower.indexOf("-animation");
            const state = (args[idx + 1] || "").toLowerCase();
            if (state === "on") {
                document.body.classList.add("spotui-lyrics-animation-on");
                storageSet(LYRICS_ANIMATION_KEY, "on");
            } else if (state === "off") {
                document.body.classList.remove("spotui-lyrics-animation-on");
                storageSet(LYRICS_ANIMATION_KEY, "off");
            }
            if (app.lyricsPanelOpen) {
                syncLyricsHighlight(true);
            }
            return;
        }
        if (argsLower.includes("-ly") && argsLower.includes("-spacing")) {
        	const idx = argsLower.indexOf("-spacing");
        	let value = args[idx + 1];
        	if ((value || "").toLowerCase() === "off") {
        		storageRemove(LYRICS_LINE_SPACING);
        	} else {
				if (!isNaN(value)) {
					value = value + "px";	
				}
        		storageSet(LYRICS_LINE_SPACING, value);
        	}
        	applyLyricLineSpacing();
        	return;
        }
        if (argsLower.includes("-bar")) {
            if (argsLower.includes("-v")) {
                const idx = argsLower.indexOf("-v");
                const state = (args[idx + 1] || "").toLowerCase();
                if (state === "on" || state === "off") {
                    storageSet(PLAYER_BAR_VISIBLE, state);
                    applyPlayerBarVisibility();
                    applyCustomBarState();
                }
                const newArgs = args.filter((arg, i) => i !== idx && i !== idx + 1);
                if (newArgs.length > 1) {
                    handleColorArgs(newArgs, {
                        "-bg": PLAYER_BAR_BG,
                        "-border": PLAYER_BAR_BORDER,
                        "-text": PLAYER_BAR_TEXT,
                    });
                    applyPlayerBarColors();
                }
            } else if (argsLower.includes("-c")) {
                const idx = argsLower.indexOf("-c");
                const state = (args[idx + 1] || "").toLowerCase();
                if (state === "on" || state === "off") {
                    storageSet(CUSTOM_BAR_ENABLED, state);
                    applyCustomBarState();
                }
                if (argsLower.includes("-progress")) {
                    const pIdx = argsLower.indexOf("-progress");
                    const styleId = (args[pIdx + 1] || "").toLowerCase();
                    if (styleId && PROGRESS_STYLES[styleId]) {
                        storageSet(CUSTOM_BAR_PROGRESS_STYLE, styleId);
                        if (storageGet(CUSTOM_BAR_ENABLED) === "on") updateCustomBar();
                    }
                }
            } else {
                handleColorArgs(args, {
                    "-bg": PLAYER_BAR_BG,
                    "-border": PLAYER_BAR_BORDER,
                    "-text": PLAYER_BAR_TEXT,
                });
                applyPlayerBarColors();
            }
            return;
        }
        if (argsLower.includes("-progress")) {
            handleColorArgs(args, {
                "-bg": PROGRESS_BAR_BG,
                "-fg": PROGRESS_BAR_FG,
            });
            applyProgressBarColors();
            return;
        }
        if (argsLower.includes("-panel")) {
            handleColorArgs(args, {
                "-bg": PANEL_BG,
                "-border": PANEL_BORDER,
                "-text": PANEL_TEXT,
            });
            applyPanelColors();
            return;
        }
        if (argsLower.includes("-inputs")) {
            if (argsLower.includes("-buttons")) {
                const idx = argsLower.indexOf("-buttons");
                const state = (args[idx + 1] || "").toLowerCase();
                if (state === "on" || state === "off") {
                    storageSet(INPUT_BUTTONS, state);
                    applyInputButtonsVisibility();
                }
            }
            const filteredArgs = [];
            for (let i = 0; i < args.length; i++) {
                if (argsLower[i] === "-buttons") {
                    i++;
                } else {
                    filteredArgs.push(args[i]);
                }
            }
            if (filteredArgs.length > 1 || (filteredArgs.length === 1 && filteredArgs[0].toLowerCase() === "off")) {
                handleColorArgs(filteredArgs, {
                    "-bg": INPUT_BG,
                    "-bg-hover": INPUT_BG_HOVER,
                    "-text": INPUT_TEXT,
                    "-border": INPUT_BORDER,
                });
                applyInputColors();
            }
            return;
        }
        if (argsLower[0] === "restore") {
            const fullRestore = argsLower[1] === "-full";
            const launchedValue = storageGet(LAUNCHED_KEY);
            const bannerValue = storageGet(UPDATE_BANNER_KEY);
            const keybindsValue = storageGet(KEYBIND_STORAGE_KEY);
            const actionsValue = storageGet(ACTIONS_STORAGE_KEY);
            storageClear();
            if (!fullRestore) {
                if (launchedValue !== null) storageSet(LAUNCHED_KEY, launchedValue);
                if (bannerValue !== null) storageSet(UPDATE_BANNER_KEY, bannerValue);
                if (keybindsValue !== null) storageSet(KEYBIND_STORAGE_KEY, keybindsValue);
                if (actionsValue !== null) storageSet(ACTIONS_STORAGE_KEY, actionsValue);
            }
            showRestartPopup("Wait 5 seconds and relaunch Spotify", true);
            setTimeout(() => location.reload(), 100);
            return;
        }
        return;
    }

    if (command === "standby") { closeActivePanel(); await enterStandby(); return; }
    if (command === "help") { openHelpPanel(); return; }
    if (command === "about") { openAboutPanel(); return; }
    if (command === "playlist" || command === "list") { 
        if (argText) {
            try {
                app.playlists = await getPlaylists();
            } catch (err) {
                jamSay("Playlist error: " + err.message);
                return;
            }

            const query = argText.toLowerCase();
            const match = app.playlists.filter(p => p.name.toLowerCase().includes(query));
            if (match.length === 1) {
                await playFresh(match[0].uri);
                return;
            } else if (match.length > 1) {
                jamSay("Multiple matches: " + match.map(p => p.name).join(", "));
                return;
            }
        }

        openPlaylistPanel(); return; 
    }
    if (command === "add2list") { openAdd2listPanel(); return; }
    if (command === "queue") {
        if (app.queuePanelOpen) { closeQueuePanel(); return; }
        closeActivePanel();
        openQueuePanel();
        return;
    }
    if (command === "plugins") { await openPluginsPanel(); return; }
    if (command === "theme") { openThemePanel(); return; }
    if (command === "discord") {
        storageRemove(UPDATE_BANNER_KEY);
        const existingBanner = document.getElementById("spotui-update-banner");
        if (existingBanner) existingBanner.remove();
        initUpdateBanner();
        return;
    }

    if (playerMap[command]) {
        const act = playerMap[command];
        try { await act.fn(); } catch {}
        return;
    }

    if (command === "search") {
        closeActivePanel();
        openSearchPanel(argText);
        return;
    }

    if (command === "seek" || command === "s") {
        try {
            if (!argText) return;
            const parts = argText.split(':').map(Number);
            if (parts.length !== 2 || parts.some(isNaN)) return;
            Spicetify.Player.seek((parts[0] * 60 + parts[1]) * 1000);
        } catch {}
        return;
    }

    if (command === "volume" || command === "v") {
        try {
            if (!argText) return;
            const percent = Number(argText);
            if (!Number.isFinite(percent) || percent < 0 || percent > 100) return;
            Spicetify.Player.setVolume(percent / 100);
        } catch {}
        return;
    }

    if (command === "loop") { handleRepeatCommand("loop", argText); return; }
    if (command === "superloop") { handleRepeatCommand("superloop", argText); return; }
    if (command === "lyrics") { handleLyricsCommand(argText); return; }
    if (command === "visualizer") { handleVisualizerCommand(argText); return; }
    if (command === "dj") {
        try {
            app.playlists = await getPlaylists();
            const match = app.playlists.find((p) => p.name === "DJ");
            if (!match) {
                jamSay("Spotify DJ isn’t available for your account yet.");
                return;
            }
            await playFresh(match.uri);
        } catch (err) {
            jamSay("Spotify DJ isn’t available for your account yet.");
        }
        return;
    }

    if (command === "echo") {
        if (argText) jamSay(argText);
        return;
    }

    if (command === "jam") {
        const sub = (args[0] || "").toLowerCase();
        if (sub === "create") { await jamCreate(); return; }
        if (sub === "join") { await jamJoin(args[1]); return; }
        if (sub === "leave") { await jamLeave(); return; }
        jamSay("Usage: jam create | jam join <pin> | jam leave");
        return;
    }
    await dispatchPluginCommand(command, args);
}
export function handleRepeatCommand(kind, arg) {
    try {
        const current = Spicetify.Player.getRepeat();
        const targetMode = kind === "loop" ? 1 : 2;
        let nextMode = targetMode;
        const normalizedArg = String(arg || "").trim().toLowerCase();

        if (normalizedArg === "on") nextMode = targetMode;
        else if (normalizedArg === "off") nextMode = 0;
        else if (normalizedArg === "") nextMode = current === targetMode ? 0 : targetMode;
        else return;

        Spicetify.Player.setRepeat(nextMode);
    } catch (err) {}
}
