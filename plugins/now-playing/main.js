(() => {
    document.addEventListener("keydown", event => {
        if (event.code !== "KeyN" || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
        const track = Spicetify.Player.data?.item;
        const artists = track?.artists?.map(artist => artist.name).join(", ");
        const title = track?.name || "No track selected";
        Spicetify.showNotification(artists ? title + " — " + artists : title);
    });
})();
