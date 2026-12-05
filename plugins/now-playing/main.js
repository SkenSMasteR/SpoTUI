(() => {
    function formatTime(milliseconds) {
        const seconds = Math.floor(Math.max(0, Number(milliseconds) || 0) / 1000);
        return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    }

    SpoTUI.registerCommand("now-playing", ({ args, echo }) => {
        if (args.length) {
            echo("Usage /now-playing - shows the current track, artist, album and playback progress.");
            return;
        }

        const player = Spicetify.Player;
        const track = player.data?.item;
        if (!track) {
            echo("Nothing is playing.");
            return;
        }

        const metadata = track.metadata || track.contextTrack?.metadata || {};
        const title = track.name || track.title || metadata.title || "Unknown track";
        const artists = track.artists?.map(artist => artist.name).filter(Boolean).join(", ")
            || track.artist || metadata.artist_name || metadata["artist_name:1"];
        const album = track.album?.name || metadata.album_title || metadata.album;
        const duration = player.getDuration() || track.duration?.milliseconds || metadata.duration;
        const progress = formatTime(player.getProgress()) + " / " + formatTime(duration);
        const details = [player.isPlaying() ? "Playing" : "Paused", title, artists, album, progress];
        echo(details.filter(Boolean).join(" | "));
    }, "Show current track, artist, album and playback progress. Use /now-playing.");
})();
