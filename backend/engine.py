from __future__ import annotations

from dataclasses import dataclass, asdict
from itertools import permutations
from typing import Any
import time

from target_app.app import run_scenario


# =========================================================
# SCENARIO
# =========================================================

@dataclass
class Scenario:
    """
    One point in ALMOST's failure space.

    Four dimensions are explored:

    INPUT × TIMING × ORDER × LOAD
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
    # 1. INPUT MUTATION
    # =====================================================

    def mutate_input(
        self,
        base_input: dict[str, Any],
    ) -> list[dict[str, Any]]:

        variations = [base_input.copy()]

        for key, value in base_input.items():

            if isinstance(value, int):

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

        return variations

    # =====================================================
    # 2. TIMING MUTATION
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
    # 3. ORDER MUTATION
    # =====================================================

    def mutate_order(
        self,
        operations: list[str],
    ) -> list[list[str]]:

        if len(operations) <= 1:
            return [operations]

        return [
            list(order)
            for order in permutations(operations)
        ]

    # =====================================================
    # 4. LOAD MUTATION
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
    # 5. EXECUTE REAL TARGET
    # =====================================================

    def execute(
        self,
        scenario: Scenario,
    ) -> ExecutionResult:

        start = time.perf_counter()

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
    # 6. REPLAY
    # =====================================================

    def replay(
        self,
        scenario: Scenario,
        attempts: int = 5,
    ) -> dict[str, Any]:

        attempts = max(1, attempts)

        failures = 0
        results = []

        for _ in range(attempts):

            result = self.execute(scenario)

            results.append(asdict(result))

            if not result.passed:
                failures += 1

        reproducibility = failures / attempts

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
    # 7. SCENARIO COMPLEXITY
    # =====================================================

    def scenario_complexity(
        self,
        scenario: Scenario,
    ) -> int:

        """
        Lower score = simpler failure condition.

        ALMOST prefers a small, reproducible boundary.
        """

        inventory = scenario.input_data.get(
            "inventory",
            1,
        )

        return (
            max(0, scenario.load - inventory) * 10
            + abs(scenario.timing_ms)
            + len(scenario.execution_order)
        )

    # =====================================================
    # 8. MINIMIZATION
    # =====================================================

    def minimize(
        self,
        failures: list[dict[str, Any]],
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

        # -------------------------------------------------
        # First choose the simplest discovered failure
        # -------------------------------------------------

        candidates.sort(
            key=self.scenario_complexity
        )

        # -------------------------------------------------
        # Try replaying candidates.
        # The first consistently reproducible candidate
        # becomes the locked boundary.
        # -------------------------------------------------

        best = None
        best_replay = None

        for candidate in candidates[:12]:

            replay = self.replay(
                candidate,
                attempts=5,
            )

            if best is None:
                best = candidate
                best_replay = replay

            # Prefer higher reproducibility.
            # If equal, prefer lower complexity.
            elif (
                replay["reproducibility"]
                > best_replay["reproducibility"]
            ):
                best = candidate
                best_replay = replay

            elif (
                replay["reproducibility"]
                == best_replay["reproducibility"]
                and self.scenario_complexity(candidate)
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
    # 9. CONFIDENCE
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
            minimized["replay"]["reproducibility"]
        )

        # Boundary isolation:
        #
        # More failures do NOT automatically mean
        # higher confidence.
        #
        # We reward:
        # 1. reproducibility
        # 2. having enough explored scenarios
        # 3. finding a minimized boundary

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
            min(100, confidence),
            2,
        )

    # =====================================================
    # 10. SEARCH
    # =====================================================

    def search(
        self,
        base_input: dict[str, Any],
        timing_ms: int = 20,
        execution_order: list[str] | None = None,
        load: int = 1,
    ) -> dict[str, Any]:

        if execution_order is None:
            execution_order = [
                "CHECK",
                "PURCHASE",
            ]

        # -------------------------------------------------
        # Generate search space
        # -------------------------------------------------

        input_variations = self.mutate_input(
            base_input
        )

        timing_variations = self.mutate_timing(
            timing_ms
        )

        order_variations = self.mutate_order(
            execution_order
        )

        load_variations = self.mutate_load(
            load
        )

        # -------------------------------------------------
        # Search
        # -------------------------------------------------

        failures: list[dict[str, Any]] = []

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
            failures
        )

        # -------------------------------------------------
        # CONFIDENCE
        # -------------------------------------------------

        confidence = self.calculate_confidence(
            total_runs=total_runs,
            failures=failures,
            minimized=minimized,
        )

        # -------------------------------------------------
        # Locked recipe
        # -------------------------------------------------

        recipe = None

        if minimized is not None:

            locked = minimized["scenario"]

            recipe = {
                "input": locked["input_data"],
                "delayMs": locked["timing_ms"],
                "order": locked["execution_order"],
                "load": locked["load"],
                "minimizedFrom": len(failures),
                "replayAttempts": minimized[
                    "replay"
                ]["attempts"],
                "replayFailures": minimized[
                    "replay"
                ]["failures"],
                "reproducibility": minimized[
                    "replay"
                ]["reproducibility"],
                "complexity": minimized[
                    "complexity"
                ],
            }

        # -------------------------------------------------
        # Final result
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
        }

        self.results.append(
            search_result
        )

        return search_result