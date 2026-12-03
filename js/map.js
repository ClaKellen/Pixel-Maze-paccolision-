
import { CONFIG } from "./config.js";

function createLevelMap() {
    const rows = 21;
    const cols = 31;

    const grid = Array.from(
        { length: rows },
        () => Array(cols).fill(1)
    );

    const horizontalPaths = [1, 5, 9, 13, 17, 19];
    const verticalPaths = [1, 7, 13, 19, 25, 29];

    for (const row of horizontalPaths) {
        for (let col = 1; col < cols - 1; col++) {
            grid[row][col] = 2;
        }
    }

    for (const col of verticalPaths) {
        for (let row = 1; row < rows - 1; row++) {
            grid[row][col] = 2;
        }
    }

    grid[1][1] = 3;
    grid[19][29] = 4;
    grid[1][29] = 4;

    return grid;
}

export const LEVEL_MAP = createLevelMap();

export class Map {

    constructor(grid = LEVEL_MAP, playerStart = null, ghostStarts = null) {

        this.grid = grid.map(row => [...row]);

        this.tileSize = CONFIG.tileSize;

        this.playerStart = null;
        this.ghostStart = null;
        this.ghostStarts = [];

        if (playerStart && ghostStarts) {

            this.playerStart = { ...playerStart };

            this.ghostStarts = ghostStarts.map(position => ({
                ...position
            }));

            // Remove as bolinhas das posições iniciais
            this.grid[this.playerStart.row][this.playerStart.col] = 0;

            for (const ghost of this.ghostStarts) {
                this.grid[ghost.row][ghost.col] = 0;
            }

            this.ghostStart = this.ghostStarts[0] || null;

        } else {
            this.findCharacters();
        }
    }

    findCharacters() {

        for (let row = 0; row < this.grid.length; row++) {
            for (let col = 0; col < this.grid[row].length; col++) {

                const value = this.grid[row][col];

                if (value === 3) {
                    this.playerStart = { row, col };
                    this.grid[row][col] = 0;
                }

                if (value === 4) {
                    const position = { row, col };

                    this.ghostStarts.push(position);

                    this.grid[row][col] = 0;
                }
            }
        }

        this.ghostStart = this.ghostStarts[0] || null;
    }

    

draw(ctx) {
    const size = this.tileSize;

    // Fundo das paredes
    for (let row = 0; row < this.grid.length; row++) {
        for (let col = 0; col < this.grid[row].length; col++) {
            if (this.grid[row][col] !== 1) continue;

            ctx.fillStyle = "#020817";
            ctx.fillRect(col * size, row * size, size, size);
        }
    }

    // Desenho das bordas externas
    const drawEdges = (inset, color, width, glow) => {
        ctx.beginPath();

        for (let row = 0; row < this.grid.length; row++) {
            for (let col = 0; col < this.grid[row].length; col++) {
                if (!this.isWall(row, col)) continue;

                const x = col * size;
                const y = row * size;

                if (!this.isWall(row - 1, col)) {
                    ctx.moveTo(x + inset, y + inset);
                    ctx.lineTo(x + size - inset, y + inset);
                }

                if (!this.isWall(row + 1, col)) {
                    ctx.moveTo(x + inset, y + size - inset);
                    ctx.lineTo(x + size - inset, y + size - inset);
                }

                if (!this.isWall(row, col - 1)) {
                    ctx.moveTo(x + inset, y + inset);
                    ctx.lineTo(x + inset, y + size - inset);
                }

                if (!this.isWall(row, col + 1)) {
                    ctx.moveTo(x + size - inset, y + inset);
                    ctx.lineTo(x + size - inset, y + size - inset);
                }
            }
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();
        ctx.shadowBlur = 0;
    };

    ctx.save();

// Neon externo: fino, mas com brilho intenso
drawEdges(3, "#168BFF", 1.5, 18);

// Segunda linha: azul claro e brilho complementar
drawEdges(7, "#35A7FF", 1, 10);

    ctx.restore();

    // Pontuação
    for (let row = 0; row < this.grid.length; row++) {
        for (let col = 0; col < this.grid[row].length; col++) {
            if (this.grid[row][col] !== 2) continue;

            const x = col * size;
            const y = row * size;

            ctx.fillStyle = CONFIG.colors.pellet;
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

    isWall(row, col) {

        if (
            row < 0 ||
            col < 0 ||
            row >= this.grid.length ||
            col >= this.grid[row].length
        ) {
            return true;
        }

        return this.grid[row][col] === 1;
    }

    getWalkableNeighbors(row, col) {

        const directions = [
            { row: -1, col: 0 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
            { row: 0, col: 1 }
        ];

        return directions
            .map(direction => ({
                row: row + direction.row,
                col: col + direction.col
            }))
            .filter(position =>
                !this.isWall(position.row, position.col)
            );
    }
}
