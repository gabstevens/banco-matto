# Banco Matto — Visual Art & Asset Style Guide

> **How to Use This Guide:** Paste Sections 1–3 into an image-generation chat as your style reference, then copy the matching template from Section 4 and fill in the bracketed `[FIELDS]` for each asset.

> **Visual Identity:** *"Espresso Ink & Sunlit Italian Gouache"* — inspired by mid-century Italian travel posters and cozy hand-painted storybooks (*Luca* concept art meets *Professor Layton*). Unifies espresso-ink item stencils (`#2C1E16`) on cream paper (`#FAF3E3`) with warm, sunlit Italian piazzas.

---

## 1. Core Visual Rules

### Foreground vs. Background Readability Split
On a portrait mobile screen, busy backgrounds easily swallow customers and speech bubbles. Enforce a strict visual split:
* **Interactive & Living Layer (Characters, Counter Souvenirs, Stamps, Item Icons):**
  * Crisp, slightly organic **espresso-ink outlines (`#2C1E16`)** matching the hand-drawn feel of AutoDraw stencils.
  * Warm flat fills, **one soft cel-shadow tone**, and subtle watercolor paper grain.
  * Keep details chunky and bold—characters and souvenirs scale down to `44–74 px` on small phone screens. Avoid fine crosshatching or hairline strokes.
* **Environment Layer (Piazza Backdrops & 3 Decoration Slots):**
  * **Lineless hand-painted gouache shapes** (zero dark outlines) with soft painted brush edges and slightly muted saturation (~75–80%).
  * Keeping dark outlines off Piazza architecture lets ink-outlined characters and cream speech bubbles pop cleanly in the foreground.

### Global Lighting & Value Rule
* **Consistent Key Light:** Warm **upper-left sunlight (~45°)** across every character, prop, souvenir, and Piazza layer so stacked elements feel unified.
* **No Pure Black or Pure White:** Never use `#000000` (use Espresso Ink `#2C1E16`) or `#FFFFFF` (use Warm Cream `#FAF3E3`) in illustrations, except for tiny eye catchlights.

---

## 2. Master Color Palette

Lock every asset batch to this shared palette across all 8 chapters:

| Role | Color Name | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Paper / UI Base** | Warm Cream | `#FAF3E3` | Order slips, comic panels, postcard borders, white clothing highlights |
| **Linework & Text** | Espresso Ink | `#2C1E16` | Character & souvenir outlines, AutoDraw stencils, ink stamps |
| **Parcels & Wood** | Kraft / Oak | `#C89B63` | Wrapped kraft boxes, market counter wood, crates |
| **Warm Accent** | Tuscan Terracotta | `#C85A32` | Roof tiles, feminine accents, stamp ink, warm highlights |
| **Sun Accent** | Ochre Gold | `#E2A83E` | Sunlight, stars, coins, brass bells, celebration glow |
| **Cool Accent** | Mediterranean Blue | `#2E5B88` | Masculine accents, harbor water, twilight skies |
| **Foliage Accent** | Olive Leaf | `#5B7A47` | Lemon/olive trees, meadow grass, basil/produce tones |

### Character Skin Tones
Rotate naturally across Mediterranean and world-traveler skin tones:
`#F7D9C4` · `#EAC09E` · `#D59C73` · `#B6774E` · `#8D5533` · `#613820`

---

## 3. Asset Production Specs

### A. Character Portraits (12 Named Characters × 3 Expressions)
* **Canvas & Aspect:** `1:1` (`512 × 512 px`) for solo characters and human+pet pairs (*Beppe & Pippo*, *Capitan Salvo + Parrot*); `3:2` (`768 × 512 px`) for the wedding couple (*Sofia & Luca*).
* **Counter-Flush Bottom Crop:** Frame waist-up or chest-up so the torso/outfit extends cleanly all the way to the **bottom edge (`0 px` bottom margin)**. Never taper or fade out the bottom into floating empty space—characters stand directly behind the market counter.
* **Horizontal Breathing Room:** Leave **12–15% empty margin** on the left and right edges so hats, instruments, or pets don't clip when 2–3 customers stand side-by-side.
* **Eye-Line Anchor Rule:** Keep the face mostly front-facing or gentle `3/4` with **0° head tilt** and eyes aligned along the horizontal band **38–42% from the top** (centered horizontally for solo portraits) so the Audio-Only VIP sunglasses overlay snaps onto any character cleanly.
  * *Glasses note:* For **La Professoressa Conti** (who wears reading glasses), generate both her standard glasses look and a dedicated VIP sunglasses variant (or a glasses-free base) so shades never double-stack over lenses.
