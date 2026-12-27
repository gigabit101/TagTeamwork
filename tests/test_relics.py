"""Portable tests: no installed game, user data or external dependencies."""
from pathlib import Path
import json
import runpy
import sys
import types
import unittest

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "tag_teamwork_"
DEFS = json.loads((ROOT / "relics.json").read_text(encoding="utf-8"))["add"]
BY_KEY = {r["key"]: r for r in DEFS}
RECIPES = {key: r["fused_from"] for key, r in BY_KEY.items() if "fused_from" in r}
BASES = set(BY_KEY) - set(RECIPES)

def key(name):
    return PREFIX + name

def have(owned, target):
    return target in owned or any(
        target in pieces and have(owned, fused)
        for fused, pieces in RECIPES.items()
    )

class Relics(unittest.TestCase):
    def test_manifest_and_runtime_files(self):
        m = json.loads((ROOT / "mod.json").read_text(encoding="utf-8"))
        self.assertEqual(m["id"], "tag-teamwork")
        self.assertRegex(m["version"], r"^\d+\.\d+\.\d+$")
        self.assertEqual(len(BY_KEY), len(DEFS))
        self.assertEqual(len(BASES), 16)
        self.assertEqual(len(RECIPES), 8)
        self.assertTrue(all(k.startswith(PREFIX) for k in BY_KEY))
        lua_files = {f.stem for f in (ROOT / "relics").glob("*.lua")}
        campaign_only = {key(x) for x in (
            "united_front", "cross_training", "shared_playbook", "last_stand",
            "united_strategy", "resilient_alliance"
        )}
        self.assertEqual(lua_files, set(BY_KEY) - campaign_only)
        for file in [ROOT / "code/python/hooks.py", ROOT / "rules/teamwork.py"]:
            compile(file.read_text(encoding="utf-8"), str(file), "exec")
        rules = json.loads((ROOT / "run.json").read_text(encoding="utf-8"))["rules"]
        self.assertEqual({r["when"] for r in rules}, {"duel_start", "duel_won"})

    def test_fusion_graph(self):
        def expand(k, seen=()):
            self.assertNotIn(k, seen, "fusion cycle")
            if k not in RECIPES:
                self.assertIn(k, BASES)
                return [k]
            self.assertGreaterEqual(len(RECIPES[k]), 2)
            return [base for child in RECIPES[k] for base in expand(child, seen + (k,))]
        for k in RECIPES:
            self.assertNotIn("price", BY_KEY[k], "game must derive fusion sale price")
            bases = expand(k)
            self.assertEqual(len(bases), len(set(bases)), "duplicate effect")
        self.assertEqual(len(expand(key("unbreakable_bond"))), 8)
        self.assertEqual(set(expand(key("coordinated_assault"))), {key("crossfire"), key("battle_buddies")})
        self.assertEqual(set(expand(key("never_alone"))), {key("second_chance"), key("payback")})

    def test_eligibility(self):
        hooks = runpy.run_path(str(ROOT / "code/python/hooks.py"))
        self.assertEqual(hooks["KEYS"], set(BY_KEY))
        allowed = hooks["on_relic_allowed"]
        for k in BY_KEY:
            self.assertIsNone(allowed({"history_mode": "tag", "challenge_level": 0}, k))
            self.assertIs(allowed({"history_mode": "solo"}, k), False)
            self.assertIs(allowed({"history_mode": "tag", "challenge_level": -1}, k), False)
        self.assertIsNone(allowed({"history_mode": "solo"}, "unrelated"))

    def test_recipe_owns_logic(self):
        fixture = types.ModuleType("relic_fusions")
        fixture.have = have
        old = sys.modules.get("relic_fusions")
        sys.modules["relic_fusions"] = fixture
        try:
            rules = runpy.run_path(str(ROOT / "rules/teamwork.py"))
            owns = rules["_owns"]
            run = {"artifacts": [key("unbreakable_bond")]}
            for base in ("united_front", "cross_training", "shared_playbook", "last_stand"):
                self.assertTrue(owns(run, base))
            self.assertFalse(owns(run, "second_chance"))
            self.assertFalse(owns({"artifacts": []}, "last_stand"))
        finally:
            if old is None:
                del sys.modules["relic_fusions"]
            else:
                sys.modules["relic_fusions"] = old

    def test_rare_relic_is_preserved(self):
        weights = json.loads((ROOT / "weights.json").read_text(encoding="utf-8"))["relics"]
        self.assertEqual(BY_KEY[key("second_chance")]["price"], 250)
        self.assertEqual(weights[key("second_chance")], {"weight": 0.1, "deck": False})
        self.assertEqual(set(weights), {key("second_chance")})

if __name__ == "__main__":
    unittest.main()
