import { pluginCommandHelp } from "./spotui-api.js";
import { resetAllSettings } from "./appearance.js";
import { execute } from "./commands.js";
import { ADD_THEME_IMG_ERR, ADD_THEME_IMG_OK, COMMAND_LIST } from "./constants.js";
import { isRestrictedThemeCommand } from "./keybinds.js";
import { closeLyricsPanel } from "./lyrics.js";
import { closeOnboardingPanel } from "./onboarding.js";
import { getPlaylists, handlePlaylistPanelKeydown, renderPlaylistListVirtual, renderPlaylistPanel } from "./playlists.js";
import { closeQueuePanel } from "./queue.js";
import { closeSearchPanel } from "./search.js";
import { emitPluginEvent } from "./spotui-api.js";
import { app } from "./state.js";
import { print } from "./terminal.js";
import { createAddThemeCard, createThemeCard, loadThemeChannel } from "./themes.js";

let panelCloseObserver;

export function initPanelCloseEvents() {
    if (!document.body || panelCloseObserver) return;
    let openPanels = new Set([...document.body.classList].filter(name => /^spotui-.+-panel$/.test(name)));
    panelCloseObserver = new MutationObserver(() => {
        const current = new Set([...document.body.classList].filter(name => /^spotui-.+-panel$/.test(name)));
        for (const name of openPanels) {
            if (!current.has(name)) emitPluginEvent("paneclose", name);
        }
        openPanels = current;
    });
    panelCloseObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
}

// Global Escape key handler - closes active panels
export function handleGlobalEsc(e) {
    if (e.key !== "Escape") return;
    if (app.onboardingPanelOpen) {
        e.preventDefault();
        return;
    }
    e.preventDefault();
    closeActivePanel();
}

// Close all open panels
export function closeActivePanel() {
    if (app.helpPanelOpen) setPanelState("spotui-help-panel", "spotui-help-panel", "helpPanelOpen", false);
    if (app.aboutPanelOpen) setPanelState("spotui-about-panel", "spotui-about-panel", "aboutPanelOpen", false);
    if (app.pluginsPanelOpen) setPanelState("spotui-plugins-panel", "spotui-plugins-panel", "pluginsPanelOpen", false);
    if (app.lyricsPanelOpen) closeLyricsPanel();
    if (app.playlistPanelOpen) closePlaylistPanel();
    if (app.add2listPanelOpen) closeAdd2listPanel();
    if (app.queuePanelOpen) closeQueuePanel();
    if (app.themePanelOpen) closeThemePanel();
    if (app.searchPanelOpen) closeSearchPanel();
    if (app.onboardingPanelOpen) closeOnboardingPanel();
    if (app.djPanelOpen) {
        const root = document.getElementById("spotui-dj");
        app.djPanelOpen = false;
        app.djPrevPane = null;
        if (root) {
            root.classList.remove("spotui-dj-active");
            root.hidden = true;
        }
        document.body.classList.remove("spotui-dj-panel");
    }
}

// Generic panel state manager
export function setPanelState(panelId, className, openVarName, targetState) {
    const panels = {
        'helpPanelOpen': () => app.helpPanelOpen = targetState,
        'aboutPanelOpen': () => app.aboutPanelOpen = targetState,
        'pluginsPanelOpen': () => app.pluginsPanelOpen = targetState,
        'themePanelOpen': () => app.themePanelOpen = targetState,
        'onboardingPanelOpen': () => app.onboardingPanelOpen = targetState,
    };
    if (panels[openVarName]) panels[openVarName]();
    document.body.classList.toggle(className, targetState);
    const panel = document.getElementById(panelId);
    if (panel) panel.hidden = !targetState;
    const input = document.getElementById("spotui-input");
    if (input) {
        if (targetState) input.blur();
        else input.focus();
    }
    if (targetState) document.addEventListener("keydown", handleGlobalEsc);
    else document.removeEventListener("keydown", handleGlobalEsc);
}

