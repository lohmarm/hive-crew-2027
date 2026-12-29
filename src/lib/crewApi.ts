import { supabase } from './supabase'
import type { Member, Vote, Priority } from '../types'

export function getAccessToken(): string | null {
  const params = new URLSearchParams(
    window.location.hash.slice(1)
  )
  return params.get('token')
}

export async function getMember(token: string): Promise<Member> {
  const { data, error } = await supabase.rpc(
    'get_member', { p_token: token }
  )

  if (error) throw error
  if (!data?.length) throw new Error('Ungültiger Zugangslink')

  return data[0]
}

export async function getCrewMembers(
  token: string
): Promise<Member[]> {
  const { data, error } = await supabase.rpc(
    'get_crew_members', { p_token: token }
  )

  if (error) throw error
  return data ?? []
}

export async function getCrewVotes(
  token: string
): Promise<Vote[]> {
  const { data, error } = await supabase.rpc(
    'get_crew_votes', { p_token: token }
  )

  if (error) throw error

  return (data ?? []).map((v: { member_id: string; artist_id: string; priority: number }) => ({
    memberId: v.member_id,
    artistId: v.artist_id,
    priority: v.priority as Priority
  }))
}

export async function saveVote(
  token: string,
  artistId: string,
  priority: Priority | null
): Promise<void> {
  const { error } = await supabase.rpc('set_vote', {
    p_token: token,
    p_artist_id: artistId,
    p_priority: priority
  })

  if (error) throw error
}
