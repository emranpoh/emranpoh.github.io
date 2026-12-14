// Make casual saving of images harder: no right-click menu and no dragging on images.
// This only deters casual saving; anything shown in a browser can still be copied.
document.addEventListener('contextmenu', function (e) {
  if (e.target.closest('img, picture, video')) e.preventDefault();
});
document.addEventListener('dragstart', function (e) {
  if (e.target.closest('img, picture')) e.preventDefault();
});
