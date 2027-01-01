"""Tests for integer paise <-> rupee helpers."""

from decimal import Decimal

import pytest

from apps.core.money import paise_to_rupees_str, rupees_to_paise


def test_rupees_to_paise_integers_and_strings() -> None:
    assert rupees_to_paise(0) == 0
    assert rupees_to_paise(1500) == 150000
    assert rupees_to_paise("39") == 3900
    assert rupees_to_paise("199.50") == 19950
    assert rupees_to_paise(Decimal("25.75")) == 2575


def test_rupees_to_paise_rejects_floats_and_negatives() -> None:
    with pytest.raises(TypeError):
        rupees_to_paise(19.99)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        rupees_to_paise(-10)
    with pytest.raises(ValueError):
        rupees_to_paise("10.999")


def test_paise_to_rupees_str_indian_formatting() -> None:
    assert paise_to_rupees_str(0) == "₹0"
    assert paise_to_rupees_str(3900) == "₹39"
    assert paise_to_rupees_str(150000) == "₹1,500"
    assert paise_to_rupees_str(15000000) == "₹1,50,000"
    assert paise_to_rupees_str(19950) == "₹199.50"
