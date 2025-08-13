import Phaser from 'phaser'

type BattleData = { returnTo?: string }

export default class Battle extends Phaser.Scene {
  private fromScene = 'Overworld'
  private canExit = false
  private isExiting = false
  
  // Battle stats
  private playerHP = 100
  private enemyHP = 100
  private playerHPBar!: Phaser.GameObjects.Graphics
  private enemyHPBar!: Phaser.GameObjects.Graphics
  private playerHPText!: Phaser.GameObjects.Text
  private enemyHPText!: Phaser.GameObjects.Text
  private attackButton!: Phaser.GameObjects.Container
  
  // Sprite support
  private playerSprite!: Phaser.GameObjects.Sprite
  private enemySprite!: Phaser.GameObjects.Sprite
  private useCustomSprites = false
  private customSprites = {
    player: 'hero', // Default to hero sprite from overworld
    enemy: 'enemy'  // You can add your own enemy sprite
  }

  constructor() { super('Battle') }

  preload() {
    // Load default sprites if they exist
    try {
      this.load.spritesheet('hero', '/assets/hero.png', { frameWidth: 32, frameHeight: 32 })
      this.load.image('enemy', '/assets/enemy.png')
    } catch (error) {
      console.log('Some default sprites not found, will use fallback circles')
    }
  }

  init(data: BattleData) {
    if (data?.returnTo) this.fromScene = data.returnTo
  }

  create() {
    const { width: w, height: h } = this.scale

    // Reset exit state for new battle
    this.isExiting = false
    this.canExit = false
    
    // Reset HP for new battle
    this.playerHP = 100
    this.enemyHP = 100

    // Make sure this scene is on top and visible
    this.scene.bringToTop()

    // Background
    this.cameras.main.setBackgroundColor('#0b0b0c')
    this.add.rectangle(0, 0, w * 3, h * 3, 0x000000, 0.9).setOrigin(0)

    // Title
    const battleTitle = this.add.text(w / 2, 24, '⚡ Battle!', { fontSize: '18px', color: '#ffffff' }).setOrigin(0.5, 0)
    
    // Fade out the title after 2 seconds
    this.tweens.add({
      targets: battleTitle,
      alpha: 0,
      duration: 1000,
      delay: 2000,
      ease: 'Power2'
    })

    // Create characters (sprites or fallback circles)
    this.createCharacters()

    // Create hero animations
    this.createHeroAnimations()

    // HP Bars
    this.createHPBars()
    
    // Attack Button
    this.createAttackButton()

    // Return button (container with hit area)
    const btnW = 160, btnH = 34
    const btnRect = this.add.rectangle(0, 0, btnW, btnH, 0xffffff, 0.15).setStrokeStyle(2, 0xffffff)
    const btnText = this.add.text(0, 0, 'Return to Overworld', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5)
    const btn = this.add.container(w / 2 + btnW/2 + 20, h - 20, [btnRect, btnText])
    
    // Set the interactive area to match the button size exactly
    btn.setSize(btnW, btnH)
    btn.setInteractive()

    btn.on('pointerover', () => btnRect.setFillStyle(0xffffff, 0.22))
    btn.on('pointerout',  () => btnRect.setFillStyle(0xffffff, 0.15))
    btn.on('pointerdown', () => this.exitBattle())

    // Also allow SPACE or ESC to exit
    this.input.keyboard?.on('keydown-SPACE', () => this.exitBattle())
    this.input.keyboard?.on('keydown-ESC',   () => this.exitBattle())

    // Small delay before allowing exit (feels like an intro)
    this.time.delayedCall(300, () => { 
      this.canExit = true 
    })
  }

  private createHPBars() {
    const w = this.scale.width
    const h = this.scale.height

    // Player Label and HP Bar (over player's head)
    this.add.text(w * 0.25, h * 0.45, 'Player', { fontSize: '12px', color: '#55ccff' }).setOrigin(0.5)
    
    // Player HP Bar
    this.playerHPBar = this.add.graphics()
    this.playerHPBar.fillStyle(0x00ff00, 0.8)
    this.playerHPBar.fillRect(w * 0.25 - 40, h * 0.5, 80, 8)
    this.playerHPText = this.add.text(w * 0.25, h * 0.5 + 4, `${this.playerHP}/100`, { fontSize: '10px', color: '#ffffff' }).setOrigin(0.5)

    // Enemy Label and HP Bar (over enemy's head)
    this.add.text(w * 0.75, h * 0.15, 'Enemy', { fontSize: '12px', color: '#ff8866' }).setOrigin(0.5)
    
    // Enemy HP Bar
    this.enemyHPBar = this.add.graphics()
    this.enemyHPBar.fillStyle(0xff0000, 0.8)
    this.enemyHPBar.fillRect(w * 0.75 - 40, h * 0.2, 80, 8)
    this.enemyHPText = this.add.text(w * 0.75, h * 0.2 + 4, `${this.enemyHP}/100`, { fontSize: '10px', color: '#ffffff' }).setOrigin(0.5)
  }

