import { useState } from 'react'
import type { Artist, Stage, Member, Vote } from '../types'

function SpotifyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1ED760" />
      <path
        d="M6 9c4-1.6 8.3-1.1 12 .5M6.7 12.2c3.2-1.1 6.7-.8 10.1.4M7.6 15.3c2.4-.7 5-.5 7.5.3"
        fill="none"
        stroke="#111"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SoundCloudIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="22" aria-hidden="true">
      <path
        fill="#FF5500"
        d="M3 17h1.2v-5H3v5Zm2 0h1.2V9H5v8Zm2 0h1.2V7H7v10Zm2 0h1.2V5.8H9V17Zm2 0h1.2V8H11v9Zm2-6.2A5.2 5.2 0 0 1 18 17h-5v-6.2Z"
      />
    </svg>
  )
}

export function MusicLinks({name, monthlyListeners}: {name: string; monthlyListeners?: Record<string, number>}) {
  return <MusicLinksWithListeners name={name} monthlyListeners={monthlyListeners} />
}

export function MonthlyListeners({
  name,
  monthlyListeners
}: {
  name: string
  monthlyListeners?: Record<string, number>
}) {
  const key = name.replace(/\s*\((?:Live|Schranz Set)\)\s*$/i, '').trim()
  const value = monthlyListeners?.[key]

  if (value === undefined) return null

  const formatted = value >= 1_000_000
    ? `${(value / 1_000_000).toLocaleString('de-DE', {maximumFractionDigits: 1})} Mio.`
    : value >= 1_000
      ? `${Math.round(value / 1_000).toLocaleString('de-DE')} Tsd.`
      : value.toLocaleString('de-DE')

  return <small className="monthly-listeners"> · {formatted} monatl. Hörer</small>
}

function MusicLinksWithListeners({
  name,
  monthlyListeners
}: {
  name: string
  monthlyListeners?: Record<string, number>
}) {
  const acts = name
    .split(/\s+B2B\s+/i)
    .map(n => n.replace(/\s*\((?:Live|Schranz Set)\)\s*$/i, '').trim())

  return (
    <div className="music-links">
      {acts.map((act, i) => {
        const links = <>
          <a
            href={'https://open.spotify.com/search/' + encodeURIComponent(act)}
            target="_blank"
            rel="noopener noreferrer"
            title={act + ' auf Spotify'}
            aria-label={act + ' auf Spotify'}
            className="spotify-icon"
          >
            <SpotifyIcon />
          </a>
          <a
            href={'https://soundcloud.com/search?q=' + encodeURIComponent(act)}
            target="_blank"
            rel="noopener noreferrer"
            title={act + ' auf SoundCloud'}
            aria-label={act + ' auf SoundCloud'}
            className="soundcloud-icon"
          >
            <SoundCloudIcon />
          </a>
        </>

        if (acts.length > 1) {
          return <div className="music-link-row music-link-row-b2b" key={i}>
            <div className="music-link-icons">{links}</div>
            <div className="music-link-act">
              <small>{act}</small>
              <MonthlyListeners name={act} monthlyListeners={monthlyListeners} />
            </div>
          </div>
        }

        return <div className="music-link-row" key={i}>{links}</div>
      })}
    </div>
  )
}

type SimilarityMetric = 'cosine' | 'jaccard'

type SimilarityTableProps = {
  metric: SimilarityMetric
  members: Member[]
  vectors: Array<Array<number | null>>
}

function similarity(
  metric: SimilarityMetric,
  a: Array<number | null>,
  b: Array<number | null>
) {
  if (metric === 'jaccard') {
    const union = a.reduce<number>(
      (sum, value, index) => sum + (value !== null || b[index] !== null ? 1 : 0),
      0
    )
    const intersection = a.reduce<number>(
      (sum, value, index) => sum + (value !== null && b[index] !== null ? 1 : 0),
      0
    )

    return union === 0 ? null : intersection / union
  }

  const compared = a
    .map((value, index) => [value, b[index]] as const)
    .filter(([x, y]) => x !== null || y !== null)

  if (compared.length === 0) return null

  const numerator = compared.reduce(
    (sum, [x, y]) => sum + (x ?? 0) * (y ?? 0),
    0
  )
  const lengthA = Math.sqrt(
    compared.reduce((sum, [x]) => sum + (x ?? 0) * (x ?? 0), 0)
  )
  const lengthB = Math.sqrt(
    compared.reduce((sum, [, y]) => sum + (y ?? 0) * (y ?? 0), 0)
  )

  return lengthA === 0 || lengthB === 0
    ? null
    : numerator / (lengthA * lengthB)
}

