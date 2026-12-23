/** Sum of the characters modulo 256, as two hexadecimal digits. */
export function checksum(text: string): string {
  let sum = 0;
  for (const character of text) sum += character.codePointAt(0)!;
  return (sum % 256).toString(16).padStart(2, "0");
}

export function verify(body: string, expected: string): boolean {
  return checksum(body) === expected.toLowerCase();
}
