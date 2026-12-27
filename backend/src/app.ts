
import readinessRoutes
  from "./routes/readiness.routes";
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'

import { env } from './config/env'

import healthRoutes from './routes/health.routes'
import matchRoutes from './routes/match.routes'
import authRoutes from './routes/auth.routes'

import {
  notFound,
  errorHandler,
} from './middleware/error.middleware'

const app = express()

if (process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

app.use(
  "/api/ready",
  readinessRoutes
);


app.disable('x-powered-by')

app.use(helmet())

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
)

app.use(express.json({
  limit: '16kb',
}))

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

app.get('/', (_req, res) => {
  res.json({
    name: 'Krikbuzz Live API',
    version: '1.0.0',
    status: 'running',
  })
})

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/matches', matchRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
