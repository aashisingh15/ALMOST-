from __future__ import annotations

from dataclasses import dataclass, asdict
from itertools import permutations
from typing import Any
import time
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError

from target_app.app import run_scenario
from url_target import URLTarget

# =========================================================
# SCENARIO
# =========================================================

@dataclass
class Scenario:
    """
    One point in ALMOST's failure space.

    Four dimensions are explored:

        INPUT x TIMING x ORDER x LOAD
    """

    input_data: dict[str, Any]
    timing_ms: int
    execution_order: list[str]
    load: int


# =========================================================
# EXECUTION RESULT
# =========================================================

@dataclass
class ExecutionResult:
    passed: bool
    failure_type: str | None
    message: str
    duration_ms: int


# =========================================================
# ALMOST ENGINE
# =========================================================

class AlmostEngine:

    def __init__(self) -> None:
        self.results: list[dict[str, Any]] = []

    # =====================================================
    # URL VALIDATION
    # =====================================================

    def validate_url(self, target_url: str) -> dict[str, Any]:

        parsed = urlparse(target_url)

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

        try:

            request = Request(
                target_url,
                method="GET",
                headers={
                    "User-Agent": "ALMOST-Failure-Search-Engine/2.0"
                },
            )

            with urlopen(
                request,
                timeout=10,
            ) as response:

                return {
                    "reachable": True,
                    "status_code": response.status,
                    "message": "Target application is reachable.",
                }

        except HTTPError as error:

            return {
                "reachable": True,
                "status_code": error.code,
                "message": (
                    "Target responded with an HTTP error."
                ),
            }

        except (URLError, TimeoutError, ValueError) as error:

            return {
                "reachable": False,
                "status_code": None,
                "message": (
                    f"Target could not be reached: {error}"
                ),
            }

    # =====================================================
    # INPUT MUTATION
    # =====================================================

    def mutate_input(
        self,
        base_input: dict[str, Any],
    ) -> list[dict[str, Any]]:

        variations = [
            base_input.copy()
        ]

        for key, value in base_input.items():

            if isinstance(value, bool):
                variations.append({
                    **base_input,
                    key: not value,
                })

            elif isinstance(value, int):

                variations.append({
                    **base_input,
                    key: value + 1,
                })

                variations.append({
                    **base_input,
                    key: max(0, value - 1),
                })

            elif isinstance(value, float):

                variations.append({
                    **base_input,
                    key: value + 1,
                })

                variations.append({
                    **base_input,
                    key: max(0, value - 1),
                })

            elif isinstance(value, str):

                variations.append({
                    **base_input,
                    key: value + "_edge",
                })

                variations.append({
                    **base_input,
                    key: "",
                })

        return variations

    # =====================================================
    # TIMING MUTATION
    # =====================================================

    def mutate_timing(
        self,
        base_timing: int,
    ) -> list[int]:

        values = {
            max(0, base_timing - 20),
            max(0, base_timing - 10),
            base_timing,
            base_timing + 5,
            base_timing + 10,
            base_timing + 20,
        }

        return sorted(values)

    # =====================================================
    # ORDER MUTATION
    # =====================================================

    def mutate_order(
        self,
        operations: list[str],
    ) -> list[list[str]]:

        if len(operations) <= 1:
            return [
                operations.copy()
            ]

        return [
            list(order)
            for order in permutations(operations)
        ]

    # =====================================================
    # LOAD MUTATION
    # =====================================================

    def mutate_load(
        self,
        base_load: int,
    ) -> list[int]:

        values = {
            max(1, base_load // 2),
            base_load,
            base_load + 1,
            base_load * 2,
        }

        return sorted(values)

        # =====================================================
    # 5. EXECUTE TARGET SCENARIO
    # =====================================================

    def execute(
        self,
        scenario: Scenario,
        target_url: str | None = None,
    ) -> ExecutionResult:

        start = time.perf_counter()

        # -------------------------------------------------
        # ACTUAL URL TARGET
        # -------------------------------------------------

        if target_url:

            target = URLTarget(
                target_url
            )

            result = target.run_scenario(
                timing_ms=scenario.timing_ms
            )

            duration = int(
                (time.perf_counter() - start) * 1000
            )

            return ExecutionResult(
                passed=result["passed"],
                failure_type=result["failure_type"],
                message=result["message"],
                duration_ms=duration,
            )

        
        # =================================================
        # LOCAL DEMO TARGET
        # =================================================

        result = run_scenario(
            inventory=scenario.input_data.get(
                "inventory",
                1,
            ),
            users=scenario.load,
            timing_ms=scenario.timing_ms,
            execution_order=scenario.execution_order,
        )

        duration = int(
            (time.perf_counter() - start) * 1000
        )

        return ExecutionResult(
            passed=result["passed"],
            failure_type=result["failure_type"],
            message=result["message"],
            duration_ms=duration,
        )
    # =====================================================
    # REPLAY
    # =====================================================

    def replay(
        self,
        scenario: Scenario,
        attempts: int = 5,
        target_url: str | None = None,
    ) -> dict[str, Any]:

        attempts = max(
            1,
            attempts,
        )

        failures = 0
        results = []

        for _ in range(attempts):

            result = self.execute(
                scenario,
                target_url=target_url,
            )

            results.append(
                asdict(result)
            )

            if not result.passed:
                failures += 1

        reproducibility = (
            failures / attempts
        )

        return {
            "attempts": attempts,
            "failures": failures,
            "passes": attempts - failures,
            "reproducibility": round(
                reproducibility * 100,
                2,
            ),
            "results": results,
        }
    # =====================================================
    # SCENARIO COMPLEXITY
    # =====================================================

    def scenario_complexity(
        self,
        scenario: Scenario,
    ) -> int:

        inventory = scenario.input_data.get(
            "inventory",
            1,
        )

        return (
            max(
                0,
                scenario.load - inventory,
            ) * 10
            + abs(scenario.timing_ms)
            + len(scenario.execution_order)
        )

        # =====================================================
    # 8. MINIMIZATION
    # =====================================================

    def minimize(
        self,
        failures: list[dict[str, Any]],
        target_url: str | None = None,
    ) -> dict[str, Any] | None:

        if not failures:
            return None

        candidates = []

        for failure in failures:

            scenario_data = failure["scenario"]

            scenario = Scenario(
                input_data=dict(
                    scenario_data["input_data"]
                ),
                timing_ms=scenario_data["timing_ms"],
                execution_order=list(
                    scenario_data["execution_order"]
                ),
                load=scenario_data["load"],
            )

            candidates.append(scenario)

        candidates.sort(
            key=self.scenario_complexity
        )

        best = None
        best_replay = None

        for candidate in candidates[:12]:

            replay = self.replay(
                candidate,
                attempts=5,
                target_url=target_url,
            )

            if best is None:

                best = candidate
                best_replay = replay

            elif (
                replay["reproducibility"]
                > best_replay["reproducibility"]
            ):

                best = candidate
                best_replay = replay

            elif (
                replay["reproducibility"]
                == best_replay["reproducibility"]
                and
                self.scenario_complexity(candidate)
                < self.scenario_complexity(best)
            ):

                best = candidate
                best_replay = replay

            if replay["reproducibility"] == 100:
                break

        if best is None:
            return None

        return {
            "scenario": asdict(best),
            "replay": best_replay,
            "complexity": self.scenario_complexity(best),
        }

    # =====================================================
    # CONFIDENCE
    # =====================================================

    def calculate_confidence(
        self,
        total_runs: int,
        failures: list[dict[str, Any]],
        minimized: dict[str, Any] | None,
    ) -> float:

        if total_runs == 0:
            return 0.0

        if not failures or minimized is None:
            return 0.0

        replay_confidence = (
            minimized[
                "replay"
            ][
                "reproducibility"
            ]
        )

        exploration_score = min(
            100,
            (total_runs / 144) * 100,
        )

        boundary_score = 100

        confidence = (
            replay_confidence * 0.70
            + exploration_score * 0.15
            + boundary_score * 0.15
        )

        return round(
            min(
                100,
                confidence,
            ),
            2,
        )

    # =====================================================
    # SEARCH
    # =====================================================

    def search(
        self,
        base_input: dict[str, Any],
        timing_ms: int = 20,
        execution_order: list[str] | None = None,
        load: int = 1,
        target_url: str | None = None,
    ) -> dict[str, Any]:

        if execution_order is None:

            execution_order = [
                "CHECK",
                "PURCHASE",
            ]

        # -------------------------------------------------
        # Validate target
        # -------------------------------------------------

        target_status = None

        if target_url:

            target_status = self.validate_url(
                target_url
            )

            if not target_status[
                "reachable"
            ]:

                return {
                    "total_runs": 0,
                    "failures_found": 0,
                    "confidence": 0.0,
                    "boundary_locked": False,
                    "recipe": None,
                    "failures": [],
                    "target_url": target_url,
                    "target_status": target_status,
                }

        # -------------------------------------------------
        # Generate search space
        # -------------------------------------------------

        input_variations = (
            self.mutate_input(
                base_input
            )
        )

        timing_variations = (
            self.mutate_timing(
                timing_ms
            )
        )

        order_variations = (
            self.mutate_order(
                execution_order
            )
        )

        load_variations = (
            self.mutate_load(
                load
            )
        )

        # -------------------------------------------------
        # Search
        # -------------------------------------------------

        failures: list[
            dict[str, Any]
        ] = []

        total_runs = 0

        for input_variant in input_variations:

            for timing_variant in timing_variations:

                for order_variant in order_variations:

                    for load_variant in load_variations:

                        scenario = Scenario(
                            input_data=input_variant,
                            timing_ms=timing_variant,
                            execution_order=order_variant,
                            load=load_variant,
                        )

                        result = self.execute(
                            scenario
                        )

                        total_runs += 1

                        if not result.passed:

                            failures.append({
                                "scenario": asdict(
                                    scenario
                                ),
                                "result": asdict(
                                    result
                                ),
                            })

        # -------------------------------------------------
        # MINIMIZE
        # -------------------------------------------------

        minimized = self.minimize(
            failures,
            target_url=target_url,
        )

        # -------------------------------------------------
        # CONFIDENCE
        # -------------------------------------------------

        confidence = (
            self.calculate_confidence(
                total_runs=total_runs,
                failures=failures,
                minimized=minimized,
            )
        )

        # -------------------------------------------------
        # LOCKED RECIPE
        # -------------------------------------------------

        recipe = None

        if minimized is not None:

            locked = minimized[
                "scenario"
            ]

            recipe = {
                "input": locked[
                    "input_data"
                ],

                "delayMs": locked[
                    "timing_ms"
                ],

                "order": locked[
                    "execution_order"
                ],

                "load": locked[
                    "load"
                ],

                "minimizedFrom": len(
                    failures
                ),

                "replayAttempts": (
                    minimized[
                        "replay"
                    ][
                        "attempts"
                    ]
                ),

                "replayFailures": (
                    minimized[
                        "replay"
                    ][
                        "failures"
                    ]
                ),

                "reproducibility": (
                    minimized[
                        "replay"
                    ][
                        "reproducibility"
                    ]
                ),

                "complexity": (
                    minimized[
                        "complexity"
                    ]
                ),
            }

        # -------------------------------------------------
        # FINAL RESULT
        # -------------------------------------------------

        search_result = {

            "total_runs": total_runs,

            "failures_found": len(
                failures
            ),

            "confidence": confidence,

            "boundary_locked": (
                minimized is not None
            ),

            "recipe": recipe,

            "failures": failures,

            "target_url": target_url,

            "target_status": target_status,
        }

        self.results.append(
            search_result
        )

        return search_result


