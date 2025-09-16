/*
* Asset from: https://kenney.nl/assets/pixel-platformer
*
*/
import ASSETS from '../assets.js';
import ANIMATION from '../animation.js';
import Player from '../gameObjects/Player.js';
import PlayerBullet from '../gameObjects/PlayerBullet.js';
import EnemyFlying from '../gameObjects/EnemyFlying.js';
import EnemyBullet from '../gameObjects/EnemyBullet.js';
import Explosion from '../gameObjects/Explosion.js';

export class Game extends Phaser.Scene {
    constructor() {
        super('Game');
    }

    create() {
        this.initVariables();
        this.initSounds();
        this.initGameUi();
        this.initAnimations();
        this.initPlayer();
        this.initInput();
        this.initPhysics();
        this.initMap();
    }

    update() {
        this.updateMap();

        if (!this.gameStarted) return;

        // Safely update player if it exists and is active
        if (this.player && this.player.active) {
            this.player.update();
        }
        
        if (this.spawnEnemyCounter > 0) this.spawnEnemyCounter--;
        else this.addFlyingGroup();
    }

    initVariables() {
        this.score = 0;
        this.level = 1;
        this.enemiesKilled = 0;
        this.centreX = this.scale.width * 0.5;
        this.centreY = this.scale.height * 0.5;

        // Get difficulty from registry (set by Start scene)
        this.difficulty = this.registry.get('difficulty') || 'normal';
        
        // Difficulty settings
        this.difficultySettings = {
            easy: {
                enemyCountMin: 3,
                enemyCountMax: 8,
                spawnDelayMin: 8,
                spawnDelayMax: 15
            },
            normal: {
                enemyCountMin: 5,
                enemyCountMax: 15,
                spawnDelayMin: 5,
                spawnDelayMax: 8
            },
            hard: {
                enemyCountMin: 8,
                enemyCountMax: 20,
                spawnDelayMin: 3,
                spawnDelayMax: 6
            }
        };

        // Day/Night cycle system
        this.isDayTime = true; // Start with day
        this.dayNightThreshold = 2000; // Score interval for day/night switch
        this.lastDayNightSwitch = 0; // Track last switch point
        this.currentTilesetKey = 'tiles'; // Track current tileset
        this.isSimpleNight = false; // Track simple night mode state

        // list of tile ids in tiles.png
        // items nearer to the beginning of the array have a higher chance of being randomly chosen when using weighted()
        this.tiles = [50, 50, 50, 50, 50, 50, 50, 50, 50, 110, 110, 110, 110, 110, 50, 50, 50, 50, 50, 50, 50, 50, 50, 110, 110, 110, 110, 110, 36, 48, 60, 72, 84];
        this.tileSize = 32; // width and height of a tile in pixels

        this.mapOffset = 10; // offset (in tiles) to move the map above the top of the screen
        this.mapTop = -this.mapOffset * this.tileSize; // offset (in pixels) to move the map above the top of the screen
        this.mapHeight = Math.ceil(this.scale.height / this.tileSize) + this.mapOffset + 1; // height of the tile map (in tiles)
        this.mapWidth = Math.ceil(this.scale.width / this.tileSize); // width of the tile map (in tiles)
        this.scrollSpeed = 1; // background scrolling speed (in pixels)
        this.scrollMovement = 0; // current scroll amount
        this.spawnEnemyCounter = 0; // timer before spawning next group of enemies

        this.map; // rference to tile map
        this.groundLayer; // reference to ground layer of tile map
    }

    initSounds() {
        // Initialize sound generator for procedural 8-bit sounds
        this.soundGenerator = new SoundGenerator();
    }

