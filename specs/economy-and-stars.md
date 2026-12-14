# Banco Matto — Economy, Stars & Shop Specification

> **Status:** Implemented (v1)  
> **Related:** [Specs Index](./README.md) · [Campaign Progression](./campaign-progression.md) · [Mechanics](./mechanics.md) · [Assets Checklist](./assets-checklist.md)  
> **Source of Truth:** [economyConfig.ts](../src/data/economyConfig.ts) · [economy.ts](../src/engine/economy.ts) · [equipment.ts](../src/data/equipment.ts) · [upgrades.ts](../src/data/upgrades.ts) · [piazzas.ts](../src/data/piazzas.ts)

---

## 1. Design Principles

1. **Learning First (No Pay-to-Skip):** Equipment and Piazza perks reward Italian recall, ear comprehension, speed, and clean streaks. Nothing you buy ever reveals answers, removes modifiers, or bypasses recall.
2. **Zero Counter Clutter in Play Mode:** Functional **Stall Equipment** (`Upgrades` tab) provides **strictly passive** bonuses during shifts and never crowds the Play Mode counter with extra sprites. Purchased **Banco Cosmetics** style existing counter surfaces (`Awning`, `Tiles`, `Counter`, `Boxes`, `Bell`, plus compact `Trinket` & `Souvenir` ledge corner keepsakes).
3. **Steady 160-Shift Pacing:** Across the 8-chapter campaign, players average roughly **1 new shop unlock every ~2 shifts**.
   - **Casual (2★)** players earn enough to buy all 15 passive Equipment tiers, all 24 Piazza decorations, and several favorite cosmetics without grinding.
   - **Typical (3★)** players earn ~98% of the total shop sink by Shift `8.24`, leaving the final Chapter 8 Prestige item as an immediate **Open Market (*Mercato Infinito*)** goal.
   - **Mastery** players earn a comfortable ~140% surplus across campaign + Endless runs.
4. **Chapter-Gated Progression:** New cosmetic themes, equipment tiers, and Piazza sets unlock alongside Chapters `1–8`, giving every new Piazza fresh items to pursue.

---

## 2. Star Thresholds & Shift Completion Bonuses

### Star Thresholds (`1–3★`)
| Shift Format | `1★` | `2★` | `3★` |
| :--- | :--- | :--- | :--- |
| **Customer-Count Shifts** (Standard, Intro, *Ripasso*, Wave Rush) | Shift completed | `served / total >= 0.78` (`78%+`) | `0` walk-offs & all customers served |
| ***Ripasso Veloce* (`120s` Timed)** | `0–7` served | `8–12` served | `13+` served |
| ***Ora di Punta* Timed (`150s`) / Open Market Timed** | `0–9` served | `10–15` served | `16+` served |

### Shift Completion Bonus Formula
Base star bonuses scale gently by `+18%` per chapter so late-game shifts keep pace with late-game prices:

```text
chapterScale = 1 + (chapterId - 1) * 0.18
baseBonus    = round(shiftCompletionBonus[stars] * chapterScale)
  where shiftCompletionBonus = { 1: 15 C, 2: 35 C, 3: 75 C }

if focus === 'ora_di_punta' || isEndless:
  baseBonus = round(baseBonus * 1.30)

if !isEndless && isFinale:
  baseBonus += round(90 * chapterScale)
```

| Chapter | Scale | `1★` | `2★` | `3★` | `3★` Rush (`×1.3`) | Finale Extra |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ch. 1** | `1.00×` | `15 C` | `35 C` | `75 C` | `98 C` | `+90 C` |
| **Ch. 2** | `1.18×` | `18 C` | `41 C` | `89 C` | `116 C` | `+106 C` |
| **Ch. 3** | `1.36×` | `20 C` | `48 C` | `102 C` | `133 C` | `+122 C` |
| **Ch. 4** | `1.54×` | `23 C` | `54 C` | `116 C` | `151 C` | `+139 C` |
| **Ch. 5** | `1.72×` | `26 C` | `60 C` | `129 C` | `168 C` | `+155 C` |
| **Ch. 6** | `1.90×` | `29 C` | `67 C` | `143 C` | `186 C` | `+171 C` |
| **Ch. 7** | `2.08×` | `31 C` | `73 C` | `156 C` | `203 C` | `+187 C` |
| **Ch. 8** | `2.26×` | `34 C` | `79 C` | `170 C` | `221 C` | `+203 C` |

