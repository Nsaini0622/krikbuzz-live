
import { Router } from 'express'
import { prisma } from '../config/database'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    res.status(200).json({
      matches,
    })
  } catch (error) {
    next(error)
  }
})

export default router
