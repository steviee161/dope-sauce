import type { Lock } from './types'
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('')
async function derive(pin: string, salt: string) {
  const e = new TextEncoder(), key = await crypto.subtle.importKey('raw', e.encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 210_000 }, key, 256))
}
export const canLock = () => !!globalThis.crypto?.subtle
export async function makeLock(pin: string): Promise<Lock> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await derive(pin, salt) }
}
export const checkPin = async (pin: string, l: Lock) => (await derive(pin, l.salt)) === l.hash
