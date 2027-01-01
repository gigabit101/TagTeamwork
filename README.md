# Tag Teamwork 1.5.4

Twenty Tag-only shared relics and nine automatic fusions for Yu-Gi-Oh! Rogue Duelist 0.2.69.
Download the installable ZIP from [GitHub Releases](https://github.com/gigabit101/TagTeamwork/releases), then open Mods in Rogue Duelist, install the ZIP, trust its Python rules, enable it and restart.
Both players need the same version enabled alongside the same other mods.
Use a separate save to try it out first. Gold Tag Teamwork badges identify our relics in the shop and relic ledger; compact TT badges mark owned relic icons and automatically shorten on narrow shop cards. Opponent-selection and run-history relic tooltips additionally display the actual originating mod name (including other enabled mods), or Base game. Works alone or with Relic Atlas without duplicate labels. Labels recover automatically after native tooltip rebuilds; update both relic mods if using them together.

- **United Front (85 coins)**: Tag only: Win a duel with at least 5 Main Deck monsters each and different most-common monster Types to earn 20 shared coins. Ties do not qualify.
- **Cross-Training (110 coins)**: Tag only: If both Extra Decks have at least 2 monsters of their leading summon method or monster Type, and those leaders differ, both teammates start with 1 extra card. Ties do not qualify.
- **Shared Playbook (75 coins)**: Tag only: Win a duel with at least 3 different Spell or Trap card names in both selected decks to earn 15 shared coins. Alternate artwork and duplicate copies count once.
- **Last Stand Pact (85 coins)**: Tag only: After winning at 2,000 LP or less, recover 800 shared LP, subject to normal healing restrictions and limits.

- **Combined Strength (100 coins)**: +500 ATK after a successful qualifying summon with a monster from your teammate's original deck, until the summoned monster leaves the field or is set face-down. Flat bonus, not per material. Tokens and cards created during the duel are not counted. Only cooperative Tag (not 1v1).

- **Helping Hand (110 coins)**: Tag only: Once per turn, when you successfully Tribute, Fusion, Ritual, Synchro, Xyz or Link Summon using a monster from your teammate’s original deck as material, draw 1 card.
- **Covering Fire (100 coins)**: Tag only: Once per Duel, the first face-up monster summoned by your teammate that would be destroyed by battle or card effect is not destroyed.
- **Tag Momentum (90 coins)**: Tag only: Gain 300 LP when a monster summoned by your teammate destroys an opponent’s monster by battle.

- **Setup Artist (95 coins)**: Tag only: Once per turn during your turn, when a face-up monster summoned by your teammate activates a monster effect on the field, gain 400 LP.
- **Double Trouble (110 coins)**: Tag only: When you summon a face-up monster of the same Type as a face-up monster summoned by your teammate, those matching monsters gain 300 ATK/DEF until they leave the field or are set face-down. Each monster can gain this bonus once.
- **Payback (100 coins)**: Tag only: Once per turn, when an opponent destroys a monster summoned by your teammate, inflict 500 damage to the opponent.
- **Second Chance (250 coins)**: Tag only: Once per Duel, during your Standby Phase, if you control no monsters, Special Summon 1 eligible monster that your teammate summoned from your GY. Rare shop relic.

Second Chance has a 250-coin base price and 0.10x normal offer weight. Deck affinity boosts are disabled for it. Normal shop pricing and other game/mod weighting rules can still apply; weight is relative, not a fixed 10% chance per shop.

- **Crossfire (100 coins)**: Tag only: Once per turn, during your turn, if monsters summoned by both teammates inflict battle damage to the opponent in the same turn, inflict 600 additional damage.
- **Battle Buddies (110 coins)**: Tag only: Monsters summoned by your teammate inflict piercing battle damage during your turn.
- **Emergency Supplies (120 coins)**: Tag only: Once per Duel, before your normal draw, if your hand is empty and you have enough cards in your Deck, draw 2 additional cards.
- **Backline Support (95 coins)**: Tag only: Once per turn, when you activate a Spell or Trap your teammate Set, gain 500 LP.

- **Tag Tactician (125 coins)**: Tag only: Once per turn, on your turn, when you successfully summon a monster by a method your teammate did not use on their previous team turn (they must have summoned), draw 1 card.
- **Shared Arsenal (100 coins)**: Tag only: Monsters summoned by your teammate gain 500 ATK per card equipped to them.
- **Counterplay (180 coins)**: Tag only: Once per Duel, negate a negatable opponent card effect that targets a face-up monster summoned by your teammate. Uncommon shop relic.
- **Perfect Handoff (90 coins)**: Tag only: Win a duel in which both teammates successfully performed an Extra Deck summon to earn 40 shared coins.

Counterplay has 0.35x normal offer weight with deck boosts disabled. Perfect Handoff tracks both seats’ successful Extra Deck summons in the duel; the host pays 40 coins once only upon victory. It uses private deterministic wide telemetry forwarded by 0.2.69, which is removed before stock campaign progression. Unknown host finish signatures disable the bonus rather than guessing.

## Fusions

The game automatically fuses the pieces when a complete set is owned. All original effects and limits carry over; no new copies or extra multipliers. Unbreakable Bond combines the original eight relics into one inventory entry. Fused relics are not stocked; their sale value follows the stock fusion rules.

- **United Strategy** = United Front + Shared Playbook
- **Resilient Alliance** = Cross-Training + Last Stand Pact
- **Perfect Partnership** = Combined Strength + Helping Hand
- **Guardian Pact** = Covering Fire + Tag Momentum
- **Unbreakable Bond** = United Strategy + Resilient Alliance + Perfect Partnership + Guardian Pact
- **Duelist Synergy** = Setup Artist + Double Trouble
- **Never Alone** = Payback + Second Chance
- **Coordinated Assault** = Crossfire + Battle Buddies
- **Master Strategists** = Tag Tactician + Perfect Handoff

Helping Hand uses the same original-deck material ownership as Combined Strength, once per team turn. Covering Fire and Tag Momentum track the teammate who actually summoned the face-up monster, until it leaves the field or is set face-down. Healing uses normal duel rules.

## Details

The four campaign effects use selected cards only (not the collection or card marks). United Front compares the original monster Type (not Attribute or misprint Type). Cross-Training compares Fusion, Synchro, Xyz and Link, or the original monster Type (e.g. Dragon vs Warrior) among Extra Deck monsters. Each must have at least two cards of its unique leading method or Type. This works even with the base game's Fusion-only pool. Opening bonuses respect the smaller selected Main Deck, Rulebook and Relic Seal. Last Stand respects healing restrictions, Undying Legion, LP caps and fixed-LP relics. Victory coins enter the shared wallet before the normal reward calculation; they do not create a separate reward-breakdown line.

Implementation uses run.json Python rules and the shop eligibility hook. Does not patch game files, modify saved games directly, or add network messages. No bonus in solo, draft, sandbox, relicless or final Tag PvP. The effects are single-copy and do not stack through Magic Mirror. If the live partner scope is missing, effects safely do nothing.

Tested with the installed 0.2.69 Python campaign engine and native OCGCore WASM in isolated fixtures. Verified fusion registration/consumption, fused campaign rewards, shared state, partner Tribute/Synchro effects, one destruction prevention, battle healing, and Tag First Vote 1.0.0 and Tag Packet Compact 1.3.1 compatibility. Also verified the four new effects in native duels, two new fusion recipes, and Second Chance’s 0.1 vs 1.0 actual shop weight. Native 1.4 checks verified piercing counts toward Crossfire, 600 damage once per turn, 500 LP for partner-set cards only (not own-set or hand activations), 2 additional pre-draw cards once per duel, and guest cart purchase consuming both pieces with matching fusion events in both views. Version 1.5 native tests verified different/same summon methods, both-seat Extra Deck marker, two equipment boosts, one targeted chain negation, host-only victory payout and no payout on loss. Tested the full generated script with First Vote and Packet Compact. Live multiplayer testing still needed.





## In-game updates

Install 1.5.1 or later once from GitHub Releases. The game will then find newer tagged releases using the manifest's updateUrl. Open Mods and select Check for updates, or enable automatic updates. Restart after updating and approve any changed executable code when prompted. Both Tag players must use the same mod versions.

## Development

Only the mod source and synthetic regression tests belong in this repository. No game assets, installed runtime, generated Lua, save data or private test fixtures are needed for a release.

Run portable checks with Python 3: `python3 tests/test_relics.py`. With Lua 5.4 installed, check each runtime script with `luac -p relics/<script>.lua`. Build the installable archive using PowerShell 7: `pwsh ./build.ps1`. It writes `dist/TagTeamwork-<version>.zip`.

GitHub Actions builds and publishes the ZIP when a matching version tag (e.g. `v1.5.0`) is pushed. The tag must match `mod.json`; the workflow tests the source, checks package contents and hashes, and does not overwrite an already-published asset.

In the Mods menu, **Copy GitHub link** copies this mod’s latest GitHub release URL. If the clipboard is unavailable, select and copy the displayed link manually.
