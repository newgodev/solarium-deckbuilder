# solarium-deckbuilder

**SOLARIUM — Clockwork Conservatory** is an original, zero-dependency, 100% offline roguelike deckbuilder built with handcrafted HTML5 Canvas art, procedural Web Audio, and modular ES modules.

### Highlights
- **Astrolabe Solar Bloom Mechanic**: Every 4th card played in a turn triggers **Solar Bloom** (`+1 Energy`, `+4 Aegis`, `Draw 1 Card`) with radiant canvas sunburst VFX and relic synergies.
- **33 Upgradeable Cards & 3 Archetypes**: Build around **Aegis & Briar (Thorns)**, **Pollen Burn & Wilt**, or **Tempo, Shatter & Echo**—every card upgrades cleanly to `+` at Conservatory Forges.
- **10 Passive Relics & 9 Handcrafted Clockwork-Botanical Foes**: Battle Scarabs, Spore Automata, Brass Mantises, Gilded Wasps, Thorn Golems, Prism Hornets, Astrolabe Wardens, two Elites (*Vitrified Stag* & *Orchid Sentinel*), and the two-phase Boss ***The Grand Orrery*** (*Phase II: Overbloom*).
- **12-Floor Horizontal Branching Atlas**: Chart your path across three Conservatory Wings (*Sunlit Terrarium*, *Glasshouse Foundry*, *Zenith Observatory*) through Skirmishes, Elites, Forges, Merchants, and Mystery Events to a full Run Victory Ledger.
- **Full Keyboard & Mouse Controls**: Play cards with clicks or keys `1`–`9`, cycle targets with `Tab` / Arrow keys or clicking foes, end turn with `E` / `Space`, inspect Draw (`D`), Discard (`X`), Exhaust, or Master Deck anytime, and seed deterministic runs via `?seed=`.

## Run it

```sh
node serve.ts
# Then open http://localhost:8080 in desktop Chrome
# Package the make.fun dossier locally:
MAKEFUN_OUTPUT_DIR=out node main.ts
```
