"""
Settings read from environment variables.

python-dotenv loads backend/.env into the environment at startup, so values
can live in that file during development. The API key is only ever read
here, on the server; it is never sent to the frontend.
"""

import os

from dotenv import load_dotenv

load_dotenv()


def get_openai_api_key() -> str | None:
    return os.getenv("OPENAI_API_KEY") or None


def get_openai_model() -> str | None:
    return os.getenv("OPENAI_MODEL") or None
