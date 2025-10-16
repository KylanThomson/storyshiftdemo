import { generateId } from 'ai';
import { genSaltSync, hashSync, compareSync } from 'bcrypt-ts';

export function generateHashedPassword(password: string) {
  const salt = genSaltSync(10);
  const hash = hashSync(password, salt);

  return hash;
}

export function comparePasswords(
  plainPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  return Promise.resolve(compareSync(plainPassword, hashedPassword));
}

export function generateDummyPassword() {
  const password = generateId();
  const hashedPassword = generateHashedPassword(password);

  return hashedPassword;
}
