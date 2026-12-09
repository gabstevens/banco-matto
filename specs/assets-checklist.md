# Banco Matto — Asset Production Checklist

> **Status:** Draft v1  
> **Related:** [Campaign Progression](./campaign-progression.md) · [Mechanics](./mechanics.md)

This checklist tracks all visual, audio, and content assets required to expand from the current prototype (76 nouns, 14 adjectives, procedural customer avatars, 1 stall view) to the full 8-chapter campaign and Endless Mode.

---

## 1. Characters & Portraits

Each named character needs authored portrait sprites covering **3 expression states** (`neutral`, `happy / served`, `impatient / sad`), plus an **Audio-Only VIP sunglasses overlay** where applicable.

### Recurring Village Regulars (5)
- [ ] **Nonna Rosa (W)** — Silver bun, oversized glasses, floral apron
- [ ] **La Sindaca Bernardi (W)** — Tricolor sash, clipboard, brisk posture
- [ ] **La Professoressa Conti (W)** — Silk scarf, reading glasses (+ VIP shades state)
- [ ] **Marco il Postino (M)** — Tilted postal cap, leather satchel (+ VIP shades state)
- [ ] **Beppe & Pippo (M + dog)** — Flat cap, accordion strap, terrier in a basket

### Chapter Guest Characters (7 Named Humans + Pet)
- [ ] **Ch. 2 — Capitana Tonia (W)** — Crooked top hat, velvet ringmaster cape
- [ ] **Ch. 3 — Elena la Viaggiatrice (W)** — Trench coat, locked leather suitcase
- [ ] **Ch. 4 — Chef Lorenza (W)** — Chef toque, apron, waterlogged notebook prop
- [ ] **Ch. 5 — Zia Marta (W)** — Wind-blown hair, brass barometer prop
- [ ] **Ch. 6 — Capitan Salvo (M) + Green Parrot** — Sea captain cap, striped sweater, perched parrot
- [ ] **Ch. 7 — Sofia & Luca (W & M)** — Wedding attire pair (veil/bouquet & boutonniere)

---

## 2. Piazza Environments & Customization Layers

### 8 Base Piazza Backdrops
- [ ] **Ch. 1:** *Piazza del Sole* (sunlit cobblestone village square)
- [ ] **Ch. 2:** *Il Prato del Tendone* (grassy meadow outside town)
- [ ] **Ch. 3:** *Piazzale della Stazione* (vintage arched stone railway square)
- [ ] **Ch. 4:** *La Terrazza della Sagra* (hilltop stone terrace overlooking vineyards)
- [ ] **Ch. 5:** *Il Portico Vecchio* (sheltered medieval stone arcade with warm wall lanterns)
- [ ] **Ch. 6:** *Il Molo del Porto* (sunny harbor boardwalk with fishing boats)
- [ ] **Ch. 7:** *Il Giardino degli Ulivi* (romantic stone courtyard framed by olive trees)
- [ ] **Ch. 8:** *Piazza delle Stelle* (midnight-blue festival square with festoon bulbs)

### 24+ Piazza Layer Cosmetics (3 Layers × 8 Piazzas, ~2–3 options per slot)
- [ ] **Layer 1 — Landmarks:** Stone Fountain, Striped Circus Tent, Arched Station Clock, Stone Wine Fountain, Carved Stone Well, Striped Harbor Lighthouse, Floral Wedding Arch, Illuminated Clock Tower (+ purchasable variants)
- [ ] **Layer 2 — Seating & Greenery:** Potted Lemon Trees, Painted Circus Wagons, Cast-Iron Benches, Long Feast Tables, Covered Bistro Tables, Blue-and-White Deck Chairs, White-Draped Café Tables, Lantern Bistro Tables (+ variants)
- [ ] **Layer 3 — Ambient Details:** Sleeping Tabby Cat, Bunting Flags, Station Cat, Paper Lanterns, Brass Umbrella Stand, Pier Seagulls, Vintage Vespa with Tin Cans, Rooftop Fireworks (+ variants)

### 8 Signature Souvenir Trinkets (Chapter Finale Rewards)
- [ ] **1.12:** Brass Morning Bell
- [ ] **2.16:** Mini Juggling Pin
- [ ] **3.18:** Vintage Brass Whistle
- [ ] **4.20:** Ceramic Olive Oil Cruet
- [ ] **5.22:** Brass Barometer
- [ ] **6.24:** Carved Wooden Boat
- [ ] **7.24:** Silver Confetti Bowl
- [ ] **8.24:** Golden Piazza Key

---

## 3. Story, Comics & Map UI

- [ ] **8 Illustrated Chapter Postcards** (including the Golden Master Postcard for Chapter 8), clickable on the Map to replay story recaps.
- [ ] **24+ Two-Panel Comic Beats** (Start, Mid-Chapter Turns, Finale across 8 chapters). *Implementation note: Compose dynamically using authored character portrait sprites, Piazza backdrops, and styled A1 Italian / tap-to-reveal English speech bubbles to avoid 50+ bespoke illustrations.*

---

## 4. Vocabulary Catalog, Stamps & Audio

- [ ] **Core Campaign Nouns:** Expand `src/data/catalog.json` from **76** to **274 core nouns** (~198 new nouns: QuickDraw/AutoDraw SVG paths, `wordDetails.json` entries, photos, and Italian TTS clips).
- [ ] **Endless Mode Bonus Nouns:** Add **~70+ bonus nouns** to push the total catalog past **400+ items**.
- [ ] **Infinitives (*Buoni Azione*):** Add **8 action illustrations** (*mangiare, bere, dormire, pagare, aprire, chiudere, leggere, correre*) + modal framing TTS clips (`Voglio...` / `Devo...`).
- [ ] **Adjective Expansion & Stamp Badges:** Add **28 new adjectives** beyond the current 14 in `src/data/adjectives.ts` (bringing the total to 42), including crisp **ink stamp badge icons** for non-visual/abstract adjectives (`dolce, salato, buono, cattivo, fresco, pronto, pesante, leggero, vicino, lontano, felice, triste, facile, difficile, libero`, etc.).
- [ ] **Numbers (`×2–×8`):** Add `sette` (`×7`) alongside `sei` (`×6`) and `otto` (`×8`) assets/TTS clips and quantity stamp visuals.

---

## 5. Mechanic UI Overlays & SFX

- [ ] **Action Tickets:** Notched ticket-stub border + `azione` Magic Register badge + gentle shake feedback on invalid stamp tap.
- [ ] **Rain-Smudged Tickets:** Interactive water-droplet blur overlay + horizontal swipe-to-wipe dissipation animation/SFX.
- [ ] **Ferry Horn Customers:** Boat icon badge + `2×` tag pop-off animation + ferry horn SFX.
- [ ] **Paired Couple Orders:** Linked floral/ribbon connector badge + ~10s golden glow highlight state.
- [ ] **Combo Harmony:** *"Che bontà!"* visual burst + chime SFX.
