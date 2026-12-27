"""Tag Teamwork: deterministic, host-authoritative rules using the game's mod API.
No engine patches, global mutable state, disk writes, network or RNG.
"""
from collections import Counter

PREFIX = "tag_teamwork_"
EXTRA_BITS = (0x40, 0x2000, 0x800000, 0x4000000)
EXTRA_MASK = sum(EXTRA_BITS)

def _selected(run, cards):
    pool = run.get("pool", [])
    selected = run.get("selected", [])
    if not isinstance(pool, list) or not isinstance(selected, list):
        return None
    out = []
    for index in selected:
        if type(index) is not int or not 0 <= index < len(pool):
            return None
        card = cards.get(pool[index])
        if not isinstance(card, dict) or not isinstance(card.get("data"), dict):
            return None
        out.append(card)
    return out

def _kind(card):
    return int(card["data"].get("type") or 0)

def _dominant(counts, minimum):
    top = counts.most_common(2)
    if not top or top[0][1] < minimum:
        return None
    if len(top) > 1 and top[0][1] == top[1][1]:
        return None
    return top[0][0]

def _main_race(deck):
    monsters = [card for card in deck if _kind(card) & 1 and not _kind(card) & EXTRA_MASK]
    if len(monsters) < 5:
        return None
    races = Counter(int(card["data"].get("race") or 0) for card in monsters)
    races.pop(0, None)
    return _dominant(races, 1)

def _extra_type(deck):
    counts = Counter(bit for card in deck for bit in EXTRA_BITS if _kind(card) & bit)
    return _dominant(counts, 2)

def _extra_race(deck):
    counts = Counter(int(card["data"].get("race") or 0) for card in deck if _kind(card) & EXTRA_MASK)
    counts.pop(0, None)
    return _dominant(counts, 2)

def _playbook(deck, cards):
    names = set()
    for card in deck:
        if _kind(card) & 6 and not _kind(card) & 1:
            alias = int(card["data"].get("alias") or 0)
            name = cards.get(alias, card).get("name")
            if name:
                names.add(name.casefold())
    return names

def _different(a, b):
    return a is not None and b is not None and a != b

def _pair(run):
    # The Tag campaign establishes this partner scope during each seat's
    # prepare/finish call. Missing or changed interfaces safely give no bonus.
    import relic_affinity
    partner = getattr(relic_affinity, "TAG_PARTNER", None)
    if (not isinstance(partner, dict) or run.get("history_mode") != "tag"
            or partner.get("history_mode") != "tag"
            or run.get("tag_seat") not in (0, 1)
            or partner.get("tag_seat") != 1 - run["tag_seat"]
            or run.get("challenge_level") == -1
            or partner.get("challenge_level") == -1):
        return None
    return partner

def _owns(run, key):
    # Shared relics only. No duplicate-copy or Magic Mirror multiplier.
    import relic_fusions
    return relic_fusions.have(run.get("artifacts") or [], PREFIX + key)

def apply(run, info):
    partner = _pair(run)
    if partner is None:
        return
    when = info.get("when")
    import campaign as game
    import content
    import approved_relics as ar
    # Keep duel-time suppression conservative: the tag engine merges
    # both seats' boss curses. Don't add a bonus if either has Relic Seal.
    if when == "duel_start":
        if not _owns(run, "cross_training"):
            return
        if any("relic_seal" in (r.get("curses") or []) for r in (run, partner)):
            return
        if ar.has(run, "rulebook") or ar.has(partner, "rulebook"):
            return
    elif when == "duel_won":
        # TagCampaign.finish keeps the host's wallet and LP. Grant once
        # on seat zero, never once per connected player.
        if run["tag_seat"] != 0 or not info.get("won"):
            return
    else:
        return

    cards = getattr(game, "BY_ID", {})
    if when == "duel_start":
        first, second = _selected(run, cards), _selected(partner, cards)
        if first is None or second is None:
            return
        if (_different(_extra_type(first), _extra_type(second))
                or _different(_extra_race(first), _extra_race(second))):
            hand = int(info["hand"])
            main_limit = min(sum(not _kind(c) & EXTRA_MASK for c in d) for d in (first, second))
            # Never reduce an existing opening-size modifier, exceed the
            # game's hard maximum, or draw beyond the smaller selected deck.
            info["hand"] = max(hand, min(60, main_limit, hand + 1))
        return

    # Victory rules run before the built-in payout and healing. They only
    # modify the current host run, which the game then syncs to both players.
    gold = 0
    first, second = _selected(run, cards), _selected(partner, cards)
    if first is not None and second is not None:
        if _owns(run, "united_front") and _different(_main_race(first), _main_race(second)):
            gold += 20
        if _owns(run, "shared_playbook") and len(_playbook(first, cards) & _playbook(second, cards)) >= 3:
            gold += 15
    if _owns(run, "perfect_handoff"):
        from mods.tag_teamwork import hooks as teamwork_hooks
        if teamwork_hooks.HANDOFF_QUALIFIED:
            gold += 40
    if gold:
        run["gold"] = min(int(getattr(content, "MAX_COINS", 999999)), run["gold"] + gold)
    if _owns(run, "last_stand") and 0 < run["lp"] <= 2000 and ar.can_heal(run, between=True):
        cap = (4000 if run.get("challenge_level", 0) >= 4 else 8000) + 2000 * ar.copies(run, "ankh")
        # These effects set fixed starting LP on the next duel; avoid
        # promising healing that will immediately disappear.
        if ar.has(run, "sudden_death") or ar.has(run, "glass_shard"):
            return
        healed = max(0, min(int(800 * ar.heal_scale(run)), cap - run["lp"]))
        run["lp"] += healed

