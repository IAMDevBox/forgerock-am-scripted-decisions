/**
 * Structured Audit Logger - Scripted Decision Node
 * ForgeRock AM 7.x / PingOne Advanced Identity Cloud
 *
 * Writes structured JSON audit events to the AM debug log.
 * Always routes to "logged" (pass-through node — doesn't affect flow).
 *
 * Full tutorial: https://iamdevbox.com/posts/deep-dive-into-forgerock-am-scripted-decision-node-debugging-and-development-best-practices/
 */

var DEBUG_PREFIX = "[AuditLogger] ";

try {
    var username    = sharedState.get("username") || "unknown";
    var riskScore   = sharedState.get("riskScoreEvaluated") || "n/a";
    var decision    = sharedState.get("apiDecision") || "n/a";
    var geoCountry  = sharedState.get("geoCountry") || "n/a";
    var userAgent   = sharedState.get("userAgent") || "n/a";

    var auditEvent = {
        event: "SCRIPTED_DECISION_AUDIT",
        user: username,
        riskScore: riskScore,
        decision: decision,
        geoCountry: geoCountry,
        userAgent: userAgent.substring(0, 100), // truncate for log safety
        ts: new java.util.Date().toISOString()
    };

    // Write to AM debug log (visible in AM Console → Logs, or /var/log/openam/debug/)
    logger.message(DEBUG_PREFIX + JSON.stringify(auditEvent));

    // Optional: write to transientState for downstream access
    transientState.put("lastAuditEvent", JSON.stringify(auditEvent));

    outcome = "logged";

} catch (e) {
    logger.error(DEBUG_PREFIX + "Audit logging failed: " + e.message);
    // Still route forward — audit failure should not block authentication
    outcome = "logged";
}