* **Expressions (3 per character):**
  * `neutral` — warm, attentive ordering look
  * `happy` — delighted, beaming smile / cheering (served & Combo Harmony)
  * `impatient` — furrowed brow, worried/flustered or mildly exasperated frown (low patience, wrong item, or walk-off)
* **Line Weight & Background:** Medium-bold espresso-ink outline (`~3.5–4.5 px` at `512 × 512 px`) on a **solid flat pure white background** — *except* for characters wearing white (e.g., Chef Lorenza's toque/coat, Sofia's wedding veil), where a **solid flat pale muted sage-gray background (`#D6DDD8`)** keeps white garments clearly separated from the backdrop.

### B. Piazza Backdrops & 3 Decoration Layers (8 Piazzas)
* **Canvas & Aspect:** `9:16` vertical portrait (`1080 × 1920 px`).
* **Top & Bottom Safe Zones:**
  * **Top 0–15%:** Keep simple (sky, distant canopy/treetops)—the striped stall awning and signboard cover this band.
  * **Middle 15–55% (center 75% horizontally):** Place all focal architecture, arches, mountains, and horizons here.
  * **Bottom 55–100%:** Keep calm, open, low-detail ground (cobblestones, grass, boardwalk, stone terrace) with no focal landmarks—the wooden counter, prep slots, and stamp drawers sit here.
* **Layer Alignment:** Each Piazza has a `base` backdrop plus 3 optional cosmetic layers (`landmark`, `seating`, `detail`) painted on the exact same `9:16` camera perspective and horizon line so `base + landmark + seating + detail` stack seamlessly.
* **Chapter 8 Night Exception (*Piazza delle Stelle*):** Use rich twilight/midnight-blue sky (`#1E3250`–`#2E5B88`) paired with warm golden-cream festoon bulb and lantern glow (`#E2A83E`, `#FAF3E3`) across the mid-ground so dark `#2C1E16` ink characters and speech bubbles still read clearly.

### C. Souvenirs, Icons, Stamps & Postcards
* **Chapter Souvenirs (8):** `1:1` (`256 × 256 px`), `3/4` tabletop perspective, bold `#2C1E16` ink outline (`4–6 px` at `256 px` so it stays crisp at `44 px` on the counter), warm gouache shading, clean silhouette, no background scenery.
* **Infinitives — *Buoni Azione* (8) & Abstract Adjective Seals:** Monochrome `#2C1E16` (or `#C85A32`) rubber-stamp / espresso-ink line-art style on `#FAF3E3` or transparent ground, matching the stroke simplicity of the AutoDraw item stencils.
* **Chapter Postcards (8):** `4:3` (`800 × 600 px`) scenic travel-poster illustration framed inside a `#FAF3E3` scalloped vintage postcard border with bold retro Italian display lettering (*"Saluti da [Piazza Name]"*).

---

## 4. Copy-Paste Generation Prompt Templates

### 1. Character Portrait (Solo or Human + Pet)
```text
Cozy Italian storybook character portrait of [CHARACTER DESCRIPTION, OUTFIT & PROPS], waist-up view centered horizontally with 15% empty space on left and right, torso extending cleanly all the way to the bottom edge of the frame (no floating cut). Front-facing or gentle three-quarter pose, level head (no tilt), eyes positioned horizontally about 40% down from the top edge. Expressive hand-drawn espresso-ink outline (#2C1E16, medium-bold line weight) with warm gouache cel-shading, one soft shadow tone lit from the upper-left, and subtle watercolor paper grain. Friendly European indie-game art style inspired by mid-century Italian illustration (Luca concept art meets Professor Layton). Expression: [neutral warm welcoming smile / happy joyful beaming smile / impatient furrowed brow and flustered frown]. Isolated on a solid flat [pure white / pale muted sage-gray #D6DDD8 for white outfits] background. No background scenery, no text, no frame.
```