---

## 3. Order Payout Formula

Implemented in pure form by `computeOrderPayout()` in [economy.ts](../src/engine/economy.ts):

1. **Base & Modifiers:**
   - Base order: **`5 C`**
   - Mastery level bonus: **`+1 C × levelAtArrival`** (`+0` to `+3 C`)
   - Plural quantity (`×2–×8`): **`+2 C`**
   - Adjective modifier: **`+2 C`** (`+2 C` extra with Ch. 4 Piazza perk)
   - Action Ticket (*Buoni Azione* infinitive): **`+2 C`** (`+2 C` extra with Ch. 2 Piazza perk; `×1.5` with Express Wrap T1+)
   - Dual-Item 2nd parcel (`itemIndex === 1`): **`+3 C`** (`×1.5` with Express Wrap T1+)
2. **Recall & Skill Bonuses:**
   - Clean No-Peek (`level >= 1` or `adjLevel >= 1`, no picture peek, no bubble hint): **`+2 C`**
   - **Audio-Only VIP** (on completion without revealing text or hints): **`+6 C`** (up to `+12 C` with Listening Ear T3)
   - **Rain-Smudged by Ear** (on completion without wiping droplets): **`+5 C`** (upgrades to `+12 / +18 / +24 C` with Listening Ear T1–T3)
   - **Quick Service** (on completion with `>= 60%` patience remaining): **`+1 C`** (**`+2 C`** for **Nonna Rosa**)
   - **Combo Streak** (on completion): `min(max(combo - 1, 0), comboCap) × comboStepCoins`
     - Base: cap `×5`, `+1 C/step` (max `+5 C`)
     - Upgraded (`Combo Stamp & Ledger` T1–T3): cap `×7 / ×9 / ×12`, step `+2 / +3 / +4 C` (up to `+48 C`)
3. **Multipliers & Twist Bonuses:**
   - **Matto Daily Word:** `round(base × 2.5)` on matching word of the day
   - **Tip % Multiplier:** `round(base × (1 + allOrderTipPct + (isCleanOrder ? cleanOrderTipPct : 0)))`
     - `isCleanOrder` = first try, no picture peek, no bubble hint, no VIP text reveal
   - **Dual Combo Harmony** (`<= 9s + bonusWindow`): **`+8 C`** (`+12 C` with Regatta Timer T2+)
   - **Paired Couple Celebration** (`<= 10s + bonusWindow` glow): **`+14 C`** (`+21 C` with Regatta Timer T3)
   - **Ferry Horn (`2×`):** integer subtotal `× 2` when served before horn blows
   - **Open Market Twists:** `round(total × (1 + enabledTwists × 0.25))`

---

## 4. Shop Catalog Overview (84 Paid Items · `83,170 C` Total)

| Category | Items | Total Cost | Description |
| :--- | :---: | :---: | :--- |
| **Banco Cosmetics** (6 customizable slots + dedicated Souvenirs display) | **45 paid** (+7 free defaults, +8 free Finale Souvenirs) | **`41,410 C`** | Awnings (10), Ceramic Tiles (8), Counter Surfaces (7), Parcel Boxes (7), *Come?* Bells (6), Countertop Trinkets (7). |
| **Stall Equipment** (`Upgrades` tab, 5 tracks × 3 tiers) | **15 paid** | **`21,610 C`** | Strictly passive shift upgrades unlocking across Chapters `1–7`. |
| **Piazza Decorations** (`Locations` tab, 8 Piazzas × 3 real-art slots) | **24 paid** | **`20,150 C`** | Real `.webp` Landmark, Seating, and Detail pieces per Piazza; owning all `3/3` activates a permanent cross-chapter perk. |
| **Grand Total** | **84 paid** | **`83,170 C`** | — |

