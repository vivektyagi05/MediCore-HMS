# MediCore HMS — Recovery & Hardening Report

## Removed Dead / Unbacked / Duplicate UI Controls

| Date | File / Route | Control / Component Removed | Reason |
| --- | --- | --- | --- |
| 2026-12-12 | `src/pages/finance/FinanceHistory.jsx` | Entire duplicate component file | Obsolete unmounted duplicate of `src/pages/finance/FinanceOperations.jsx`; zero imports or routes referenced it. |