### 2. Paired Couple Portrait (Sofia & Luca — 3:2)
```text
Cozy Italian storybook double portrait of [COUPLE DESCRIPTION, e.g., Sofia in a vintage lace wedding veil holding a small olive-and-lemon bouquet beside Luca in a warm terracotta-brown suit with a boutonniere], standing shoulder-to-shoulder, waist-up view centered horizontally with torsos extending cleanly to the bottom edge of the frame (no floating cut). Both heads level at the same height, eyes aligned ~40% down from the top edge. Expressive hand-drawn espresso-ink outline (#2C1E16, medium-bold line weight) with warm gouache cel-shading, upper-left sunlight, and subtle paper grain. Expression: [both warm welcoming smile / both joyful cheering / both flustered impatient frown]. Isolated on a solid flat pale muted sage-gray (#D6DDD8) background. No background scenery, no text, no frame.
```

### 3. Piazza Base Backdrop (9:16)
```text
Vertical 9:16 mobile game background of [PIAZZA DESCRIPTION, e.g., a sunlit Italian village cobblestone square in warm morning light]. Lineless hand-painted gouache illustration style with soft brush textures, muted warm Mediterranean palette (terracotta #C85A32, ochre gold #E2A83E, warm cream #FAF3E3, olive green #5B7A47, Mediterranean blue #2E5B88), ~75-80% saturation, warm upper-left sunlight, and gentle atmospheric depth. Composition safe zones: keep the top 15% simple sky or soft treetops, place all focal Italian architecture inside the middle-upper band (15% to 55% from top, centered horizontally), and keep the bottom 45% calm, open, uncluttered cobblestone/ground so foreground UI pops cleanly. No people, no text, no dark ink outlines.
```

### 4. Piazza Decoration Layer (9:16 Transparent Prop Overlay)
```text
Single isolated environment prop layer for a vertical 9:16 Italian piazza game background: [PROP DESCRIPTION, e.g., a carved rustic stone village fountain with gentle cascading water], positioned in the [left-midground / right-midground / upper-center] matching a warm upper-left sunlit perspective. Lineless hand-painted gouache illustration style with soft painted edges, muted warm Mediterranean palette (~75-80% saturation), subtle paper grain, zero dark outlines. Isolated on a solid flat pure white background, clean silhouette, no ground clutter outside the prop, no people, no text.
```

### 5. Counter Souvenir Trinket (1:1)
```text
Single isolated game icon of [SOUVENIR DESCRIPTION, e.g., a vintage Italian brass morning bell with warm polished highlights], slight three-quarter front tabletop angle, centered on a solid flat pure white background with ~15% margin around the silhouette. Bold hand-drawn espresso-ink outline (#2C1E16, chunky line weight readable at small icon size) with warm gouache cel-shading lit from the upper-left and subtle watercolor paper texture. Cozy mid-century Italian storybook style. No background scene, no text, no frame.
```

### 6. *Buoni Azione* Infinitive / Adjective Ink Stamp (1:1)
```text
Minimalist single-color espresso-ink (#2C1E16) hand-drawn stencil icon representing the Italian verb/adjective "[ITALIAN WORD — ENGLISH MEANING, e.g., mangiare — to eat: simple fork, knife, and steaming plate]" centered on a solid flat warm cream (#FAF3E3) background. Clean bold monoline vector-like brush strokes matching AutoDraw doodle clarity, immediately readable at 48px icon size. [Optional for Adjective Seals: enclosed in a slightly distressed rounded rubber-stamp border in #2C1E16 or terracotta #C85A32]. No shading gradients, no background clutter, no text.
```

### 7. Chapter Travel Postcard (4:3)
```text
Mid-century Italian travel poster illustration in 4:3 landscape format depicting [CHAPTER PIAZZA SCENE, e.g., sunlit Piazza del Sole with terracotta rooftops, lemon trees, and striped market awning], hand-painted gouache style with warm espresso-ink accent details (#2C1E16), warm upper-left sunlight, and vintage paper grain. Framed inside a crisp warm cream (#FAF3E3) scalloped postcard border with bold retro Italian display lettering along the top or bottom reading "Saluti da [PIAZZA NAME]". Warm nostalgic storybook charm.
```
