"""Generate synthetic (request -> bullets) pairs for fine-tuning the summariser.

    python scripts/make_synthetic_pairs.py --count 200 --out data/synthetic_pairs.jsonl

Each line: {"input": <prompt exactly as the service sends it>, "target": "- Label: text\\n..."}.
Targets come from the deterministic formatter, so they always pass the number guardrail.
Empty fields are left out of the target; the service adds "Not specified" entries itself.
"""
import argparse
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.fields import FIELDS, normalise_request  # noqa: E402
from app.formatter import templated_bullets  # noqa: E402
from app.prompting import build_prompt  # noqa: E402

PRODUCTS = ["Pot", "Vase", "Diya", "Planter", "Pitcher", "Bowl", "Wall plate", "Cup set", "Tea set", "Lamp shade"]
MATERIALS = ["Clay", "Terracotta", "Ceramic", "Stoneware", "Black clay"]
SIZES = ["8 cm", "10 cm", "12 inch", "15 inch", "18 inch tall", "20 inch", "25 cm", "30 cm wide", "Small", "Large"]
COLOURS = ["cobalt blue", "burnt orange", "cream and gold", "matte black", "warm grey", "ivory white", "green and brown"]
STYLES = ["Rustic", "Minimalist", "Traditional, floral", "Modern, geometric", "Mandala motifs", "Carved tribal"]
INSTRUCTIONS = ["Add a small drainage hole", "Gift for mother, wrap nicely", "Food-safe glaze inside",
                "Keep the handle thin", "Include name Ananya on base", ""]
CITIES = [("Jaipur", "Rajasthan"), ("Pune", "Maharashtra"), ("Hyderabad", "Telangana"), ("Chennai", "Tamil Nadu"),
          ("Kolkata", "West Bengal"), ("Lucknow", "Uttar Pradesh"), ("Madurai", "Tamil Nadu")]
LANGUAGES = ["English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali", "Gujarati"]
DATES = ["12 March 2026", "3 April 2026", "20 December 2026", "1 February 2027", "15 January 2027"]
BUDGETS = ["500", "800", "1200", "1500", "2500", "4000"]


def random_request(rng: random.Random) -> dict:
    city, state = rng.choice(CITIES)
    req = {
        "product": rng.choice(PRODUCTS),
        "size": rng.choice(SIZES),
        "material": rng.choice(MATERIALS),
        "colours": rng.choice(COLOURS),
        "style": rng.choice(STYLES),
        "special_instructions": rng.choice(INSTRUCTIONS),
        "reference_images": str(rng.choice([0, 0, 1, 2, 3])),
        "budget": rng.choice(BUDGETS),
        "deadline": rng.choice(DATES),
        "customer_language": rng.choice(LANGUAGES),
        "delivery_city": city,
        "delivery_state": state,
    }
    # Blank out some fields so the model also sees requests with missing info.
    for key in ("size", "deadline", "colours", "special_instructions"):
        if rng.random() < 0.15:
            req[key] = ""
    return req


def make_pair(raw: dict) -> dict:
    req = normalise_request(raw)
    bullets = [b for b in templated_bullets(req) if b.label != "Not specified"]
    target = "\n".join(f"- {b.render()}" for b in bullets)
    return {"input": build_prompt(req), "target": target}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=200)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--out", default="data/synthetic_pairs.jsonl")
    args = parser.parse_args()

    rng = random.Random(args.seed)
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        for _ in range(args.count):
            fh.write(json.dumps(make_pair(random_request(rng)), ensure_ascii=False) + "\n")
    print(f"Wrote {args.count} pairs to {args.out} ({len(FIELDS)} fields per request)")


if __name__ == "__main__":
    main()
