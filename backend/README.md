# Tradesflow Backend

API separee pour Tradesflow. Ce backend devient la couche officielle pour les actions sensibles: authentification, admin, wallet manuel, KYC, support, notifications et real-time.

## Stack cible

- NestJS
- PostgreSQL Supabase
- Prisma
- JWT access token court
- Refresh token en cookie HttpOnly
- Bcrypt pour les mots de passe
- Helmet, CORS strict, rate limiting, validation DTO
- WebSockets pour notifications live

## Installation locale

```bash
npm install
cp .env.example .env
npx prisma generate
npm run typecheck
npm run build
npm run start:dev
```

## Variables d'environnement

Ne place jamais de secret prive dans le frontend. Les valeurs sensibles doivent rester dans `.env` local ou dans Railway/Render.

Variables principales:

```env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
JWT_SECRET="long-random-secret"
JWT_REFRESH_SECRET="another-long-random-secret"
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="backend-only"
```

## Prisma

Le modele de depart est dans `prisma/schema.prisma`.

Commandes utiles:

```bash
npx prisma validate
npx prisma migrate dev --name init
npx prisma generate
npx prisma studio
```

## Architecture cible

```text
src/
  auth/
  users/
  trades/
  wallet/
  kyc/
  admin/
  realtime/
  support/
  common/
  prisma/
```

## Regles de securite

- Le frontend ne supprime pas les utilisateurs directement.
- Les admins passent par des endpoints backend proteges.
- Les refresh tokens sont stockes en cookies HttpOnly.
- Les paiements restent manuels, mais chaque depot/retrait doit avoir un statut auditable.
- Les cles Supabase service role restent uniquement dans l'environnement backend.

## Deploiement gratuit d'abord

- Frontend: Vercel
- Backend: Render ou Railway
- Database: Supabase free tier
- Analytics: Mixpanel free tier
- Support: Crisp free tier
