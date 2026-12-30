# Harish Huded: portfolio

Personal portfolio site built with React, TypeScript, Vite and three.js.
It is a static site: no database, no server code, no keys and no `.env` file.

## Run it on a computer

Needs Node.js 22.12 or newer.

```
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`.

## Host it on Cloudflare

1. In the Cloudflare dashboard open **Workers & Pages**, choose **Create**, and connect this GitHub repository.
2. Project name: `harish-website`. If you choose another name, change `name` in `wrangler.jsonc` to match.
3. Build command: `npm run build`
4. Deploy command: `npx wrangler deploy`
5. Leave the environment variables empty and deploy.

Every later change pushed to GitHub is built and published automatically.

## Change the content

- Text, projects, skills, education, contact details: `src/data/portfolio.ts`
- Other languages: `src/data/translations`. Each file maps the exact English text to its translation, so update it when the English changes.
- Resume, photo and project pictures: `public/files`

Credits for the 3D models are in `public/models/CREDITS.txt`.
