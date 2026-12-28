# CATRIS — Cat Packing Club

A standalone browser puzzle. No dependencies, build tools, or server required.

## Run it
1. Extract the ZIP.
2. Open index.html in your browser.
3. Use the arrow keys to move and rotate. Space or Down drops the cat. On-screen controls work on touch devices.

## Edit it
Open the folder in VS Code (or any text editor). index.html contains the interface; style.css contains the visual styling; game.js contains the canvas rendering, keyboard/touch inputs, puzzle mechanics, scoring, and animations. original.webp is your original CATRIS illustration.

To customize colors, look at the CSS variables at the top of style.css and the colors array at the top of game.js. To customize shapes, edit the shapes array, where each [x,y] pair denotes a cell in an individual cat piece.

Match 3 or more touching cats of the same color. The green frog clears when it touches cats of all three fur colors. Best score is stored locally in your browser.
