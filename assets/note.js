const flower = byId("flower");
const artistNote = byId("artistNote");
const noteClose = byId("noteClose");
const flowerTaps = [];

function hideNote(returnFocus) {
  artistNote.hidden = true;
  flower.setAttribute("aria-expanded", "false");
  if (returnFocus) flower.focus({ preventScroll: true });
}

document.addEventListener("click", event => {
  if (flower.contains(event.target)) {
    if (artistNote.hidden && registerTaps(flowerTaps, 950, 3)) {
      artistNote.hidden = false;
      flower.setAttribute("aria-expanded", "true");
      noteClose.focus({ preventScroll: true });
    }
    return;
  }
  flowerTaps.length = 0;
  if (!artistNote.hidden && !artistNote.contains(event.target)) hideNote(false);
});

noteClose.addEventListener("click", () => hideNote(true));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !artistNote.hidden) hideNote(true);
});

const dedication = byId("dedication");
if (dedication) {
  byId("envelope").addEventListener("click", () => {
    hideNote(true);
    motion?.stop();
    dedication.showModal();
    resetAutoplay();
  });
  byId("dedicationClose").addEventListener("click", () => dedication.close());
  dedication.addEventListener("close", resetAutoplay);
}
