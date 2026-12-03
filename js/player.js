
import { CONFIG } from "./config.js";

export class Player {

    constructor(x, y) {

        this.x = x;
        this.y = y;

        this.radius = 11;
        this.speed = CONFIG.playerSpeed;

        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };

        this.mouthAngle = 0;
        this.mouthOpening = 0.2;

        // Distância máxima para corrigir o alinhamento
        this.turnTolerance = 6;
    }

    setDirection(x, y) {

        this.nextDirection = { x, y };

    }

    update(deltaTime, map) {

        const size = CONFIG.tileSize;
        const distance = this.speed * deltaTime;

        // Descobre a célula mais próxima
        const col = Math.round(
            (this.x - size / 2) / size
        );

        const row = Math.round(
            (this.y - size / 2) / size
        );

        // Centro da célula atual
        const centerX = col * size + size / 2;
        const centerY = row * size + size / 2;

        // Verifica proximidade do centro
        const alignedX =
            Math.abs(this.x - centerX) <= this.turnTolerance;

        const alignedY =
            Math.abs(this.y - centerY) <= this.turnTolerance;

        // Tenta fazer a curva solicitada
        if (this.tryTurn(
            map,
            col,
            row,
            centerX,
            centerY,
            alignedX,
            alignedY
        )) {
            // Curva realizada
        }

        
        // Verifica parede à frente
        const frontCol = col + this.direction.x;
        const frontRow = row + this.direction.y;

        if (map.isWall(frontRow, frontCol)) {

            // Movimento horizontal
            if (this.direction.x !== 0 && alignedY) {
                this.x = centerX;
                this.direction = { x: 0, y: 0 };
            }

            // Movimento vertical
            if (this.direction.y !== 0 && alignedX) {
                this.y = centerY;
                this.direction = { x: 0, y: 0 };
            }
        }

        // Movimento contínuo
        this.x += this.direction.x * distance;
        this.y += this.direction.y * distance;

        // Animação da boca
        this.mouthAngle += deltaTime * 12;

        this.mouthOpening =
            Math.abs(Math.sin(this.mouthAngle)) * 0.5;
    }

    tryTurn(
        map,
        col,
        row,
        centerX,
        centerY,
        alignedX,
        alignedY
    ) {

        const dx = this.nextDirection.x;
        const dy = this.nextDirection.y;

        // Não existe direção solicitada
        if (dx === 0 && dy === 0) {
            return false;
        }

        // Para virar horizontalmente, precisamos estar alinhados verticalmente.
        if (dx !== 0 && alignedY) {

            const targetCol = col + dx;

            if (!map.isWall(row, targetCol)) {

                this.y = centerY;

                this.direction = { x: dx, y: 0 };

                return true;
            }
        }

        // Para virar verticalmente, precisamos estar alinhados horizontalmente.
        if (dy !== 0 && alignedX) {

            const targetRow = row + dy;

            if (!map.isWall(targetRow, col)) {

                this.x = centerX;

                this.direction = { x: 0, y: dy };

                return true;
            }
        }

        return false;
    }

    draw(ctx) {

        const angle = Math.atan2(
            this.direction.y,
            this.direction.x
        );

        const mouth =
            this.direction.x === 0 &&
            this.direction.y === 0
                ? 0.15
                : this.mouthOpening;

        ctx.fillStyle = CONFIG.colors.player;

        ctx.beginPath();

        ctx.moveTo(this.x, this.y);

        ctx.arc(
            this.x,
            this.y,
            this.radius,
            angle + mouth,
            angle + Math.PI * 2 - mouth
        );

        ctx.closePath();
        ctx.fill();
    }
}
