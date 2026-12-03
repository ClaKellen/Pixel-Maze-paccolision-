
import { CONFIG } from "./config.js";
import { Map } from "./map.js";
import { Player } from "./player.js";
import { Ghost } from "./ghosts.js";
import { Bonuses } from "./bonuses.js";
import { AudioManager } from "./audio.js";
import { Fireball } from "./projectiles.js";

import {
    LEVEL2_MAP,
    LEVEL2_PLAYER_START,
    LEVEL2_GHOST_STARTS
} from "./level2.js";

export class Game {

    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.audio = new AudioManager();

        this.canvas.width = CONFIG.canvasWidth;
        this.canvas.height = CONFIG.canvasHeight;

        // Mapa e bônus
        this.map = new Map();
        this.bonuses = new Bonuses(this.map);

        // Sistema de câmera
        this.camera = {
            x: 0,
            y: 0
        };

        this.lastTime = 0;
        this.running = false;

        // Atributos do jogo
        this.score = 0;
        this.level = 1;
        this.nextLevelScore = 3000;
        this.levelTransition = false;
        this.lives = CONFIG.initialLives;
        this.floatingTexts = [];
        this.fireballs = [];

        this.invulnerabilityTimer = 0;
        this.invulnerabilityDuration = 2;

        this.gameOver = false;

        this.createPlayer();
        this.createGhost();
        this.setupControls();

        this.updateHUD();
    }

    
    // SISTEMA DE LEVEL UP

   
checkLevelUp() {

    if (this.levelTransition) return;

    if (this.score >= this.nextLevelScore) {

        this.levelTransition = true;
        this.pause();

        const nextLevel = this.level + 1;

        document.getElementById("overlayTitle").textContent =
            "LEVEL UP!";

        document.getElementById("overlayMessage").textContent =
            `Você desbloqueou o nível ${nextLevel}! Prepare-se para novos desafios.`;

        document.getElementById("startButton").textContent =
            "CONTINUAR";

        document.getElementById("startButton").style.display =
            "inline-block";

        document.getElementById("restartButton").style.display =
            "none";

        document.getElementById("gameOverlay").style.display =
            "flex";
    }
}


advanceLevel() {

    // Carrega o mapa do nível 2
    this.map = new Map(
        LEVEL2_MAP,
        LEVEL2_PLAYER_START,
        LEVEL2_GHOST_STARTS
    );

    // Atualiza o nível
    this.level = 2;

    // Recupera todas as vidas ao iniciar o nível 2
    this.lives = 3;

    // Por enquanto, não existe nível 3
    this.nextLevelScore = Infinity;

    // Reconstrói os bônus no novo mapa
    this.bonuses = new Bonuses(this.map);

    // Recria os personagens
    this.createPlayer();
    this.createGhost();

    // Limpa elementos da partida anterior
    this.floatingTexts = [];

    // Reinicia a câmera
    this.camera.x = 0;
    this.camera.y = 0;

    // Reinicia a proteção contra colisões
    this.invulnerabilityTimer = 2;

    // Libera a transição
    this.levelTransition = false;

    this.updateHUD();
}


    // CRIAÇÃO DOS PERSONAGENS

    createPlayer() {
        const start = this.map.playerStart;
        const size = CONFIG.tileSize;

        const x = start.col * size + size / 2;
        const y = start.row * size + size / 2;

        this.player = new Player(x, y);
    }

   
