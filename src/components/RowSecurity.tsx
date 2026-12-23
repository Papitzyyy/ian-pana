import { useState, type CSSProperties } from 'react'
import { Segmented } from './ui'

type Who = 'intern' | 'supervisor' | 'coordinator' | 'nobody'
const rows = [
  { name: 'Andrea Lim', company: 'Harborline Studio', time: '7:54 AM', own: true },
  { name: 'Bea Villanueva', company: 'Harborline Studio', time: '7:58 AM' },
  { name: 'Carlo Mendoza', company: 'Harborline Studio', time: '8:27 AM' },
  { name: 'Jomar Salazar', company: 'Harborline Studio', time: '8:02 AM' },
  { name: 'Lea Torres', company: 'Northgate Clinic', time: '7:49 AM' },
  { name: 'Ramon Diaz', company: 'Northgate Clinic', time: '8:05 AM' },
  { name: 'Sam Ortega', company: 'Northgate Clinic', time: '8:11 AM' },
]
const sees: Record<Who, (row: (typeof rows)[number]) => boolean> = {
  intern: (row) => Boolean(row.own),
  supervisor: (row) => row.company === 'Harborline Studio',
  coordinator: () => true,
  nobody: () => false,
}
const about: Record<Who, string> = {
  intern: 'Andrea is an intern, and gets one row: their own.',
  supervisor: 'Elena supervises four interns, and gets those four.',
  coordinator: 'A coordinator looks after every intern, and gets them all.',
  nobody: 'No sign-in, no rows.',
}

const policy: Array<{ code: string; note?: string; for?: Who[] }> = [
  { code: '-- the live rule, shortened' },
  { code: 'create policy attendance_read' },
  { code: '  on attendance for select' },
  { code: '  to authenticated', note: 'signed in at all', for: ['nobody'] },
  { code: '  using (' },
  { code: '    user_id = auth.uid()', note: 'it is your own row', for: ['intern'] },
  { code: '    or is_admin_or_coordinator()', note: 'you look after everyone', for: ['coordinator'] },
  { code: '    or supervisor_of(user_id) = auth.uid()', note: 'it is your intern', for: ['supervisor'] },
  { code: '  );' },
]

export function RowSecurity() {
  const [who, setWho] = useState<Who>('intern')
  const count = rows.filter(sees[who]).length
  return (
    <div className="rows">
      <div className="rows-words">
        <h3>One query, four people</h3>
        <p>Hiding a button keeps nobody out. In InternTrack the database decides which rows each person gets, with row-level security on every table.</p>
        <Segmented label="Who is asking" value={who} onChange={setWho} options={[{ value: 'intern', label: 'Andrea' }, { value: 'supervisor', label: 'Elena' }, { value: 'coordinator', label: 'Coordinator' }, { value: 'nobody', label: 'Signed out' }]} />
        <p className="rows-about" aria-live="polite">{about[who]}</p>
        <p>The first version let any staff member read every row. In October I narrowed it to the people you look after. Since December only the server can write a time-in at all.</p>
      </div>
      <div className="slab rows-slab">
        <p className="query"><code>select * from attendance</code><output>{count === 1 ? '1 row' : `${count} rows`}</output></p>
        <ul>
          {rows.map((row, i) => {
            const shown = sees[who](row)
            return <li key={row.name} data-shown={shown || undefined} aria-hidden={!shown} style={{ '--i': i } as CSSProperties}><b>{row.name}</b><span>{row.company}</span><span>{row.time}</span></li>
          })}
        </ul>
        <pre><code>{policy.map((line, i) => <span key={i} data-on={line.for?.includes(who) || undefined} data-no={(who === 'nobody' && line.for?.includes('nobody')) || undefined}>{line.code}{line.note && <i>-- {line.note}</i>}</span>)}</code></pre>
      </div>
    </div>
  )
}
