# Banco Matto — Mechanics Specification

> **Status:** Draft v1  
> **Related:** [Campaign Progression](./campaign-progression.md) · [Assets Checklist](./assets-checklist.md)

---

## 1. Shift Modes & Cadence

*   **Customer-Count Shifts:**
    *   **Standard / Intro Shifts (`12–14 customers`):** Always untimed so learners have space to listen, peek if needed, and build active recall on new words.
    *   **Relaxed *Ripasso* (`12–14 customers`):** Untimed spaced-repetition consolidation on recent and low-mastery words.
    *   ***Ora di Punta* — Wave Rush (*Ondata di Clienti*, `16–18 customers`):** Fast 3-lane arrival where the goal is clearing a specific rush-hour crowd (e.g., tour buses or a ferry unloading).
*   **Timed Shifts:**
    *   ***Ripasso Veloce* (`2.0m / 120s`, Ch. 3+):** Brisk fluency sprint on already-learned words (0 new words) to keep *Ripasso* nodes varied.
    *   ***Ora di Punta* — Timed Rush (*Corsa a Tempo*, `2.5m / 150s`):** Endless queue against the clock, focusing on speed, combo streaks, and coin payouts.

---

## 2. Stamp Drawers & Adjective Rendering

*   **Scrollable Left Quantity Drawer (`×2–×8`):** Supports `due` (`×2`) through `otto` (`×8`) as a scrollable column when it overflows portrait height, rather than capping at 4 fixed buttons.
*   **Right Adjective Drawer (`4–6 stamps`):** Stocks a shift-relevant subset of 4–6 adjective stamps per shift so labels stay readable on portrait screens.
*   **Visual vs. Abstract Adjectives:**
    *   **Visual Adjectives** (`rosso`, `grande`, `caldo`, `rotto`, etc.) continue to modify the parcel/stencil directly (`inkColor`, `paperTint`, `scale`, or `effect`).
    *   **Non-Visual / Abstract Adjectives** (`facile`, `difficile`, `libero`, `buono`, `cattivo`, `pronto`, `vicino`, `lontano`, `felice`, `triste`, etc.) render as a clear **ink stamp badge/seal** on the paper slip without requiring a custom stencil effect.

---

## 3. Infinitives: Action Tickets (*Buoni Azione*) — Shift 2.10+

Infinitives function as **stamped action vouchers** issued at the stall—preserving the exact *Conjure → Wrap → Serve* loop without verb conjugation drills.

*   **Customer Framing:** Customers request infinitives inside simple modal frames (*"Voglio dormire!"*, *"Devo pagare!"*, *"Posso entrare?"*, *"Mi piace leggere!"*). Only the infinitive is tracked as the target word; the modal verb acts as passive conversational context.
*   **Magic Register:** Listed in `to + verb` format (`to sleep`, `to pay`) with a small `azione` ticket badge to prevent noun/verb collisions (e.g., *to drink* vs. *drink*). Search matches with or without `to`.
*   **Prep Slot Visual:** Renders inside a **notched ticket-stub border** around the AutoDraw action illustration. Press-and-hold flashes the bilingual helper (`dormire • to sleep`).
*   **Counter Rules:** Action tickets do not accept quantity (`×2`) or adjective stamps (gently shaking if tapped while a stamp is armed), acting as fast single-step orders. Dragging the **kraft paper roll** wraps the ticket into a sealed box ready to serve.

---

## 4. Dual-Item Orders & Combo Harmony — Shift 3.4+ & 4.2+

*   **Dual-Item Orders (Shift 3.4+):** A single customer requests two distinct items (each with optional quantity/adjective modifiers), putting both prep slots to work.
*   **Combo Harmony Bonus (Shift 4.2+):** Serving both halves of a dual-item order in quick succession triggers a *"Che bontà!"* Harmony Bonus for extra coins and streak energy.

---

## 5. Chapter Gameplay Twists

### Rain-Smudged Tickets — Shift 5.2+
*   **Gesture:** A short horizontal finger swipe/rub (~25–30px) across the speech bubble wipes the water droplet away (keeping tap gestures on waiting bubbles reserved for switching active customer focus and replaying audio).
*   **Effect:** Costs zero time or extra patience; it simply obscures **one key word** until wiped, while spoken Italian audio remains completely clear so players can still solve it by ear.

### Ferry Horn Customers — Shift 6.2+
*   **Outcome:** When the ferry horn blows, the customer does **not** walk off or break the player's streak. Instead, the `2×` coin tag pops off (*"Ho perso il traghetto... prendo il prossimo!"*) and they remain in line as a standard customer for the rest of their normal patience bar.

### Paired Couple Orders — Shift 7.2+
*   **Arrival:** Spawns simultaneously into **2 adjacent free customer slots** linked by a subtle ribbon/floral badge. Serving the first partner highlights the second with a ~10-second golden glow; serving both before it fades awards the shared **Celebration Bonus**.
*   **Partial Timeout:** If one partner's patience expires first, they leave politely on their own, the shared bonus is forfeited, and the remaining partner stays in their lane as a regular solo customer.

---

## 6. Piazza Customization & Endless Mode (*Mercato Infinito*)

### Piazza Backdrop & Customization Timing
*   **Unlocks at Chapter Start (`Shift X.1`):** Entering a chapter (starting with **Piazza del Sole** in Shift `1.1`) immediately sets that chapter's Piazza as the playable backdrop and unlocks its **3 decoration slots** (*Landmark, Seating & Greenery, Ambient Detail*) in the `Banco` studio so players can decorate progressively across the chapter.
*   **Finale Reward (`Final Shift`):** Clearing the chapter finale awards the collectible **Chapter Postcard**, grants a **free Signature Souvenir cosmetic** tied to the story, and unlocks the next chapter's Piazza—while letting the player switch freely between any unlocked Piazza at any time.

### Endless Mode (*Mercato Infinito*) — Unlocks After Shift 8.24
*   **Dual Purpose:** Serves as both an open-ended **spaced-repetition practice arena** and the unlock path for **bonus catalog words** beyond the 331 core campaign words (reaching 400+ total vocabulary).
*   **Catalog Overflow Drip:** Each Endless shift introduces **2–3 locked bonus words** (until the full catalog is unlocked), blended with lowest-mastery and overdue (`nextReviewAt`) campaign words.
*   **Configurable Replayability:** Players can pick any unlocked **Piazza** backdrop and choose between standard **14-customer shifts** or **2.5-min *Ora di Punta* runs**, with rotating chapter twists (Rain-Smudged, Ferry Horn, Paired Couples, Audio-Only VIPs) for bonus coin multipliers.
