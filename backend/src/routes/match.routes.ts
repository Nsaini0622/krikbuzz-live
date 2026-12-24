
import { Router } from 'express'
import { Role } from '@prisma/client'

import { prisma } from '../config/database'

import {
  authenticate,
} from '../middleware/auth.middleware'

import {
  requireRole,
} from '../middleware/role.middleware'

import { ApiError } from '../utils/api-error'

const router = Router()

router.get('/', async (_req, res) => {
  const matches = await prisma.match.findMany({
    orderBy: {
      createdAt: 'desc',
    },
  })

  res.status(200).json({
    matches,
  })
})

router.post(
  '/:id/simulate',

  authenticate,

  requireRole(Role.ADMIN),

  async (req, res) => {
    const matchId = req.params.id;

if (typeof matchId !== "string" || !matchId.trim()) {
  res.status(400).json({
    error: "Invalid match ID",
  });
  return;
}

const match = await prisma.match.findUnique({
  where: {
    id: matchId,
  },
});

    if (!match) {
      throw new ApiError(
        404,
        'Match not found'
      )
    }

    res.status(501).json({
      error: 'Simulator will be implemented in Phase 3',
      authorized: true,
      matchId: match.id,
    })
  }
)

export default router
