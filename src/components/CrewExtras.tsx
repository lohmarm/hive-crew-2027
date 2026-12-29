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

export function MusicLinks({name}: {name: string}) {
  const acts = name
    .split(/\s+B2B\s+/i)
    .map(n => n.replace(/\s*\((?:Live|Schranz Set)\)\s*$/i, '').trim())

  return (
    <div className="music-links">
      {acts.map((act, i) => (
        <div className="music-link-row" key={i}>
          {acts.length > 1 && <small>{act}</small>}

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
        </div>
      ))}
    </div>
  )
}

export function CrewStats({artists,stages,members,votes}:{artists:Artist[],stages:Stage[],members:Member[],votes:Vote[]}) {
  const [metric,setMetric]=useState<'cosine'|'jaccard'>('cosine')
  const vectors = members.map(member =>
    artists.map(artist =>
      votes.find(
        vote =>
          vote.memberId === member.id &&
          vote.artistId === artist.id
      )?.priority ?? null
    )
  )

  function similarity(
    a: Array<number | null>,
    b: Array<number | null>
  ) {
    const compared = a
      .map((value, index) => [value, b[index]] as const)
      .filter(([x, y]) => x !== null && y !== null)

    if (compared.length === 0) return null

    if (metric === 'jaccard') {
      const numerator = compared.reduce(
        (sum, [x, y]) => sum + Math.min(x!, y!),
        0
      )

      const denominator = compared.reduce(
        (sum, [x, y]) => sum + Math.max(x!, y!),
        0
      )

      return denominator === 0
        ? 1
        : numerator / denominator
    }

    const numerator = compared.reduce(
      (sum, [x, y]) => sum + x! * y!,
      0
    )

    const lengthA = Math.sqrt(
      compared.reduce((sum, [x]) => sum + x! * x!, 0)
    )

    const lengthB = Math.sqrt(
      compared.reduce((sum, [, y]) => sum + y! * y!, 0)
    )

    return lengthA === 0 || lengthB === 0
      ? 1
      : numerator / (lengthA * lengthB)
  }

  const stageScores=stages.map(s=>({...s,score:votes.filter(v=>artists.some(a=>a.id===v.artistId&&a.stageId===s.id)).reduce((sum,v)=>sum+v.priority,0)})).sort((a,b)=>b.score-a.score)
  const max=Math.max(1,...stageScores.map(s=>s.score))
  const common=artists.filter(a=>members.filter(m=>votes.some(v=>v.artistId===a.id&&v.memberId===m.id&&v.priority===3)).length>=2)
  return <section className="crew-stats">
    <h3>Crew-Statistik</h3>
    <p>{votes.filter(v=>v.priority>0).length} Stimmen · {members.filter(m=>votes.some(v=>v.memberId===m.id&&v.priority>0)).length}/{members.length} aktive Mitglieder</p>
    <h3>Musikalische Ähnlichkeit</h3>
    <div className="stat-switch"><button aria-pressed={metric==='cosine'} onClick={()=>setMetric('cosine')}>Cosinus</button><button aria-pressed={metric==='jaccard'} onClick={()=>setMetric('jaccard')}>Jaccard gewichtet</button></div>
    <p>{metric==='cosine'?'Berücksichtigt Prioritäten von 1 bis 3.':'Vergleicht bewertete Acts gewichtet anhand ihrer Prioritäten.'} – bedeutet nicht berechenbar.</p>
    <div className="stats-matrix" style={{gridTemplateColumns:`repeat(${members.length+1},minmax(0,1fr))`}}><span/>{members.map(m=><b key={m.id} title={m.name}>{m.name.slice(0,3)}</b>)}{members.flatMap((m,i)=>[<b key={'r'+m.id} title={m.name}>{m.name.slice(0,3)}</b>,...members.map((n,j)=>{const v=similarity(vectors[i],vectors[j]);return <span key={m.id+n.id} style={{background:v===null?'#242424':`hsl(45 65% ${12+v*22}%)`}}>{v===null?'–':Math.round(v*100)+'%'}</span>})])}</div>
    <div className="similarity-guide">
      <h4>Wie liest man die Matrix?</h4>

      <p>
        Die Namen stehen sowohl oben als auch links.
        Jede Zelle vergleicht die Person in der Zeile mit der Person in der Spalte.
      </p>

      <div className="similarity-guide-row">
        <strong>100 %</strong>
        <span>Sehr ähnliche Auswahl</span>
      </div>

      <div className="similarity-guide-row">
        <strong>70–90 %</strong>
        <span>Viele gemeinsame Acts</span>
      </div>

      <div className="similarity-guide-row">
        <strong>30–60 %</strong>
        <span>Teilweise Überschneidung</span>
      </div>

      <div className="similarity-guide-row">
        <strong>0–20 %</strong>
        <span>Kaum gemeinsame Acts</span>
      </div>

      <div className="similarity-guide-row">
        <strong>–</strong>
        <span>Noch nicht genügend Stimmen</span>
      </div>

      <p className="similarity-method">
        <strong>Cosinus:</strong> Berücksichtigt die Prioritäten
        Must-see, Gerne und Optional.
      </p>

      <p className="similarity-method">
        <strong>Jaccard:</strong> Betrachtet nur, ob ein Act gewählt
        wurde, nicht wie hoch die Priorität war.
      </p>
    </div>

    <h3>Abstimmungen pro Person</h3>
    {members.map(m=><div className="stat-person" key={m.id}><strong style={{color:m.color}}>{m.name}</strong><span>{[3,2,1].map((p,i)=>`${['🔥','👍','🤷'][i]} ${votes.filter(v=>v.memberId===m.id&&v.priority===p).length}`).join(' · ')}</span></div>)}
    <h3>Stage-Ranking</h3><small>Absolute Punktzahl, nicht nach Anzahl der Sets normalisiert.</small>
    {stageScores.map(s=><div className="stat-stage" key={s.id}><div>{s.emoji} {s.name} <b>{s.score}</b></div><div className="stat-track"><div style={{width:`${s.score/max*100}%`,background:s.color}}/></div></div>)}
    <h3>Gemeinsame Must-see-Acts ({common.length})</h3><small>Mindestens zwei Must-see-Stimmen.</small>
    {common.length===0?<p>Noch keine gemeinsamen Must-see-Acts.</p>:common.map(a=><div className="stat-person" key={a.id}><strong>{a.name}</strong><span>{members.filter(m=>votes.some(v=>v.memberId===m.id&&v.artistId===a.id&&v.priority===3)).map(m=>m.name).join(', ')}</span></div>)}
  </section>
}
