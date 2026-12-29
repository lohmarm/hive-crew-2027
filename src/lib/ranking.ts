import type { Artist, Vote } from '../types'

export function calculateRanking(
  artists: Artist[],
  votes: Vote[]
) {
  return artists.map(artist => {
    const artistVotes = votes.filter(
      v => v.artistId === artist.id && v.priority > 0
    )

    return {
      ...artist,
      score: artistVotes.reduce(
        (sum, v) => sum + v.priority, 0
      ),
      supporters: artistVotes.length,
      mustSee: artistVotes.filter(
        v => v.priority === 3
      ).length,
      votes: artistVotes,
    }
  }).sort((a, b) =>
    b.score - a.score ||
    b.mustSee - a.mustSee ||
    b.supporters - a.supporters ||
    a.name.localeCompare(b.name)
  )
}
