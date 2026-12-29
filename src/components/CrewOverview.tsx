import { useState } from 'react'
import type { Artist, Stage, Member, Vote } from '../types'
import { MusicLinks } from './CrewExtras'
import './CrewOverview.css'

type Props = {
  artists: Artist[]
  stages: Stage[]
  members: Member[]
  votes: Vote[]
  currentMemberId?: string
}

const priorityIcon = (priority: number) =>
  priority === 3 ? '🔥' : priority === 2 ? '👍' : '🤷'

export function CrewOverview({
  artists,
  stages,
  members,
  votes,
  currentMemberId
}: Props) {
  const [filter, setFilter] = useState('all')

  const ranking = artists
    .map(artist => {
      const artistVotes = votes.filter(
        vote => vote.artistId === artist.id && vote.priority > 0
      )

      return {
        ...artist,
        votes: artistVotes,
        score: artistVotes.reduce((sum, vote) => sum + vote.priority, 0),
        supporters: artistVotes.length
      }
    })
    .filter(artist => artist.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      b.supporters - a.supporters ||
      a.name.localeCompare(b.name)
    )

  const shownRanking = ranking.filter(artist => {
    if (filter === 'common') {
      return artist.supporters >= 2
    }

    if (filter === 'others') {
      return (
        !!currentMemberId &&
        artist.votes.length > 0 &&
        artist.votes.every(
          vote => vote.memberId !== currentMemberId
        )
      )
    }

    if (filter.startsWith('member:')) {
      const memberId = filter.replace('member:', '')
      return artist.votes.some(vote => vote.memberId === memberId)
    }

    return true
  })

  const maxScore = Math.max(1, members.length * 3)

  const stageScores = stages
    .map(stage => ({
      ...stage,
      score: votes
        .filter(vote =>
          artists.some(
            artist =>
              artist.id === vote.artistId &&
              artist.stageId === stage.id
          )
        )
        .reduce((sum, vote) => sum + vote.priority, 0)
    }))
    .sort((a, b) => b.score - a.score)

  const maxStageScore = Math.max(
    1,
    ...stageScores.map(stage => stage.score)
  )

  const similarity = (a: Member, b: Member) => {
    const aVotes = new Set(
      votes
        .filter(vote => vote.memberId === a.id && vote.priority > 0)
        .map(vote => vote.artistId)
    )

    const bVotes = new Set(
      votes
        .filter(vote => vote.memberId === b.id && vote.priority > 0)
        .map(vote => vote.artistId)
    )

    const union = new Set([...aVotes, ...bVotes]).size

    if (union === 0) return null

    let intersection = 0
    aVotes.forEach(artistId => {
      if (bVotes.has(artistId)) intersection++
    })

    return Math.round((intersection / union) * 100)
  }

  return (
    <section className="crew-overview">
      <h3>Übereinstimmung</h3>

      <div
        className="crew-matrix"
        style={{
          gridTemplateColumns:
            `repeat(${members.length + 1}, minmax(0, 1fr))`
        }}
      >
        <span />
        {members.map(member => (
          <b key={`head-${member.id}`}>
            {member.name.slice(0, 3)}
          </b>
        ))}

        {members.flatMap(member => [
          <b key={`row-${member.id}`}>
            {member.name.slice(0, 3)}
          </b>,
          ...members.map(other => {
            const value = similarity(member, other)

            return (
              <span
                key={`${member.id}-${other.id}`}
                style={{
                  background:
                    value === null
                      ? '#242424'
                      : `hsl(45 65% ${12 + value * 0.22}%)`
                }}
              >
                {value === null ? '–' : `${value}%`}
              </span>
            )
          })
        ])}
      </div>

      <div className="crew-filter">
        <label htmlFor="crew-filter">Favoritenfilter</label>
        <select
          id="crew-filter"
          value={filter}
          onChange={event => setFilter(event.target.value)}
        >
          <option value="all">Alle Favoriten</option>
          <option value="common">Nur gemeinsame Favoriten</option>
          <option value="others">
            Nur fremde Favoriten (ohne meine)
          </option>
          {members.map(member => (
            <option key={member.id} value={`member:${member.id}`}>
              Nur {member.name}s Favoriten
            </option>
          ))}
        </select>
      </div>

      <h3>🏆 Crew-Ranking</h3>

      <div
        className="ranking-scroll"
        role="region"
        aria-label="Crew-Ranking"
      >
        {shownRanking.length === 0 ? (
          <p>Keine passenden Favoriten.</p>
        ) : (
          shownRanking.map((artist, index) => (
            <div className="ranking-row" key={artist.id}>
              <span className="ranking-number">{index + 1}</span>

              <div className="ranking-main">
                <div className="ranking-name">
                  <strong>{artist.name}</strong>
                  <MusicLinks name={artist.name} />
                </div>

                <small>
                  {artist.supporters} Crew-Mitglied
                  {artist.supporters === 1 ? '' : 'er'}
                </small>

                <div className="ranking-bar">
                  <div
                    style={{
                      width: `${(artist.score / maxScore) * 100}%`
                    }}
                  />
                </div>
              </div>

              <b className="ranking-score">
                {artist.score}/{maxScore}
              </b>
            </div>
          ))
        )}
      </div>

      <h3>Persönliche Favoriten</h3>

      <div className="personal-favorites">
        {members.map(member => {
          const favorites = shownRanking
            .filter(artist =>
              artist.votes.some(vote => vote.memberId === member.id)
            )
            .sort((a, b) => {
              const aPriority =
                a.votes.find(vote => vote.memberId === member.id)
                  ?.priority ?? 0

              const bPriority =
                b.votes.find(vote => vote.memberId === member.id)
                  ?.priority ?? 0

              return (
                bPriority - aPriority ||
                a.name.localeCompare(b.name)
              )
            })

          return (
            <div className="personal-card" key={member.id}>
              <div className="personal-card-header">
                <strong style={{ color: member.color }}>
                  {member.name}
                </strong>
                <span>{favorites.length}</span>
              </div>

              <div className="personal-scroll">
                {favorites.length === 0 ? (
                  <small>Keine passenden Favoriten.</small>
                ) : (
                  favorites.map(artist => {
                    const priority =
                      artist.votes.find(
                        vote => vote.memberId === member.id
                      )?.priority ?? 0

                    return (
                      <div
                        className="personal-favorite"
                        key={artist.id}
                      >
                        <div>
                          <strong>{artist.name}</strong>
                          <MusicLinks name={artist.name} />
                        </div>
                        <span>{priorityIcon(priority)}</span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      <h3>Stage-Ranking</h3>

      {stageScores.map(stage => (
        <div className="stage-stat" key={stage.id}>
          <div>
            <span>
              {stage.emoji} {stage.name}
            </span>
            <b>{stage.score}</b>
          </div>

          <div className="stage-stat-track">
            <div
              style={{
                width: `${(stage.score / maxStageScore) * 100}%`,
                background: stage.color
              }}
            />
          </div>
        </div>
      ))}
    </section>
  )
}
