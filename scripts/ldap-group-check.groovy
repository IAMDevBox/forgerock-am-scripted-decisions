/**
 * LDAP Group Membership Check - Scripted Decision Node (Groovy)
 * ForgeRock AM 7.x
 *
 * Checks if the authenticated user is a member of a specific LDAP group
 * using the ForgeRock idRepository API.
 *
 * Outcomes: "member" | "not_member" | "error"
 *
 * Full tutorial: https://iamdevbox.com/posts/deep-dive-into-forgerock-am-scripted-decision-node-debugging-and-development-best-practices/
 */

// ─── Configuration ─────────────────────────────────────────────────────────────
def TARGET_GROUP_DN  = "cn=admins,ou=groups,dc=corp,dc=example,dc=com"
def LDAP_ATTRIBUTE   = "isMemberOf"  // or "memberOf" depending on your schema
def USERNAME_KEY     = "username"    // key in sharedState
// ──────────────────────────────────────────────────────────────────────────────

def DEBUG_PREFIX = "[LdapGroupCheck] "

try {
    def username = sharedState.get(USERNAME_KEY)
    if (!username) {
        logger.error(DEBUG_PREFIX + "No username in sharedState")
        outcome = "error"
        return
    }

    logger.message(DEBUG_PREFIX + "Checking group membership for: " + username)

    // Use idRepository to query user attributes
    def userGroups = idRepository.getAttribute(username, "user", LDAP_ATTRIBUTE)

    if (userGroups == null || userGroups.isEmpty()) {
        logger.message(DEBUG_PREFIX + "User has no group memberships")
        outcome = "not_member"
        return
    }

    // Check if target group is in the user's memberships
    def isMember = userGroups.any { group ->
        group.equalsIgnoreCase(TARGET_GROUP_DN)
    }

    if (isMember) {
        logger.message(DEBUG_PREFIX + "User IS a member of " + TARGET_GROUP_DN)
        sharedState.put("ldapGroupMembership", TARGET_GROUP_DN)
        outcome = "member"
    } else {
        logger.message(DEBUG_PREFIX + "User is NOT a member of " + TARGET_GROUP_DN)
        outcome = "not_member"
    }

} catch (Exception e) {
    logger.error(DEBUG_PREFIX + "Error checking group membership: " + e.getMessage())
    outcome = "error"
}
