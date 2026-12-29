import { useState } from 'react'
import type { Artist, Stage, Member, Vote } from '../types'
import { MonthlyListeners, MusicLinks } from './CrewExtras'
import './CrewOverview.css'

type Props = {
  artists: Artist[]
  stages: Stage[]
  members: Member[]
  votes: Vote[]
  currentMemberId?: string
  monthlyListeners?: Record<string, number>
}

const priorityIcon = (priority: number) =>
  priority === 3 ? '🔥' : priority === 2 ? '👍' : '🤷'

export function CrewOverview({
  artists,
  members,
  votes,
  currentMemberId,
  monthlyListeners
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

  const mustSeeSet = (member: Member) => new Set(
    votes
      .filter(vote => vote.memberId === member.id && vote.priority === 3)
      .map(vote => vote.artistId)
  )

  const mustSeeCount = (member: Member) => mustSeeSet(member).size

  const commonFavorites = (a: Member, b: Member) => {
    const aVotes = mustSeeSet(a)
    const bVotes = mustSeeSet(b)

    let intersection = 0
    aVotes.forEach(artistId => {
      if (bVotes.has(artistId)) intersection++
    })

    return intersection
  }

  const commonPercentage = (a: Member, b: Member) => {
    const denominator = Math.max(mustSeeCount(a), mustSeeCount(b))
    return denominator === 0
      ? null
      : Math.round((commonFavorites(a, b) / denominator) * 100)
  }

  const maxMustSee = Math.max(1, ...members.map(mustSeeCount))

  return (
    <section className="crew-overview">
      <h3>Must-see-Übersicht</h3>
      <small>Diagonal: eigene Must-sees · oben: gemeinsame Anzahl · unten: gemeinsamer Anteil an der größeren Must-see-Auswahl.</small>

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
          ...members.map((other, column) => {
            const isDiagonal = members.indexOf(member) === column
            const isLowerHalf = members.indexOf(member) > column
            const common = commonFavorites(member, other)
            const count = isDiagonal ? mustSeeCount(member) : common
            const percentage = isLowerHalf ? commonPercentage(member, other) : null
            const displayValue = isDiagonal
              ? `${count}`
              : isLowerHalf
                ? percentage === null ? '–' : `${percentage}%`
                : `${count}`
            const intensity = isLowerHalf
              ? (percentage ?? 0) / 100
              : count / maxMustSee

            return (
              <span
                key={`${member.id}-${other.id}`}
                aria-label={isDiagonal
                  ? `${count} eigene Must-see-Acts`
                  : isLowerHalf
                    ? `${displayValue} gemeinsame Must-sees`
                    : `${count} gemeinsame Must-sees`}
                style={{
                  background: intensity === 0
                    ? '#242424'
                    : `hsl(45 65% ${12 + intensity * 22}%)`
                }}
              >
                {displayValue}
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
                  <MonthlyListeners name={artist.name} monthlyListeners={monthlyListeners} />
                  <MusicLinks name={artist.name} monthlyListeners={monthlyListeners} />
                </div>

                <small className="ranking-voters" title="Crew-Mitglieder, die diesen Act gewählt haben">
                  {members
                    .filter(member => artist.votes.some(vote => vote.memberId === member.id))
                    .map(member => member.name.slice(0, 1).toUpperCase())
                    .join(' · ') || '–'}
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
                          <MonthlyListeners name={artist.name} monthlyListeners={monthlyListeners} />
                          <MusicLinks name={artist.name} monthlyListeners={monthlyListeners} />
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

    </section>
  )
}
