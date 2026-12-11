import bcrypt from "bcrypt";

const COST = 12;
let dummyHash: Promise<string> | undefined;

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

/**
 * Compares against a throwaway hash when there is no account, so response
 * time does not reveal which emails are registered.
 */
export async function verifyPassword(password: string, hash: string | null | undefined) {
  dummyHash ??= bcrypt.hash("no-account-has-this-password", COST);
  const matches = await bcrypt.compare(password, hash ?? (await dummyHash));
  return Boolean(hash) && matches;
}
