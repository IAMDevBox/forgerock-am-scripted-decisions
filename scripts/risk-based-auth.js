/**
 * Risk-Based Authentication - Scripted Decision Node
 * ForgeRock AM 7.x / PingOne Advanced Identity Cloud
 *
 * Evaluates a risk score from sharedState and routes to:
 *   - "low"    (score < LOW_RISK_THRESHOLD)
 *   - "medium" (score between thresholds)
 *   - "high"   (score >= HIGH_RISK_THRESHOLD)
 *
 * Full tutorial: https://iamdevbox.com/posts/deep-dive-into-forgerock-am-scripted-decision-node-debugging-and-development-best-practices/
 */

// ─── Configuration ────────────────────────────────────────────────────────────
var LOW_RISK_THRESHOLD  = 30;
var HIGH_RISK_THRESHOLD = 70;

var RISK_SCORE_KEY      = "riskScore";
var DEFAULT_RISK_SCORE  = 50; // treat unknown as medium risk

var OUTCOMES = ["low", "medium", "high", "error"];
// ─────────────────────────────────────────────────────────────────────────────

var DEBUG_PREFIX = "[RiskBasedAuth] ";

try {
    // Read risk score from sharedState (set by a preceding node)
    var rawScore = sharedState.get(RISK_SCORE_KEY);
    var riskScore;

    if (rawScore === null || rawScore === undefined) {
        logger.warning(DEBUG_PREFIX + "No riskScore in sharedState — using default: " + DEFAULT_RISK_SCORE);
        riskScore = DEFAULT_RISK_SCORE;
    } else {
        riskScore = parseInt(rawScore, 10);
        if (isNaN(riskScore)) {
            logger.error(DEBUG_PREFIX + "Invalid riskScore value: " + rawScore);
            outcome = "error";
        }
    }

    logger.message(DEBUG_PREFIX + "Evaluated risk score: " + riskScore);

    // Enrich sharedState with evaluation metadata
    sharedState.put("riskScoreEvaluated", riskScore);
    sharedState.put("riskEvaluationTimestamp", new java.util.Date().toString());

    if (riskScore < LOW_RISK_THRESHOLD) {
        logger.message(DEBUG_PREFIX + "Low risk — allowing without step-up");
        outcome = "low";
    } else if (riskScore >= HIGH_RISK_THRESHOLD) {
        logger.warning(DEBUG_PREFIX + "High risk — requiring step-up MFA");
        outcome = "high";
    } else {
        logger.message(DEBUG_PREFIX + "Medium risk — requiring MFA");
        outcome = "medium";
    }

} catch (e) {
    logger.error(DEBUG_PREFIX + "Unexpected error: " + e.message);
    outcome = "error";
}
