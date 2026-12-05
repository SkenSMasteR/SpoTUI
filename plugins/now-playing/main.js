document.addEventListener("spotui:command", ({ detail: { command, echo } }) => {
    if (command !== "now-playing") return;
    const track = Spicetify.Player.data?.item;
    const artists = track?.artists?.map(artist => artist.name).filter(Boolean).join(", ");
    const title = track?.name || "No track selected";
    echo(artists ? title + " — " + artists : title);
});
