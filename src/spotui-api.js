import { execute } from "./commands.js";
import { getSpotuiAccentColor, jamSay } from "./jam.js";
import { closeActivePanel } from "./panels.js";

const commands = new Map();

export function emitPluginEvent(name, detail) {
    document.dispatchEvent(new CustomEvent("spotui:" + name, { detail }));
}

export async function dispatchPluginCommand(command, args) {
    const detail = { command, args, echo: jamSay };
    emitPluginEvent("command", detail);
    const entry = commands.get(command);
    if (entry) await entry.handler(detail);
}

function registerCommand(name, handler, description = "") {
    const command = name.trim().toLowerCase().replace(/^\//, "");
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(command) || typeof handler !== "function") {
        throw new TypeError("Expected a command name and a handler");
    }
    if (commands.has(command)) throw new Error("Plugin command already registered: " + command);
    const entry = { handler, description: String(description) };
    commands.set(command, entry);
    return () => {
        if (commands.get(command) === entry) commands.delete(command);
    };
}

export function pluginCommandNames() {
    return commands.keys();
}

export function pluginCommandHelp() {
    return [...commands].map(([cmd, entry]) => ({ cmd, desc: entry.description }));
}

export function initPluginApi(openLyrics) {
    window.SpoTUI = {
        registerCommand,
        on(name, handler) {
            const listener = event => handler(event.detail);
            document.addEventListener("spotui:" + name, listener);
            return () => document.removeEventListener("spotui:" + name, listener);
        },
        echo: jamSay,
        runCommand: command => execute(command),
        openLyrics,
        getAccentColor: getSpotuiAccentColor,
        closePane: closeActivePanel
    };
}
