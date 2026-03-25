/**
 * MFA Bypass Check - Scripted Decision Node
 * ForgeRock AM 7.x / PingOne Advanced Identity Cloud
 *
 * Allows trusted IP addresses and corporate networks to bypass MFA.
 * All other users are routed to the MFA flow.
 *
 * Outcomes: "bypass" | "require_mfa"
 *
 * Full tutorial: https://iamdevbox.com/posts/deep-dive-into-forgerock-am-scripted-decision-node-debugging-and-development-best-practices/
 */

// ─── Configuration ─────────────────────────────────────────────────────────────
// Replace with real CIDR ranges or exact IPs for your corporate network
var TRUSTED_IP_PREFIXES = [
    "10.0.0.",     // Internal network
    "192.168.1.",  // VPN subnet
    "172.16."      // Management network
];

var TRUSTED_GROUPS = [
    "cn=service-accounts,ou=groups,dc=corp,dc=example,dc=com"
];
// ──────────────────────────────────────────────────────────────────────────────

var DEBUG_PREFIX = "[MfaBypassCheck] ";

try {
    var clientIp = sharedState.get("clientIp") ||
                   requestHeaders.get("X-Forwarded-For") ||
                   "";

    logger.message(DEBUG_PREFIX + "Checking IP: " + clientIp);

    // Check if IP matches a trusted prefix
    var isTrustedIp = TRUSTED_IP_PREFIXES.some(function(prefix) {
        return clientIp.indexOf(prefix) === 0;
    });

    if (isTrustedIp) {
        logger.message(DEBUG_PREFIX + "Trusted IP — bypassing MFA for: " + clientIp);
        sharedState.put("mfaBypassed", "true");
        sharedState.put("mfaBypassReason", "trusted_ip:" + clientIp);
        outcome = "bypass";
    } else {
        logger.message(DEBUG_PREFIX + "Non-trusted IP — requiring MFA: " + clientIp);
        outcome = "require_mfa";
    }

} catch (e) {
    logger.error(DEBUG_PREFIX + "Error in MFA bypass check: " + e.message);
    // Fail secure: require MFA on error
    outcome = "require_mfa";
}