function handleHelpKeydown(e) {
    if (!app.helpPanelOpen) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const scroller = document.querySelector("#spotui-help-panel .spotui-help-fieldset");
    if (!scroller) return;
    const step = Math.max(40, scroller.clientHeight * 0.5);
    if (e.key === "ArrowDown") scroller.scrollBy({ top: step });
    else if (e.key === "ArrowUp") scroller.scrollBy({ top: -step });
    else if (e.key === "PageDown") scroller.scrollBy({ top: scroller.clientHeight });
    else if (e.key === "PageUp") scroller.scrollBy({ top: -scroller.clientHeight });
    else if (e.key === "Home") scroller.scrollTo({ top: 0 });
    else if (e.key === "End") scroller.scrollTo({ top: scroller.scrollHeight });
    else return;
    e.preventDefault();
}

// Open or toggle help panel
export function openHelpPanel() {
    if (app.helpPanelOpen) { setPanelState("spotui-help-panel", "spotui-help-panel", "helpPanelOpen", false); return; }
    closeActivePanel();

    setPanelState("spotui-help-panel", "spotui-help-panel", "helpPanelOpen", true);
    document.removeEventListener("keydown", handleHelpKeydown, true);
    document.addEventListener("keydown", handleHelpKeydown, true);
    const panel = document.getElementById("spotui-help-panel");
    if (panel) {
        const content = panel.querySelector('.spotui-help-content');
        if (content) {
            content.innerHTML = COMMAND_LIST.map(
                item => `<div class="help-item"><span class="command">${item.cmd}</span><span class="description">${item.desc}</span></div>`
            ).join('');
            for (const item of pluginCommandHelp()) {
                const row = document.createElement("div");
                row.className = "help-item";
                const command = document.createElement("span");
                command.className = "command";
                command.textContent = item.cmd;
                const description = document.createElement("span");
                description.className = "description";
                description.textContent = item.desc;
                row.append(command, description);
                content.append(row);
            }
        }
    }
}

// Open or toggle about panel
export function openAboutPanel() {
    if (app.aboutPanelOpen) { setPanelState("spotui-about-panel", "spotui-about-panel", "aboutPanelOpen", false); return; }
    closeActivePanel();

    setPanelState("spotui-about-panel", "spotui-about-panel", "aboutPanelOpen", true);
    const panel = document.getElementById("spotui-about-panel");
    if (panel) {
        panel.innerHTML = `
<div class="help-item"><span class="command">Developer</span><span class="description">SkenS</span></div>
<div class="help-item"><span class="command">Repository</span><span class="description"><a href="https://github.com/SkenSMasteR/SpoTUI">https://github.com/SkenSMasteR/SpoTUI</a></span></div>
<div class="help-item"><span class="command">Docs</span><span class="description"><a href="https://spotui.root.sx/">https://spotui.root.sx/</a></span></div>
<div class="help-item"><span class="command">Contact</span><span class="description"><a href="mailto:receive@gmx.us">receive@gmx.us</a></span></div>
        `;
    }
}

export function closePlaylistPanel() {
    app.playlistPanelOpen = false;
    app.playlistSortOpen = false;
    app.playlistFindOpen = false;
    app.playlistFindQuery = "";
    document.body.classList.remove("spotui-playlist-panel");
    const sortMenu = document.getElementById("spotui-playlist-sort");
    if (sortMenu) sortMenu.hidden = true;
    const findInput = document.getElementById("spotui-playlist-find");
    if (findInput) { findInput.hidden = true; findInput.value = ""; }
    const infoPopup = document.getElementById("spotui-playlist-info-popup");
    if (infoPopup) infoPopup.hidden = true;
    const panel = document.getElementById("spotui-playlist-panel");
    if (panel) panel.hidden = true;
    const input = document.getElementById("spotui-input");
    if (input) input.focus();
    document.removeEventListener("keydown", handlePlaylistPanelKeydown);
}

