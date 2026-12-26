SpoTUI.on("paneclose", pane => {
    if (pane !== "spotui-lyrics-panel") SpoTUI.openLyrics();
});
