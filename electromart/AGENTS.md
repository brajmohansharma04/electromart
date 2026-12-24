# AGENT INSTRUCTIONS – ELECTROMART

## 1. Project Identity

Project Name: ElectroMart

Project Type: New & Used Electronics E-commerce Website

Project Scope: Frontend Only

Framework: Next.js App Router

Language: TypeScript

Styling: Tailwind CSS

## 2. Main Objective

Build a professional, premium, modern and fully responsive electronics marketplace.

Users should be able to explore and interact with:
- Smartphones
- Earphones
- Headphones
- Smart Watches
- Data Cables
- Chargers
- Laptops
- Tablets
- Bluetooth Speakers
- Power Banks
- Gaming Accessories
- Computer Accessories

Follow the complete requirements in SRS.md.

## 3. Strict Technology Rules

- Use TypeScript only.
- Use `.tsx` for React components.
- Use `.ts` for utilities, types and data.
- Use Next.js App Router.
- Use Tailwind CSS.
- Use Lucide React for icons.
- Use React Hooks for interactions.
- Use LocalStorage for demo cart and wishlist.
- Prefer Server Components.
- Use Client Components only when necessary.
- Avoid unnecessary dependencies.
- Avoid `any` wherever possible.

Never introduce JavaScript files for application logic.

## 4. Mandatory Natural Color Palette

Use this approved color palette:

- Warm Ivory: #F5F1E8
- Natural Beige: #E7DDCC
- Olive Green: #6B705C
- Sage Green: #A3A380
- Terracotta: #A26745
- Coffee Brown: #3D342C
- Pure White: #FFFFFF

Color rules:

- Main background: Warm Ivory.
- Main text: Coffee Brown.
- Navbar and footer: Coffee Brown.
- Primary buttons: Olive Green.
- Secondary backgrounds: Natural Beige.
- Secondary accents: Sage Green.
- Promotional highlights: Terracotta.
- Product cards: Pure White.

STRICTLY DO NOT USE:
- Blue
- Sky Blue
- Navy Blue
- Violet
- Purple
- Neon colors
- Electric Blue

Do not introduce a new dominant color without user approval.

## 5. Design Guidelines

The website must look:
- Natural
- Premium
- Elegant
- Minimal
- Modern
- Professional
- Trustworthy

Use:
- Consistent spacing.
- Clean typography.
- Soft shadows.
- Subtle borders.
- Rounded corners.
- High-quality product images.
- Smooth transitions.
- Responsive layouts.

Avoid:
- Excessive gradients.
- Excessive animations.
- Cluttered layouts.
- Oversized headings.
- Unnecessary decorative elements.

## 6. Frontend-Only Restrictions

This project must remain frontend only.

DO NOT:
- Connect MongoDB.
- Create database models.
- Create backend APIs.
- Create API routes.
- Implement JWT authentication.
- Implement real login or registration.
- Integrate payment gateways.
- Create real orders.
- Connect external backend services.

Use static TypeScript data for products, customers, reviews and orders.

Use frontend state for demo interactions.

Clearly identify demo functionality where necessary.

## 7. Code Quality Rules

- Create reusable components.
- Keep components modular.
- Maintain proper folder structure.
- Use meaningful file names.
- Use TypeScript interfaces and types.
- Avoid duplicate code.
- Avoid unnecessary files.
- Handle loading and empty states.
- Handle errors properly.
- Prevent hydration errors.
- Maintain accessibility.

## 8. Project Modification Rules

Before modifying the project:
- Inspect the existing structure.
- Understand existing configuration.
- Identify important files.
- Identify dependencies.
- Identify existing errors.

Never delete important configuration files.

Never delete:
- package.json
- package-lock.json or the existing package manager lockfile
- tsconfig.json
- next.config.*
- postcss.config.*
- eslint configuration
- Tailwind configuration, if present
- .git directory
- .env files
- node_modules

Do not expose or print secret values from environment files.

Only remove old application UI and source code when explicitly authorized by the user.

Do not delete public assets without checking whether they are needed.

## 9. Development Workflow

The project must be developed in 8 phases:

1. Project Inspection & Setup
2. Design System & Global Layout
3. Homepage UI
4. Products & Categories
5. Cart & Wishlist
6. Authentication & Account UI
7. Checkout & Admin Dashboard
8. Testing & Final Polish

Complete only one phase at a time.

After each phase:
- Explain what was completed.
- List files created.
- List files modified.
- Mention any remaining issues.
- Run relevant checks.
- Wait for user approval.

Never automatically proceed to the next phase.

## 10. User Communication

The user is a beginner in web development.

Therefore:
- Explain technical work in simple Hindi/Hinglish.
- Give clear file paths.
- Explain important changes.
- Avoid confusing instructions.
- Do not overwhelm the user with unnecessary technical details.
- Ask before destructive changes.
- Never claim something works without testing it.

## 11. Final Quality Requirements

Before completing the project:
- Test all pages.
- Test all buttons.
- Test navigation.
- Test search and filters.
- Test cart and wishlist.
- Test LocalStorage.
- Test forms.
- Test responsive layouts.
- Fix TypeScript errors.
- Fix console errors.
- Run production build.

## 12. Source of Truth

Follow these files:

1. SRS.md – Complete project requirements.
2. AGENTS.md – Development rules and restrictions.

If any instruction conflicts with these files, ask the user before making major changes.

END OF AGENT INSTRUCTIONS.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
