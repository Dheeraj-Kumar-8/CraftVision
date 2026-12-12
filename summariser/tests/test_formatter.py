from app.fields import FIELDS, normalise_request
from app.formatter import clip_to_words, Bullet, templated_bullet, templated_bullets, missing_fields
from tests.fakes import GOOD_REQUEST

SPEC = {f.key: f for f in FIELDS}


def test_bullets_are_capped_at_twelve_words_including_label():
    b = clip_to_words(Bullet("Style", " ".join(f"w{i}" for i in range(30))))
    assert len((b.label + " " + b.text).split()) <= 12


def test_empty_field_is_not_specified():
    b = templated_bullet(SPEC["deadline"], "")
    assert (b.label, b.text) == ("Not specified", "deadline")


def test_reference_images_zero_means_none_not_missing():
    assert templated_bullet(SPEC["reference_images"], "0").text == "None"
    assert templated_bullet(SPEC["reference_images"], "2").text == "2 image(s)"


def test_budget_gets_rupee_sign():
    assert templated_bullet(SPEC["budget"], "1500").text == "₹1500"


def test_normalise_builds_location_and_free_text():
    req = normalise_request({"delivery_city": "Pune", "delivery_state": "Maharashtra", "free_text": "Gift for mom"})
    assert req["location"] == "Pune, Maharashtra"
    assert req["special_instructions"] == "Gift for mom"


def test_normalise_joins_lists_and_collapses_whitespace():
    req = normalise_request({"colours": ["Blue", "White"], "style": "Modern\n  look"})
    assert req["colours"] == "Blue, White"
    assert req["style"] == "Modern look"


def test_missing_fields_lists_only_empty_ones():
    req = normalise_request({**GOOD_REQUEST, "size": "", "deadline": ""})
    assert set(missing_fields(req)) == {"Not specified: size", "Not specified: deadline"}


def test_templated_bullets_cover_every_field_in_order():
    bullets = templated_bullets(normalise_request(GOOD_REQUEST))
    assert len(bullets) == len(FIELDS)
    assert bullets[1].label == "Size"
