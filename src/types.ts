export type Priority = 0 | 1 | 2 | 3

export interface Stage {
  id: string
  name: string
  color: string
  emoji: string
}

export interface Artist {
  id: string
  name: string
  stageId: string
  startTime?: string
  endTime?: string
}

export interface Member {
  id: string
  name: string
  color: string
}

export interface Vote {
  memberId: string
  artistId: string
  priority: Priority
}