function SimilarityTable({metric, members, vectors}: SimilarityTableProps) {
  const title = metric === 'cosine' ? 'Cosinus-Matrix' : 'Jaccard-Matrix'

  return (
    <div className="similarity-table-wrap">
      <h4>{title}</h4>
      <table className="similarity-table">
        <caption className="sr-only">{title} der Crew</caption>
        <thead>
          <tr>
            <th scope="col" />
            {members.map(member => (
              <th scope="col" key={`head-${metric}-${member.id}`} title={member.name}>
                {member.name.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {members.map((member, row) => (
            <tr key={`row-${metric}-${member.id}`}>
              <th scope="row" title={member.name}>{member.name.slice(0, 3)}</th>
              {members.map((other, column) => {
                const value = similarity(metric, vectors[row], vectors[column])
                return (
                  <td
                    key={`${metric}-${member.id}-${other.id}`}
                    style={{
                      background: value === null
                        ? '#242424'
                        : `hsl(45 65% ${12 + value * 22}%)`
                    }}
                  >
                    {value === null ? '–' : `${Math.round(value * 100)}%`}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CrewStats({artists, stages, members, votes}: {artists: Artist[], stages: Stage[], members: Member[], votes: Vote[]}) {
  const [metric, setMetric] = useState<SimilarityMetric>('cosine')
  const vectors = members.map(member =>
    artists.map(artist =>
      votes.find(vote => vote.memberId === member.id && vote.artistId === artist.id)?.priority ?? null
    )
  )

  const totalVotes = artists.length * members.length
  const chosenVotes = votes.length
  const openVotes = Math.max(0, totalVotes - chosenVotes)
  const activeMembers = members.filter(member =>
    votes.some(vote => vote.memberId === member.id)
  )
  const count = (priority: number) => votes.filter(vote => vote.priority === priority).length

  const stageScores = stages
    .map(stage => ({
      ...stage,
      score: votes
        .filter(vote => artists.some(artist => artist.id === vote.artistId && artist.stageId === stage.id))
        .reduce((sum, vote) => sum + vote.priority, 0)
    }))
    .sort((a, b) => b.score - a.score)
  const maxStageScore = Math.max(1, ...stageScores.map(stage => stage.score))

  return (
    <section className="crew-stats">
      <h3>Crew-Statistik</h3>
      <div className="crew-vote-summary">
        <div><strong>{chosenVotes}</strong><span>gewählt</span></div>
        <div><strong>{openVotes}</strong><span>noch nicht gewählt</span></div>
      </div>
      <p className="vote-counts">🔥 {count(3)} · 👍 {count(2)} · 🤷 {count(1)} · ❌ {count(0)} · ⏳ {openVotes}</p>
      <p>{activeMembers.length} aktive · {members.length - activeMembers.length} nicht aktive Mitglieder</p>

      <h3>Musikalische Ähnlichkeit</h3>
      <div className="stat-switch" role="group" aria-label="Ähnlichkeitsmethode">
        <button aria-pressed={metric === 'cosine'} onClick={() => setMetric('cosine')}>Cosinus</button>
        <button aria-pressed={metric === 'jaccard'} onClick={() => setMetric('jaccard')}>Jaccard</button>
      </div>
      {metric === 'cosine' ? (
        <p className="similarity-method"><strong>Cosinus:</strong> Vergleicht die Richtung der Bewertungsprofile. Wenn zwei Personen dieselben Acts ähnlich priorisieren, liegen ihre Profile näher beieinander; wenn eine Person diese Acts deutlich wichtiger findet als die andere, sinkt die Ähnlichkeit. Beispiel: Gemeinsame Must-sees ziehen die Profile zusammen, unterschiedlich gesetzte Prioritäten auseinander.</p>
      ) : (
        <p className="similarity-method"><strong>Jaccard:</strong> Vergleicht die Überschneidung der bewerteten Acts. Wenn beide Personen dieselben Acts bewertet haben, steigt der Wert; wenn viele Acts nur bei einer Person vorkommen, sinkt er. Beispiel: Eine große gemeinsame Schnittmenge spricht für ähnlichen Geschmack, viele eigene Acts für unterschiedliche Auswahl.</p>
      )}

      <div className="similarity-guide">
        <h4>Wie liest man die Matrix?</h4>
        <p>Die Namen stehen oben und links. Jede Zelle vergleicht die Person in der Zeile mit der Person in der Spalte.</p>
        <div className="similarity-guide-row"><strong>100 %</strong><span>Sehr ähnliche Auswahl</span></div>
        <div className="similarity-guide-row"><strong>70–90 %</strong><span>Viele gemeinsame Acts</span></div>
        <div className="similarity-guide-row"><strong>30–60 %</strong><span>Teilweise Überschneidung</span></div>
        <div className="similarity-guide-row"><strong>0–20 %</strong><span>Kaum gemeinsame Acts</span></div>
        <div className="similarity-guide-row"><strong>–</strong><span>Noch nicht genügend Stimmen</span></div>
      </div>

      <SimilarityTable metric={metric} members={members} vectors={vectors} />

      <h3>Abstimmungen pro Person</h3>
      {members.map(member => {
        const memberVotes = votes.filter(vote => vote.memberId === member.id)
        const open = Math.max(0, artists.length - memberVotes.length)
        return (
          <div className="stat-person" key={member.id}>
            <strong style={{color: member.color}}>{member.name}</strong>
            <span className="vote-counts">🔥 {memberVotes.filter(v => v.priority === 3).length} · 👍 {memberVotes.filter(v => v.priority === 2).length} · 🤷 {memberVotes.filter(v => v.priority === 1).length} · ❌ {memberVotes.filter(v => v.priority === 0).length} · ⏳ {open}</span>
          </div>
        )
      })}

      <h3>Stage-Ranking</h3>
      <small>Summe aller Punkte über die Sets dieser Stage; nicht durch die Anzahl der Sets geteilt.</small>
      {stageScores.map(stage => (
        <div className="stat-stage" key={stage.id}>
          <div><span>{stage.emoji} {stage.name}</span><b>{stage.score}</b></div>
          <div className="stat-track"><div style={{width: `${stage.score / maxStageScore * 100}%`, background: stage.color}} /></div>
        </div>
      ))}
    </section>
  )
}
