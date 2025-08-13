# Poke-like TS (Phaser + Vite)

A tiny TypeScript starter for a Pokémon-style 2D overworld (movement, camera, collisions, on-screen D-Pad).

## Run
```bash
npm i
npm run dev
```
Visit the opened URL. Use WASD to move or drag the on-screen pad.

## Build
```bash
npm run build
npm run preview
```

## Next Steps
- Replace the procedural map with a Tiled map (TMJ) and more layers.
- Split scenes (Overworld, Battle, Menu).
- Wrap with Capacitor for iOS: `npm i @capacitor/core @capacitor/cli @capacitor/ios` then `npx cap init ...`