  private createAttackButton() {
    const w = this.scale.width
    const h = this.scale.height

    // Attack Button
    const btnW = 160, btnH = 34
    const btnRect = this.add.rectangle(0, 0, btnW, btnH, 0xffffff, 0.15).setStrokeStyle(2, 0xffffff)
    const btnText = this.add.text(0, 0, 'Attack', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5)
    this.attackButton = this.add.container(w / 2 - btnW/2 - 20, h - 20, [btnRect, btnText])
    
    // Set the interactive area to match the button size exactly
    this.attackButton.setSize(btnW, btnH)
    this.attackButton.setInteractive()

    this.attackButton.on('pointerover', () => btnRect.setFillStyle(0xffffff, 0.22))
    this.attackButton.on('pointerout',  () => btnRect.setFillStyle(0xffffff, 0.15))
    this.attackButton.on('pointerdown', () => this.handleAttack())
  }

  private handleAttack() {
    if (this.enemyHP <= 0) return // Don't attack if enemy is defeated
    
    // Change hero animation to attack pose
    if (this.playerSprite) {
      this.playerSprite.play('hero_right') // Use right-facing attack animation
    }
    
    // Random damage between 15-25
    const damage = Math.floor(Math.random() * 11) + 15
    this.enemyHP = Math.max(0, this.enemyHP - damage)
    
    // Visual feedback - flash the enemy
    const enemy = this.children.getByName('enemy') || this.add.circle(this.scale.width * 0.75, this.scale.height * 0.35, 18, 0xff8866)
    enemy.setName('enemy')
    
    // Flash effect
    this.tweens.add({
      targets: enemy,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 1
    })
    
    // Update HP bars
    this.updateHPBars()
    
    // Check if enemy is defeated
    if (this.enemyHP <= 0) {
      this.add.text(this.scale.width / 2, this.scale.height * 0.45, 'Enemy Defeated!', { 
        fontSize: '16px', 
        color: '#ffff00' 
      }).setOrigin(0.5)
      
      // Disable attack button
      this.attackButton.setInteractive(false)
      this.attackButton.setAlpha(0.5)
      
      // Change hero animation to victory pose
      if (this.playerSprite) {
        this.playerSprite.play('hero_up') // Use up-facing victory animation
      }
      
      // Auto-return to overworld after 1.5 seconds
      this.time.delayedCall(1500, () => {
        this.exitBattle()
      })
    } else {
      // Enemy counter-attack after a short delay
      this.time.delayedCall(800, () => {
        this.enemyAttack()
      })
    }
    
    console.log(`Dealt ${damage} damage! Enemy HP: ${this.enemyHP}`)
  }

  private enemyAttack() {
    if (this.playerHP <= 0) return // Don't attack if player is defeated
    
    // Change hero animation to hurt pose
    if (this.playerSprite) {
      this.playerSprite.play('hero_left') // Use left-facing hurt animation
    }
    
    // Random damage between 10-20
    const damage = Math.floor(Math.random() * 11) + 10
    this.playerHP = Math.max(0, this.playerHP - damage)
    
    // Visual feedback - flash the player
    const player = this.children.getByName('player') || this.add.circle(this.scale.width * 0.25, this.scale.height * 0.65, 18, 0x55ccff)
    player.setName('player')
    
    // Flash effect
    this.tweens.add({
      targets: player,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 1
    })
    
    // Update HP bars
    this.updateHPBars()
    
    // Check if player is defeated
    if (this.playerHP <= 0) {
      this.add.text(this.scale.width / 2, this.scale.height * 0.45, 'You Were Defeated!', { 
        fontSize: '16px', 
        color: '#ff0000' 
      }).setOrigin(0.5)
      
      // Disable attack button
      this.attackButton.setInteractive(false)
      this.attackButton.setAlpha(0.5)
      
      // Change hero animation to defeat pose
      if (this.playerSprite) {
        this.playerSprite.play('hero_down') // Use down-facing defeat animation
      }
      
      // Auto-return to overworld after 1.5 seconds
      this.time.delayedCall(1500, () => {
        this.exitBattle()
      })
    } else {
      // Return to idle animation after taking damage
      this.time.delayedCall(500, () => {
        if (this.playerSprite) {
          this.playerSprite.play('hero_idle')
        }
      })
    }
    
    console.log(`Enemy dealt ${damage} damage! Player HP: ${this.playerHP}`)
  }

  private updateHPBars() {
    const w = this.scale.width
    const h = this.scale.height

    // Update Player HP Bar
    this.playerHPBar.clear()
    this.playerHPBar.fillStyle(0x00ff00, 0.8)
    const playerHPWidth = 80 * (this.playerHP / 100)
    this.playerHPBar.fillRect(w * 0.25 - 40, h * 0.5, playerHPWidth, 8)
    this.playerHPText.setText(`${this.playerHP}/100`)

    // Update Enemy HP Bar
    this.enemyHPBar.clear()
    this.enemyHPBar.fillStyle(0xff0000, 0.8)
    const enemyHPWidth = 80 * (this.enemyHP / 100)
    this.enemyHPBar.fillRect(w * 0.75 - 40, h * 0.2, enemyHPWidth, 8)
    this.enemyHPText.setText(`${this.enemyHP}/100`)
  }

