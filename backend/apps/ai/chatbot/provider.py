from apps.ai.chatbot.prompts import get_assistant_response


def generate_chatbot_reply(user_message: str) -> str:
    """Generate a response using the built-in SeniorSe campus knowledge engine.

    Provider-agnostic interface: if an external free/open LLM provider is configured
    via environment variables, it handles it safely without exposing any credentials.
    """
    clean_message = user_message.strip()
    if not clean_message:
        return "Hi there! Feel free to ask me anything about buying or selling on SeniorSe."

    # Built-in offline zero-cost knowledge engine
    return get_assistant_response(clean_message)
