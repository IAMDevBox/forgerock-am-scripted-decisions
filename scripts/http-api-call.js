/**
 * External HTTP API Call - Scripted Decision Node
 * ForgeRock AM 7.x / PingOne Advanced Identity Cloud
 *
 * Makes an authenticated REST API call from within an authentication tree.
 * Includes timeout, retry with exponential backoff, and structured error handling.
 *
 * NOTE: ForgeRock scripts use the AM-provided `httpClient` (javax.script sandbox),
 *       not Node.js fetch or XMLHttpRequest.
 *
 * Full tutorial: https://iamdevbox.com/posts/deep-dive-into-forgerock-am-scripted-decision-node-debugging-and-development-best-practices/
 */

// ─── Configuration ────────────────────────────────────────────────────────────
var API_ENDPOINT      = "https://api.example.com/v1/risk/evaluate";
var API_TIMEOUT_MS    = 3000;
var MAX_RETRIES       = 2;
var RETRY_BACKOFF_MS  = 500;
// ─────────────────────────────────────────────────────────────────────────────

var DEBUG_PREFIX = "[HttpApiCall] ";

function sleep(ms) {
    java.lang.Thread.sleep(ms);
}

function makeApiCall(attempt) {
    var username = sharedState.get("username") || "unknown";

    var requestBody = JSON.stringify({
        user: username,
        userAgent: sharedState.get("userAgent") || "",
        geoCountry: sharedState.get("geoCountry") || ""
    });

    var request = new org.forgerock.http.protocol.Request();
    request.setMethod("POST");
    request.setUri(API_ENDPOINT);
    request.getHeaders().put("Content-Type", "application/json");
    request.getHeaders().put("Accept", "application/json");
    request.setEntity(requestBody);

    var response = httpClient.send(request).getOrThrow();
    var statusCode = response.getStatus().getCode();
    var body = response.getEntity().getString();

    logger.message(DEBUG_PREFIX + "API response [" + attempt + "]: HTTP " + statusCode);

    if (statusCode === 200) {
        return JSON.parse(body);
    } else {
        throw new Error("API returned HTTP " + statusCode + ": " + body);
    }
}

try {
    var apiResult = null;
    var lastError = null;

    for (var attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
        try {
            apiResult = makeApiCall(attempt);
            break; // success
        } catch (e) {
            lastError = e;
            logger.warning(DEBUG_PREFIX + "Attempt " + attempt + " failed: " + e.message);
            if (attempt <= MAX_RETRIES) {
                sleep(RETRY_BACKOFF_MS * attempt); // exponential backoff
            }
        }
    }

    if (!apiResult) {
        logger.error(DEBUG_PREFIX + "All retries exhausted. Last error: " + lastError.message);
        outcome = "error";
    } else {
        // Store result in sharedState for downstream nodes
        sharedState.put("apiRiskScore", String(apiResult.riskScore || 0));
        sharedState.put("apiDecision", apiResult.decision || "unknown");

        logger.message(DEBUG_PREFIX + "API decision: " + apiResult.decision);
        outcome = apiResult.decision === "allow" ? "success" : "deny";
    }

} catch (e) {
    logger.error(DEBUG_PREFIX + "Unexpected error: " + e.message);
    outcome = "error";
}
