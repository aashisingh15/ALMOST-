from __future__ import annotations

import time
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen


@dataclass
class TargetResponse:
    success: bool
    status_code: int | None
    duration_ms: int
    message: str
    content_length: int


class URLTarget:
    """
    Safe HTTP target adapter for ALMOST.

    ALMOST's engine decides WHAT scenario to test.
    This class decides HOW to communicate with the target URL.

    Only use this against applications you own or are
    explicitly authorized to test.
    """

    USER_AGENT = "ALMOST-Failure-Search-Engine/2.0"

    def __init__(self, target_url: str):
        self.target_url = target_url

    # =====================================================
    # VALIDATION
    # =====================================================

    def validate(self) -> dict:
        parsed = urlparse(self.target_url)

        if parsed.scheme not in ("http", "https"):
            return {
                "reachable": False,
                "status_code": None,
                "message": "Target URL must use HTTP or HTTPS.",
            }

        if not parsed.netloc:
            return {
                "reachable": False,
                "status_code": None,
                "message": "Invalid target URL.",
            }

        return {
            "reachable": True,
            "status_code": None,
            "message": "URL format is valid.",
        }

    # =====================================================
    # REQUEST
    # =====================================================

    def request(self, delay_ms: int = 0) -> TargetResponse:

        if delay_ms > 0:
            time.sleep(delay_ms / 1000)

        start = time.perf_counter()

        request = Request(
            self.target_url,
            method="GET",
            headers={
                "User-Agent": self.USER_AGENT,
                "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
                "Cache-Control": "no-cache",
            },
        )

        try:

            with urlopen(
                request,
                timeout=10,
            ) as response:

                body = response.read()

                duration_ms = int(
                    (time.perf_counter() - start) * 1000
                )

                status_code = response.status

                return TargetResponse(
                    success=200 <= status_code < 400,
                    status_code=status_code,
                    duration_ms=duration_ms,
                    message="Target responded successfully.",
                    content_length=len(body),
                )

        except HTTPError as error:

            duration_ms = int(
                (time.perf_counter() - start) * 1000
            )

            return TargetResponse(
                success=False,
                status_code=error.code,
                duration_ms=duration_ms,
                message=f"Target returned HTTP {error.code}.",
                content_length=0,
            )

        except (URLError, TimeoutError, ValueError) as error:

            duration_ms = int(
                (time.perf_counter() - start) * 1000
            )

            return TargetResponse(
                success=False,
                status_code=None,
                duration_ms=duration_ms,
                message=f"Target request failed: {error}",
                content_length=0,
            )

    # =====================================================
    # SCENARIO
    # =====================================================

    def run_scenario(
        self,
        timing_ms: int = 0,
    ) -> dict:

        response = self.request(
            delay_ms=timing_ms
        )

        return {
            "passed": response.success,
            "failure_type": (
                None
                if response.success
                else "TARGET_HTTP_FAILURE"
            ),
            "message": response.message,
            "duration_ms": response.duration_ms,
            "status_code": response.status_code,
            "content_length": response.content_length,
        }