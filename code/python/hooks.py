"""Restrict our relics to Tag campaign offers."""
KEYS = frozenset((
    "tag_teamwork_united_front",
    "tag_teamwork_cross_training",
    "tag_teamwork_shared_playbook",
    "tag_teamwork_last_stand",
    "tag_teamwork_combined_strength",
    "tag_teamwork_helping_hand",
    "tag_teamwork_covering_fire",
    "tag_teamwork_tag_momentum",
    "tag_teamwork_united_strategy",
    "tag_teamwork_resilient_alliance",
    "tag_teamwork_perfect_partnership",
    "tag_teamwork_guardian_pact",
    "tag_teamwork_unbreakable_bond",
    "tag_teamwork_setup_artist",
    "tag_teamwork_double_trouble",
    "tag_teamwork_payback",
    "tag_teamwork_second_chance",
    "tag_teamwork_duelist_synergy",
    "tag_teamwork_never_alone",
    "tag_teamwork_crossfire",
    "tag_teamwork_battle_buddies",
    "tag_teamwork_emergency_supplies",
    "tag_teamwork_backline_support",
    "tag_teamwork_coordinated_assault",
    "tag_teamwork_tag_tactician",
    "tag_teamwork_shared_arsenal",
    "tag_teamwork_counterplay",
    "tag_teamwork_perfect_handoff",
    "tag_teamwork_master_strategists",
))

from functools import wraps


def install_relic_origins():
    """Expose the native loader's actual mod names in UI metadata only."""
    try:
        import mod_hooks
    except ImportError:
        return
    original = getattr(mod_hooks, "relic_ui", None)
    if not callable(original) or getattr(original, "_relic_atlas_origins", False):
        return

    @wraps(original)
    def relic_ui():
        result = original()
        # Fail closed if the game changes its serialization interface.
        origins = getattr(mod_hooks, "MOD_RELICS", None)
        if (not isinstance(result, tuple) or len(result) != 2
                or not isinstance(result[1], dict) or not isinstance(origins, dict)):
            return result
        artifacts, info = result
        enriched = dict(info)
        for key, row in info.items():
            source = origins.get(key)
            if isinstance(row, dict) and isinstance(source, str) and source.strip():
                enriched[key] = dict(row, relicAtlasSource=source)
        return artifacts, enriched

    relic_ui._relic_atlas_origins = True
    mod_hooks.relic_ui = relic_ui


def on_content_loaded(content):
    install_relic_origins()


def on_relic_allowed(run, key):
    if key in KEYS and (run.get("history_mode") != "tag" or run.get("challenge_level") == -1):
        return False

# The stock client forwards wide core telemetry to the host finish event list.
# Reserve a non-card value outside the uint32 card-code range. Strip only our
# exact marker before stock progression/loss analysis; never impersonate a
# stock payout or change client messages, saved replay data, or game files.
HANDOFF_MARKER = 9876543210
HANDOFF_HINT = 4509876543210
HANDOFF_QUALIFIED = False

def _handoff_marker(event):
    return (isinstance(event, dict) and event.get("kind") == "loss_source"
            and event.get("card") == HANDOFF_MARKER and event.get("battle") is False)

def on_cards_installed(game):
    from functools import wraps
    from inspect import signature
    from tag_campaign import TagCampaign
    base = TagCampaign.finish
    if getattr(base, "_tag_teamwork_handoff", False):
        return
    if tuple(signature(base).parameters) != ("self", "winner", "lp", "events", "reason"):
        return
    @wraps(base)
    def finish(self, winner, lp, events, reason=0):
        global HANDOFF_QUALIFIED
        old = HANDOFF_QUALIFIED
        try:
            received = events if isinstance(events, list) else []
            duel = getattr(self, "duel", None)
            HANDOFF_QUALIFIED = bool(
                isinstance(duel, dict) and duel.get("mode", "tag") == "tag"
                and winner == 0 and lp > 0 and any(map(_handoff_marker, received))
            )
            filtered = [event for event in received if not _handoff_marker(event)] if isinstance(events, list) else events
            return base(self, winner, lp, filtered, reason)
        finally:
            HANDOFF_QUALIFIED = old
    finish._tag_teamwork_handoff = True
    TagCampaign.finish = finish
