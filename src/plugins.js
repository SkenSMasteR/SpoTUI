import { closeActivePanel, setPanelState } from "./panels.js";
import { app } from "./state.js";

const pluginBranch = "aux";
let reloadPending = false;
const repository = `https://raw.githubusercontent.com/SkenSMasteR/SpoTUI/${pluginBranch}/plugins`;

function pluginStore(mode, operation) {
    return new Promise((resolve, reject) => {
        const open = indexedDB.open("spotui-plugins", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("plugins", { keyPath: "id" });
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const db = open.result;
            const transaction = db.transaction("plugins", mode);
            const request = operation(transaction.objectStore("plugins"));
            transaction.oncomplete = () => {
                db.close();
                resolve(request.result);
            };
            transaction.onabort = () => {
                db.close();
                reject(transaction.error);
            };
        };
    });
}

function runPlugin({ code }) {
    const script = document.createElement("script");
    script.textContent = code;
    document.head.append(script);
    script.remove();
}

export async function restorePlugins() {
    try {
        const plugins = await pluginStore("readonly", store => store.getAll());
        for (const plugin of plugins) {
            try {
                runPlugin(plugin);
            } catch (error) {
                console.error("SpoTUI plugin failed to start: " + plugin.name, error);
            }
        }
    } catch (error) {
        console.error("SpoTUI could not restore plugins", error);
    }
}

async function loadCatalog() {
    const response = await fetch(`https://api.github.com/repos/SkenSMasteR/SpoTUI/git/trees/${pluginBranch}?recursive=1`, { cache: "no-store" });
    if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
            const body = await response.json().catch(() => ({}));
            const remaining = response.headers.get("x-ratelimit-remaining");
            const retryAfter = response.headers.get("retry-after");
            if (response.status === 429 || remaining === "0" || /rate limit/i.test(body.message || "")) {
                const reset = Number(response.headers.get("x-ratelimit-reset"));
                const seconds = Number(retryAfter);
                const wait = retryAfter && Number.isFinite(seconds) && seconds > 0
                    ? seconds : remaining === "0" && reset > 0 ? reset - Date.now() / 1000 : 60;
                const minutes = Math.max(1, Math.ceil(wait / 60));
                const error = new Error("GitHub has rate limited you. Please wait " + minutes
                    + (minutes === 1 ? " minute" : " minutes") + " before refreshing.");
                error.rateLimited = true;
                throw error;
            }
        }
        throw new Error("Could not load plugin catalog.");
    }
    const { tree, truncated } = await response.json();
    if (truncated) throw new Error("Plugin catalog is incomplete.");
    const files = new Set(tree.filter(entry => entry.type === "blob").map(entry => entry.path));
    const entries = [...files].filter(path => /^plugins\/[^/]+\/main\.js$/.test(path));
    return Promise.allSettled(entries.map(async path => {
        const folder = path.slice(0, -8);
        const id = folder.split("/")[1];
        const base = repository + "/" + encodeURIComponent(id);
        const manifest = files.has(folder + "/metadata.json") ? "metadata.json" : "manifest.json";
        const response = await fetch(base + "/" + manifest, { cache: "no-store" });
        if (!response.ok) throw new Error(id);
        const metadata = await response.json();
        return { id, name: metadata.name || id, version: metadata.version || "", description: metadata.description || "",
            preview: files.has(folder + "/preview.png") ? base + "/preview.png" : "" };
    }));
}

