(() => {
    window.spotuiSlopLycs?.();
    const STYLES = {
        "3d":       { label: "3D extruded type",  anchor: 0.5,  typed: false, visible: o => Math.abs(o) <= 2 },
        "messages": { label: "TUI chat",          anchor: 0.74, typed: true,  expand: true, visible: o => o <= 0 && o >= -7 },
        "minimal":  { label: "Flat and focused",  anchor: 0.42, typed: false, visible: o => Math.abs(o) <= 3 },
        "terminal": { label: "Terminal",          anchor: 0.9,  lift: 1, typed: true,  caret: true, visible: o => o <= 0 && o >= -12 }
    };
    const STYLE_NAMES = Object.keys(STYLES);
    const STORE_KEY = "sloplycs-style";
    let current = "3d";
    try {
        const saved = localStorage.getItem(STORE_KEY);
        if (saved && STYLES[saved]) current = saved;
    } catch {}
    const saveStyle = () => { try { localStorage.setItem(STORE_KEY, current); } catch {} };

    const S = name => `#spotui-lyrics.sloplycs[data-sloplycs-style="${name}"]`;
    const T = `#spotui-lyrics.sloplycs[data-sloplycs-typed="1"]`;
    const E = `#spotui-lyrics.sloplycs[data-sloplycs-expand="1"]`;

    const extrude = [];
    for (let n = 1; n <= 12; n++) {
        const side = "--sloplycs-s" + Math.ceil(n / 3);
        extrude.push(`calc(var(--sloplycs-e) * ${n}px) calc(var(--sloplycs-e) * ${n}px) 0 var(${side})`);
    }
    extrude.push(
        "calc(var(--sloplycs-e) * 13px) calc(var(--sloplycs-e) * 13px) 0 #171717",
        "calc(var(--sloplycs-e) * 14px) calc(var(--sloplycs-e) * 14px) 0 #171717",
        "calc(var(--sloplycs-e) * 18px) calc(var(--sloplycs-e) * 20px) calc(var(--sloplycs-e) * 6px) rgba(0,0,0,0.35)"
    );

    const css = `
        #spotui-lyrics.sloplycs .spotui-lyrics-lines {
            overflow: hidden;
            box-sizing: border-box;
            padding-top: var(--sloplycs-pad-top, 50vh);
            padding-bottom: var(--sloplycs-pad-bottom, 50vh);
            scroll-behavior: auto;
            touch-action: none;
            overscroll-behavior: none;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line {
            --sloplycs-d: 9;
            --sloplycs-o: 0;
            visibility: hidden;
            opacity: 0;
            overflow: visible;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line.sloplycs-visible,
        #spotui-lyrics.sloplycs .spotui-lyrics-line.active {
            visibility: visible;
        }
        #spotui-lyrics.sloplycs .sloplycs-text {
            display: inline-block;
        }
        @property --sloplycs-e {
            syntax: "<number>";
            inherits: true;
            initial-value: 0.35;
        }

        ${S("3d")} .spotui-lyrics-lines {
            perspective: 1100px;
            perspective-origin: 50% 50%;
        }
        ${S("3d")} .spotui-lyrics-line {
            font-size: clamp(30px, 4vw, 62px);
            font-weight: 900;
            line-height: 1.65;
            transform-origin: 50% 50%;
            transform:
                translateZ(calc(var(--sloplycs-d) * -50px))
                rotateX(calc(var(--sloplycs-o) * -8deg));
            transition: color 300ms ease, opacity 450ms ease, transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform, opacity;
        }
        ${S("3d")} .spotui-lyrics-line.sloplycs-visible {
            opacity: max(0.18, calc(1 - var(--sloplycs-d) * 0.42));
        }
        ${S("3d")} .spotui-lyrics-line.active {
            opacity: 1;
            transform: translateZ(40px) rotateX(0deg);
        }
        ${S("3d")} .sloplycs-text {
            --sloplycs-e: 0.35;
            --sloplycs-s1: color-mix(in srgb, currentColor 72%, #1a1a1a);
            --sloplycs-s2: color-mix(in srgb, currentColor 50%, #1a1a1a);
            --sloplycs-s3: color-mix(in srgb, currentColor 32%, #1a1a1a);
            --sloplycs-s4: color-mix(in srgb, currentColor 18%, #1a1a1a);
            color: color-mix(in srgb, currentColor 94%, #161616);
            -webkit-text-stroke: 2px #171717;
            paint-order: stroke fill;
            text-shadow: ${extrude.join(",\n                ")};
            transition: --sloplycs-e 500ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        ${S("3d")} .active > .sloplycs-text {
            --sloplycs-e: 1.1;
            animation: sloplycs-bounce 600ms both;
        }
        ${S("3d")} .active > .sloplycs-text:has(.spotui-lyrics-word) { animation: none; }
        ${S("3d")} .spotui-lyrics-word {
            display: inline-block;
            white-space: pre-wrap;
            transition: transform 260ms cubic-bezier(0.2, 0.8, 0.25, 1.2), opacity 200ms ease;
        }
        ${S("3d")} .active .spotui-lyrics-word:not(.sung):not(.singing) { opacity: 0.55; }
        ${S("3d")} .active .spotui-lyrics-word.singing { opacity: 1; transform: translateY(-12px) scale(1.04); }
        ${S("3d")} .spotui-lyrics-word.sung { opacity: 1; transform: translateY(0); }

        ${S("messages")} .spotui-lyrics-lines { counter-reset: sloplycs-n; }
        ${S("messages")} .spotui-lyrics-line {
            --sloplycs-fs: clamp(15px, 1.9vw, 27px);
            counter-increment: sloplycs-n;
            box-sizing: border-box;
            padding: 0.3em clamp(16px, 5vw, 80px);
            font-family: "JetBrains Mono", "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
            font-size: var(--sloplycs-fs);
            font-weight: 500;
            line-height: 1.45;
            transition: opacity 200ms ease;
        }
        ${S("messages")} .spotui-lyrics-line[data-sloplycs-side="l"] { text-align: left; }
        ${S("messages")} .spotui-lyrics-line[data-sloplycs-side="r"] { text-align: right; }
        ${S("messages")} .spotui-lyrics-line.sloplycs-visible {
            opacity: max(0.3, calc(1 - var(--sloplycs-d) * 0.11));
        }
        ${S("messages")} .spotui-lyrics-line.active { opacity: 1; }
        ${S("messages")} .sloplycs-text {
            position: relative;
            box-sizing: border-box;
            max-width: min(72%, 44ch);
            min-height: 2.6em;
            margin-top: 1.1em;
            padding: 0.55em 1.2ch 0.6em;
            border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
            border-radius: 0;
            text-align: left;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
        }
        ${S("messages")} .sloplycs-text::before {
            content: "[ vox.1 \\00b7 " counter(sloplycs-n, decimal-leading-zero) " ]";
            position: absolute;
            left: 0;
            bottom: 100%;
            margin-bottom: 0.25em;
            font-size: calc(var(--sloplycs-fs) * 0.62);
            line-height: 1;
            letter-spacing: 0.04em;
            white-space: nowrap;
            opacity: 0.6;
        }
        ${S("messages")} [data-sloplycs-side="r"] > .sloplycs-text::before {
            content: "[ vox.2 \\00b7 " counter(sloplycs-n, decimal-leading-zero) " ]";
            left: auto;
            right: 0;
        }
        ${S("messages")} .active > .sloplycs-text {
            border-color: currentColor;
            box-shadow:
                inset 0 0 0 2px transparent,
                inset 0 0 0 3px color-mix(in srgb, currentColor 70%, transparent);
        }
        ${S("messages")} .active > .sloplycs-text::before { opacity: 1; font-weight: 700; }
        ${S("messages")} .spotui-lyrics-word {
            display: inline-block;
            white-space: pre-wrap;
            transition: opacity 150ms ease;
        }
        ${S("messages")} .active .spotui-lyrics-word:not(.sung):not(.singing) { opacity: 0.55; }
        ${S("messages")} .active .spotui-lyrics-word.singing { opacity: 1; font-weight: 700; }
        ${S("messages")} .spotui-lyrics-word.sung { opacity: 1; }

        ${S("minimal")} .spotui-lyrics-line {
            box-sizing: border-box;
            padding: 0.14em clamp(20px, 6vw, 96px);
            font-family: "Inter Tight", "Helvetica Neue", "Segoe UI", system-ui, sans-serif;
            font-size: clamp(28px, 4.2vw, 64px);
            font-weight: 800;
            letter-spacing: -0.035em;
            line-height: 1.15;
            text-align: left;
            text-wrap: balance;
            transform-origin: left center;
            transform: scale(calc(1 - var(--sloplycs-d) * 0.04));
            filter: blur(calc(var(--sloplycs-d) * 1.6px));
            transition:
                opacity 520ms cubic-bezier(0.22, 1, 0.36, 1),
                filter 520ms cubic-bezier(0.22, 1, 0.36, 1),
                transform 620ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        ${S("minimal")} .spotui-lyrics-line.sloplycs-visible {
            opacity: max(0.14, calc(1 - var(--sloplycs-d) * 0.3));
        }
        ${S("minimal")} .spotui-lyrics-line.active { opacity: 1; filter: none; transform: scale(1); }
        ${S("minimal")} .spotui-lyrics-word {
            display: inline-block;
            white-space: pre-wrap;
            transition: transform 300ms cubic-bezier(0.2, 0.9, 0.25, 1.15), opacity 240ms ease;
        }
        ${S("minimal")} .active .spotui-lyrics-word:not(.sung):not(.singing) { opacity: 0.34; }
        ${S("minimal")} .active .spotui-lyrics-word.singing { opacity: 1; transform: translateY(-0.06em); }
        ${S("minimal")} .spotui-lyrics-word.sung { opacity: 1; }

        ${S("terminal")} .spotui-lyrics-line {
            box-sizing: border-box;
            padding: 0.1em clamp(20px, 6vw, 96px);
            font-family: "JetBrains Mono", "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;
            font-size: clamp(18px, 2.4vw, 34px);
            font-weight: 600;
            line-height: 1.55;
            text-align: left;
            transition: opacity 300ms ease;
        }
        ${S("terminal")} .spotui-lyrics-line.sloplycs-visible {
            opacity: max(0.2, calc(0.8 - var(--sloplycs-d) * 0.14));
        }
        ${S("terminal")} .spotui-lyrics-line.active { opacity: 1; }
        ${S("terminal")} .sloplycs-text { white-space: pre-wrap; text-wrap: pretty; }
        ${S("terminal")} .sloplycs-text::before {
            content: "$ ";
            opacity: 0.7;
        }
        ${S("terminal")} .spotui-lyrics-word {
            display: inline-block;
            white-space: pre-wrap;
            transition: opacity 150ms ease;
        }
        ${S("terminal")} .active .spotui-lyrics-word:not(.sung):not(.singing) { opacity: 0.45; }
        ${S("terminal")} .active .spotui-lyrics-word.singing { opacity: 1; }
        ${S("terminal")} .spotui-lyrics-word.sung { opacity: 1; }

        ${T} .sloplycs-ahead .sloplycs-ch,
        ${T} .active .spotui-lyrics-word:not(.sung):not(.singing) .sloplycs-ch {
            visibility: hidden;
        }
        ${T} .active .spotui-lyrics-word.singing,
        ${T} .active .spotui-lyrics-word:not(.sung):not(.singing) {
            opacity: 1;
            transform: none;
        }
        ${T} .active .spotui-lyrics-word.singing .sloplycs-ch {
            animation: sloplycs-type 1ms step-end both;
            animation-delay: calc(var(--i) * var(--sloplycs-step, 30ms));
        }
        ${T} .active > .sloplycs-plain .sloplycs-ch {
            animation: sloplycs-type 1ms step-end both;
            animation-delay: calc(var(--i) * var(--sloplycs-step, 30ms));
        }

        ${E} .sloplycs-ahead .sloplycs-ch,
        ${E} .active .spotui-lyrics-word:not(.sung):not(.singing) .sloplycs-ch {
            font-size: 0;
        }
        ${E} .active .spotui-lyrics-word.singing .sloplycs-ch,
        ${E} .active > .sloplycs-plain .sloplycs-ch {
            animation: sloplycs-grow 1ms step-end both;
            animation-delay: calc(var(--i) * var(--sloplycs-step, 30ms));
        }

        #sloplycs-caret {
            position: fixed;
            left: 0;
            top: 0;
            display: none;
            pointer-events: none;
            z-index: 2147483647;
            animation: sloplycs-blink 1s steps(1) infinite;
        }

        @keyframes sloplycs-bounce {
            0% { transform: translateY(14px) scale(0.97); }
            38% { transform: translateY(-10px) scale(1.02); }
            66% { transform: translateY(3px) scale(0.995); }
            84% { transform: translateY(-1px); }
            100% { transform: translateY(0) scale(1); }
        }
        @keyframes sloplycs-blink {
            0%, 49% { opacity: 1; }
            50%, 100% { opacity: 0; }
        }
        @keyframes sloplycs-type {
            from { visibility: hidden; }
            to { visibility: visible; }
        }
        @keyframes sloplycs-grow {
            from { font-size: 0; }
            to { font-size: 1em; }
        }
        @media (prefers-reduced-motion: reduce) {
            #spotui-lyrics.sloplycs .spotui-lyrics-lines { perspective: none; }
            #spotui-lyrics.sloplycs .spotui-lyrics-line { transform: none !important; filter: none !important; transition: opacity 150ms linear; }
            #spotui-lyrics.sloplycs .sloplycs-text { animation: none !important; }
            #spotui-lyrics.sloplycs .spotui-lyrics-word { transition: none; transform: none !important; }
            #spotui-lyrics.sloplycs .sloplycs-ch { animation: none !important; }
            #sloplycs-caret { animation: none; }
        }
    `;

    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);

    const caret = document.createElement("div");
    caret.id = "sloplycs-caret";
    document.body.append(caret);

    let enabled = true;
    let root = null;
    let frame = 0;
    let caretFrame = 0;
    let watched = null;
    const rows = new Set();
    const splitWords = new Map();
    const splitPlains = new Map();

    const makeChars = chars => chars.map((c, i) => {
        const s = document.createElement("span");
        s.className = "sloplycs-ch";
        s.style.setProperty("--i", String(i));
        s.textContent = c;
        return s;
    });

    function splitWord(word) {
        if (splitWords.has(word)) return;
        if (![...word.childNodes].every(n => n.nodeType === Node.TEXT_NODE)) return;
        const original = word.textContent;
        const chars = Array.from(original);
        if (!chars.length) return;
        word.style.setProperty("--sloplycs-step", Math.min(34, Math.round(320 / chars.length)) + "ms");
        word.replaceChildren(...makeChars(chars));
        splitWords.set(word, original);
    }

    function splitPlain(text) {
        if (splitPlains.has(text)) return;
        if (text.querySelector(".spotui-lyrics-word")) return;
        if (![...text.childNodes].every(n => n.nodeType === Node.TEXT_NODE)) return;
        const original = text.textContent;
        const chars = Array.from(original);
        if (!chars.length) return;
        text.style.setProperty("--sloplycs-step", Math.max(12, Math.min(45, Math.round(900 / chars.length))) + "ms");
        text.classList.add("sloplycs-plain");
        text.replaceChildren(...makeChars(chars));
        splitPlains.set(text, original);
    }

    function unsplitPlain(text) {
        const original = splitPlains.get(text);
        if (original === undefined) return;
        text.replaceChildren(document.createTextNode(original));
        text.classList.remove("sloplycs-plain");
        text.style.removeProperty("--sloplycs-step");
        splitPlains.delete(text);
    }

    function tickCaret() {
        caretFrame = requestAnimationFrame(tickCaret);
        const hide = () => { if (caret.style.display !== "none") caret.style.display = "none"; };
        if (!enabled || !root || !STYLES[current].caret) return hide();
        const text = root.querySelector(".spotui-lyrics-line.sloplycs-cur > .sloplycs-text");
        const chars = text ? text.querySelectorAll(".sloplycs-ch") : [];
        if (!chars.length) return hide();

        let last = null;
        for (let i = chars.length - 1; i >= 0; i--) {
            if (getComputedStyle(chars[i]).visibility === "visible") { last = chars[i]; break; }
        }
        const ref = last || chars[0];
        const r = ref.getBoundingClientRect();
        if (!r.height) return hide();

        const view = root.querySelector(".spotui-lyrics-lines")?.getBoundingClientRect();
        if (view && (r.bottom < view.top || r.top > view.bottom)) return hide();

        const h = r.height * 0.78;
        const w = Math.max(4, r.width || h * 0.6);
        caret.style.display = "block";
        caret.style.width = w * 0.9 + "px";
        caret.style.height = h + "px";
        caret.style.background = getComputedStyle(text).color;
        caret.style.transform =
            "translate(" + (last ? r.right : r.left) + "px," + (r.top + r.height * 0.11) + "px)";
    }

    function update() {
        frame = 0;
        const nextRoot = document.getElementById("spotui-lyrics");
        if (root !== nextRoot) root?.classList.remove("sloplycs");
        if (root !== nextRoot) {
            resize.disconnect();
            if (nextRoot) resize.observe(nextRoot);
        }
        root = nextRoot;
        root?.classList.toggle("sloplycs", enabled);
        for (const row of rows) {
            if (!row.isConnected) rows.delete(row);
        }
        for (const word of splitWords.keys()) {
            if (!word.isConnected) splitWords.delete(word);
        }
        for (const text of splitPlains.keys()) {
            if (!text.isConnected) splitPlains.delete(text);
        }
        if (!root || !enabled) {
            growObs.disconnect();
            watched = null;
            return;
        }
        const cfg = STYLES[current];
        root.dataset.sloplycsStyle = current;
        root.dataset.sloplycsTyped = cfg.typed ? "1" : "0";
        root.dataset.sloplycsExpand = cfg.expand ? "1" : "0";
        const scroller = root.querySelector(".spotui-lyrics-lines");
        const lineEl = root.querySelector(".spotui-lyrics-line.active") || root.querySelector(".spotui-lyrics-line");
        const lineH = lineEl?.getBoundingClientRect().height || 0;
        const anchorPx = scroller?.clientHeight
            ? scroller.clientHeight * cfg.anchor - (cfg.lift || 0) * lineH
            : 0;
        if (scroller?.clientHeight) {
            const h = scroller.clientHeight;
            root.style.setProperty("--sloplycs-pad-top", anchorPx + "px");
            root.style.setProperty("--sloplycs-pad-bottom", (h - anchorPx) + "px");
        }
        const lines = [...root.querySelectorAll(".spotui-lyrics-line")];
        let ref = lines.findIndex(row => row.classList.contains("active"));
        const hasActive = ref >= 0;
        if (!hasActive) {
            const near = lines.findIndex(row => row.classList.contains("near"));
            ref = (near >= 0 ? near : 0) - 1;
        }
        for (let i = 0; i < lines.length; i++) {
            const row = lines[i];
            let text = row.querySelector(":scope > .sloplycs-text");
            if (!text) {
                text = document.createElement("span");
                text.className = "sloplycs-text";
                text.append(...row.childNodes);
                row.append(text);
            } else {
                const loose = [...row.childNodes].filter(n => n !== text);
                if (loose.length) {
                    unsplitPlain(text);
                    text.append(...loose);
                }
            }
            rows.add(row);
            for (const word of text.querySelectorAll(".spotui-lyrics-word")) splitWord(word);
            if (cfg.typed) splitPlain(text);
            else unsplitPlain(text);

            const offset = i - ref;
            row.dataset.sloplycsSide = i % 2 ? "r" : "l";
            row.style.setProperty("--sloplycs-o", String(Math.max(-4, Math.min(4, offset))));
            row.style.setProperty("--sloplycs-d", String(Math.min(Math.abs(offset), 9)));
            row.classList.toggle("sloplycs-visible", cfg.visible(offset));
            row.classList.toggle("sloplycs-ahead", offset > 0);
            row.classList.toggle("sloplycs-cur", hasActive && i === ref);
        }
        const active = lines[hasActive ? ref : -1];

        const wantWatch = cfg.expand && active
            ? active.querySelector(":scope > .sloplycs-text")
            : null;
        if (wantWatch !== watched) {
            growObs.disconnect();
            watched = wantWatch;
            if (watched) growObs.observe(watched);
        }

        if (active && scroller?.clientHeight) {
            const rect = active.getBoundingClientRect();
            const bounds = scroller.getBoundingClientRect();
            scroller.scrollTo({
                top: scroller.scrollTop + rect.top + rect.height / 2
                    - bounds.top - anchorPx,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
            });
        }
    }

    function blockManualScroll(event) {
        if (!enabled || !root?.getBoundingClientRect().height) return;
        if (event.type === "keydown") {
            if (event.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
            if (!["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "j", "k"].includes(event.key)) return;
        } else if (!root.contains(event.target)) {
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
    }
    document.addEventListener("wheel", blockManualScroll, { capture: true, passive: false });
    document.addEventListener("touchmove", blockManualScroll, { capture: true, passive: false });
    document.addEventListener("keydown", blockManualScroll, true);
    const resize = new ResizeObserver(() => {
        if (!frame) frame = requestAnimationFrame(update);
    });
    const growObs = new ResizeObserver(() => {
        if (!frame) frame = requestAnimationFrame(update);
    });
    const OURS = ["sloplycs-visible", "sloplycs-ahead", "sloplycs-cur"];
    const ours = name => !OURS.includes(name);
    const observer = new MutationObserver(records => {
        const changed = records.some(record => {
            if (record.type === "attributes") {
                return record.target.classList.contains("spotui-lyrics-line")
                    && record.oldValue?.split(/\s+/).filter(ours).join(" ")
                        !== [...record.target.classList].filter(ours).join(" ");
            }
            return [...record.addedNodes, ...record.removedNodes].some(node =>
                node.nodeType === Node.ELEMENT_NODE
                && node.id !== "sloplycs-caret"
                && (node.id === "spotui-lyrics"
                    || node.matches?.(".spotui-lyrics-line, .spotui-lyrics-word")
                    || node.querySelector?.("#spotui-lyrics, .spotui-lyrics-line, .spotui-lyrics-word")));
        });
        if (changed && !frame) frame = requestAnimationFrame(update);
    });
    observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ["class"], attributeOldValue: true
    });

    const usage = "Usage /sloplycs [on|off|next|list|" + STYLE_NAMES.join("|") + "]";
    const unregister = SpoTUI.registerCommand("sloplycs", ({ args, echo }) => {
        const words = args.map(a => a.toLowerCase());
        const arg = words[0] === "style" ? words[1] : words[0];
        if (words.length > 2 || (words.length === 2 && words[0] !== "style")) {
            echo(usage);
            return;
        }
        if (!arg) {
            enabled = !enabled;
            update();
            echo("SlopLycs " + (enabled ? "on (" + current + ")." : "off."));
        } else if (arg === "on" || arg === "off") {
            enabled = arg === "on";
            update();
            echo("SlopLycs " + (enabled ? "on (" + current + ")." : "off."));
        } else if (arg === "list") {
            echo(STYLE_NAMES.map(n => (n === current ? "*" : "") + n + " - " + STYLES[n].label).join("; "));
        } else if (arg === "next" || STYLES[arg]) {
            current = arg === "next"
                ? STYLE_NAMES[(STYLE_NAMES.indexOf(current) + 1) % STYLE_NAMES.length]
                : arg;
            enabled = true;
            saveStyle();
            update();
            echo("SlopLycs style: " + current + " (" + STYLES[current].label + ").");
        } else {
            echo(usage);
        }
    }, "Toggle SlopLycs or switch its style.");

    window.spotuiSlopLycs = () => {
        cancelAnimationFrame(frame);
        cancelAnimationFrame(caretFrame);
        observer.disconnect();
        resize.disconnect();
        growObs.disconnect();
        document.removeEventListener("wheel", blockManualScroll, true);
        document.removeEventListener("touchmove", blockManualScroll, true);
        document.removeEventListener("keydown", blockManualScroll, true);
        unregister();
        caret.remove();
        root?.style.removeProperty("--sloplycs-pad-top");
        root?.style.removeProperty("--sloplycs-pad-bottom");
        root?.removeAttribute("data-sloplycs-style");
        root?.removeAttribute("data-sloplycs-typed");
        root?.removeAttribute("data-sloplycs-expand");
        root?.classList.remove("sloplycs");
        for (const [word, original] of splitWords) {
            word.replaceChildren(document.createTextNode(original));
            word.style.removeProperty("--sloplycs-step");
        }
        splitWords.clear();
        for (const text of [...splitPlains.keys()]) unsplitPlain(text);
        for (const row of rows) {
            row.classList.remove("sloplycs-visible", "sloplycs-ahead", "sloplycs-cur");
            row.style.removeProperty("--sloplycs-o");
            row.style.removeProperty("--sloplycs-d");
            row.removeAttribute("data-sloplycs-side");
            const text = row.querySelector(":scope > .sloplycs-text");
            if (text) text.replaceWith(...text.childNodes);
        }
        rows.clear();
        style.remove();
        delete window.spotuiSlopLycs;
    };
    update();
    tickCaret();
})();
