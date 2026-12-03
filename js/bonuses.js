
import { CONFIG } from "./config.js";

export class Bonuses {

    constructor(map) {
        this.map = map;
        this.items = [];

        this.spawnTimer = 0;
        this.spawnInterval = this.randomInterval();
        this.maxBonuses = 3;

        this.fruits = [
            { icon: "🍒", points: 50 },
            { icon: "🍓", points: 100 },
            { icon: "🍊", points: 200 }
        ];
    }

    randomInterval() {
        return 8 + Math.random() * 6;
    }

    spawn(player, ghosts = []) {
        if (this.items.length >= this.maxBonuses || !player) {
            return;
        }

        const size = CONFIG.tileSize;

        const playerCol = Math.round(
            (player.x - size / 2) / size
        );

        const playerRow = Math.round(
            (player.y - size / 2) / size
        );

        const ghostPositions = ghosts.map(ghost => ({
            col: Math.round((ghost.x - size / 2) / size),
            row: Math.round((ghost.y - size / 2) / size)
        }));

        const availablePositions = [];

        // Procura corredores próximos ao jogador
        for (let row = playerRow - 3; row <= playerRow + 3; row++) {
            for (let col = playerCol - 4; col <= playerCol + 4; col++) {

                if (!this.map.grid[row]) continue;

                const cell = this.map.grid[row][col];

                // Aceita corredores com ou sem bolinhas
                if (cell !== 0 && cell !== 2) continue;

                // Não aparece em cima do jogador
                if (row === playerRow && col === playerCol) continue;

                // Não aparece em cima dos fantasmas
                const ghostOccupied = ghostPositions.some(position =>
                    position.row === row && position.col === col
                );

                if (ghostOccupied) continue;

                // Evita duas frutas na mesma posição
                const occupied = this.items.some(item =>
                    item.row === row && item.col === col
                );

                if (occupied) continue;

                availablePositions.push({ row, col });
            }
        }

        if (availablePositions.length === 0) return;

        const position = availablePositions[
            Math.floor(Math.random() * availablePositions.length)
        ];

        const fruit = this.fruits[
            Math.floor(Math.random() * this.fruits.length)
        ];

        this.items.push({
            row: position.row,
            col: position.col,
            icon: fruit.icon,
            points: fruit.points,
            lifetime: 15
        });
    }

    update(deltaTime, player, ghosts = []) {
        this.spawnTimer += deltaTime;

        if (this.spawnTimer >= this.spawnInterval) {
            this.spawn(player, ghosts);

            this.spawnTimer = 0;
            this.spawnInterval = this.randomInterval();
        }

        for (let i = this.items.length - 1; i >= 0; i--) {
            this.items[i].lifetime -= deltaTime;

            if (this.items[i].lifetime <= 0) {
                this.items.splice(i, 1);
            }
        }
    }

    collect(row, col) {
        const index = this.items.findIndex(item =>
            item.row === row && item.col === col
        );

        if (index === -1) return 0;

        const bonus = this.items[index];

        this.items.splice(index, 1);

        return bonus.points;
    }

    draw(ctx) {
        const size = CONFIG.tileSize;

        ctx.save();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (const item of this.items) {
            const x = item.col * size + size / 2;
            const y = item.row * size + size / 2;

            // Verifica se faltam 5 segundos para desaparecer
            const warning = item.lifetime <= 5;

            // Animação de pulsação
            const pulse = (Math.sin(performance.now() / 120) + 1) / 2;

            // Tamanho e transparência
            const scale = warning ? 1 + pulse * 0.20 : 1;
            const alpha = warning ? 0.3 + pulse * 0.7 : 1;

            ctx.globalAlpha = alpha;
            ctx.font = `${22 * scale}px Arial`;
            ctx.fillText(item.icon, x, y);
        }

        ctx.restore();
    }
}
