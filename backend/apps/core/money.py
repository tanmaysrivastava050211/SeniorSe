"""Integer paise <-> rupee conversion helpers.

Hard Rule #7: All money is stored as integers in paise (₹1 = 100 paise).
Never use floats for money.
"""

from decimal import Decimal, InvalidOperation


def rupees_to_paise(rupees: int | str | Decimal) -> int:
    """Convert a rupee amount (int, numeric string, or Decimal) to integer paise."""
    if isinstance(rupees, float):
        raise TypeError("Never use float for money; pass int, str, or Decimal.")
    if isinstance(rupees, int):
        if rupees < 0:
            raise ValueError("Amount cannot be negative.")
        return rupees * 100
    try:
        dec = Decimal(str(rupees))
    except InvalidOperation as exc:
        raise ValueError(f"Invalid rupee value: {rupees!r}") from exc
    if dec < 0:
        raise ValueError("Amount cannot be negative.")
    paise_dec = dec * Decimal("100")
    if paise_dec != paise_dec.to_integral_value():
        raise ValueError("Rupee value has more than 2 decimal places.")
    return int(paise_dec)


def paise_to_rupees_str(paise: int) -> str:
    """Format integer paise as an Indian rupee string (e.g. 150000 -> '₹1,500')."""
    if not isinstance(paise, int) or isinstance(paise, bool):
        raise TypeError("Paise must be an integer.")
    if paise < 0:
        raise ValueError("Paise cannot be negative.")
    whole_rupees, remainder_paise = divmod(paise, 100)
    formatted_whole = _format_indian_number(whole_rupees)
    if remainder_paise == 0:
        return f"₹{formatted_whole}"
    return f"₹{formatted_whole}.{remainder_paise:02d}"


def _format_indian_number(num: int) -> str:
    """Format non-negative integer using Indian numbering system (e.g. 1,50,000)."""
    s = str(num)
    if len(s) <= 3:
        return s
    last_three = s[-3:]
    rest = s[:-3]
    groups: list[str] = []
    while len(rest) > 2:
        groups.append(rest[-2:])
        rest = rest[:-2]
    if rest:
        groups.append(rest)
    groups.reverse()
    return ",".join(groups) + "," + last_three