// Open playlist panel and load users playlists
export async function openPlaylistPanel() {
    if (app.playlistPanelOpen) { closePlaylistPanel(); return; }
    closeActivePanel();

    try {
        app.playlists = (await getPlaylists()).filter((p) => p.name !== "DJ");
        app.playlistsDefault = app.playlists.slice();
    } catch (err) {
        print("Playlist error: " + err.message);
        return;
    }

    app.playlistPanelOpen = true;
    document.body.classList.add("spotui-playlist-panel");
    const panel = document.getElementById("spotui-playlist-panel");
    if (panel) panel.hidden = false;

    const input = document.getElementById("spotui-input");
    if (input) input.blur();

    app.selectedPlaylist = 0;
    app.selectedSong = 0;
    app.activePane = 'playlist';

    await renderPlaylistPanel();
    document.addEventListener("keydown", handlePlaylistPanelKeydown);
}

export function closeAdd2listPanel() {
    app.add2listPanelOpen = false;
    app.add2listTrackUri = null;
    document.body.classList.remove("spotui-add2list-panel");
    const panel = document.getElementById("spotui-add2list-panel");
    if (panel) panel.hidden = true;
    const input = document.getElementById("spotui-input");
    if (input) input.focus();
    document.removeEventListener("keydown", handlePlaylistPanelKeydown);
}

export async function openAdd2listPanel(trackUri = null) {
    if (app.add2listPanelOpen) { closeAdd2listPanel(); return; }
    if (app.searchPanelOpen) closeSearchPanel();
    else closeActivePanel();

    try {
        app.playlists = (await getPlaylists()).filter((p) => p.name !== "DJ" && !p.isLikedSongs);
    } catch (err) {
        print("Playlist error: " + err.message);
        return;
    }

    app.add2listPanelOpen = true;
    app.add2listTrackUri = trackUri;
    document.body.classList.add("spotui-add2list-panel");
    const panel = document.getElementById("spotui-add2list-panel");
    if (panel) panel.hidden = false;

    const input = document.getElementById("spotui-input");
    if (input) input.blur();

    app.selectedPlaylist = 0;
    app.activePane = 'playlist';

    renderPlaylistListVirtual();
    document.addEventListener("keydown", handlePlaylistPanelKeydown);
}

export function closeThemePanel() {
    document.removeEventListener("keydown", handleThemeKeydown, true);
    clearThemeSelection();
    setPanelState("spotui-theme-panel", "spotui-theme-panel", "themePanelOpen", false);
}

const THEME_ACTIVE_CLASS = "spotui-theme-active";
let themeSel = -1;

function visibleThemeCards(grid) {
    return [...grid.querySelectorAll(".theme-card")].filter((c) => c.style.display !== "none");
}

function themeColumnCount(cards) {
    if (!cards.length) return 1;
    const top = cards[0].offsetTop;
    return cards.filter((c) => c.offsetTop === top).length || 1;
}

function clearThemeSelection() {
    themeSel = -1;
    document.querySelectorAll("." + THEME_ACTIVE_CLASS).forEach((c) => c.classList.remove(THEME_ACTIVE_CLASS));
}

function selectThemeCard(grid, idx) {
    const cards = visibleThemeCards(grid);
    document.querySelectorAll("." + THEME_ACTIVE_CLASS).forEach((c) => c.classList.remove(THEME_ACTIVE_CLASS));
    if (!cards.length) {
        themeSel = -1;
        return;
    }
    themeSel = Math.max(0, Math.min(cards.length - 1, idx));
    const card = cards[themeSel];
    card.classList.add(THEME_ACTIVE_CLASS);
    card.scrollIntoView({ block: "nearest" });
}

function handleThemeKeydown(e) {
    if (!app.themePanelOpen) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const panel = document.getElementById("spotui-theme-panel");
    const grid = panel && panel.querySelector(".theme-grid");
    if (!grid) return;
    const focused = document.activeElement;
    const searchInput = panel.querySelector("#spotui-theme-search");
    if (focused === searchInput) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            searchInput.blur();
            selectThemeCard(grid, themeSel);
        }
        return;
    }
    if (focused?.matches("button, input, select, textarea") || focused?.isContentEditable) return;
    if (e.key === "Enter") {
        if (themeSel < 0) return;
        const card = visibleThemeCards(grid)[themeSel];
        const btn = card && card.querySelector("button");
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        btn.click();
        return;
    }
    let delta = 0;
    if (e.key === "ArrowRight") delta = 1;
    else if (e.key === "ArrowLeft") delta = -1;
    else if (e.key === "ArrowDown") delta = themeColumnCount(visibleThemeCards(grid));
    else if (e.key === "ArrowUp") delta = -themeColumnCount(visibleThemeCards(grid));
    else return;
    e.preventDefault();
    e.stopPropagation();
    const cards = visibleThemeCards(grid);
    if (!cards.length) return;
    const next = themeSel < 0
        ? (delta > 0 ? 0 : cards.length + delta)
        : themeSel + delta;
    selectThemeCard(grid, next);
}

