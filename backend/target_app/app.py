from __future__ import annotations

import threading
import time
from dataclasses import dataclass


# =========================================================
# RESULT
# =========================================================

@dataclass
class CheckoutResult:
    user: str
    success: bool
    message: str


# =========================================================
# INVENTORY SYSTEM
# =========================================================

class InventorySystem:

    def __init__(self, inventory: int = 1):
        self.inventory = inventory

    def check_inventory(self) -> bool:
        return self.inventory > 0

    def purchase(self, user: str) -> CheckoutResult:

        # IMPORTANT:
        # Purchase trusts the earlier inventory check.
        # This is the intentional vulnerable behavior.

        self.inventory -= 1

        return CheckoutResult(
            user=user,
            success=True,
            message="Purchase successful",
        )


# =========================================================
# RUN SCENARIO
# =========================================================

def run_scenario(
    inventory: int = 1,
    users: int = 2,
    timing_ms: int = 0,
    execution_order: list[str] | None = None,
) -> dict:

    if execution_order is None:
        execution_order = [
            "CHECK",
            "PURCHASE",
        ]

    system = InventorySystem(inventory)

    results: list[CheckoutResult] = []

    result_lock = threading.Lock()

    # Barrier forces all users to finish CHECK
    # before ANY user can continue to PURCHASE.
    #
    # This creates a deterministic race window.

    check_barrier = threading.Barrier(users)

    def worker(user_number: int):

        user = f"USER-{user_number}"

        checked_available = None

        for operation in execution_order:

            # -------------------------------------------------
            # CHECK
            # -------------------------------------------------

            if operation == "CHECK":

                checked_available = system.check_inventory()

                # Only synchronize when CHECK happens.
                # This creates the race for CHECK -> PURCHASE.

                try:
                    check_barrier.wait()
                except threading.BrokenBarrierError:
                    pass

                if timing_ms > 0:
                    time.sleep(timing_ms / 1000)

            # -------------------------------------------------
            # PURCHASE
            # -------------------------------------------------

            elif operation == "PURCHASE":

                # PURCHASE before CHECK means the system is
                # attempting to buy before validating inventory.

                if checked_available is None:

                    if system.inventory > 0:
                        result = system.purchase(user)
                    else:
                        result = CheckoutResult(
                            user=user,
                            success=False,
                            message="Purchase failed because inventory was unavailable.",
                        )

                elif checked_available:

                    result = system.purchase(user)

                else:

                    result = CheckoutResult(
                        user=user,
                        success=False,
                        message="Purchase blocked because inventory was unavailable.",
                    )

                with result_lock:
                    results.append(result)

                break

                with result_lock:
                    results.append(result)

                # A purchase is the terminal operation.
                break

        else:

            with result_lock:
                results.append(
                    CheckoutResult(
                        user=user,
                        success=False,
                        message="No purchase operation executed.",
                    )
                )

    # =========================================================
    # CREATE THREADS
    # =========================================================

    threads = []

    for user_number in range(1, users + 1):

        thread = threading.Thread(
            target=worker,
            args=(user_number,),
        )

        threads.append(thread)

    # =========================================================
    # START THREADS
    # =========================================================

    for thread in threads:
        thread.start()

    # =========================================================
    # WAIT FOR THREADS
    # =========================================================

    for thread in threads:
        thread.join()

    # =========================================================
    # ANALYZE
    # =========================================================

    successful_purchases = sum(
        1
        for result in results
        if result.success
    )

    inventory_oversold = (
        successful_purchases > inventory
    )

    # =========================================================
    # DETERMINE PASS / FAILURE
    # =========================================================

    if inventory_oversold:

        passed = False

        failure_type = "CONCURRENCY_RACE"

        message = (
            "Inventory was oversold because multiple "
            "users passed the inventory check before "
            "the shared state was updated."
        )

    else:

        passed = True

        failure_type = None

        message = (
            "Scenario completed without violating "
            "the inventory constraint."
        )

    # =========================================================
    # RETURN RESULT
    # =========================================================

    return {
        "passed": passed,

        "failure_type": failure_type,

        "message": message,

        "inventory": inventory,

        "users": users,

        "timing_ms": timing_ms,

        "execution_order": execution_order,

        "successful_purchases": successful_purchases,

        "remaining_inventory": system.inventory,

        "results": [
            {
                "user": result.user,
                "success": result.success,
                "message": result.message,
            }
            for result in results
        ],
    }


# =========================================================
# DIRECT TEST
# =========================================================

if __name__ == "__main__":

    print("\n=== TARGET APP TEST ===")

    result = run_scenario(
        inventory=1,
        users=2,
        timing_ms=20,
        execution_order=[
            "CHECK",
            "PURCHASE",
        ],
    )

    print(result)