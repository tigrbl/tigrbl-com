"""Contact route for Tigrbl's public website hosts."""

import logging
import os
from typing import Annotated
from urllib.error import URLError
from uuid import UUID

from cursemx_client import RelayClient, RelayError
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints, ValidationError
from starlette.concurrency import run_in_threadpool

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
logger = logging.getLogger(__name__)
MAX_REQUEST_BYTES = 24 * 1024
SITES = {"tigrbl.com": "TIGRBL_COM_CONTACT", "tigrbl.dev": "TIGRBL_DEV_CONTACT"}


class Inquiry(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    submission_id: UUID
    name: Annotated[str, StringConstraints(min_length=1, max_length=160)]
    email: EmailStr
    message: Annotated[str, StringConstraints(min_length=1, max_length=4000)]
    company: Annotated[str, StringConstraints(max_length=160)] = ""


def result(status: int) -> JSONResponse:
    return JSONResponse({"ok": status == 202}, status_code=status, headers={"Cache-Control": "no-store"})


@app.post("/api/forms/contact")
async def contact(request: Request) -> JSONResponse:
    host = request.headers.get("host", "")
    domain = host.removeprefix("www.")
    configured_domain = os.getenv("CONTACT_SITE_DOMAIN")
    prefix = ("CONTACT_SITE" if domain == configured_domain else None) if configured_domain else SITES.get(domain)
    if prefix is None or request.headers.get("origin") != f"https://{host}":
        return result(403)
    if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/json":
        return result(415)

    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_REQUEST_BYTES:
            return result(413)
        body.extend(chunk)
    try:
        inquiry = Inquiry.model_validate_json(body)
    except ValidationError:
        return result(400)
    if inquiry.company:
        return result(400)

    sender = os.getenv(f"{prefix}_FROM")
    recipient = os.getenv(f"{prefix}_TO")
    key = os.getenv(f"{prefix}_RELAY_KEY")
    if not all((sender, recipient, key)):
        return result(503)

    def deliver() -> None:
        RelayClient(key, timeout=8).send(
            sender=sender,
            to=[recipient],
            subject=f"New website inquiry for {domain}",
            text=f"Name: {inquiry.name}\nEmail: {inquiry.email}\n\n{inquiry.message}",
            idempotency_key=f"{domain}-contact-{inquiry.submission_id}",
        )

    try:
        await run_in_threadpool(deliver)
    except (RelayError, URLError, TimeoutError, ValueError) as error:
        logger.warning("Contact delivery failed for %s (%s)", domain, type(error).__name__)
        return result(503)
    return result(202)