// Open theme browser panel
export async function openThemePanel() {
    if (app.themePanelOpen) { closeThemePanel(); return; }
    closeActivePanel();

    setPanelState("spotui-theme-panel", "spotui-theme-panel", "themePanelOpen", true);
    themeSel = -1;
    document.removeEventListener("keydown", handleThemeKeydown, true);
    document.addEventListener("keydown", handleThemeKeydown, true);
    const panel = document.getElementById("spotui-theme-panel");
    if (!panel) return;

    panel.innerHTML = `
        <div class="spotui-theme-controls">
            <input id="spotui-theme-search" class="spotui-theme-search" placeholder="Search themes...">
            <select id="spotui-theme-channel" class="spotui-theme-channel">
                <option value="stable">Stable</option>
                <option value="live">Live</option>
            </select>
            <button id="spotui-theme-refresh" class="spotui-theme-refresh" title="Refresh" aria-label="Refresh">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-clockwise" viewBox="0 0 16 16">
                    <path fill-rule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z"/>
                    <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466"/>
                </svg>
            </button>
        </div>
        <div class="theme-grid"></div>
    `;

    const grid = panel.querySelector(".theme-grid");
    const searchInput = panel.querySelector("#spotui-theme-search");
    const channelSelect = panel.querySelector("#spotui-theme-channel");
    const refreshBtn = panel.querySelector("#spotui-theme-refresh");

    const applyFilter = () => {
        clearThemeSelection();
        const term = searchInput.value.toLowerCase();
        grid.querySelectorAll(".theme-card").forEach((card) => {
            const title = card.querySelector("h3")?.textContent.toLowerCase();
            if (title) card.style.display = title.includes(term) ? "" : "none";
        });
    };

    searchInput.addEventListener("input", applyFilter);

    grid.addEventListener("click", (e) => {
        if (e.target.tagName === "BUTTON" && e.target.dataset.commands) {
            resetAllSettings();
            const commands = JSON.parse(e.target.dataset.commands);
            commands.forEach((cmd) => { if (!isRestrictedThemeCommand(cmd)) execute(cmd, { fromTheme: true }); });
            closeThemePanel();
        }
    });

    const load = (channel, force = false) => {
        clearThemeSelection();
        grid.innerHTML = `<div class="spotui-theme-loading"><div class="spotui-lyrics-loader active"></div></div>`;
        loadThemeChannel(channel, force).then(
            (themes) => {
                grid.innerHTML = "";
                grid.appendChild(createAddThemeCard(ADD_THEME_IMG_OK, channel));
                themes.forEach((theme) => grid.appendChild(createThemeCard(theme)));
                applyFilter();
            },
            () => {
                grid.innerHTML = "";
                grid.appendChild(createAddThemeCard(ADD_THEME_IMG_ERR, channel));
                const msg = document.createElement("p");
                msg.textContent = "Error loading themes. The server may be down or you are rate-limited. Please wait and try again.";
                grid.appendChild(msg);
            }
        );
    };

    channelSelect.value = "stable";
    channelSelect.addEventListener("change", () => load(channelSelect.value));
    refreshBtn.addEventListener("click", () => {
        if (refreshBtn.disabled) return;
        refreshBtn.disabled = true;
        refreshBtn.classList.add("spinning");
        load(channelSelect.value, true);
        setTimeout(() => { refreshBtn.disabled = false; }, 3000);
    });
    refreshBtn.querySelector("svg").addEventListener("animationend", () => refreshBtn.classList.remove("spinning"));
    load("stable");
}
