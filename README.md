# NilHub

Online catalogues for small businesses: each shop gets its own public page, and its owner manages it from a dashboard.

## What's inside

- `nilhub-frontend`: Next.js and TypeScript, Tailwind and Radix UI, Mercado Pago.
- `nilhub-backend`: Express API on MongoDB, JWT sign-in, image uploads to Cloudinary and e-mail through Nodemailer.

## Run it locally

```bash
cd nilhub-backend && npm install && npm run dev
```

```bash
cd nilhub-frontend && npm install && npm run dev
```

Each part reads its own environment variables (database, Cloudinary, mail and payment keys).

---

En español: plataforma de catálogos virtuales para emprendedores.
