import re


def parse_thinking(text: str) -> tuple[str, str]:
    """Extract <thinking> blocks and return (thinking_text, clean_text)."""
    pattern = re.compile(r"<thinking>(.*?)</thinking>", re.DOTALL)
    thinking_parts = pattern.findall(text)
    thinking = "\n".join(t.strip() for t in thinking_parts)
    clean_text = pattern.sub("", text).strip()
    return thinking, clean_text
