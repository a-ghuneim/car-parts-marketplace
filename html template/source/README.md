# PartLine frontend

React 18, TypeScript (strict) and Vite.

This folder holds the React source for the HTML preview. Start with [src/App.tsx](src/App.tsx) to find a page by its URL. The [marketplace frontend](../../frontend/README.md) has the working account, seller, and admin flows.

    npm install
    npm run dev        # http://localhost:5173, forwards /api to http://localhost:5000
    npm run typecheck
    npm run build      # typecheck, then production build in dist/

Pages to try: `/`, `/styleguide`, `/dashboard`, `/admin`.

## Folders

    src/
      components/
        ui/             Button, Input, Select and the other building blocks
        layout/         Navbar, Footer, Sidebar
        illustrations/  Wheel drawing and part silhouettes (plain SVG)
      layouts/          MarketplaceLayout, DashboardLayout
      pages/            One folder per page
      config/           Navigation links, brand name
      context/          Data shared between the navbar and pages
      services/         One function per API request
      hooks/            useAsync, useMediaQuery, ...
      lib/              API client, price format, shared motion settings
      styles/           tokens.css (colours, type, spacing) and base.css
      types/            Shared TypeScript types

## Adding a page

1. Create it in `src/pages/`.
2. Add a `<Route>` in `src/App.tsx`, inside the marketplace, seller or admin group. The layout comes with the group.
3. If it needs a link, add it in `src/config/navigation.ts`.

## Using the components

    import { Button, Input, Select } from '@/components/ui';

    <Button as={Link} to="/shop">Shop parts</Button>
    <Button type="submit" loading={saving}>Save changes</Button>
    <Input label="Price" type="number" unit="USD" error={errors.price} required />

`Input`, `Select`, `Textarea` and `PasswordInput` forward their ref, so they work with React Hook Form's `register`.
Every component is shown working at `/styleguide`.

## Loading data

    const load = useCallback((signal: AbortSignal) => api.get<Part[]>('/parts', { signal }), []);
    const parts = useAsync(load);

    <DataState state={parts} onRetry={parts.reload} isEmpty={(list) => list.length === 0} empty="No parts yet.">
      {(list) => <PartList parts={list} />}
    </DataState>

`DataState` shows the skeleton, the error with a retry button, the empty message or the content.

`api` expects errors as `{ "message": "...", "errors": { "fieldName": "..." } }` with a 4xx or 5xx status.
`errors` ends up in `ApiError.fields`, ready for each input's `error` prop.

## What the backend must send

The project contains no sample data. These three requests fill the pages, and the matching
TypeScript types are in `src/types/api.ts`. Field names must match exactly. Send the array or
object itself, not wrapped in `{ data: ... }`.

**GET /api/categories** fills the categories panel and the drawers on the home page.

    [{ "id": 1, "name": "Brakes", "slug": "brakes", "icon": "disc",
       "subcategories": [{ "id": 10, "name": "Brake discs", "slug": "discs", "icon": "disc" }] }]

`icon` picks one of the drawings below. Use `null`, or any other word, for a plain nut.

    disc pads caliper hose rim tyre hub nut shock spring arm joint piston plug belt filter
    battery headlight alternator sensor bumper mirror door windscreen

**GET /api/vehicles** fills the car picker.

    [{ "id": 1, "name": "Toyota", "models": [{ "id": 1, "name": "Corolla" }] }]

**GET /api/dashboard/seller** and **GET /api/dashboard/admin** fill the overview pages.
The server must check who is signed in, and their role, before it answers.

    { "counts": { "ordersToShip": 2, "unreadMessages": 3, "outOfStock": 1 },
      "week": [{ "date": "2026-12-17", "sales": 210, "orders": 2 }],
      "recentOrders": [{ "id": 1048, "part": "Front brake disc", "car": "Toyota Corolla 2016",
                         "total": 92, "status": "pending" }] }

- `counts` for admin: `listingsToApprove`, `sellersToVerify`, `emptyCategories`.
- `week` needs seven rows, oldest first, with zeros for days without orders.
- `date` must be text. In SQL: `to_char(day, 'YYYY-MM-DD')`.
- `status` is `pending`, `shipped`, `delivered` or `cancelled`. `car` can be `null`.

If every section says "The server had a problem", Express is not running on port 5000.

`Navbar` takes `user` and `cartCount`, and `DashboardLayout` takes `user`. Pass them once auth and the cart exist.

## Colours

Change them at the top of `src/styles/tokens.css`. `--brand` is the navbar and hero, `--accent` the
red highlights, `--primary` the main button.

## Motion

Shared springs and easings are in `src/lib/motion.ts` and `src/styles/tokens.css`.
Use `m.div` from `motion/react`, not `motion.div`, to keep the bundle small.
People who turn on "reduce motion" in their system settings get the same pages without the movement.