createGhost() {

    const size = CONFIG.tileSize;

    const personalities = [
        {
            color: "#ff3333",
            behavior: "chase"
        },
        {
            color: "#ff69b4",
            behavior: "predict"
        },
        {
            color: "#00ffff",
            behavior: "patrol"
        },
        {
            color: "#ff9900",
            behavior: "random"
        }
    ];

    const starts = this.map.ghostStarts;

    this.ghosts = starts.map((start, index) => {

        const personality = this.level === 1
            ? personalities[0]
            : personalities[index % personalities.length];

        const x = start.col * size + size / 2;
        const y = start.row * size + size / 2;

        return new Ghost(
            x,
            y,
            personality.color,
            personality.behavior
        );
    });
}


    // CONTROLES

    setupControls() {
        window.addEventListener("keydown", (event) => {

            this.audio.initialize();

            const controls = {
                ArrowUp: [0, -1],
                ArrowDown: [0, 1],
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0]
            };

            if (controls[event.key] && this.running) {
                event.preventDefault();

                const [x, y] = controls[event.key];

                this.player.setDirection(x, y);
            }

            if (event.key === "Escape" && this.running) {
                this.pause();
            }
        });
    }

    // INICIAR E PAUSAR

    start() {
        if (this.running || this.gameOver || this.levelTransition) return;

        this.running = true;
        this.lastTime = performance.now();

        requestAnimationFrame((time) => this.loop(time));
    }

    pause() {
        this.running = false;
    }

    // LOOP PRINCIPAL

    loop(time) {
        if (!this.running) return;

        const deltaTime = Math.min(
            (time - this.lastTime) / 1000,
            0.05
        );

        this.lastTime = time;

        this.update(deltaTime);
        this.draw();

        if (this.running) {
            requestAnimationFrame((nextTime) => this.loop(nextTime));
        }
    }

    // ATUALIZAÇÃO DO HUD

    updateHUD() {
        document.getElementById("score").textContent =
            String(this.score).padStart(6, "0");

        document.getElementById("lives").textContent =
            this.lives;
    }

    // CÂMERA

    updateCamera() {
        const player = this.player;

        let targetX = player.x - this.canvas.width / 2;
        let targetY = player.y - this.canvas.height / 2;

        const mapWidth =
            this.map.grid[0].length * CONFIG.tileSize;

        const mapHeight =
            this.map.grid.length * CONFIG.tileSize;

        targetX = Math.max(
            0,
            Math.min(targetX, mapWidth - this.canvas.width)
        );

        targetY = Math.max(
            0,
            Math.min(targetY, mapHeight - this.canvas.height)
        );

        const smoothing = 0.12;

        this.camera.x +=
            (targetX - this.camera.x) * smoothing;

        this.camera.y +=
            (targetY - this.camera.y) * smoothing;
    }

    // REPOSICIONAR PERSONAGENS

    resetPositions() {

        // Limpa todos os projéteis da tela
        this.fireballs = [];

        const size = CONFIG.tileSize;

        const playerStart = this.map.playerStart;

        this.player.x =
            playerStart.col * size + size / 2;

        this.player.y =
            playerStart.row * size + size / 2;

        this.player.direction = { x: 0, y: 0 };
        this.player.nextDirection = { x: 0, y: 0 };

     // Reposiciona todos os fantasmas
for (let i = 0; i < this.ghosts.length; i++) {
    const ghost = this.ghosts[i];
    const start = this.map.ghostStarts[i];

    if (!start) continue;

    ghost.x = start.col * size + size / 2;
    ghost.y = start.row * size + size / 2;

    ghost.path = [];
    ghost.pathIndex = 0;
    ghost.recalculateTimer = 0;

    ghost.aimTimer = 0;
    ghost.fireCooldown = 0;
    }
 }

    // COLISÕES COM FANTASMAS

    checkCollisions() {
        if (this.invulnerabilityTimer > 0 || this.gameOver) {
            return;
        }

        // Verifica colisão com bolas de fogo
for (const fireball of this.fireballs) {
    const distance = Math.hypot(
        this.player.x - fireball.x,
        this.player.y - fireball.y
    );

    if (distance < this.player.radius + fireball.radius) {
        fireball.active = false;

        this.lives--;
        this.updateHUD();

        if (this.lives <= 0) {
    this.gameOver = true;
    this.pause();

    document.getElementById("overlayTitle").textContent =
        "GAME OVER";

    document.getElementById("overlayMessage").textContent =
        "Suas vidas acabaram! Tente novamente.";

    document.getElementById("gameOverlay").style.display =
        "flex";

    document.getElementById("startButton").style.display =
        "none";

    document.getElementById("restartButton").style.display =
        "inline-block";

    return;
}

        this.resetPositions();
        this.invulnerabilityTimer = this.invulnerabilityDuration;
        return;
    }
}

        for (const ghost of this.ghosts) {

            const dx = this.player.x - ghost.x;
            const dy = this.player.y - ghost.y;

            const distance = Math.hypot(dx, dy);

            if (distance < 20) {

                this.lives--;
                this.updateHUD();

                if (this.lives <= 0) {

                    this.gameOver = true;
                    this.pause();

                    document.getElementById("overlayTitle").textContent =
                        "GAME OVER";

                    document.getElementById("overlayMessage").textContent =
                        "Suas vidas acabaram! Tente novamente.";

                    document.getElementById("gameOverlay").style.display =
                        "flex";

                    document.getElementById("startButton").style.display =
                        "none";

                    document.getElementById("restartButton").style.display =
                        "inline-block";

                    return;
                }

                this.resetPositions();

                this.invulnerabilityTimer =
                    this.invulnerabilityDuration;

                break;
            }
        }
    }

    // ATUALIZAÇÃO DO JOGO

    update(deltaTime) {
        if (this.gameOver || this.levelTransition) return;

        // Atualiza jogador
        this.player.update(deltaTime, this.map);


        // Atualiza os fantasmas e verifica disparos
for (const ghost of this.ghosts) {
    ghost.update(deltaTime, this.map, this.player);

    const shotDirection = ghost.updateWeapon(
        deltaTime,
        this.map,
        this.player
    );

    if (shotDirection) {
        this.fireballs.push(
            new Fireball(ghost.x, ghost.y, shotDirection)
        );
    }
}

// Atualiza projéteis
for (let i = this.fireballs.length - 1; i >= 0; i--) {
    const fireball = this.fireballs[i];

    fireball.update(deltaTime, this.map);

    if (!fireball.active) {
        this.fireballs.splice(i, 1);
    }
}

        // Atualiza bônus
        this.bonuses.update(
            deltaTime,
            this.player,
            this.ghosts
        );

        // Atualiza invulnerabilidade
        if (this.invulnerabilityTimer > 0) {
            this.invulnerabilityTimer -= deltaTime;
        }

        const size = CONFIG.tileSize;

        const col = Math.round(
            (this.player.x - size / 2) / size
        );

        const row = Math.round(
            (this.player.y - size / 2) / size
        );

        // COLETA DE FRUTAS

        const bonusPoints = this.bonuses.collect(row, col);

        if (bonusPoints > 0) {
            this.score += bonusPoints;

            this.audio.playCollect(bonusPoints);

            this.floatingTexts.push({
                x: this.player.x,
                y: this.player.y - 15,
                text: `+${bonusPoints}`,
                lifetime: 1,
                maxLifetime: 1
            });

            this.updateHUD();
        }

        // Verifica Level Up após frutas
        this.checkLevelUp();

        if (this.levelTransition) return;

        // ATUALIZA TEXTOS FLUTUANTES

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const item = this.floatingTexts[i];

            item.y -= 35 * deltaTime;
            item.lifetime -= deltaTime;

            if (item.lifetime <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }

        // COLETA DE BOLINHAS

        if (
            this.map.grid[row] &&
            this.map.grid[row][col] === 2
        ) {
            this.map.grid[row][col] = 0;
            this.score += 10;

            this.updateHUD();
        }

        // Verifica Level Up após bolinhas
        this.checkLevelUp();

        if (this.levelTransition) return;

        // COLISÕES E CÂMERA

        this.checkCollisions();

        this.updateCamera();
    }

    // DESENHO DO JOGO

    draw() {
        this.ctx.clearRect(
            0,
            0,
            this.canvas.width,
            this.canvas.height
        );

        this.ctx.save();

        // Movimento da câmera
        this.ctx.translate(
            -this.camera.x,
            -this.camera.y
        );

        // Mapa
        this.map.draw(this.ctx);

        // Frutas
        this.bonuses.draw(this.ctx);

        // Jogador
        if (
            this.invulnerabilityTimer <= 0 ||
            Math.floor(this.invulnerabilityTimer * 10) % 2 === 0
        ) {
            this.player.draw(this.ctx);
        }

        // Fantasmas
        for (const ghost of this.ghosts) {
            ghost.draw(this.ctx);
        }

        // Desenha as bolas de fogo
        for (const fireball of this.fireballs) {
           fireball.draw(this.ctx);
        }

        // Pontuação flutuante
        for (const item of this.floatingTexts) {

            const alpha = Math.max(
                0,
                item.lifetime / item.maxLifetime
            );

            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = "#ffff66";
            this.ctx.font = "bold 16px Arial";
            this.ctx.textAlign = "center";

            this.ctx.fillText(
                item.text,
                item.x,
                item.y
            );
        }

        this.ctx.globalAlpha = 1;

        this.ctx.restore();
    }

    // REINICIAR PARTIDA

    restart() {
        this.pause();
        this.floatingTexts = [];

        // Reconstrói mapa e bônus
        this.map = new Map();
        this.bonuses = new Bonuses(this.map);

        // Recria personagens
        this.createPlayer();
        this.createGhost();

        // Reinicia atributos
        this.score = 0;
        this.level = 1;
        this.nextLevelScore = 3000;
        this.levelTransition = false;

        this.lives = CONFIG.initialLives;

        this.invulnerabilityTimer = 0;
        this.gameOver = false;

        // Reinicia câmera
        this.camera.x = 0;
        this.camera.y = 0;

        this.updateHUD();

        // Restaura tela inicial
        document.getElementById("overlayTitle").textContent =
            "PIXEL MAZE";

        document.getElementById("overlayMessage").textContent =
            "Prepare-se para começar!";

        document.getElementById("gameOverlay").style.display =
            "none";

        document.getElementById("startButton").style.display =
            "inline-block";

        document.getElementById("restartButton").style.display =
            "none";

        // Inicia nova partida
        this.start();
    }
}
