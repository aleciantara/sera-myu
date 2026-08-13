# 06 — Tech stack

## Frontend

| Tool | Purpose | Why |
|---|---|---|
| Next.js 14 (App Router) | UI framework | SSR + SSG + API routes in one project. Static pages (lyrics, gallery) and dynamic pages (tickets, live availability) handled seamlessly. |
| Tailwind CSS | Styling | Utility-first, purges unused CSS, keeps dark navy + dual pink palette consistent with no runtime cost. |
| Framer Motion | Animations | Team-swap transitions, seat hover effects, calendar date reveals — theatrical production quality. |

## Backend

| Tool | Purpose | Why |
|---|---|---|
| Next.js API routes | Primary API layer | Ticket reservation, merch cart, order creation — same repo and deploy as frontend, zero extra config. |
| Node.js + Express | WebSocket server | Real-time seat locking — prevents two users booking the same seat simultaneously. Needed for the 10-min seat hold. |

## Database

| Tool | Purpose | Why |
|---|---|---|
| PostgreSQL | Primary database | Relational model is right fit — tickets → shows, orders → users, merch → teams. ACID transactions prevent overselling. |
| Prisma ORM | Database client | Type-safe queries, auto-migrations, schema-as-code. Native Next.js integration. |
| Redis (Upstash) | Seat hold cache | 10-minute seat lock via Redis TTL keys — standard ticketing industry pattern. Also handles session caching. |

## Auth & payments

| Tool | Purpose | Why |
|---|---|---|
| NextAuth.js | Authentication | Email/password + OAuth (Google). Sessions, JWTs, DB adapters native to Next.js. |
| Stripe | Payments | Industry standard for ticketing. PCI compliance, receipts, refunds, webhooks for e-ticket delivery. No monthly fee. |

## Media & assets

| Tool | Purpose | Why |
|---|---|---|
| Cloudinary | Image hosting | On-the-fly transforms, auto WebP, generous free tier. Cast photo thumbnails and gallery optimization. |
