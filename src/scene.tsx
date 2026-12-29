import { treeCount } from './logic/valley'

type P = [number, number]
const bez = (a: P, b: P, c: P, d: P, t: number): P => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]) as P
// The two hill lines, exactly as Sky draws them. u runs 0 to 1 across the width.
const back = (u: number) => u < 0.5 ? bez([0, 158], [70, 118], [130, 140], [200, 150], u * 2) : bez([200, 150], [270, 160], [330, 116], [390, 146], u * 2 - 1)
const front = (u: number) => u < 0.55 ? bez([0, 192], [80, 160], [150, 196], [230, 182], u / 0.55) : bez([230, 182], [310, 168], [340, 170], [390, 186], (u - 0.55) / 0.45)
const spread = (i: number, step: number) => (0.31 + i * step) % 1

const Tree = ({ at: [x, y], s, c }: { at: P; s: number; c: string }) => <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`}><path d="M-1.5 0h3v-5h-3z" fill="var(--trunk)" /><path d="M0-25L7-12H4L9-4H-9L-4-12H-7Z" fill={c} /></g>
const Put = ({ u, dy = 2, children }: { u: number; dy?: number; children: React.ReactNode }) => { const [x, y] = front(u); return <g transform={`translate(${x} ${y + dy})`}>{children}</g> }

/** Trees and landmarks earned so far. */
export function Growth({ total }: { total: number }) {
  const n = treeCount(total)
  const trees = Array.from({ length: n }, (_, i) => {
    const far = i % 3 === 1, u = 0.02 + 0.96 * spread(i, 0.618034), [x, y] = (far ? back : front)(u)
    return { i, far, at: [x, y + 3 + (far ? (i % 4) * 4 : (i % 5) * 3)] as P, s: (far ? 0.55 : 0.8) + ((i * 7) % 5) * 0.07 }
  })
  const draw = (far: boolean) => trees.filter((t) => t.far === far).sort((a, b) => a.at[1] - b.at[1]).map((t) => <Tree key={t.i} at={t.at} s={t.s} c={t.i % 2 ? 'var(--leaf)' : 'var(--leaf2)'} />)
  return { far: <>{draw(true)}
    {total >= 180 && <g transform={`translate(${back(0.13)[0]} ${back(0.13)[1] + 2})`}><path d="M-6 0L-4-32H4L6 0Z" fill="#FFF3EC" /><path d="M-5.2-12h10.4l.6 7H-5.8zM-4.4-26h8.8l.4 6h-9.6z" fill="#B63A2B" /><path d="M-4-32h8v-6h-8z" fill="#FFE08A" /><path d="M-6-38L0-44L6-38Z" fill="#33172F" /></g>}
    {total >= 365 && <g transform={`translate(${back(0.52)[0]} ${back(0.52)[1] + 3})`}><path d="M-13 0V-10H13V0Z" fill="#FFF3EC" /><path d="M-13-10A13 13 0 0 1 13-10Z" fill="#7A4A8C" /><path d="M1-20L12-31L16-27L6-15Z" fill="#33172F" /></g>}</>,
  near: <>{draw(false)}
    {total >= 60 && <Put u={0.9}><path d="M-6 0L-4-26H4L6 0Z" fill="#FFF3EC" /><path d="M-5-26L0-32L5-26Z" fill="#B63A2B" /><g className="mill" style={{ transformOrigin: '0 -26px' }}><path d="M-1.5-26L-3-46H3L1.5-26ZM-1.5-26L-3-6H3L1.5-26ZM0-27.5L20-29V-23L0-24.5ZM0-27.5L-20-29V-23L0-24.5Z" fill="#A3E635" stroke="#33172F" strokeWidth=".8" /></g></Put>}
    {total >= 30 && <Put u={0.2} dy={6}><path d="M-15 0V-14H15V0Z" fill="#8A4B2F" /><path d="M-19-13L0-28L19-13Z" fill="#33172F" /><path d="M-10-10h7v6h-7zM4-10h7v6H4z" fill="#FFE08A" /></Put>}
    {total >= 7 && <Put u={0.42} dy={8}><path d="M-15 0L0-20L15 0Z" fill="#F59A3C" /><path d="M-5 0L0-20L5 0Z" fill="#33172F" /></Put>}
    {total >= 14 && <Put u={0.52} dy={12}><path className="flame" style={{ transformOrigin: '0 0' }} d="M0-14C5-8 6-5 5 0H-5C-6-5-4-7 0-14Z" fill="#FFB765" stroke="#B63A2B" strokeWidth="1.5" /><path d="M-8 1L8-2M-8-2L8 1" stroke="#33172F" strokeWidth="2.5" strokeLinecap="round" /></Put>}</>,
  water: total >= 90 && <><path d="M232 214C262 203 330 203 372 212C340 222 262 222 232 214Z" fill="#6FA8C9" /><g className="boat"><path d="M290 211H316L311 217H295Z" fill="#33172F" /><path d="M302 209V188L315 208Z" fill="#FFF3EC" stroke="#33172F" strokeWidth=".8" /><path d="M300 209V193L292 208Z" fill="#A3E635" stroke="#33172F" strokeWidth=".8" /></g></> }
}