    initGameUi() {
        // Create tutorial text
        this.tutorialText = this.add.text(this.centreX, this.centreY, 'Character auto-fires!\nA/D keys to move left/right\nPress 1,2,3 for fire modes\nDay/Night cycle every 2000 points!', {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center'
        })
            .setOrigin(0.5)
            .setDepth(100);

        // Create score text
        this.scoreText = this.add.text(20, 20, 'Score: 0', {
            fontFamily: 'Arial Black', fontSize: 28, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
        })
            .setDepth(200); // High depth to appear above dark overlay

        // Create level text
        this.levelText = this.add.text(20, 60, 'Level: 1', {
            fontFamily: 'Arial Black', fontSize: 24, color: '#00ff00',
            stroke: '#000000', strokeThickness: 6,
        })
            .setDepth(200);

        // Create enemies killed text
        this.enemiesText = this.add.text(20, 100, 'Enemies: 0', {
            fontFamily: 'Arial Black', fontSize: 20, color: '#ffff00',
            stroke: '#000000', strokeThickness: 4,
        })
            .setDepth(200);

        // Create health display
        this.healthText = this.add.text(this.scale.width - 20, 20, 'Health: ♥♥♥', {
            fontFamily: 'Arial Black', fontSize: 24, color: '#ff0000',
            stroke: '#000000', strokeThickness: 6,
        })
            .setOrigin(1, 0)
            .setDepth(200);

        // Create fire mode display
        this.fireModeText = this.add.text(this.scale.width - 20, 60, 'Mode: Single', {
            fontFamily: 'Arial Black', fontSize: 20, color: '#00ffff',
            stroke: '#000000', strokeThickness: 4,
        })
            .setOrigin(1, 0)
            .setDepth(200);

        // Create day/night indicator (invisible but needed for night mode code)
        this.dayNightText = this.add.text(this.scale.width - 20, 100, 'Day Mode', {
            fontFamily: 'Arial Black', fontSize: 18, color: '#ffff00',
            stroke: '#000000', strokeThickness: 4,
        })
            .setOrigin(1, 0)
            .setDepth(200)
            .setVisible(false); // Hidden but keeps night mode functional

        // Create difficulty display
        this.difficultyText = this.add.text(this.scale.width - 20, 140, `Difficulty: ${this.difficulty.toUpperCase()}`, {
            fontFamily: 'Arial Black', fontSize: 16, color: '#ff8800',
            stroke: '#000000', strokeThickness: 3,
        })
            .setOrigin(1, 0)
            .setDepth(200);

        // Create day/night overlay for BACKGROUND ONLY - very low depth
        this.nightOverlay = this.add.graphics();
        this.nightOverlay.fillStyle(0x000000, 0); // Black with 0 alpha initially
        this.nightOverlay.fillRect(0, 0, this.scale.width, this.scale.height);
        this.nightOverlay.setDepth(1);
        
        // Create additional gradient overlay for more dramatic effect - also low depth
        this.nightGradient = this.add.graphics();
        this.nightGradient.fillStyle(0x001122, 0); // Dark blue-black with 0 alpha initially
        this.nightGradient.fillRect(0, 0, this.scale.width, this.scale.height);
        this.nightGradient.setDepth(2);

        // Create stars for night effect
        this.stars = this.add.group();
        this.createStars();

        // Create game over text
        this.gameOverText = this.add.text(this.scale.width * 0.5, this.scale.height * 0.5, 'Game Over', {
            fontFamily: 'Arial Black', fontSize: 64, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center'
        })
            .setOrigin(0.5)
            .setDepth(300) // Very high depth
            .setVisible(false);
    }

    initAnimations() {
        this.anims.create({
            key: ANIMATION.explosion.key,
            frames: this.anims.generateFrameNumbers(ANIMATION.explosion.texture, ANIMATION.explosion.config),
            frameRate: ANIMATION.explosion.frameRate,
            repeat: ANIMATION.explosion.repeat
        });
    }

    initPhysics() {
        this.enemyGroup = this.add.group();
        this.enemyBulletGroup = this.add.group();
        this.playerBulletGroup = this.add.group();

        this.physics.add.overlap(this.player, this.enemyBulletGroup, this.hitPlayer, null, this);
        this.physics.add.overlap(this.playerBulletGroup, this.enemyGroup, this.hitEnemy, null, this);
        this.physics.add.overlap(this.player, this.enemyGroup, this.hitPlayer, null, this);
    }

    initPlayer() {
        this.player = new Player(this, this.centreX, this.scale.height - 100, 8);
    }

    initInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        
        // Add A/D keys for movement and number keys for fire modes
        this.keys = this.input.keyboard.addKeys('A,D,ONE,TWO,THREE');

