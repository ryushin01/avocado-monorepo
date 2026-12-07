// 정적 데모용 node:crypto 흉내입니다. 백오피스 서버 코드(토큰 해시, 무작위 값)를 브라우저에서 그대로 돌리려고
// 필요한 함수만 Web Crypto와 순수 자바스크립트 SHA-256으로 다시 만들었습니다. 실제 보안 용도가 아니라 데모 동작용입니다.
// Node의 Buffer처럼 toString("hex"|"base64url")을 지원하는 바이트 배열
class Bytes extends Uint8Array {
  toString(encoding?: "hex" | "base64url") {
    // 바이트마다 두 자리 16진수로 바꿔 잇습니다.
    if (encoding === "hex") return Array.from(this, (b) => b.toString(16).padStart(2, "0")).join("");
    // base64를 만든 뒤 주소에 안전한 글자(-, _)로 바꾸고 끝의 = 채움을 뗍니다.
    if (encoding === "base64url") {
      return btoa(String.fromCharCode(...this))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
    }
    // 인코딩을 주지 않으면 UTF-8 글자로 읽습니다.
    return new TextDecoder().decode(this);
  }
}

// SHA-256 표준이 정한 64개 상수(소수의 세제곱근에서 나온 값)입니다.
const K = Uint32Array.from([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
  0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
  0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
  0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
  0xc67178f2,
]);

// SHA-256 해시를 계산합니다(FIPS 180-4의 절차를 그대로 따름).
export function sha256(data: Uint8Array): Bytes {
  // 원래 길이(비트)는 맨 끝 8바이트에 적어 넣습니다.
  const bitLength = data.length * 8;
  // 1바이트(0x80) + 길이 8바이트를 붙여 64바이트의 배수가 되도록 공간을 잡습니다.
  const padded = new Uint8Array(Math.ceil((data.length + 9) / 64) * 64);
  padded.set(data);
  // 데이터 바로 뒤에 1비트(0x80)를 붙이는 것이 규칙입니다.
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  // 길이를 상위 32비트와 하위 32비트로 나눠 빅엔디언으로 씁니다.
  view.setUint32(padded.length - 8, Math.floor(bitLength / 2 ** 32));
  view.setUint32(padded.length - 4, bitLength >>> 0);
  // 초기 해시 값 8개(표준이 정한 값)
  const h = Uint32Array.from([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  // 블록마다 쓰는 메시지 일정표(64칸)
  const w = new Uint32Array(64);
  // 32비트 오른쪽 회전
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  // 64바이트 블록씩 처리합니다.
  for (let offset = 0; offset < padded.length; offset += 64) {
    // 앞 16칸은 블록의 4바이트씩을 그대로 읽습니다.
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    // 나머지 48칸은 앞 칸들을 섞어 만듭니다. >>> 0은 결과를 부호 없는 32비트로 맞춥니다.
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    // 이번 블록의 작업 변수 8개를 지금 해시 값으로 시작합니다.
    let [a, b, c, d, e, f, g, hh] = h;
    // 64번 섞는 압축 함수입니다.
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      [hh, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
    }
    // 섞은 결과를 해시 값에 더합니다.
    [a, b, c, d, e, f, g, hh].forEach((value, i) => (h[i] = (h[i] + value) >>> 0));
  }
  // 최종 8개 값을 32바이트로 적어 돌려줍니다.
  const out = new Bytes(32);
  const outView = new DataView(out.buffer);
  h.forEach((value, i) => outView.setUint32(i * 4, value));
  return out;
}

// Node의 createHash("sha256")와 같은 쓰임새: update로 이어 붙이고 digest로 결과를 받습니다.
export function createHash(algorithm: string) {
  if (algorithm !== "sha256") throw new Error(`지원하지 않는 해시: ${algorithm}`);
  const chunks: Uint8Array[] = [];
  const hash = {
    update(value: string | Uint8Array) {
      chunks.push(toBytes(value));
      return hash;
    },
    digest(encoding?: "hex" | "base64url") {
      const result = sha256(concat(chunks));
      return encoding ? result.toString(encoding) : result;
    },
  };
  return hash;
}

// 여러 바이트 조각을 하나로 잇습니다.
const concat = (chunks: Uint8Array[]) => {
  const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return all;
};
// 글자는 UTF-8 바이트로 바꿉니다.
const toBytes = (value: string | Uint8Array) => (typeof value === "string" ? new TextEncoder().encode(value) : value);

// HMAC-SHA256(키를 섞은 해시). 키가 64바이트보다 길면 먼저 해시로 줄이고, 안쪽(0x36)·바깥(0x5c) 두 번 해시합니다.
export function createHmac(algorithm: string, key: string | Uint8Array) {
  if (algorithm !== "sha256") throw new Error(`지원하지 않는 해시: ${algorithm}`);
  let block = toBytes(key);
  if (block.length > 64) block = sha256(block);
  const padded = new Uint8Array(64);
  padded.set(block);
  const chunks: Uint8Array[] = [];
  const hmac = {
    update(value: string | Uint8Array) {
      chunks.push(toBytes(value));
      return hmac;
    },
    digest(encoding?: "hex" | "base64url") {
      const inner = sha256(concat([padded.map((b) => b ^ 0x36), ...chunks]));
      const result = sha256(concat([padded.map((b) => b ^ 0x5c), inner]));
      return encoding ? result.toString(encoding) : result;
    },
  };
  return hmac;
}

// 무작위 바이트. 브라우저의 암호학적 난수(crypto.getRandomValues)를 씁니다.
export function randomBytes(size: number): Bytes {
  return crypto.getRandomValues(new Bytes(size));
}

// 0 이상 max 미만의 고른 무작위 정수. 나머지 연산이 한쪽으로 쏠리지 않게 경계를 넘는 값은 다시 뽑습니다.
export function randomInt(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

// 두 바이트 배열이 같은지, 내용과 관계없이 같은 시간에 비교합니다(시간 차로 값을 짐작하지 못하게).
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) throw new RangeError("길이가 다릅니다.");
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// 브라우저 기본 UUID 생성기
export const randomUUID = () => crypto.randomUUID();