### A. Passive Stall Equipment Tracks (5 Tracks × 3 Tiers = `21,610 C`)

| Track | Tier 1 (Unlock · Cost · Effect) | Tier 2 (Unlock · Cost · Effect) | Tier 3 (Unlock · Cost · Effect) |
| :--- | :--- | :--- | :--- |
| **Tip Jar & Espresso Bar** (`espresso`) | **Ch. 1 · `280 C`** — Ceramic Tip Jar (`+15%` clean tips) | **Ch. 3 · `840 C`** — Artisan Moka Bar (`+30%` clean tips) | **Ch. 6 · `2,100 C`** — Brass Espresso Bar (`+45%` clean tips) |
| **Cozy Shade & Seating** (`patience`) | **Ch. 1 · `260 C`** — Woven Stools (`+10%` patience) | **Ch. 4 · `1,180 C`** — Piazza Cushions (`+20%` patience) | **Ch. 7 · `2,750 C`** — Courtyard Fans (`+30%` patience, `0.12` register drain) |
| **Combo Stamp & Ledger** (`combo`) | **Ch. 2 · `520 C`** — Velvet Ink Pad (cap `×7`, `+2 C/step`) | **Ch. 4 · `1,120 C`** — Harmonic Chime (cap `×9`, `+3 C/step`, `+2s` Harmony) | **Ch. 6 · `2,000 C`** — Master Ledger (cap `×12`, `+4 C/step`, `+3.5s` Harmony, 1st wrong-word half-combo shield/shift) |
| **Listening Ear & Canopy** (`audio`) | **Ch. 2 · `480 C`** — Brass Ear Horn (`+50%` VIP, `+12 C` Rain-by-Ear) | **Ch. 5 · `1,600 C`** — Storm Waxed Canvas (`+75%` VIP, `+18 C` Rain, `+2s` Slow Bell once/customer) | **Ch. 7 · `2,650 C`** — Piazza Phonograph (`+100%` VIP, `+24 C` Rain, `+3s` Slow Bell once/customer) |
| **Express Wrap & Regatta Timer** (`twists`) | **Ch. 3 · `780 C`** — Golden Twine (`+50%` Dual 2nd & Action bonuses) | **Ch. 6 · `2,200 C`** — Harbor Pocket Watch (`+4s` Ferry, `+50%` Harmony coins) | **Ch. 7 · `2,850 C`** — Festival Ribbon (`+6s` Ferry, `+4s` Couple glow, `+50%` Couple coins) |

### B. Permanent Piazza Completion Perks (`3/3` Decorations Owned = `20,150 C`)

| Chapter & Piazza | Landmark (`Cost`) | Seating (`Cost`) | Detail (`Cost`) | `3/3` Permanent Perk |
| :--- | :--- | :--- | :--- | :--- |
| **1. Piazza del Sole** | Stone Fountain (`240 C`) | Potted Lemon Trees (`200 C`) | Sleeping Tabby Cat (`160 C`) | **`+5%` All Order Tips** |
| **2. Il Prato del Tendone** | Striped Big-Top (`400 C`) | Painted Wagons (`340 C`) | Festive Bunting (`280 C`) | **`+2 C` Action Tickets** |
| **3. Piazzale della Stazione** | Station Clock (`580 C`) | Cast-Iron Benches (`500 C`) | Station Cat (`420 C`) | **`+1.5s` Dual Speed Window** |
| **4. La Terrazza della Sagra** | Stone Wine Fountain (`780 C`) | Long Feast Tables (`680 C`) | Paper Lanterns (`580 C`) | **`+2 C` Adjective Orders** |
| **5. Il Portico Vecchio** | Carved Stone Well (`1,000 C`) | Covered Bistro Tables (`860 C`) | Brass Umbrella Stand (`740 C`) | **`+6%` Customer Patience** |
| **6. Il Molo del Porto** | Harbor Lighthouse (`1,250 C`) | Deck Chairs (`1,080 C`) | Pier Seagulls (`920 C`) | **`+2s` Ferry Horn Timer** |
| **7. Il Giardino degli Ulivi** | Floral Wedding Arch (`1,550 C`) | White-Draped Tables (`1,340 C`) | Vintage Vespa (`1,150 C`) | **`+2s` Paired Couple Glow** |
| **8. Piazza delle Stelle** | Illuminated Tower (`1,950 C`) | Lantern Bistro Tables (`1,700 C`) | Rooftop Fireworks (`1,450 C`) | **`+10%` All Order Tips** |

