"""Prompts and built-in knowledge-base for the SeniorSe student campus assistant."""

KNOWLEDGE_BASE = [
    {
        "keywords": ["handover", "code", "otp", "pickup"],
        "response": (
            "The 6-digit Handover Code protects both buyer and seller. "
            "When you purchase an item, SeniorSe holds your payment safely in escrow. "
            "You give the 6-digit code to the seller ONLY after meeting on campus and "
            "checking the item condition. Once the seller enters your code, "
            "the order completes and payout releases."
        ),
    },
    {
        "keywords": ["sell", "listing", "list", "upload"],
        "response": (
            "To sell an item: Tap '+ Sell an Item', select your category, add details, "
            "condition, and photos. You can use our AI fair-price tool to get an instant "
            "recommended selling price based on item age. Your listing will only be visible "
            "to students in your verified college."
        ),
    },
    {
        "keywords": ["commission", "fee", "cost", "charge"],
        "response": (
            "SeniorSe charges a standard 5% platform commission on completed sales, "
            "which is automatically deducted from the seller payout. Listings and "
            "browsing are 100% free for all verified students."
        ),
    },
    {
        "keywords": ["dispute", "refund", "return", "problem", "broken", "scam"],
        "response": (
            "If an item is not as described, the buyer can raise a dispute within "
            "the 24-hour window following physical handover. Our campus moderators will "
            "inspect the order details and issue a full refund if misrepresented."
        ),
    },
    {
        "keywords": ["chat", "whatsapp", "call", "phone", "contact", "message"],
        "response": (
            "To eliminate spam, scams, and commission bypass, SeniorSe operates as a "
            "direct checkout marketplace like Amazon and Flipkart. All item details are "
            "listed upfront, and purchases are backed by 100% escrow protection."
        ),
    },
    {
        "keywords": ["college", "email", "domain", "imsec", "signup", "login"],
        "response": (
            "Only students with a verified college email (such as @imsec.ac.in, @iitb.ac.in, "
            "or @coep.ac.in) can access SeniorSe. Every campus has its own isolated "
            "marketplace so you only trade with peers on your campus."
        ),
    },
]

DEFAULT_FALLBACK = (
    "I'm your SeniorSe campus assistant! I can help you with creating listings, "
    "understanding our 6-digit handover code escrow protection, seller payouts, refunds, "
    "and campus dispute resolution. How can I help you today?"
)


def get_assistant_response(query: str) -> str:
    """Intelligent offline keyword and intent matching with campus knowledge-base."""
    lower_query = query.lower()
    for item in KNOWLEDGE_BASE:
        if any(kw in lower_query for kw in item["keywords"]):
            return item["response"]
    return DEFAULT_FALLBACK
