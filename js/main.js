
import { Game } from "./game.js";

const canvas = document.getElementById("gameCanvas");

const overlay = document.getElementById("gameOverlay");

const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const game = new Game(canvas);

startButton.addEventListener("click", () => {

    overlay.style.display = "none";

    if (game.levelTransition) {
    game.advanceLevel();
}

    game.start();

});

restartButton.addEventListener("click", () => {
    game.restart();
});
