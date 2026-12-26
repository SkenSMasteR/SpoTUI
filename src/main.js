import { applyCustomBarState, applyInputButtonsVisibility, applyInputColors, applyLyricColors, applyLyricLineSpacing, applyPanelColors, applyPlayerBarColors, applyPlayerBarVisibility, applyProgressBarColors, applyVisualizerColor, createControlButtons } from "./appearance.js";
import { initUpdateBanner, showRestartPopup } from "./banner.js";
import { LYRICS_ANIMATION_KEY, LYRICS_STORAGE_KEY, WP_OPACITY_KEY, WP_URL_KEY } from "./constants.js";
import { resumeJamFromStorage } from "./jam.js";
import { handleHjklKeydown, handleKeybindKeydown } from "./keybinds.js";
import { initDjBridge } from "./dj.js";
import { initLyricsBridge, openLyricsPanel, waitForPlayerReadyThen } from "./lyrics.js";
import { initPanelCloseEvents } from "./panels.js";
import { isFirstBoot, launchFirstBootIfNeeded } from "./onboarding.js";
import { initPluginApi } from "./spotui-api.js";
import { restorePlugins } from "./plugins.js";
import { initClassMap } from "./smvs.js";
import { storageGet } from "./storage.js";
import { injectStyle } from "./styles.js";
import { initSync } from "./sync.js";
import { createTerminal } from "./terminal.js";
import { restoreVisualizer } from "./visualizer.js";
import { setWallpaper } from "./wallpaper.js";

// Inject styles, set up event listeners, and restore saved state
initClassMap();
injectStyle();
document.addEventListener("keydown", handleHjklKeydown, true);
document.addEventListener("keydown", handleKeybindKeydown, true);
setTimeout(createControlButtons, 500);
setTimeout(initLyricsBridge, 1000);
setTimeout(initDjBridge, 1000);
setTimeout(initSync, 1000);

// Apply stored logo visibility preference
if (storageGet("spotui:logo-visible") === "off") {
    document.body.classList.add("logo-off");
} else {
    document.body.classList.add("logo-on");
}

// Apply stored lyrics animation preference
if (storageGet(LYRICS_ANIMATION_KEY) === "off") {
    document.body.classList.remove("spotui-lyrics-animation-on");
} else {
    document.body.classList.add("spotui-lyrics-animation-on");
}

// Create terminal when Spicetify API is ready
if (Spicetify?.Platform) createTerminal();
else setTimeout(createTerminal, 1500);

initPluginApi(openLyricsPanel);
initPanelCloseEvents();
restorePlugins();

// Initialize update banner after first boot onboarding is complete
if (!isFirstBoot()) {
    setTimeout(initUpdateBanner, 1600);
}

// Restore restart popup message across page reloads if present
try {
    const restartMessage = sessionStorage.getItem("spotui:restart-popup");
    if (restartMessage) {
        showRestartPopup(restartMessage, false);
    }
} catch (e) {}

// Launch first-boot onboarding for new users
setTimeout(() => { launchFirstBootIfNeeded().catch(() => {}); }, 2000);

// Restore saved state: lyrics panel, wallpaper, colors, jam session
try {
    if (storageGet(LYRICS_STORAGE_KEY) === "1") {
        waitForPlayerReadyThen(() => {
            if (storageGet(LYRICS_STORAGE_KEY) === "1") openLyricsPanel();
        });
    }
    if (storageGet(WP_URL_KEY)) {
        setTimeout(() => setWallpaper(storageGet(WP_URL_KEY), storageGet(WP_OPACITY_KEY) || "1", false), 1500);
    }
    applyLyricColors();
    applyLyricLineSpacing();
    applyVisualizerColor();
    restoreVisualizer();
    applyPlayerBarColors();
    applyPlayerBarVisibility();
    applyCustomBarState();
    applyProgressBarColors();
    applyInputColors();
    applyInputButtonsVisibility();
    applyPanelColors();
    resumeJamFromStorage();
} catch { }
