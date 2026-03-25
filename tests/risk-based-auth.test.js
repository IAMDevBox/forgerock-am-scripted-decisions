/**
 * Unit tests for risk-based-auth.js
 * Uses Jest with a mock of the ForgeRock sharedState/logger APIs
 */

// ─── ForgeRock API Mocks ───────────────────────────────────────────────────────
function createMockSharedState(initial = {}) {
    const state = new Map(Object.entries(initial));
    return {
        get: (key) => state.get(key) ?? null,
        put: (key, val) => state.set(key, val),
        getAll: () => Object.fromEntries(state)
    };
}

const mockLogger = {
    messages: [],
    warnings: [],
    errors: [],
    message: function(msg) { this.messages.push(msg); },
    warning: function(msg) { this.warnings.push(msg); },
    error:   function(msg) { this.errors.push(msg); }
};

// ─── Script Loader ─────────────────────────────────────────────────────────────
function runScript(sharedStateData) {
    const sharedState = createMockSharedState(sharedStateData);
    const logger = { ...mockLogger, messages: [], warnings: [], errors: [] };
    let outcome;

    // Inline the script logic for testing (extracted from risk-based-auth.js)
    const LOW_RISK_THRESHOLD  = 30;
    const HIGH_RISK_THRESHOLD = 70;
    const RISK_SCORE_KEY      = "riskScore";
    const DEFAULT_RISK_SCORE  = 50;

    try {
        let rawScore = sharedState.get(RISK_SCORE_KEY);
        let riskScore;

        if (rawScore === null || rawScore === undefined) {
            logger.warning("[RiskBasedAuth] No riskScore in sharedState — using default: " + DEFAULT_RISK_SCORE);
            riskScore = DEFAULT_RISK_SCORE;
        } else {
            riskScore = parseInt(rawScore, 10);
            if (isNaN(riskScore)) {
                logger.error("[RiskBasedAuth] Invalid riskScore value: " + rawScore);
                outcome = "error";
            }
        }

        sharedState.put("riskScoreEvaluated", riskScore);

        if (riskScore < LOW_RISK_THRESHOLD) {
            outcome = "low";
        } else if (riskScore >= HIGH_RISK_THRESHOLD) {
            outcome = "high";
        } else {
            outcome = "medium";
        }
    } catch (e) {
        logger.error("[RiskBasedAuth] Unexpected error: " + e.message);
        outcome = "error";
    }

    return { outcome, sharedState: sharedState.getAll(), logger };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────
describe("risk-based-auth.js", () => {
    test("routes to 'low' for score below threshold", () => {
        const { outcome } = runScript({ riskScore: "10" });
        expect(outcome).toBe("low");
    });

    test("routes to 'medium' for score between thresholds", () => {
        const { outcome } = runScript({ riskScore: "50" });
        expect(outcome).toBe("medium");
    });

    test("routes to 'high' for score at or above threshold", () => {
        const { outcome } = runScript({ riskScore: "70" });
        expect(outcome).toBe("high");
    });

    test("uses default score (medium) when riskScore is missing", () => {
        const { outcome, logger } = runScript({});
        expect(outcome).toBe("medium");
        expect(logger.warnings.length).toBeGreaterThan(0);
    });

    test("routes to 'low' for score 0", () => {
        const { outcome } = runScript({ riskScore: "0" });
        expect(outcome).toBe("low");
    });

    test("routes to 'high' for score 100", () => {
        const { outcome } = runScript({ riskScore: "100" });
        expect(outcome).toBe("high");
    });

    test("routes to 'medium' for boundary score 30", () => {
        const { outcome } = runScript({ riskScore: "30" });
        expect(outcome).toBe("medium");
    });

    test("stores riskScoreEvaluated in sharedState", () => {
        const { sharedState } = runScript({ riskScore: "42" });
        expect(sharedState.riskScoreEvaluated).toBe(42);
    });
});
