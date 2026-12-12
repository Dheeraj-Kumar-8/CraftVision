from app.summarizer import Summariser
from app.t5 import ModelUnavailable
from tests.fakes import FakeModel, GOOD_REQUEST

GOOD_OUTPUT = "\n".join([
    "- Product: Terracotta planter",
    "- Size: 18 inch tall",
    "- Material: Terracotta",
    "- Colours: Burnt orange, cream",
    "- Style: Rustic, carved floral",
    "- Instructions: Add a small drainage hole",
    "- Reference images: 2 image(s)",
    "- Budget: ₹1500",
    "- Deadline: 12 March 2026",
    "- Customer language: Hindi",
    "- Location: Jaipur, Rajasthan",
])


def bullet_for(result, label):
    return next(b for b in result["bullets"] if b["label"] == label)


def test_good_model_output_is_used_as_is():
    s = Summariser(FakeModel(GOOD_OUTPUT))
    r = s.summarise(GOOD_REQUEST)
    assert r["source"] == "t5"
    assert bullet_for(r, "Size")["text"] == "18 inch tall"
    assert r["missing_info"] == []
    assert r["language"] == "en"
    assert r["title"] == "Terracotta planter · Terracotta"


def test_bad_number_is_regenerated_from_its_field_alone():
    def respond(prompt):
        if "Request:" in prompt:  # full-request call: wrong deadline
            return GOOD_OUTPUT.replace("12 March 2026", "13 March 2026")
        return "- Deadline: 12 March 2026"  # single-field retry is correct
    model = FakeModel(respond)
    r = Summariser(model).summarise(GOOD_REQUEST)
    assert bullet_for(r, "Deadline")["text"] == "12 March 2026"
    assert r["source"] == "t5"
    assert any("Deadline: 12 March 2026" in c and "Request:" not in c for c in model.calls)


def test_still_bad_after_retry_falls_back_to_template():
    def respond(prompt):
        if "Request:" in prompt:  # full-request call: wrong size
            return GOOD_OUTPUT.replace("18 inch tall", "30 inch tall")
        if "Size: 18 inch tall" in prompt:  # single-field retry for size is still wrong
            return "- Size: 30 inch tall"
        return GOOD_OUTPUT  # other single-field retries are not needed
    r = Summariser(FakeModel(respond)).summarise(GOOD_REQUEST)
    assert bullet_for(r, "Size")["text"] == "18 inch tall"
    assert r["source"] == "t5+template"


def test_model_down_gives_templated_bullets_and_marks_source():
    r = Summariser(FakeModel(available=False)).summarise(GOOD_REQUEST)
    assert r["source"] == "template"
    assert bullet_for(r, "Budget")["text"] == "₹1500"


def test_model_raising_mid_call_is_treated_as_unavailable():
    r = Summariser(FakeModel(GOOD_OUTPUT, raise_error=True)).summarise(GOOD_REQUEST)
    assert r["source"] == "template"


def test_empty_fields_become_not_specified_and_missing_info():
    req = {**GOOD_REQUEST, "size": "", "deadline": ""}
    r = Summariser(FakeModel(available=False)).summarise(req)
    assert "Not specified: size" in r["missing_info"]
    assert "Not specified: deadline" in r["missing_info"]
    assert {"label": "Not specified", "text": "deadline"} in r["bullets"]


def test_long_model_bullet_is_clipped_to_twelve_words():
    long_line = "- Style: " + " ".join(f"word{i}" for i in range(25))
    r = Summariser(FakeModel(long_line)).summarise(GOOD_REQUEST)
    for b in r["bullets"]:
        assert len((b["label"] + " " + b["text"]).split()) <= 12


def test_cache_avoids_second_model_call_for_same_request():
    model = FakeModel(GOOD_OUTPUT)
    s = Summariser(model)
    first = s.summarise(GOOD_REQUEST)
    calls_after_first = len(model.calls)
    second = s.summarise(GOOD_REQUEST)
    assert first["cached"] is False and second["cached"] is True
    assert len(model.calls) == calls_after_first


def test_template_results_are_not_cached():
    model = FakeModel(available=False)
    s = Summariser(model)
    s.summarise(GOOD_REQUEST)
    assert s.summarise(GOOD_REQUEST)["cached"] is False


def test_missing_model_bullet_goes_straight_to_template_without_retry():
    # Model returns only Size. Other fields are not retried, they use the template.
    model = FakeModel("- Size: 18 inch tall")
    r = Summariser(model).summarise(GOOD_REQUEST)
    assert len(model.calls) == 1, "no per-field retries for bullets the model did not produce"
    assert bullet_for(r, "Budget")["text"] == "₹1500"
    assert r["source"] == "t5+template"
