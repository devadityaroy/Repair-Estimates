/** Small dependency-free id generator (crypto.randomUUID isn't available in every sandboxed target). */
export function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 9)
  const time = Date.now().toString(36)
  return `${prefix}_${time}${rand}`
}
