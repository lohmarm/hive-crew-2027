import { useState, useEffect, useRef } from 'react'
import { artists } from './data/lineup'
import { stages } from './data/stages'
import { calculateRanking } from './lib/ranking'
import {
  getAccessToken,
  getMember,
  getCrewMembers,
  getCrewVotes,
  saveVote
} from './lib/crewApi'
import type { Vote, Priority, Member } from './types'
import './App.css'
import { MusicLinks, CrewStats } from './components/CrewExtras'
import './components/CrewExtras.css'

const levels = [
  [3, '🔥', 'Must-see'],
  [2, '👍', 'Gerne'],
  [1, '🤷', 'Optional']
] as const

export default function App() {
  const [token] = useState(getAccessToken)
  const [member, setMember] = useState<Member | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [stage, setStage] = useState('all')
  const [expandedStages, setExpandedStages] = useState<string[]>([])

  function toggleStage(id: string) {
    setExpandedStages(old =>
      old.includes(id)
        ? old.filter(x => x !== id)
        : [...old, id]
    )
  }
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('lineup')
  const [votes, setVotes] = useState<Vote[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(false)
  const busy = useRef(false)
  const revision = useRef(0)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    let active = true
    let timer: ReturnType<typeof setInterval> | undefined

    async function refresh() {
      if (!token || busy.current) return
      const version = revision.current

      try {
        const data = await getCrewVotes(token)
        if (!active || busy.current ||
            version !== revision.current) return

        setVotes(data)
        setOnline(true)
        setError('')
      } catch {
        if (active) {
          setOnline(false)
          setError('Synchronisation fehlgeschlagen.')
        }
      }
    }

    async function initialize() {
      try {
        const [me, crew, data] = await Promise.all([
          getMember(token!),
          getCrewMembers(token!),
          getCrewVotes(token!)
        ])

        if (!active) return

        setMember(me)
        setMembers(crew)
        setVotes(data)
        setOnline(true)

        timer = setInterval(refresh, 5000)
      } catch {
        if (active) {
          setError('Zugangslink ungültig oder Verbindung fehlgeschlagen.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void initialize()

    return () => {
      active = false
      if (timer) clearInterval(timer)
    }
  }, [token])

  const ranking = calculateRanking(artists, votes)
    .filter(a => a.score > 0)

  const mine = votes.filter(v => v.memberId === member?.id)
  const mustSee = mine.filter(v => v.priority === 3)
  const maxScore = members.length * 3

  const visible = artists.filter(a =>
    (stage === 'all' || a.stageId === stage) &&
    a.name.toLowerCase().includes(query.toLowerCase()) &&
    (tab !== 'mine' || mustSee.some(v => v.artistId === a.id))
  )

  async function vote(id: string, p: Priority) {
    if (!token || !member || busy.current) return

    const current = mine.find(v => v.artistId === id)
    const priority: Priority = current?.priority === p ? 0 : p

    busy.current = true
    revision.current++
    setSaving(true)
    setError('')

    try {
      await saveVote(token, id, priority)

      setVotes(old => {
        const next = old.filter(v =>
          !(v.memberId === member.id && v.artistId === id)
        )

        return priority === 0
          ? next
          : [...next, {
              memberId: member.id,
              artistId: id,
              priority
            }]
      })

      setOnline(true)
    } catch {
      setError('Stimme konnte nicht gespeichert werden. Bitte erneut versuchen.')
      setOnline(false)
    } finally {
      revision.current++
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <main>
      <header>
        <div className="mark">⬡</div>
        <small>FERROPOLIS · 18–20 JUNI</small>
        <h1>HIVE <span>CREW</span></h1>
        <h2>2027 / PHASE 01</h2>
        <p>{artists.length} Sets · {stages.length} Stages · 5 Freunde</p>
      </header>

      {loading ? (
        <aside>Verbindung zur Crew wird hergestellt …</aside>
      ) : !member ? (
        <section>
          <h3>🔒 Privater Crew-Zugang</h3>
          <p>Öffne deinen persönlichen Einladungslink.</p>
          {error && <aside>{error}</aside>}
        </section>
      ) : (
        <>
          <aside>
            {online ? '🟢 Verbunden' : '🔴 Offline'}
            {' · '}
            {saving ? 'Speichert …' : 'HIVE CREW 2027'}
          </aside>

          {error && <aside role="alert">{error}</aside>}

          <section>
            <small>ANGEMELDET ALS</small>
            <h3 style={{color: member.color}}>
              {member.name}
            </h3>
          </section>

          <nav>
            {[
              ['lineup', 'Line-up'],
              ['mine', `Must-see (${mustSee.length})`],
              ['crew', 'Crew-Ranking'],
              ['stats', 'Statistik']
            ].map(([id, label]) => (
              <button
                key={id}
                className={tab === id ? 'active' : ''}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          {tab === 'stats' ? (
            <CrewStats artists={artists} stages={stages} members={members} votes={votes} />
          ) : tab !== 'crew' ? (
            <>
              <div className="filters">
                <input
                  aria-label="Künstler suchen"
                  placeholder="Künstler suchen…"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
                <select
                  aria-label="Stage"
                  value={stage}
                  onChange={e => setStage(e.target.value)}
                >
                  <option value="all">Alle Stages</option>
                  {stages.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.emoji} {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <p className="legend">
                🔥 Must-see · 👍 Gerne · 🤷 Optional
              </p>

              <div className="stage-controls">
                <button onClick={() =>
                  setExpandedStages(stages.map(s => s.id))
                }>Alle öffnen</button>
                <button onClick={() =>
                  setExpandedStages([])
                }>Alle schließen</button>
              </div>

              {stages.map(s => {
                const list = visible.filter(a => a.stageId === s.id)

                const isOpen =
                  expandedStages.includes(s.id) ||
                  query.trim().length > 0 ||
                  stage !== 'all'

                return list.length > 0 && (
                  <section key={s.id}>
                    <button
                      className="stage-toggle"
                      style={{color: s.color}}
                      aria-expanded={isOpen}
                      onClick={() => toggleStage(s.id)}
                    >
                      <span>
                        {s.emoji} {s.name} · {list.length}
                      </span>
                      <span>{isOpen ? '▾' : '▸'}</span>
                    </button>

                    {isOpen && list.map(a => (
                      <article key={a.id}>
                        <div className="artist-info"><strong>{a.name}</strong><MusicLinks name={a.name} /></div>
                        <div className="buttons">
                          {levels.map(([p, emoji, label]) => (
                            <button
                              key={p}
                              title={label}
                              disabled={saving}
                              aria-label={`${a.name}: ${label}`}
                              aria-pressed={mine.some(v =>
                                v.artistId === a.id &&
                                v.priority === p
                              )}
                              onClick={() => void vote(a.id, p)}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </article>
                    ))}
                  </section>
                )
              })}

              {visible.length === 0 && <p>Keine passenden Sets.</p>}
            </>
          ) : (
            <section>
              <h3>Übereinstimmung · gemeinsame Sets</h3>

              <div
                className="matrix"
                style={{
                  gridTemplateColumns:
                    `repeat(${members.length + 1}, minmax(0,1fr))`
                }}
              >
                <span/>
                {members.map(m => (
                  <b key={`header-${m.id}`}>{m.name.slice(0,3)}</b>
                ))}

                {members.flatMap(m => [
                  <b key={`row-${m.id}`}>{m.name.slice(0,3)}</b>,
                  ...members.map(n => {
                    const count = votes.filter(v =>
                      v.memberId === m.id &&
                      votes.some(w =>
                        w.memberId === n.id &&
                        w.artistId === v.artistId
                      )
                    ).length

                    return (
                      <span
                        key={`${m.id}-${n.id}`}
                        style={{
                          background: count ? '#59461a' : '#242424'
                        }}
                      >
                        {count}
                      </span>
                    )
                  })
                ])}
              </div>

              <h3>🏆 Crew-Ranking</h3>

              {ranking.length === 0 && <p>Noch keine Stimmen.</p>}

              {ranking.map((a, i) => (
                <article className="rank" key={a.id}>
                  <strong>{i + 1}. {a.name}</strong>
                  <b>{a.score}/{maxScore}</b>

                  <div className="bar">
                    <div style={{
                      width: `${maxScore ? a.score / maxScore * 100 : 0}%`
                    }}/>
                  </div>

                  <small>
                    {a.votes.map(v =>
                      `${members.find(m => m.id === v.memberId)?.name}
                       ${levels.find(l => l[0] === v.priority)?.[1]}`
                    ).join(' · ')}
                  </small>
                </article>
              ))}


            </section>
          )}
        </>
      )}
    </main>
  )
}
