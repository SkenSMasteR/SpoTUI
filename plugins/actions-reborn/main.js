(() => {
    const key = "spotui:actions";
    const reserved = new Set(["create", "list", "enable", "disable", "delete"]);
    const listenerPattern = /^(?:actions:)?spotui@([a-z_]+)(?:>(!?)([a-z0-9_-]+))?$/i;
    let running = false;

    function read() {
        try {
            const value = JSON.parse(localStorage.getItem(key) || "{}");
            if (!value || typeof value !== "object" || Array.isArray(value)) return {};
            return Object.fromEntries(Object.entries(value).filter(([, action]) => action && typeof action === "object").map(([name, action]) => [name, {
                enabled: action.enabled !== false,
                listener: typeof action.listener === "string" ? action.listener : "",
                command: typeof action.command === "string" ? action.command : ""
            }]));
        } catch {
            return {};
        }
    }

    function write(actions) {
        try {
            localStorage.setItem(key, JSON.stringify(actions));
            return true;
        } catch {
            SpoTUI.echo("Could not save actions");
            return false;
        }
    }

    function tokens(text) {
        return [...String(text || "").matchAll(/"([^"]*)"|(\S+)/g)].map(match => match[1] ?? match[2]);
    }

    function validName(name) {
        return /^[a-z0-9_-]+$/i.test(name || "") && !reserved.has(String(name).toLowerCase());
    }

    function validListener(listener) {
        const clauses = String(listener || "").split("|").map(part => part.trim()).filter(Boolean);
        return clauses.length > 0 && clauses.every(part => {
            const match = part.match(listenerPattern);
            return match && match[1].toLowerCase() === "pane_close" && match[3]?.toLowerCase() !== "onboarding";
        });
    }

    function matches(listener, closed) {
        const clauses = String(listener || "").split("|").map(part => part.trim()).filter(Boolean).map(part => part.match(listenerPattern));
        if (!clauses.length || clauses.some(match => !match || match[1].toLowerCase() !== "pane_close")) return false;
        const target = String(closed || "").toLowerCase();
        if (clauses.some(match => match[3] && match[2] === "!" && match[3].toLowerCase() === target)) return false;
        if (clauses.some(match => !match[3])) return true;
        const includes = clauses.filter(match => match[3] && match[2] !== "!").map(match => match[3].toLowerCase());
        return includes.length ? includes.includes(target) : true;
    }

    async function run(closed) {
        if (running || closed === "onboarding") return;
        running = true;
        try {
            for (const action of Object.values(read())) {
                if (action.enabled && action.listener && action.command && matches(action.listener, closed)) {
                    await SpoTUI.runCommand(action.command);
                }
            }
        } finally {
            running = false;
        }
    }

    SpoTUI.on("paneclose", pane => run(String(pane || "").replace(/^spotui-/, "").replace(/-panel$/, "")));
    SpoTUI.registerCommand("actions", ({ args, echo }) => {
        const rest = tokens(args.join(" "));
        if (!rest.length) {
            echo('Usage: tui actions create <name> | tui actions "<name>" "<listener>" "<command>" | tui actions list | tui actions enable <name> | tui actions disable <name> | tui actions delete <name>');
            return;
        }
        const sub = rest[0].toLowerCase();
        const actions = read();
        if (sub === "create") {
            const name = rest[1];
            if (!validName(name)) return echo("Invalid action name");
            if (actions[name]) return echo("Action already exists: " + name);
            actions[name] = { enabled: true, listener: "", command: "" };
            if (write(actions)) echo("Created action: " + name);
            return;
                    }
        if (sub === "list") {
            const names = Object.keys(actions);
            return echo(names.length ? names.map(name => {
                const action = actions[name];
                return `${name} [${action.enabled ? "on" : "off"}] ${action.listener || "-"} -> ${action.command || "-"}`;
            }).join("\n") : "No actions");
        }
        if (sub === "delete" || sub === "enable" || sub === "disable") {
            const name = rest[1];
            if (!name) return echo(`Usage: tui actions ${sub} <name>`);
            if (!actions[name]) return echo("Unknown action: " + name);
            if (sub === "delete") delete actions[name];
            else actions[name].enabled = sub === "enable";
            if (write(actions)) echo((sub === "delete" ? "Deleted" : sub === "enable" ? "Enabled" : "Disabled") + " action: " + name);
            return;
        }
        if (rest.length < 3) return echo('Usage: tui actions create <name> | tui actions "<name>" "<listener>" "<command>" | tui actions list | tui actions enable <name> | tui actions disable <name> | tui actions delete <name>');
        const [name, listener, ...commandParts] = rest;
        if (!validName(name)) return echo("Invalid action name");
        if (!validListener(listener)) return echo("Unknown listener");
        const command = commandParts.join(" ").trim();
        if (!command) return echo("Missing command");
        actions[name] = { enabled: actions[name]?.enabled !== false, listener, command };
        if (write(actions)) echo("Updated action: " + name);
    }, "Manage event-driven actions");
})();