export async function openPluginsPanel() {
    const wasOpen = app.pluginsPanelOpen;
    closeActivePanel();
    if (wasOpen) return;
    setPanelState("spotui-plugins-panel", "spotui-plugins-panel", "pluginsPanelOpen", true);
    const content = document.createElement("div");
    const pane = document.getElementById("spotui-plugins-panel");
    pane.querySelector(".spotui-plugins-list").replaceChildren(content);
    content.innerHTML = `
        <div class="spotui-theme-controls">
            <div role="tablist" aria-label="Plugin source">
                <button id="spotui-plugin-browse" role="tab" aria-controls="spotui-plugin-results">Browse</button>
                <button id="spotui-plugin-installed" role="tab" aria-controls="spotui-plugin-results">Installed</button>
            </div>
            <input type="search" class="spotui-theme-search" aria-label="Search plugins" placeholder="Search plugins">
            <button type="button" class="spotui-plugin-code spotui-theme-refresh" aria-expanded="false" aria-controls="spotui-plugin-editor" aria-label="Development code" title="Development code">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-file-earmark-code" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5z"/>
                    <path d="M8.646 6.646a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1 0 .708l-2 2a.5.5 0 0 1-.708-.708L10.293 9 8.646 7.354a.5.5 0 0 1 0-.708m-1.292 0a.5.5 0 0 0-.708 0l-2 2a.5.5 0 0 0 0 .708l2 2a.5.5 0 0 0 .708-.708L5.707 9l1.647-1.646a.5.5 0 0 0 0-.708"/>
                </svg>
            </button>
            <button type="button" class="spotui-plugin-refresh spotui-theme-refresh" title="Refresh plugins" aria-label="Refresh plugins">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                    <path fill-rule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z"/>
                    <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466"/>
                </svg>
            </button>
        </div>
        <form id="spotui-plugin-editor" hidden>
            <textarea id="spotui-plugin-source" aria-label="Plugin JavaScript" class="spotui-theme-search" rows="12" spellcheck="false"></textarea>
            <div class="spotui-theme-controls">
                <button type="submit" class="spotui-theme-refresh">Apply</button>
                <button type="button" class="spotui-theme-refresh">Cancel</button>
            </div>
            <p role="status"></p>
        </form>
        <div id="spotui-plugin-results" role="tabpanel"><p role="status"></p><div></div></div>`;
    const tabs = [...content.querySelectorAll('[role="tab"]')];
    const search = content.querySelector("input");
    const panel = content.querySelector('[role="tabpanel"]');
    const status = panel.firstElementChild;
    const list = panel.lastElementChild;
    let active = 0;
    let catalog = [];
    let installed = new Map();
    let storageMessage = "Loading installed plugins...";
    let catalogMessage = "Loading catalog...";
    const pending = new Set();
    const codeButton = content.querySelector(".spotui-plugin-code");
    const editor = content.querySelector("form");
    const source = editor.querySelector("textarea");
    const apply = editor.querySelector('[type="submit"]');
    const cancel = editor.querySelector('[type="button"]');
    const editorStatus = editor.querySelector('[role="status"]');
    const developmentId = "local:development";
    const footer = document.createElement("footer");
    footer.className = "spotui-plugin-footer";
    footer.innerHTML = '<button type="button" class="spotui-plugin-reload" hidden>Reload Spotify</button>';
    pane.append(footer);
    const reloadButton = footer.querySelector("button");
    reloadButton.hidden = !reloadPending;
    reloadButton.onclick = () => location.reload();

    codeButton.onclick = () => {
        editor.hidden = !editor.hidden;
        panel.hidden = !editor.hidden;
        codeButton.setAttribute("aria-expanded", String(!editor.hidden));
        if (!editor.hidden) {
            if (!source.value) source.value = installed.get(developmentId)?.code || "";
            source.focus();
        }
    };
    cancel.onclick = () => {
        editor.hidden = true;
        panel.hidden = false;
        codeButton.setAttribute("aria-expanded", "false");
        codeButton.focus();
    };
    editor.onsubmit = async event => {
        event.preventDefault();
        apply.disabled = true;
        cancel.disabled = true;
        codeButton.disabled = true;
        editorStatus.textContent = "Saving...";
        try {
            if (source.value.trim()) {
                await pluginStore("readwrite", store => store.put({
                    id: developmentId,
                    name: "Development plugin",
                    description: "Local JavaScript added with Code.",
                    code: source.value
                }));
            } else {
                await pluginStore("readwrite", store => store.delete(developmentId));
            }
            editorStatus.textContent = "Saved. Reloading Spotify...";
            setTimeout(() => location.reload(), 100);
        } catch {
            editorStatus.textContent = "Could not save the development plugin.";
            apply.disabled = false;
            cancel.disabled = false;
            codeButton.disabled = false;
        }
    };

    function render() {
        const query = search.value.trim().toLowerCase();
        const plugins = active ? [...installed.values()].filter(plugin => plugin.id !== developmentId) : catalog;
        tabs.forEach((tab, index) => {
            tab.setAttribute("aria-selected", String(index === active));
            tab.tabIndex = index === active ? 0 : -1;
        });
        panel.setAttribute("aria-labelledby", tabs[active].id);
        const focusedId = document.activeElement?.closest(".spotui-plugin")?.dataset.pluginId;
        list.replaceChildren();
        status.textContent = active ? storageMessage : catalogMessage || storageMessage;
        for (const plugin of plugins) {
            if (`${plugin.id} ${plugin.name} ${plugin.description}`.toLowerCase().includes(query)) {
                addRow(plugin);
            }
        }
        if (focusedId && app.pluginsPanelOpen && content.isConnected) {
            const row = [...list.children].find(item => item.dataset.pluginId === focusedId);
            (row || tabs[active]).focus();
        }
        if (!list.childElementCount && !status.textContent) {
            status.textContent = query ? "No matching plugins." : active ? "No plugins installed." : "No plugins available.";
        }
    }

    function addRow(plugin) {
        const latest = catalog.find(item => item.id === plugin.id) || plugin;
        const { id, name, version, description, preview } = latest;
        const row = document.createElement("div");
        row.className = "spotui-plugin";
        row.dataset.pluginId = id;
        row.tabIndex = -1;
        if (preview) {
            const image = document.createElement("img");
            image.src = preview;
            image.alt = "";
            image.onerror = () => image.remove();
            row.append(image);
        }
        const info = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = name;
        info.append(title);
        if (description) {
            const detail = document.createElement("p");
            detail.textContent = description;
            info.append(detail);
        }
        const saved = installed.has(id);
        const buttons = document.createElement("div");
        buttons.className = "spotui-plugin-actions";
        const updatePlugin = async () => {
            pending.add(id);
            for (const button of buttons.querySelectorAll("button")) button.disabled = true;
            try {
                const response = await fetch(repository + "/" + encodeURIComponent(id) + "/main.js", { cache: "no-store" });
                if (!response.ok) throw new Error(response.status === 404 ? "Plugin script was not found." : "Plugin download failed with HTTP " + response.status + ".");
                const code = await response.text();
                if (!code.trim()) throw new Error("Plugin script is empty.");
                await pluginStore("readwrite", store => store.put({ id, name, version, description, preview, code }));
                reloadPending = true;
                reloadButton.hidden = false;
            } catch (error) {
                pending.delete(id);
                render();
                status.textContent = error.message || "Could not update " + name + ".";
            }
        };
        if (active) {
            const remove = document.createElement("button");
            remove.textContent = "Remove";
            remove.disabled = Boolean(storageMessage) || pending.has(id);
            remove.onclick = async () => {
                try {
                    await pluginStore("readwrite", store => store.delete(id));
                    reloadPending = true;
                    reloadButton.hidden = false;
                    installed.delete(id);
                    render();
                } catch (error) {
                    status.textContent = error.message || "Could not remove " + name + ".";
                }
            };
            buttons.append(remove);
            if (version && installed.get(id)?.version !== version) {
                const update = document.createElement("button");
                update.textContent = "Update";
                update.disabled = Boolean(storageMessage) || pending.has(id);
                update.onclick = updatePlugin;
                buttons.append(update);
            }
        } else {
            const button = document.createElement("button");
            button.textContent = saved ? "Installed" : "Install";
            button.disabled = Boolean(storageMessage) || pending.has(id) || saved;
            button.onclick = updatePlugin;
            buttons.append(button);
        }
        row.append(info, buttons);
        list.append(row);
    }

    tabs.forEach((tab, index) => {
        tab.onclick = () => {
            active = index;
            render();
        };
    });
    content.onkeydown = event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
        const { key, target } = event;
        if (editor.contains(target)) return;
        const row = target.closest(".spotui-plugin");
        if (key === "ArrowDown" || key === "ArrowUp") {
            const next = key === "ArrowDown"
                ? (row ? row.nextElementSibling || row : list.firstElementChild)
                : (row ? row.previousElementSibling || search : tabs[active]);
            next?.focus();
        } else if (target === search) {
            return;
        } else if (key === "ArrowLeft" || key === "ArrowRight") {
            const tab = tabs[1 - active];
            tab.click();
            tab.focus();
        } else if (key === "/" || key === "f") {
            search.focus();
        } else if (key === "Home" || key === "End") {
            if (row) {
                (key === "Home" ? list.firstElementChild : list.lastElementChild)?.focus();
            } else {
                const tab = tabs[key === "Home" ? 0 : 1];
                tab.click();
                tab.focus();
            }
        } else if (key === "Enter" && row) {
            if (!event.repeat) row.querySelector("button").click();
        } else {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
    };
    search.oninput = render;
    render();
    tabs[active].focus();

    const refresh = content.querySelector(".spotui-plugin-refresh");
    async function reloadCatalog() {
        if (refresh.disabled) return;
        refresh.disabled = true;
        const cooldown = new Promise(resolve => setTimeout(resolve, 3000));
        refresh.classList.add("spinning");
        catalogMessage = "Loading catalog...";
        render();
        try {
            const entries = await loadCatalog();
            catalog = entries.filter(entry => entry.status === "fulfilled").map(entry => entry.value);
            catalogMessage = catalog.length === entries.length ? "" : "Some plugin metadata could not be loaded.";
        } catch (error) {
            catalogMessage = error.rateLimited ? error.message : "Could not load the plugin catalog.";
        } finally {
            render();
            await cooldown;
            refresh.disabled = false;
            refresh.classList.remove("spinning");
        }
    }
    refresh.onclick = reloadCatalog;

    await Promise.all([
        pluginStore("readonly", store => store.getAll()).then(records => {
            installed = new Map(records.map(plugin => [plugin.id, plugin]));
            storageMessage = "";
        }, () => { storageMessage = "Could not open plugin storage."; }).then(render),
        reloadCatalog()
    ]);
}
