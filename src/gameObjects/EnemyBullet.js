import ASSETS from '../assets.js';

export default class EnemyBullet extends Phaser.Physics.Arcade.Sprite {
    power = 1;
    moveVelocity = 300; // Increased base velocity for more consistent movement

    constructor(scene, x, y, power) {
        const tileId = 11;
        super(scene, x, y, ASSETS.spritesheet.tiles.key, tileId + power);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.power = power;
        this.setSize(16, 24); // resize hitbox to correctly fit image instead of using the entire tile size
        this.setFlipY(true); // flip image vertically to point downwards
        this.setDepth(60); // Higher depth to appear above night overlay
        this.scene = scene;
        
        // Set consistent downward velocity based on power
        const finalVelocity = Math.max(this.moveVelocity + (power * 50), 200); // Minimum 200 velocity
        this.setVelocityY(finalVelocity);
        this.setVelocityX(0); // Ensure no horizontal movement
        
        // Ensure physics body is properly configured
        this.body.setCollideWorldBounds(false);
    }

    preUpdate(time, delta) {
        super.preUpdate(time, delta);
        
        // Ensure bullet keeps moving downward (fix for stuck bullets)
        if (this.body && this.body.velocity.y <= 0) {
            const correctVelocity = Math.max(this.moveVelocity + (this.power * 50), 200);
            this.setVelocityY(correctVelocity);
        }
        
        this.checkWorldBounds();
    }

    getPower() {
        return this.power;
    }

    // is this bullet below the screen or off the sides?
    checkWorldBounds() {
        if (this.y > this.scene.scale.height + 50 || 
            this.x < -50 || 
            this.x > this.scene.scale.width + 50) {
            this.die();
        }
    }

    die() {
        if (!this.active) return; // Prevent multiple calls
        // Stop all movement before removal
        if (this.body) {
            this.body.setVelocity(0, 0);
        }
        this.scene.removeEnemyBullet(this);
    }

    remove() {
        if (!this.active) return; // Prevent multiple calls
        // Stop all movement before removal
        if (this.body) {
            this.body.setVelocity(0, 0);
        }
        this.scene.removeEnemyBullet(this);
    }
}