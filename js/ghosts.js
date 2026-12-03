
import { CONFIG } from "./config.js";

// Busca em largura (Breadth-First Search)
function findPath(map, start, target) {

    const queue = [start];
    const visited = new Set();
    const previous = new Map();

    const key = (row, col) => `${row},${col}`;

    visited.add(key(start.row, start.col));

    while (queue.length > 0) {

        const current = queue.shift();

        if (
            current.row === target.row &&
            current.col === target.col
        ) {

            const path = [];
            let position = current;

            while (position) {
                path.unshift(position);

                position = previous.get(
                    key(position.row, position.col)
                );
            }

            return path;
        }

        const neighbors = map.getWalkableNeighbors(
            current.row,
            current.col
        );

        for (const neighbor of neighbors) {

            const neighborKey = key(
                neighbor.row,
                neighbor.col
            );

            if (!visited.has(neighborKey)) {

                visited.add(neighborKey);

                previous.set(neighborKey, current);

                queue.push(neighbor);
            }
        }
    }

    return [];
}


export class Ghost {

    constructor(x, y, color = "#ff3333", behavior = "chase") {

        this.x = x;
        this.y = y;

        this.color = color;
        this.behavior = behavior;

        this.speed = CONFIG.ghostSpeed;
        this.radius = 11;

        this.path = [];
        this.pathIndex = 0;

        this.recalculateTimer = 0;

        this.direction = { x: 0, y: 0 };

        this.behaviorTimer = 0;
        this.patrolTarget = null;
        // Sistema de disparo
        this.canShoot = color === "#ff3333";
        this.aimTimer = 0;
        this.fireCooldown = 0;
    }

    update(deltaTime, map, player) {

        this.recalculateTimer -= deltaTime;
        this.behaviorTimer -= deltaTime;

        const size = CONFIG.tileSize;

        const currentCol = Math.round(
            (this.x - size / 2) / size
        );

        const currentRow = Math.round(
            (this.y - size / 2) / size
        );

        const playerCol = Math.round(
            (player.x - size / 2) / size
        );

        const playerRow = Math.round(
            (player.y - size / 2) / size
        );

        const distance = Math.hypot(
            player.x - this.x,
            player.y - this.y
        );

        let target = {
            row: playerRow,
            col: playerCol
        };

        // ROSA: tenta antecipar o movimento do jogador
        if (this.behavior === "predict") {

            const direction = player.direction || { x: 0, y: 0 };

            target.row += direction.y * 4;
            target.col += direction.x * 4;

            if (map.isWall(target.row, target.col)) {
                target = { row: playerRow, col: playerCol };
            }
        }

        // CIANO: patrulha quando o jogador está distante
        if (this.behavior === "patrol") {

            if (distance > CONFIG.tileSize * 7) {

                if (this.behaviorTimer <= 0 || !this.patrolTarget) {

                    const neighbors = map.getWalkableNeighbors(
                        currentRow,
                        currentCol
                    );

                    if (neighbors.length > 0) {
                        this.patrolTarget =
                            neighbors[Math.floor(Math.random() * neighbors.length)];
                    }

                    this.behaviorTimer = 2;
                }

                if (this.patrolTarget) {
                    target = this.patrolTarget;
                }

            } else {
                target = { row: playerRow, col: playerCol };
            }
        }

        // LARANJA: alterna entre perseguir e patrulhar aleatoriamente
        if (this.behavior === "random") {

            if (this.behaviorTimer <= 0) {

                this.behaviorTimer = 3 + Math.random() * 3;

                this.randomMode = !this.randomMode;
            }

            if (this.randomMode) {

                if (!this.patrolTarget || this.recalculateTimer <= 0) {

                    const neighbors = map.getWalkableNeighbors(
                        currentRow,
                        currentCol
                    );

                    if (neighbors.length > 0) {
                        this.patrolTarget =
                            neighbors[Math.floor(Math.random() * neighbors.length)];
                    }
                }

                if (this.patrolTarget) {
                    target = this.patrolTarget;
                }
            }
        }

        // Atualiza a rota periodicamente
        if (this.recalculateTimer <= 0) {

            this.path = findPath(
                map,
                { row: currentRow, col: currentCol },
                target
            );

            this.pathIndex = 1;
            this.recalculateTimer = 0.3;
        }

        this.followPath(deltaTime);
    }

