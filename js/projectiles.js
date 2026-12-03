
import { CONFIG } from "./config.js";

export class Fireball {

    constructor(x, y, direction) {
        this.x = x;
        this.y = y;

        this.direction = { ...direction };

        this.speed = CONFIG.ghostSpeed * 2;

        this.maxDistance = CONFIG.tileSize * 3;
        this.distanceTraveled = 0;

        this.radius = 6;
        this.active = true;
    }

    update(deltaTime, map) {
        if (!this.active) return;

        const movement = this.speed * deltaTime;

        const nextX = this.x + this.direction.x * movement;
        const nextY = this.y + this.direction.y * movement;

        const col = Math.floor(nextX / CONFIG.tileSize);
        const row = Math.floor(nextY / CONFIG.tileSize);

        // A parede bloqueia o projétil
        if (map.isWall(row, col)) {
            this.active = false;
            return;
        }

        this.x = nextX;
        this.y = nextY;

        this.distanceTraveled += movement;

        if (this.distanceTraveled >= this.maxDistance) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();

        ctx.shadowColor = "#ff3300";
        ctx.shadowBlur = 15;

        ctx.fillStyle = "#ff2200";

        ctx.beginPath();
        ctx.arc(
            this.x,
            this.y,
            this.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#ffcc33";

        ctx.beginPath();
        ctx.arc(
            this.x,
            this.y,
            this.radius / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.restore();
    }
}
