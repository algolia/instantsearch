/**
 * Whether a user token can be sent to the Recommend API: a missing or empty
 * token makes the API reject the whole batch of Recommend queries.
 */
export function isUserTokenSet(userToken: unknown): userToken is string {
  return typeof userToken === 'string' && userToken !== '';
}
