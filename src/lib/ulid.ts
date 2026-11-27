// ULID: 128-bit, lexicographically sortable. 48-bit time + 80-bit randomness.
const ENC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function encodeTime(now: number, len: number): string {
  let out = "";
  for (let i = len - 1; i >= 0; i--) {
    out = ENC[now % 32] + out;
    now = Math.floor(now / 32);
  }
  return out;
}

let lastTime = 0;
let lastRandom: number[] = [];

function randomChars(): number[] {
  const out: number[] = [];
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 10; i++) out.push(bytes[i] % 32);
  return out;
}

export function ulid(): string {
  let now = Date.now();
  if (now === lastTime) {
    // increment randomness monotonically within the same ms
    for (let i = 9; i >= 0; i--) {
      if (lastRandom[i] < 31) {
        lastRandom[i]++;
        break;
      }
      lastRandom[i] = 0;
    }
  } else {
    lastTime = now;
    lastRandom = randomChars();
  }
  let rand = "";
  for (const r of lastRandom) rand += ENC[r];
  return encodeTime(now, 10) + rand;
}
