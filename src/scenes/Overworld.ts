import Phaser from 'phaser'

export default class Overworld extends Phaser.Scene {
  private tiles: Phaser.GameObjects.Rectangle[][] = []
  private tileSize = 34 // Updated to match tileset tile size
  private gridWidth = 20
  private gridHeight = 12
  private battleTile = { x: 5, y: 5 }
  private selectedTile: { x: number, y: number } | null = null

  constructor() {
    super('Overworld')
  }

  preload() {
    this.load.image('tiles', '/assets/tiles.png')
    this.load.image('tilemap', '/assets/tilemap.png')
  }

  create() {
    const { width: w, height: h } = this.scale

    // Background
    this.cameras.main.setBackgroundColor('#2c5530')

    // Create clickable tile grid
    this.createTileGrid()

    // Set initial selection
    this.selectTile(0, 0)
  }

  private createTileGrid() {
    const TILE = 34 // Tile size from tileset
    const COLS = 6  // Number of columns in tileset
    
    // Calculate grid positioning to ensure full tiles are visible
    const gridWidth = this.gridWidth * TILE
    const gridHeight = this.gridHeight * TILE
    const startX = (this.scale.width - gridWidth) / 2
    const startY = (this.scale.height - gridHeight) / 2

    // Create a proper tilemap using the tileset
    const map = this.make.tilemap({ 
      tileWidth: TILE, 
      tileHeight: TILE, 
      width: this.gridWidth, 
      height: this.gridHeight 
    })
    
    // Add the tileset image
    const tileset = map.addTilesetImage('tilemap', 'tilemap', TILE, TILE, 0, 0)
    
    if (!tileset) {
      console.error('Failed to load tileset')
      return
    }
    
    // Create layers
    const ground = map.createBlankLayer('Ground', tileset)
    const walls = map.createBlankLayer('Walls', tileset)
    
    if (!ground || !walls) {
      console.error('Failed to create layers')
      return
    }
    
    // Helper function to get tile index
    const t = (c: number, r: number) => r * COLS + c
    
    // Define tile types - let's try different indices for better tiles
    const FLOOR = t(0, 0)   // First row, first column (floor tile)
    const WALL = t(2, 1)    // Row 1, third column (different wall tile)
    const GRASS = t(2, 0)   // Row 0, third column (grass tile)
    const WATER = t(3, 0)   // Row 0, fourth column (water tile)

    // Fill the ground layer with floor tiles
    ground.fill(FLOOR, 0, 0, this.gridWidth, this.gridHeight)
    
    // Add some grass tiles for variety (but not in border areas)
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if ((x + y) % 3 === 0 && x !== 0 && x !== this.gridWidth - 1 && 
            y !== 0 && y !== this.gridHeight - 1 && 
            (x !== this.battleTile.x || y !== this.battleTile.y)) {
          ground.putTileAt(GRASS, x, y)
        }
      }
    }
    
    // Add border walls - make them 1 tile wide
    for (let x = 0; x < this.gridWidth; x++) {
      // Top border - 1 tile wide
      walls.putTileAt(WALL, x, 0)
      // Bottom border - 1 tile wide
      walls.putTileAt(WALL, x, this.gridHeight - 1)
    }
    for (let y = 0; y < this.gridHeight; y++) {
      // Left border - 1 tile wide
      walls.putTileAt(WALL, 0, y)
      // Right border - 1 tile wide
      walls.putTileAt(WALL, this.gridWidth - 1, y)
    }

    // Create clickable overlays for interaction - positioned exactly where tiles are
    for (let y = 0; y < this.gridHeight; y++) {
      this.tiles[y] = []
      for (let x = 0; x < this.gridWidth; x++) {
        // Position clickable areas exactly where the tileset tiles are
        // Use the same positioning as the tilemap system
        const tileX = startX + x * TILE
        const tileY = startY + y * TILE
        
        // Determine tile color based on position
        let tileColor = 0x4a7c59
        
        // Border walls (1 tile wide)
        if (x === 0 || x === this.gridWidth - 1 || y === 0 || y === this.gridHeight - 1) {
          tileColor = 0x8b4513 // Brown for walls
        }
        // Battle tile (special)
        else if (x === this.battleTile.x && y === this.battleTile.y) {
          tileColor = 0xff4444 // Red for battle
        }
        // Some grass tiles for variety
        else if ((x + y) % 3 === 0) {
          tileColor = 0x228b22 // Green for grass
        }
        
        // Create a clickable rectangle overlay positioned exactly over the tile
        // Use the same origin (0,0) as the tilemap tiles
        const clickArea = this.add.rectangle(
          tileX, tileY,
          TILE, TILE,
          0x000000, 0 // Invisible overlay
        ).setOrigin(0, 0).setStrokeStyle(1, tileColor, 0.3)
        
        // Make the click area interactive
        clickArea.setInteractive()
        
        // Store tile reference (store the click area for interaction)
        this.tiles[y][x] = clickArea
        
        // Add click event
        clickArea.on('pointerdown', () => {
          this.selectTile(x, y)
          
          // If clicking on battle tile, start battle immediately
          if (x === this.battleTile.x && y === this.battleTile.y) {
            this.startBattle()
          }
        })
        
        // Add hover effects
        clickArea.on('pointerover', () => {
          clickArea.setStrokeStyle(2, 0xffff00, 0.8)
        })
        
        clickArea.on('pointerout', () => {
          if (!this.selectedTile || this.selectedTile.x !== x || this.selectedTile.y !== y) {
            clickArea.setStrokeStyle(1, tileColor, 0.3)
          }
        })
        
        // Special battle tile styling
        if (x === this.battleTile.x && y === this.battleTile.y) {
          clickArea.setStrokeStyle(3, 0xff0000, 0.8)
        }
      }
    }
  }

  private selectTile(x: number, y: number) {
    // Clear previous selection
    if (this.selectedTile) {
      const prevTile = this.tiles[this.selectedTile.y][this.selectedTile.x]
      if (this.selectedTile.x === this.battleTile.x && this.selectedTile.y === this.battleTile.y) {
        prevTile.setStrokeStyle(3, 0xff0000, 0.8) // Red for battle tile
      } else {
        // Determine tile color based on position
        let tileColor = 0x4a7c59
        if (this.selectedTile.x === 0 || this.selectedTile.x === this.gridWidth - 1 || 
            this.selectedTile.y === 0 || this.selectedTile.y === this.gridHeight - 1) {
          tileColor = 0x8b4513 // Brown for walls
        } else if ((this.selectedTile.x + this.selectedTile.y) % 3 === 0) {
          tileColor = 0x228b22 // Green for grass
        }
        prevTile.setStrokeStyle(1, tileColor, 0.3)
      }
    }
    
    // Set new selection
    this.selectedTile = { x, y }
    const selectedTile = this.tiles[y][x]
    selectedTile.setStrokeStyle(3, 0xffff00, 0.9) // Yellow highlight for selection
  }

  update() {
    // Handle keyboard input for tile selection
    const cursors = this.input.keyboard.createCursorKeys()
    
    if (this.selectedTile && cursors) {
      if (Phaser.Input.Keyboard.JustDown(cursors.left) && this.selectedTile.x > 0) {
        this.selectTile(this.selectedTile.x - 1, this.selectedTile.y)
      }
      if (Phaser.Input.Keyboard.JustDown(cursors.right) && this.selectedTile.x < this.gridWidth - 1) {
        this.selectTile(this.selectedTile.x + 1, this.selectedTile.y)
      }
      if (Phaser.Input.Keyboard.JustDown(cursors.up) && this.selectedTile.y > 0) {
        this.selectTile(this.selectedTile.x, this.selectedTile.y - 1)
      }
      if (Phaser.Input.Keyboard.JustDown(cursors.down) && this.selectedTile.y < this.gridHeight - 1) {
        this.selectTile(this.selectedTile.x, this.selectedTile.y + 1)
      }
      
      // SPACE to interact with selected tile
      const spaceKey = this.input.keyboard.addKey('SPACE')
      if (spaceKey && Phaser.Input.Keyboard.JustDown(spaceKey)) {
        this.interactWithTile(this.selectedTile.x, this.selectedTile.y)
      }
    }
  }

  private interactWithTile(x: number, y: number) {
    if (x === this.battleTile.x && y === this.battleTile.y) {
      // Start battle
      this.startBattle()
    } else {
      // Regular tile interaction
      this.add.text(this.scale.width / 2, this.scale.height / 2, `You explored tile (${x}, ${y})!`, { 
        fontSize: '14px', 
        color: '#ffff00' 
      }).setOrigin(0.5)
      
      // Remove the text after 2 seconds
      this.time.delayedCall(2000, () => {
        this.children.remove(this.children.getByName('explore_text'))
      })
    }
  }

  private startBattle() {
    // Start the Battle scene
    this.scene.start('Battle', { returnTo: 'Overworld' })
  }
}
