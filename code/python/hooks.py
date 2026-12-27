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
))

def on_relic_allowed(run, key):
    if key in KEYS and (run.get("history_mode") != "tag" or run.get("challenge_level") == -1):
        return False
