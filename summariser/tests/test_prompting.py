from app.prompting import build_prompt, parse_bullets
from app.fields import normalise_request
from tests.fakes import GOOD_REQUEST


def test_prompt_starts_with_required_prefix_and_lists_fields():
    prompt = build_prompt(normalise_request(GOOD_REQUEST))
    assert prompt.startswith("summarize into short bullet points:")
    assert "Size: 18 inch tall" in prompt.split("Request:")[1]


def test_single_field_prompt_contains_only_that_field():
    prompt = build_prompt(normalise_request(GOOD_REQUEST), only_key="size")
    assert "Size: 18 inch tall" in prompt
    assert "Budget: 1500" not in prompt


def test_parse_handles_dashes_numbers_and_junk():
    raw = "- Size: 18 inch tall\n2. Budget: ₹1500\nnot a bullet\n* Product: Planter"
    assert parse_bullets(raw) == {"size": "18 inch tall", "budget": "₹1500", "product": "Planter"}


def test_parse_keeps_first_occurrence_of_duplicate_label():
    assert parse_bullets("- Size: 10 cm\n- Size: 20 cm") == {"size": "10 cm"}


def test_echoed_prompt_markers_are_removed_from_values():
    raw = "Product: Terracotta planter Bullets:\nMaterial: Terracotta Bullets:"
    assert parse_bullets(raw) == {"product": "Terracotta planter", "material": "Terracotta"}


def test_one_line_model_output_is_split_on_labels():
    raw = "Request: Product: Terracotta planter Size: 18 inch tall Budget: ₹1500"
    assert parse_bullets(raw) == {"product": "Terracotta planter", "size": "18 inch tall", "budget": "₹1500"}
