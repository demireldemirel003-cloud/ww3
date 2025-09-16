export class Start extends Phaser.Scene {

    constructor() {
        super('Start');
    }

    create() {
        // Create background
        this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0x001122);
        
        // Game title
        this.add.text(this.scale.width / 2, 150, 'SHOOT EM UP', {
            fontFamily: 'Arial Black', 
            fontSize: 64, 
            color: '#ffffff',
            stroke: '#000000', 
            strokeThickness: 8
        }).setOrigin(0.5);
        
        // Subtitle
        this.add.text(this.scale.width / 2, 220, 'Select Difficulty', {
            fontFamily: 'Arial Black', 
            fontSize: 32, 
            color: '#ffff00',
            stroke: '#000000', 
            strokeThickness: 6
        }).setOrigin(0.5);
        
        // Easy button
        const easyButton = this.add.text(this.scale.width / 2, 320, 'EASY', {
            fontFamily: 'Arial Black', 
            fontSize: 48, 
            color: '#00ff00',
            stroke: '#000000', 
            strokeThickness: 6
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.startGame('easy'))
        .on('pointerover', () => easyButton.setColor('#88ff88'))
        .on('pointerout', () => easyButton.setColor('#00ff00'));
        
        // Normal button
        const normalButton = this.add.text(this.scale.width / 2, 400, 'NORMAL', {
            fontFamily: 'Arial Black', 
            fontSize: 48, 
            color: '#ffff00',
            stroke: '#000000', 
            strokeThickness: 6
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.startGame('normal'))
        .on('pointerover', () => normalButton.setColor('#ffff88'))
        .on('pointerout', () => normalButton.setColor('#ffff00'));
        
        // Hard button
        const hardButton = this.add.text(this.scale.width / 2, 480, 'HARD', {
            fontFamily: 'Arial Black', 
            fontSize: 48, 
            color: '#ff0000',
            stroke: '#000000', 
            strokeThickness: 6
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.startGame('hard'))
        .on('pointerover', () => hardButton.setColor('#ff8888'))
        .on('pointerout', () => hardButton.setColor('#ff0000'));
        
        // Difficulty descriptions
        this.add.text(this.scale.width / 2, 580, 'Easy: Fewer enemies, slower spawn\nNormal: Balanced gameplay\nHard: More enemies, faster spawn', {
            fontFamily: 'Arial', 
            fontSize: 18, 
            color: '#cccccc',
            align: 'center'
        }).setOrigin(0.5);
    }
    
    startGame(difficulty) {
        // Store difficulty in registry
        this.registry.set('difficulty', difficulty);
        
        // Start the game
        this.scene.start('Game');
    }

    update() {
        
    }
    
}
