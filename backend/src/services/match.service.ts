
import { MatchStatus } from '@prisma/client'
import { prisma } from '../config/database'
import { env } from '../config/env'

export async function initializeDemoMatch() {
  const match = await prisma.match.upsert({
    where: {
      id: env.MATCH_ID,
    },

    update: {},

    create: {
      id: env.MATCH_ID,
      name: 'India vs Australia - Demo T20',
      teamA: 'India',
      teamB: 'Australia',
      status: MatchStatus.LIVE,
      currentCycle: 1,
      innings: 1,
      lastSeq: 0,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
    },
  })

  console.log(`Demo match ready: ${match.id}`)

  return match
}
