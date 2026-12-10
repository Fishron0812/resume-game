# Structurize: Engineer's Blueprint

An interactive 2D civil engineering builder mini-game and resume dossier built with React, TypeScript, Tailwind CSS, and HTML5 Canvas. Solving each structural load test unlocks a section of **Aaron Thiong Yiew Hoe's** civil engineering resume.

## Playable Blueprint Stages

1. **Stage 1 — River Crossing (`Academic Foundation`)**: Span a 4-bay canyon gap for an inspection truck using beams, diagonal truss braces, or a center pier column.
2. **Stage 2 — Dual-Deck Pavilion (`Infrastructure & Fieldwork`)**: Construct and brace a 2-story steel frame to support live gravity floor loads.
3. **Stage 3 — Seismic Tower (`Seismic & HVSR Research – FYP`)**: Build and cross-brace a 3-tier tower to survive a simulated lateral earthquake shake test.
4. **Master Blueprint Summary (`Engineering Toolkit`)**: View the full printable resume dossier with direct contact links and software/fieldwork toolkit.

## Editing Profile Data

All resume content lives in a single typed config object in [`src/data/resumeConfig.ts`](src/data/resumeConfig.ts) (`RESUME_CONFIG`).

## Local Development

```bash
npm install
npm run dev
```

Additional scripts:
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm run build` — Production build to `dist/`
- `npm run preview` — Preview the production build locally

## Deploying to Vercel

This is a 100% client-side Vite + React static web app with no required environment variables.

1. Push the repository to GitHub.
2. Import the repository in Vercel.
3. Keep the default Vite preset (`npm run build`, output directory `dist`).
4. Deploy.
