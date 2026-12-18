# MediCore HMS — Design System Reference

## 1. Design Tokens (`src/index.css` `@theme`)
- **Obsidian Navy Scale:** `--color-navy-950: #0a1220`, `--color-navy-900: #0f1b30`, `--color-navy-800: #16273f`, `--color-navy-700: #1f3552`, `--color-navy-600: #2a4568`
- **Precision Teal Scale:** `--color-teal-700: #0f766e`, `--color-teal-600: #0d9488`, `--color-teal-50: #f0fdfa`
- **Diagnostic Cobalt Scale:** `--color-royal-700: #263e70`, `--color-royal-600: #2f4c8a`, `--color-royal-500: #3a5ba0`, `--color-royal-50: #eef2fb`
- **Executive Brass Accent:** `--color-gold-600: #9a781f`, `--color-gold-500: #b8912c`, `--color-gold-400: #cba135`, `--color-gold-100: #f7ecd0`
- **Surfaces & Borders:** `--color-surface: #ffffff`, `--color-surface-muted: #f8fafc`, `--color-surface-sunken: #f1f5f9`, `--color-border-subtle: #e6ebf1`, `--color-border-default: #dbe2ea`
- **Radius & Elevation:** `--radius-control: 0.625rem`, `--radius-card: 0.875rem`, `--radius-shell: 1.125rem`, `--shadow-card`, `--shadow-elevated`

## 2. Reusable Primitives
- `src/components/ui/`: `Button`, `Card`, `Badge`, `StatusBadge`, `MetricCard`, `Modal`, `ConfirmDialog`, `ReasonDialog`, `Input`, `Select`, `Textarea`, `Tabs`, `Tooltip`, `SectionHeader`, `OccupancyBar`
- `src/components/shared/`: `EmptyState`, `ErrorState`, `Skeleton`, `SEOMeta`, `LanguageSwitcher`, `SecureFilePreview`, `AppErrorBoundary`
- `src/layout/`: `MainLayout` (public + 3D explorer entry), `DashboardLayout` (role-aware sidebar, command palette `Cmd/Ctrl+K`, breadcrumbs, tenant/role header)
