# Frontend Skill — Next.js / TypeScript / shadcn/ui

## Technology Stack

- **Next.js 14.2.16** (App Router)
- **TypeScript ^5** (strict mode)
- **Tailwind CSS ^4.1.9**
- **shadcn/ui** (new-york style) with **Radix UI** primitives
- **Lucide React** for icons
- **react-hook-form ^7.60** + **Zod 3.25** for form validation
- **Recharts** for charts
- **date-fns 4.1** + **react-day-picker** for dates
- **Sonner** for toast notifications
- **next-themes** for dark/light mode
- **pnpm** as package manager
- Path alias: `@/*` → project root

## Project Structure

```
front_lavanda/
  app/                    # Next.js App Router pages
    layout.tsx            # Root layout with providers
    page.tsx              # Dashboard home page
    {domain}/             # e.g., orders/, inventory/, employees/
      page.tsx            # Domain page component
  components/             # Reusable UI components
    ui/                   # shadcn/ui components (auto-generated)
    dashboard-*.tsx       # Dashboard layout components
    {domain}-*.tsx        # Domain-specific components
  hooks/                  # Custom React hooks
    use-{domain}.ts       # Data fetching hooks per domain
  lib/                    # Utilities and API layer
    api/                  # API client functions per domain
    utils.ts              # General utilities (cn(), etc.)
  public/                 # Static assets
  styles/                 # Additional styles
```

## Page Pattern

All pages follow this pattern:

```tsx
"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { DashboardHeader } from "@/components/dashboard-header";

export default function DomainPage() {
  const { data, loading, error, refetch } = useDomain();

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <DashboardHeader title="Заголовок" />
          <main className="flex-1 overflow-y-auto p-6">
            {/* Page content */}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
```

## Custom Hooks Pattern

Each domain has a custom hook for data fetching:

```tsx
export function useDomain() {
  const [data, setData] = useState<DomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const result = await apiGetDomainItems();
      setData(result);
    } catch (err) {
      setError("Ошибка загрузки данных");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
```

## API Layer

API functions live in `lib/api/` and use a shared `apiFetch()` helper with relative URLs (proxied through Next.js rewrites):

```tsx
// lib/api/domain.ts
import { apiFetch } from "./fetch";

export async function getDomainItems(): Promise<DomainItem[]> {
  return apiFetch("/order-service/api/items");
}

export async function createDomainItem(data: CreateItemDto): Promise<DomainItem> {
  return apiFetch("/order-service/api/items", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
```

## API Proxying

API calls are proxied via `next.config.mjs` rewrites to backend services:

```js
// next.config.mjs
rewrites: () => [
  { source: "/order-service/:path*", destination: "http://localhost:8081/order-service/:path*" },
  { source: "/inventory-service/:path*", destination: "http://localhost:8082/inventory-service/:path*" },
  // ... etc
]
```

## Authentication & Authorization

- Context-based: `AuthProvider` + `useAuth()` hook
- JWT stored in browser (localStorage/cookies)
- `hasRole()` helper for RBAC checks
- `<ProtectedRoute allowedRoles={[...]}>`wraps pages requiring auth
- Roles: `ADMIN`, `MANAGER`, `CASHIER`

## UI Components

- Use **shadcn/ui** components from `@/components/ui/`
- Add new shadcn components via `npx shadcn-ui@latest add <component>`
- Use `cn()` from `@/lib/utils` for conditional class merging
- Use **Lucide React** icons (e.g., `<Plus />`, `<Search />`, `<Trash2 />`)
- Use **Sonner** `toast()` for notifications: `toast.success("Успешно!")`, `toast.error("Ошибка")`

## Forms

Use react-hook-form + Zod:

```tsx
const schema = z.object({
  name: z.string().min(1, "Обязательное поле"),
  price: z.number().positive("Должно быть положительным"),
});

type FormData = z.infer<typeof schema>;

const form = useForm<FormData>({
  resolver: zodResolver(schema),
});
```

## Conventions

- All user-facing text is in **Russian**
- Use Tailwind CSS classes for styling — no CSS modules or styled-components
- Use `"use client"` directive on all interactive pages
- Follow existing component patterns when creating new ones
- Type all props and API responses explicitly
- Use responsive design patterns (`sm:`, `md:`, `lg:` breakpoints)
