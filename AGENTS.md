<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI components (shadcn)

- Always build UI with **shadcn/ui** components from `@/components/ui`. Never hand-roll primitives (buttons, inputs, dialogs, tables, dropdown menus, selects, checkboxes, cards, charts, etc.) when a shadcn component already exists.
- Compose existing project components and follow the patterns in `components/ui/*` and the existing pages instead of raw HTML elements.
- If a component is missing, add it with the shadcn CLI (`components.json` is already configured — style `radix-nova`, icon library `lucide`):

  ```bash
  bunx --bun shadcn@latest add <component>
  ```

- Import from `@/components/ui/*` and use the `cn` helper from `cn` for conditional classes.
- Use `lucide-react` for icons.
