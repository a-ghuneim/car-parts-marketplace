# Frontend

Run `npm ci` and `npm run dev` to start the React and TypeScript app.
Run `npm run build` to check types and produce the production build.

The running application uses the layouts in `src/layouts`, navigation definitions in `src/config/navigation.ts`, and shared controls in `src/components/ui`. Open `/styleguide` to inspect the controls.

To check protected navigation locally, run the backend on port 5000 and sign in at `/login`. Approved sellers can open `/dashboard/listings` and administrators can open `/admin/users`. A direct link returns you to the requested page after sign-in. Other roles see an access-denied message. The session uses the backend's bearer token and is restored through `/api/auth/me`.

At phone widths, use **Open menu** to navigate the marketplace or dashboard. On desktop, the dashboard sidebar can collapse to icons. Many destination pages are placeholders for their respective feature tasks.