  private exitBattle() {
    if (!this.canExit || this.isExiting) return
    
    this.isExiting = true
    
    // Visual feedback - fade out the scene
    this.cameras.main.fadeOut(200)
    
    // Small delay to prevent rapid transitions and allow fade to complete
    this.time.delayedCall(200, () => {
      // Start the overworld scene fresh and stop this battle scene
      this.scene.start(this.fromScene)
      this.scene.stop()
    })
  }

  private createCharacters() {
    const w = this.scale.width
    const h = this.scale.height

    // Clear any existing characters first
    const existingPlayer = this.children.getByName('player')
    const existingEnemy = this.children.getByName('enemy')
    if (existingPlayer) existingPlayer.destroy()
    if (existingEnemy) existingEnemy.destroy()

    // Try to create player sprite, fallback to circle if sprite not found
    try {
      this.playerSprite = this.add.sprite(w * 0.25, h * 0.65, 'hero')
      this.playerSprite.setName('player')
      this.playerSprite.setScale(1.5) // Scale up the sprite
      
      // Start the idle animation
      this.playerSprite.play('hero_idle')
    } catch (error) {
      // Fallback to circle if sprite not found
      const player = this.add.circle(w * 0.25, h * 0.65, 18, 0x55ccff)
      player.setName('player')
    }

    // Try to create enemy sprite, fallback to circle if sprite not found
    try {
      this.enemySprite = this.add.sprite(w * 0.75, h * 0.35, this.customSprites.enemy)
      this.enemySprite.setName('enemy')
      this.enemySprite.setScale(1.5) // Scale up the sprite
    } catch (error) {
      // Fallback to circle if sprite not found
      const enemy = this.add.circle(w * 0.75, h * 0.35, 18, 0xff8866)
      enemy.setName('enemy')
    }
  }

  private createHeroAnimations() {
    // Create hero animations from the spritesheet
    // Assuming the spritesheet has 4 rows (down, left, right, up) with 4 frames each
    
    // Idle animation (down direction, frames 0-3)
    this.anims.create({
      key: 'hero_idle',
      frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1
    })
    
    // Down animation (frames 0-3)
    this.anims.create({
      key: 'hero_down',
      frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1
    })
    
    // Left animation (frames 4-7)
    this.anims.create({
      key: 'hero_left',
      frames: this.anims.generateFrameNumbers('hero', { start: 4, end: 7 }),
      frameRate: 8,
      repeat: -1
    })
    
    // Right animation (frames 8-11)
    this.anims.create({
      key: 'hero_right',
      frames: this.anims.generateFrameNumbers('hero', { start: 8, end: 11 }),
      frameRate: 8,
      repeat: -1
    })
    
    // Up animation (frames 12-15)
    this.anims.create({
      key: 'hero_up',
      frames: this.anims.generateFrameNumbers('hero', { start: 12, end: 15 }),
      frameRate: 8,
      repeat: -1
    })
  }

  // Public method to set custom sprites
  public setCustomSprites(playerSpriteKey: string, enemySpriteKey: string) {
    this.customSprites.player = playerSpriteKey
    this.customSprites.enemy = enemySpriteKey
    this.useCustomSprites = true
    console.log(`Custom sprites set: Player=${playerSpriteKey}, Enemy=${enemySpriteKey}`)
  }

  // Public method to enable/disable custom sprites
  public setUseCustomSprites(use: boolean) {
    this.useCustomSprites = use
    console.log(`Custom sprites ${use ? 'enabled' : 'disabled'}`)
  }

  // Public method to add a new sprite to the game
  public addSprite(key: string, imagePath: string) {
    try {
      this.load.image(key, imagePath)
      this.load.once('complete', () => {
        console.log(`Sprite ${key} loaded successfully from ${imagePath}`)
      })
      this.load.start()
    } catch (error) {
      console.error(`Failed to load sprite ${key} from ${imagePath}:`, error)
    }
  }

  // Public method to refresh characters (useful after changing sprites)
  public refreshCharacters() {
    // Remove old characters
    const oldPlayer = this.children.getByName('player')
    const oldEnemy = this.children.getByName('enemy')
    if (oldPlayer) oldPlayer.destroy()
    if (oldEnemy) oldEnemy.destroy()
    
    // Create new characters with current sprite settings
    this.createCharacters()
  }

  // Public method to set sprites from external data
  public setSpritesFromData(data: { player?: string, enemy?: string }) {
    if (data.player) {
      this.customSprites.player = data.player
    }
    if (data.enemy) {
      this.customSprites.enemy = data.enemy
    }
    this.useCustomSprites = true
    console.log(`Sprites updated from data:`, this.customSprites)
  }

  // Example sprite configurations
  public setPokemonSprites() {
    this.setCustomSprites('pokemon_trainer', 'pokemon_wild')
    console.log('Pokemon-style sprites set!')
  }

  public setFantasySprites() {
    this.setCustomSprites('knight', 'dragon')
    console.log('Fantasy-style sprites set!')
  }

  public setSciFiSprites() {
    this.setCustomSprites('space_marine', 'alien')
    console.log('Sci-Fi style sprites set!')
  }
}
