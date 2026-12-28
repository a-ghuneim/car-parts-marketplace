# Frontend

From the `frontend` directory, run `npm ci` to install dependencies and `npm run dev` to start the React app. Open `http://localhost:5173`. Vite forwards `/api` and `/uploads` to the local backend on port 3001. See the [backend setup](../backend/README.md) to run both parts together.

## Where to start reading

1. [`src/main.tsx`](src/main.tsx) starts React and connects the session and cart to the app.
2. [`src/App.tsx`](src/App.tsx) shows which page opens for each URL. For example, `/register` opens [`Register.tsx`](src/pages/Register.tsx).
3. `src/pages` contains the page components. `src/layouts` wraps them with navigation shared across the marketplace and dashboards.
4. [`src/lib/api.ts`](src/lib/api.ts) sends requests to Express. [`src/hooks/useAsync.ts`](src/hooks/useAsync.ts) lets pages show loading, error, and success states while they fetch data.

Open `/styleguide` to see the shared controls from `src/components/ui`. The links shown in the navigation come from `src/config/navigation.ts`.

## Try the dashboards

With the backend running, sign in with a [demo account](../backend/src/database/seeds/README.md#demo-sign-in). A direct link to `/dashboard/listings` or `/admin/users` sends you to sign in first. Approved sellers return to the listings page and administrators return to the users page when they sign in with the matching role. The session is restored through `/api/auth/me` when you refresh the page.

At phone widths, use **Open menu** to navigate the marketplace or dashboard. On desktop, the dashboard sidebar can collapse to icons. Many destination pages are placeholders for their respective feature tasks.

Run `npm run build` to check the TypeScript code and create a production build.
