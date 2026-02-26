"""LLM service - Gemini (free tier) or Ollama."""
import time

import httpx
from config import get_settings


class LLMService:
    """Generate responses using Gemini API or Ollama."""

    def __init__(self):
        self.settings = get_settings()

    def generate(self, prompt: str) -> str:
        if self.settings.llm_type == "ollama":
            return self._generate_ollama(prompt)
        return self._generate_gemini(prompt)

    def _generate_gemini(self, prompt: str) -> str:
        api_key = self.settings.gemini_api_key
        if not api_key:
            return "Error: GEMINI_API_KEY is not set. Add it to .env or use Ollama (LLM_TYPE=ollama)."
        model = self.settings.gemini_model
        url = f"https://generativelanguage.googleapis.com/v1/models/{model}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 1024},
        }
        last_error = ""
        for attempt in range(3):
            with httpx.Client(timeout=60.0) as client:
                r = client.post(url, json=payload)
                if r.status_code == 404:
                    return (
                        f"Gemini model '{self.settings.gemini_model}' not found (404). "
                        "Try setting GEMINI_MODEL=gemini-1.5-flash or gemini-1.5-pro in .env"
                    )
                if r.status_code == 429:
                    last_error = (
                        "Gemini rate limit (429). Free tier has limited requests per minute. "
                        "Wait a minute and try again, or use Ollama (LLM_TYPE=ollama in .env)."
                    )
                    if attempt < 2:
                        time.sleep(5 + attempt * 10)  # 5s, then 15s
                        continue
                    return last_error
                r.raise_for_status()
                data = r.json()
            try:
                return data["candidates"][0]["content"]["parts"][0]["text"]
            except (KeyError, IndexError):
                return "Sorry, I could not generate a response."
        return last_error or "Sorry, I could not generate a response."

    def _generate_ollama(self, prompt: str) -> str:
        url = f"{self.settings.ollama_base_url.rstrip('/')}/api/generate"
        payload = {"model": self.settings.ollama_model, "prompt": prompt, "stream": False}
        try:
            with httpx.Client(timeout=120.0) as client:
                r = client.post(url, json=payload)
                r.raise_for_status()
                data = r.json()
            return data.get("response", "No response.")
        except Exception as e:
            return f"Ollama error: {e}. Is Ollama running at {self.settings.ollama_base_url}?"
