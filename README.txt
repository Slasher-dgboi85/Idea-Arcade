IDEA ARCADE — OFFLINE GAME IDEA GENERATOR

OPENING THE APPLICATION
1. Extract the entire ZIP into any folder on your device.
2. Open index.html with a modern web browser (Chrome, Edge, Firefox or Safari).
   MAIN HTML FILE: index.html
   RELATIVE PATH: ./index.html
3. Keep index.html, styles.css, data.js and app.js together in that folder.
No installation, server, account, internet connection or dependencies are needed.
If a file manager shows a text preview instead of the app, choose Open With and
select your browser. On phones, direct opening of local HTML depends on the
browser and file manager; desktop browsers support this workflow.

HOW TO USE
- Spin all reels: rolls every unlocked reel. Each of the 10 reels has its own
  independent random selection and decelerating vertical animation.
- Spin on a reel: rolls only that category.
- Stop on a reel / Stop all: settles the in-progress spin immediately. Stopping
  reveals the same randomly selected target; it does not bias the selection.
- Reroll unlocked: creates a variation while keeping all locked results.
- Diamond lock button: keeps a result fixed; click it again to unlock.
- Save idea: name and store the full ten-category concept on this device.
- Saved ideas: revisit the exact stored results or delete an idea (confirmation
  requires a second click). Revisited ideas can be rerolled into variations.
- Customize reels: select a category; add, edit or delete entries by editing the
  list (one option per line), then Save category. Empty lines are ignored.
  Every category needs at least one entry; duplicate entries are rejected.
  Up to 500 entries per category, up to 160 characters each, are supported.
  Restore this category recovers its original 50 entries without deleting ideas.
- Sound: optional, synthesized locally; no audio downloads. Sound starts off.
- Keyboard: Tab through controls; Enter/Space activates buttons. Escape closes
  dialogs. Reduced-motion browser preferences shorten reel animations.

DATABASE
All 500 supplied entries are included exactly in their original order in data.js:
10 independent categories, each containing all 50 original entries by default.
Unusual combinations are never silently filtered. Random selection uses
crypto.getRandomValues with rejection sampling to avoid modulo bias; a local
Math.random fallback is used only when secure random generation is unavailable.
Changing reel lists changes the total number of available options, not the
bundled default database. Locking results does not change other reels' odds.

OFFLINE SAVING
Ideas, category edits and sound preference are stored in browser localStorage.
Use the same browser and the same folder/path to revisit stored data. Moving
or renaming the folder can create a different storage location in some browsers.
Private browsing, blocked local storage, clearing browser data, changing browser
profiles, or deleting browser data can remove saved ideas. If storage fails the
app displays a warning and does not claim your data was saved. Files are never
sent anywhere. No network requests, telemetry, remote fonts or remote assets.

PACKAGE CONTENTS
index.html  — main file to open
styles.css  — all interface styling
app.js      — all generator, animation, sound and saving functionality
data.js     — all 500 original category entries
README.txt  — opening instructions and usage guide
TEST-REPORT.txt — verification of the delivered offline files
