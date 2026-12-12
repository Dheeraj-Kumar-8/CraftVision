from app.guardrail import extract_numbers, numbers_match


def test_matching_dimension_passes():
    assert numbers_match("Size: 18 inch tall", "18 inch tall")


def test_wrong_dimension_fails():
    assert not numbers_match("Size: 20 inch tall", "18 inch tall")


def test_thousands_separator_matches_plain_number():
    assert numbers_match("Budget: ₹1500", "1,500")
    assert extract_numbers("1,50,000") == {"150000"}
    assert extract_numbers("1,500,000") == {"1500000"}


def test_date_in_slash_format_matches_long_form():
    assert numbers_match("Deadline: 12 March 2026", "12/03/2026")


def test_invented_date_fails():
    assert not numbers_match("Deadline: 13 March 2026", "12/03/2026")


def test_list_of_numbers_is_split():
    assert extract_numbers("10,20") == {"10", "20"}


def test_no_numbers_always_passes():
    assert numbers_match("Colours: cream and blue", "")