        // Start game automatically after a short delay or on any key press
        this.time.delayedCall(1000, () => {
            if (!this.gameStarted) {
                this.startGame();
            }
        });
        
        // Also allow manual start with space for immediate play
        this.cursors.space.once('down', () => {
            if (!this.gameStarted) {
                this.startGame();
            }
        });
        
        // Fire mode switching
        this.keys.ONE.on('down', () => {
            if (this.gameStarted) {
                this.player.fireMode = 'single';
                this.updateFireModeDisplay();
            }
        });
        
        this.keys.TWO.on('down', () => {
            if (this.gameStarted) {
                this.player.fireMode = 'double';
                this.updateFireModeDisplay();
            }
        });
        
        this.keys.THREE.on('down', () => {
            if (this.gameStarted) {
                this.player.fireMode = 'triple';
                this.updateFireModeDisplay();
            }
        });
    }

    // create tile map data
    initMap() {
        const mapData = [];

        for (let y = 0; y < this.mapHeight; y++) {
            const row = [];

            for (let x = 0; x < this.mapWidth; x++) {
                // randomly choose a tile id from this.tiles
                // weightedPick favours items earlier in the array
                const tileIndex = Phaser.Math.RND.weightedPick(this.tiles);

                row.push(tileIndex);
            }

            mapData.push(row);
        }
        this.map = this.make.tilemap({ data: mapData, tileWidth: this.tileSize, tileHeight: this.tileSize });
        
        // Use current tileset (day or night)
        const tileset = this.map.addTilesetImage(this.currentTilesetKey);
        this.groundLayer = this.map.createLayer(0, tileset, 0, this.mapTop);
    }

    // scroll the tile map
    updateMap() {
        this.scrollMovement += this.scrollSpeed;

        if (this.scrollMovement >= this.tileSize) {
            //  Create new row on top
            let tile;
            let prev;

            // loop through map from bottom to top row
            for (let y = this.mapHeight - 2; y > 0; y--) {
                // loop through map from left to right column
                for (let x = 0; x < this.mapWidth; x++) {
                    tile = this.map.getTileAt(x, y - 1);
                    prev = this.map.getTileAt(x, y);

                    prev.index = tile.index;

                    if (y === 1) { // if top row
                        // randomly choose a tile id from this.tiles
                        // weightedPick favours items earlier in the array
                        tile.index = Phaser.Math.RND.weightedPick(this.tiles);
                    }
                }
            }

            this.scrollMovement -= this.tileSize; // reset to 0
        }

        this.groundLayer.y = this.mapTop + this.scrollMovement; // move one tile up
    }

    startGame() {
        this.gameStarted = true;
        this.tutorialText.setVisible(false);
        this.updateHealthDisplay();
        this.updateFireModeDisplay();
        this.addFlyingGroup();
    }

    fireBullet(x, y) {
        const bullet = new PlayerBullet(this, x, y);
        this.playerBulletGroup.add(bullet);
        
        // Apply night dimming if currently in night mode
        if (!this.isDayTime) {
            bullet.setTint(0xdddddd);
        }
        
        // Play laser sound effect
        this.soundGenerator.generateLaserSound();
    }

    removeBullet(bullet) {
        this.playerBulletGroup.remove(bullet, true, true);
    }

    fireEnemyBullet(x, y, power) {
        const bullet = new EnemyBullet(this, x, y, power);
        this.enemyBulletGroup.add(bullet);
        
        // Apply night dimming if currently in night mode
        if (!this.isDayTime) {
            bullet.setTint(0xdddddd);
        }
    }

    removeEnemyBullet(bullet) {
        if (bullet && bullet.active) {
            // Stop any movement before removing
            if (bullet.body) {
                bullet.body.setVelocity(0, 0);
                bullet.body.enable = false;
            }
            // Remove from group and destroy
            this.enemyBulletGroup.remove(bullet, true, true);
        }
    }

    // add a group of flying enemies based on difficulty
    addFlyingGroup() {
        const settings = this.difficultySettings[this.difficulty];
        
        this.spawnEnemyCounter = Phaser.Math.RND.between(settings.spawnDelayMin, settings.spawnDelayMax) * 60; // spawn next group after x seconds
        const randomId = Phaser.Math.RND.between(0, 11); // id to choose image in tiles.png
        const randomCount = Phaser.Math.RND.between(settings.enemyCountMin, settings.enemyCountMax); // number of enemies to spawn
        const randomInterval = Phaser.Math.RND.between(8, 12) * 100; // delay between spawning of each enemy
        const randomPath = Phaser.Math.RND.between(0, 3); // choose a path, a group follows the same path
        const randomPower = Phaser.Math.RND.between(1, 4); // strength of the enemy to determine damage to inflict and selecting bullet image
        const randomSpeed = Phaser.Math.RND.realInRange(0.0001, 0.001); // increment of pathSpeed in enemy

        this.timedEvent = this.time.addEvent(
            {
                delay: randomInterval,
                callback: this.addEnemy,
                args: [randomId, randomPath, randomSpeed, randomPower], // parameters passed to addEnemy()
                callbackScope: this,
                repeat: randomCount
            }
        );
    }

    addEnemy(shipId, pathId, speed, power) {
        const enemy = new EnemyFlying(this, shipId, pathId, speed, power);
        this.enemyGroup.add(enemy);
        
        // Apply night dimming if currently in night mode
        if (!this.isDayTime) {
            enemy.setTint(0xcccccc);
        }
    }

    removeEnemy(enemy) {
        this.enemyGroup.remove(enemy, true, true);
    }

    addExplosion(x, y) {
        new Explosion(this, x, y);
        
        // Play explosion sound effect
        this.soundGenerator.generateExplosionSound();
    }

    hitPlayer(player, obstacle) {
        // Check if player still exists and is not invulnerable
        if (!player || !player.active || player.invulnerable) {
            if (obstacle && obstacle.active) {
                obstacle.die();
            }
            return;
        }
        
        this.addExplosion(player.x, player.y);
        player.hit(obstacle.getPower());
        
        // Clean up the obstacle
        if (obstacle && obstacle.active) {
            obstacle.die();
        }
        
        // The player.hit() method will handle calling die() and GameOver if needed
        // No need to check health here as the Player class manages its own death
    }

    hitEnemy(bullet, enemy) {
        this.updateScore(10);
        this.enemiesKilled++;
        this.enemiesText.setText(`Enemies: ${this.enemiesKilled}`);
        
        // Level up every 20 enemies
        if (this.enemiesKilled % 20 === 0) {
            this.level++;
            this.levelText.setText(`Level: ${this.level}`);
            this.scrollSpeed = Math.min(this.scrollSpeed + 0.5, 5); // Increase scroll speed
        }
        
        bullet.remove();
        
        // Check if enemy will die from this hit
        const willDie = enemy.health <= bullet.getPower();
        
        if (!willDie) {
            // Play hit sound if enemy survives
            this.soundGenerator.generateEnemyHitSound();
        }
        
        enemy.hit(bullet.getPower());
    }

    updateScore(points) {
        this.score += points;
        this.scoreText.setText(`Score: ${this.score}`);
        
        // Check for day/night cycle transition
        this.checkDayNightCycle();
    }

    checkDayNightCycle() {
        const currentThreshold = Math.floor(this.score / this.dayNightThreshold);
        const lastThreshold = Math.floor(this.lastDayNightSwitch / this.dayNightThreshold);
        
        if (currentThreshold > lastThreshold) {
            try {
                // Switch day/night mode
                this.isDayTime = !this.isDayTime;
                this.lastDayNightSwitch = this.score;
                
                if (this.isDayTime) {
                    // Switch to day mode
                    this.dayNightText.setText('Day Mode');
                    this.dayNightText.setColor('#ffff00');
                    
                    // Clear night overlays
                    if (this.nightOverlay) {
                        this.nightOverlay.clear();
                    }
                    
                    if (this.nightGradient) {
                        this.nightGradient.clear();
                    }
                    
                    // Hide stars
                    this.updateStarsVisibility(false);
                    
                    // Reset UI colors to original
                    this.scoreText.setColor('#ffffff');
                    this.levelText.setColor('#00ff00');
                    this.enemiesText.setColor('#ffff00');
                    
                    // Remove night dimming from planes and bullets
                    this.removeDayDimming();
                } else {
                    // Switch to night mode with EXTREMELY DRAMATIC darkening
                    this.dayNightText.setText('Night Mode');
                    this.dayNightText.setColor('#ffffff'); // White text for better visibility
                    
                    // Use graphics to create a definite dark overlay
                    if (this.nightOverlay) {
                        this.nightOverlay.clear();
                        this.nightOverlay.fillStyle(0x000000, 0.9); // Very dark overlay
                        this.nightOverlay.fillRect(0, 0, this.scale.width, this.scale.height);
                    }
                    
                    if (this.nightGradient) {
                        this.nightGradient.clear();
                        this.nightGradient.fillStyle(0x001122, 0.5); // Additional blue tint
                        this.nightGradient.fillRect(0, 0, this.scale.width, this.scale.height);
                    }
                    
                    // Show stars ABOVE the overlay
                    this.updateStarsVisibility(true);
                    
                    // Change UI colors for night visibility
                    this.scoreText.setColor('#ffffff');
                    this.levelText.setColor('#88ff88');
                    this.enemiesText.setColor('#ffff88');
                    
                    // Dim planes and bullets slightly during night
                    this.applyNightDimming();
                }
                
                // Show transition notification
                const modeText = this.isDayTime ? 'DAY TIME!' : 'NIGHT TIME!';
                const notification = this.add.text(this.centreX, this.centreY - 50, modeText, {
                    fontFamily: 'Arial Black', 
                    fontSize: 48, 
                    color: this.isDayTime ? '#ffff00' : '#ffffff',
                    stroke: '#000000', 
                    strokeThickness: 8,
                    align: 'center'
                })
                    .setOrigin(0.5)
                    .setDepth(2000);
                
                // Animate notification
                this.tweens.add({
                    targets: notification,
                    scaleX: 1.2,
                    scaleY: 1.2,
                    alpha: 0,
                    duration: 2000,
                    ease: 'Power2',
                    onComplete: () => {
                        notification.destroy();
                    }
                });
                
            } catch (error) {
                // Ensure game continues even if transition fails
                this.lastDayNightSwitch = this.score;
            }
        }
    }
    
    // Apply slight dimming to planes and bullets during night mode
    applyNightDimming() {
        // Dim player slightly
        if (this.player && this.player.active) {
            this.player.setTint(0xcccccc); // Light gray tint (80% brightness)
        }
        
        // Dim all enemies
        this.enemyGroup.children.entries.forEach(enemy => {
            if (enemy && enemy.active) {
                enemy.setTint(0xcccccc); // Light gray tint
            }
        });
        
        // Dim all player bullets
        this.playerBulletGroup.children.entries.forEach(bullet => {
            if (bullet && bullet.active) {
                bullet.setTint(0xdddddd); // Slightly dimmed
            }
        });
        
        // Dim all enemy bullets
        this.enemyBulletGroup.children.entries.forEach(bullet => {
            if (bullet && bullet.active) {
                bullet.setTint(0xdddddd); // Slightly dimmed
            }
        });
    }
    
    // Remove dimming effects during day mode
    removeDayDimming() {
        // Restore player brightness
        if (this.player && this.player.active) {
            this.player.clearTint();
        }
        
        // Restore all enemies brightness
        this.enemyGroup.children.entries.forEach(enemy => {
            if (enemy && enemy.active) {
                enemy.clearTint();
            }
        });
        
        // Restore all player bullets brightness
        this.playerBulletGroup.children.entries.forEach(bullet => {
            if (bullet && bullet.active) {
                bullet.clearTint();
            }
        });
        
        // Restore all enemy bullets brightness
        this.enemyBulletGroup.children.entries.forEach(bullet => {
            if (bullet && bullet.active) {
                bullet.clearTint();
            }
        });
    }

    updateHealthDisplay() {
        const hearts = '♥'.repeat(this.player.health);
        const emptyHearts = '♡'.repeat(this.player.maxHealth - this.player.health);
        this.healthText.setText(`Health: ${hearts}${emptyHearts}`);
    }

    updateFireModeDisplay() {
        const mode = this.player.fireMode.charAt(0).toUpperCase() + this.player.fireMode.slice(1);
        this.fireModeText.setText(`Mode: ${mode}`);
    }

    createStars() {
        try {
            // Create many more twinkling stars for dramatic night mode
            for (let i = 0; i < 100; i++) {
                const star = this.add.circle(
                    Phaser.Math.Between(0, this.scale.width),
                    Phaser.Math.Between(0, this.scale.height * 0.8), // Cover more of the screen
                    Phaser.Math.Between(1, 4), // Bigger stars
                    0xffffff,
                    0 // Start invisible
                ).setDepth(70) // High depth - above overlays and game objects
                 .setVisible(false); // Start hidden
                
                this.stars.add(star);
            }
            
            // Add a few larger, brighter stars
            for (let i = 0; i < 10; i++) {
                const brightStar = this.add.circle(
                    Phaser.Math.Between(0, this.scale.width),
                    Phaser.Math.Between(0, this.scale.height * 0.6),
                    Phaser.Math.Between(2, 5),
                    0xffffaa, // Slightly yellow tint
                    0 // Start invisible
                ).setDepth(70)
                 .setVisible(false); // Start hidden
                
                this.stars.add(brightStar);
            }
        } catch (error) {
            console.error('Error creating stars:', error);
        }
    }

    updateStarsVisibility(visible) {
        try {
            if (this.stars && this.stars.children && this.stars.children.entries) {
                this.stars.children.entries.forEach(star => {
                    if (star && star.active) {
                        if (visible) {
                            // Show and restart twinkling animation
                            star.setVisible(true);
                            star.setAlpha(0);
                            
                            // Remove any existing tweens to prevent conflicts
                            this.tweens.killTweensOf(star);
                            
                            // Start fresh twinkling animation
                            this.tweens.add({
                                targets: star,
                                alpha: { from: 0, to: Phaser.Math.RND.realInRange(0.5, 1) },
                                duration: Phaser.Math.Between(1000, 2500),
                                yoyo: true,
                                repeat: -1,
                                delay: Phaser.Math.Between(0, 1000),
                                ease: 'Sine.easeInOut'
                            });
                        } else {
                            // Hide stars and stop animations
                            this.tweens.killTweensOf(star);
                            star.setVisible(false);
                            star.setAlpha(0);
                        }
                    }
                });
            }
        } catch (error) {
            console.error('Error updating stars visibility:', error);
        }
    }

    switchTileset(tilesetKey) {
        try {
            console.log('Attempting to switch tileset to:', tilesetKey);
            
            // Check if the tileset exists
            if (!this.textures.exists(tilesetKey)) {
                console.warn(`Tileset '${tilesetKey}' not found, using default 'tiles'`);
                tilesetKey = 'tiles';
            }
            
            // Update current tileset key
            this.currentTilesetKey = tilesetKey;
            
            // Simple approach: Don't destroy/recreate layers, just update the tileset image
            // This is much safer and less likely to cause crashes
            if (this.map && this.groundLayer) {
                console.log('Updating tileset image...');
                
                // Try to update the tileset image directly
                const tileset = this.map.tilesets[0];
                if (tileset) {
                    tileset.image = this.textures.get(tilesetKey).getSourceImage();
                    this.groundLayer.dirty = true;
                    this.groundLayer.tilesDrawn = 0;
                }
                
                console.log('Tileset updated successfully');
            }
            
        } catch (error) {
            console.error('Error in switchTileset:', error);
            // Don't let tileset switching crash the game
            // Just continue with whatever tileset we have
        }
    }

    GameOver() {
        this.gameStarted = false;
        this.gameOverText.setVisible(true);
        
        // Disable physics and collision detection to prevent further issues
        if (this.player && this.player.active) {
            this.player.body.enable = false;
        }
        
        // Disable all enemy collision
        this.enemyGroup.children.entries.forEach(enemy => {
            if (enemy.body) {
                enemy.body.enable = false;
            }
        });
        
        // Disable all bullet collision
        this.enemyBulletGroup.children.entries.forEach(bullet => {
            if (bullet.body) {
                bullet.body.enable = false;
            }
        });
        
        // Transition to GameOver scene after 2 seconds
        this.time.delayedCall(2000, () => {
            this.scene.start('GameOver');
        });
    }
}