    followPath(deltaTime) {

        if (!this.path || this.pathIndex >= this.path.length) {
            return;
        }

        const size = CONFIG.tileSize;
        const target = this.path[this.pathIndex];

        const targetX = target.col * size + size / 2;
        const targetY = target.row * size + size / 2;

        const dx = targetX - this.x;
        const dy = targetY - this.y;

        const distance = Math.hypot(dx, dy);
        const movement = this.speed * deltaTime;

        if (distance <= movement) {

            this.x = targetX;
            this.y = targetY;

            this.pathIndex++;

        } else {

            this.x += (dx / distance) * movement;
            this.y += (dy / distance) * movement;
        }
    }


getShotDirection(map, player) {
    const size = CONFIG.tileSize;

    const ghostCol = Math.round((this.x - size / 2) / size);
    const ghostRow = Math.round((this.y - size / 2) / size);

    const playerCol = Math.round((player.x - size / 2) / size);
    const playerRow = Math.round((player.y - size / 2) / size);

    // Não dispara se estiver na mesma célula
if (ghostRow === playerRow && ghostCol === playerCol) {
    return null;
}

    // Precisa estar na mesma linha ou coluna
    if (ghostRow === playerRow) {
        const direction = playerCol > ghostCol ? 1 : -1;

        for (
            let col = ghostCol + direction;
            col !== playerCol;
            col += direction
        ) {
            if (map.isWall(ghostRow, col)) return null;
        }

        if (ghostCol === playerCol) return null;

        return { x: direction, y: 0 };
    }

    if (ghostCol === playerCol) {
        const direction = playerRow > ghostRow ? 1 : -1;

        for (
            let row = ghostRow + direction;
            row !== playerRow;
            row += direction
        ) {
            if (map.isWall(row, ghostCol)) return null;
        }

        if (ghostRow === playerRow) return null;

        return { x: 0, y: direction };
    }

    return null;
}

updateWeapon(deltaTime, map, player) {
    if (!this.canShoot) return null;

    if (this.fireCooldown > 0) {
        this.fireCooldown -= deltaTime;
        return null;
    }

    const direction = this.getShotDirection(map, player);

    // Perdeu a visão do jogador
    if (!direction) {
        this.aimTimer = 0;
        return null;
    }

    // Começa a preparar o disparo
    if (this.aimTimer === 0) {
        this.aimTimer = 2;
    }

    this.aimTimer -= deltaTime;

    // Dispara após dois segundos
    if (this.aimTimer <= 0) {
        this.aimTimer = 0;
        this.fireCooldown = 2;

        return direction;
    }

    return null;
}


    draw(ctx) {

// Alerta visual enquanto prepara o disparo
if (this.canShoot && this.aimTimer > 0) {
    const pulse = 0.5 + Math.sin(Date.now() / 100) * 0.5;

    ctx.save();

    ctx.globalAlpha = 0.3 + pulse * 0.4;
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 15 + pulse * 15;
    ctx.strokeStyle = "#ff2200";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(
        this.x,
        this.y,
        this.radius + 6 + pulse * 3,
        0,
        Math.PI * 2
    );

    ctx.stroke();
    ctx.restore();
}

        ctx.fillStyle = this.color;

        ctx.beginPath();

        ctx.arc(
            this.x,
            this.y - 2,
            this.radius,
            Math.PI,
            0
        );

        ctx.lineTo(
            this.x + this.radius,
            this.y + this.radius
        );

        ctx.lineTo(
            this.x - this.radius,
            this.y + this.radius
        );

        ctx.closePath();
        ctx.fill();

        // Olhos
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(this.x - 4, this.y - 3, 3, 0, Math.PI * 2);
        ctx.arc(this.x + 4, this.y - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#111111";

        ctx.beginPath();
        ctx.arc(this.x - 4, this.y - 3, 1.5, 0, Math.PI * 2);
        ctx.arc(this.x + 4, this.y - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
}
