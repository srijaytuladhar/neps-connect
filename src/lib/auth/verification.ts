/**
 * Email confirmation is switched off while this is a proof of concept. Set
 * REQUIRE_EMAIL_VERIFICATION="true" to require it again before launch: until
 * then anyone can sign up with an address that is not theirs.
 */
export const emailVerificationRequired = () => process.env.REQUIRE_EMAIL_VERIFICATION === "true";
