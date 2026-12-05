(() => {
    window.spotuiSlopLycs?.();
    const style = document.createElement("style");
    style.textContent = `
        #spotui-lyrics.sloplycs .spotui-lyrics-lines {
            overflow: hidden;
            box-sizing: border-box;
            padding-block: var(--sloplycs-padding, 50vh);
            scroll-behavior: auto;
            touch-action: none;
            overscroll-behavior: none;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line {
            visibility: hidden;
            opacity: 0;
            font-size: clamp(30px, 4vw, 62px);
            font-weight: 900;
            line-height: 1.65;
            overflow: visible;
            transition: color 300ms ease, opacity 300ms ease, transform 400ms ease;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line.sloplycs-visible {
            visibility: visible;
            opacity: 0.18;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line.near {
            visibility: visible;
            opacity: 0.4;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-line.active {
            visibility: visible;
            opacity: 1;
        }
        #spotui-lyrics.sloplycs .sloplycs-text {
            display: inline-block;
            color: color-mix(in srgb, currentColor 85%, #161616);
            --sloplycs-side: color-mix(in srgb, currentColor 40%, #161616);
            -webkit-text-stroke: 1px #171717;
            paint-order: stroke fill;
            text-shadow:
                1px 1px 0 var(--sloplycs-side), 2px 2px 0 var(--sloplycs-side),
                3px 3px 0 var(--sloplycs-side), 4px 4px 0 var(--sloplycs-side),
                5px 5px 0 var(--sloplycs-side), 6px 6px 0 var(--sloplycs-side),
                7px 7px 0 var(--sloplycs-side), 8px 8px 0 var(--sloplycs-side),
                9px 9px 0 var(--sloplycs-side), 10px 10px 0 var(--sloplycs-side);
        }
        #spotui-lyrics.sloplycs .active > .sloplycs-text {
            animation: sloplycs-bounce 560ms both;
        }
        #spotui-lyrics.sloplycs .active > .sloplycs-text:has(.spotui-lyrics-word) {
            animation: none;
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-word {
            display: inline-block;
            white-space: pre-wrap;
            transform: translateY(0);
            transition: transform 240ms cubic-bezier(0.2, 0.8, 0.25, 1.2), opacity 120ms ease;
        }
        #spotui-lyrics.sloplycs .active .spotui-lyrics-word.singing {
            transform: translateY(-12px);
        }
        #spotui-lyrics.sloplycs .spotui-lyrics-word.sung {
            transform: translateY(0);
        }
        @keyframes sloplycs-bounce {
            0% { transform: translateY(12px) scale(0.98); }
            38% { transform: translateY(-9px) scale(1.015); }
            66% { transform: translateY(3px) scale(0.995); }
            84% { transform: translateY(-1px); }
            100% { transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
            #spotui-lyrics.sloplycs .active > .sloplycs-text { animation: none; }
            #spotui-lyrics.sloplycs .spotui-lyrics-word {
                transition: none;
                transform: none !important;
            }
        }
    `;
    document.head.append(style);
    let enabled = true;
    let root = null;
    let frame = 0;
    const rows = new Set();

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
        if (!root || !enabled) return;
        const scroller = root.querySelector(".spotui-lyrics-lines");
        if (scroller?.clientHeight) {
            root.style.setProperty("--sloplycs-padding", scroller.clientHeight / 2 + "px");
        }
        const lines = [...root.querySelectorAll(".spotui-lyrics-line")];
        const visible = new Set();
        for (let index = 0; index < lines.length; index++) {
            if (!lines[index].classList.contains("active") && !lines[index].classList.contains("near")) continue;
            visible.add(lines[index]);
            if (lines[index - 1]) visible.add(lines[index - 1]);
            if (lines[index + 1]) visible.add(lines[index + 1]);
        }
        for (const row of lines) {
            if (!rows.has(row)) {
                const text = document.createElement("span");
                text.className = "sloplycs-text";
                text.append(...row.childNodes);
                row.append(text);
                rows.add(row);
            }
            row.classList.toggle("sloplycs-visible", visible.has(row));
        }
        const active = lines.find(row => row.classList.contains("active"));
        if (active && scroller?.clientHeight) {
            const rect = active.getBoundingClientRect();
            const bounds = scroller.getBoundingClientRect();
            scroller.scrollTo({
                top: scroller.scrollTop + rect.top + rect.height / 2
                    - bounds.top - scroller.clientHeight / 2,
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
    const observer = new MutationObserver(records => {
        const changed = records.some(record => {
            if (record.type === "attributes") {
                return record.target.classList.contains("spotui-lyrics-line")
                    && record.oldValue?.split(/\s+/).filter(name => name !== "sloplycs-visible").join(" ")
                        !== [...record.target.classList].filter(name => name !== "sloplycs-visible").join(" ");
            }
            return [...record.addedNodes, ...record.removedNodes].some(node =>
                node.nodeType === Node.ELEMENT_NODE
                && (node.id === "spotui-lyrics" || node.matches?.(".spotui-lyrics-line")
                    || node.querySelector?.("#spotui-lyrics, .spotui-lyrics-line")));
        });
        if (changed && !frame) frame = requestAnimationFrame(update);
    });
    observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ["class"], attributeOldValue: true
    });
    const unregister = SpoTUI.registerCommand("sloplycs", ({ args, echo }) => {
        const mode = args[0]?.toLowerCase();
        if (args.length > 1 || (mode && mode !== "on" && mode !== "off")) {
            echo("Usage /sloplycs [on|off]");
            return;
        }
        enabled = mode ? mode === "on" : !enabled;
        update();
        echo("SlopLycs " + (enabled ? "on." : "off."));
    }, "Toggle SlopLycs.");
    window.spotuiSlopLycs = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        resize.disconnect();
        document.removeEventListener("wheel", blockManualScroll, true);
        document.removeEventListener("touchmove", blockManualScroll, true);
        document.removeEventListener("keydown", blockManualScroll, true);
        unregister();
        root?.style.removeProperty("--sloplycs-padding");
        root?.classList.remove("sloplycs");
        for (const row of rows) {
            row.classList.remove("sloplycs-visible");
            const text = row.querySelector(".sloplycs-text");
            if (text) text.replaceWith(...text.childNodes);
        }
        rows.clear();
        style.remove();
        delete window.spotuiSlopLycs;
    };
    update();
})();