---

## 5. Simulated Earnings vs. Shop Sink Across All 8 Chapters

Reference simulation across all `160` campaign shifts using `economyConfig.ts` payouts, chapter-scaled completion bonuses, and gradual equipment/piazza bonus adoption:

| Chapter | Shifts | Casual (`2★`) | Typical (`3★`) | Mastery | New Shop Items (Total Cost) | Breakdown (`Piazza` + `Banco` + `Equip`) | Cum. Typical vs. Shop |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ch. 1** | 12 | ~1,969 C | ~2,870 C | ~3,592 C | 15 (`3,120 C`) | `600` + `1,980` + `540` | `92%` |
| **Ch. 2** | 16 | ~2,903 C | ~4,477 C | ~5,724 C | 10 (`3,640 C`) | `1,020` + `1,620` + `1,000` | `109%` |
| **Ch. 3** | 18 | ~4,222 C | ~6,634 C | ~8,844 C | 10 (`5,520 C`) | `1,500` + `2,400` + `1,620` | `114%` |
| **Ch. 4** | 20 | ~5,614 C | ~9,194 C | ~12,649 C | 10 (`7,660 C`) | `2,040` + `3,320` + `2,300` | `116%` |
| **Ch. 5** | 22 | ~6,507 C | ~11,114 C | ~15,649 C | 8 (`7,720 C`) | `2,600` + `3,520` + `1,600` | `124%` |
| **Ch. 6** | 24 | ~8,380 C | ~15,396 C | ~23,066 C | 11 (`15,100 C`) | `3,250` + `5,550` + `6,300` | `116%` |
| **Ch. 7** | 24 | ~8,338 C | ~15,447 C | ~22,771 C | 11 (`19,310 C`) | `4,040` + `7,020` + `8,250` | `105%` |
| **Ch. 8** | 24 | ~8,399 C | ~16,112 C | ~23,779 C | 9 (`21,100 C`) | `5,100` + `16,000` + `0` | `98%` |
| **Total** | **160** | **~46,332 C** (`56%`) | **~81,244 C** (`98%`) | **~116,074 C** (`140%`) | **84 (`83,170 C`)** | **`20,150` + `41,410` + `21,610`** | **~1 buy / 1.9 shifts** |

### Simulation Assumptions (for Future Tuning Passes)
- **Timed shift throughput:** *Ripasso Veloce* (`120s`) assumes `11` served (Casual/Typical) to `15` served (Mastery); *Ora di Punta* Timed (`150s`) assumes `14` served (Casual/Typical) to `19` served (Mastery).
- **Modifier & twist rates:** Matches `scheduler.ts` spawn probabilities (`~32%` plural, `~36%` adjective, `~12%` infinitive, `24%–34%` dual orders in Ch. 3+, `~25%` Ferry Horn in Ch. 6+, `~15%` Paired Couples in Ch. 7+).
- **Progressive upgrade adoption:** Typical assumes steady `+7%` effective tip growth per chapter from Espresso/Piazza perks (`+11%` per chapter for Mastery), while Casual assumes `2★` completions with minimal clean-streak/combo bonuses.
- **Matto Daily & Replays:** Campaign figures above are **single-pass** (no replaying shifts for 3★) and exclude extra daily **Matto Word of the Day** (`×2.5`) sessions across multi-week play, which naturally push even casual players higher over real-world calendars.
