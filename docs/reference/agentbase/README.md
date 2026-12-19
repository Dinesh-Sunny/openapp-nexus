# Agentbase reference (aui-agentbase.vercel.app, captured 19 Dec 2026)

Agentbase's source is not public (not in github.com/assistant-ui/assistant-ui). Rebuild its shell and look from these screenshots plus assistant-ui elements.

Design system read from the live app (computed CSS variables):

- shadcn/ui default theme, base colour zinc, dark by default (light supported): background lab(2.5%), card/sidebar lab(8.3%), secondary/muted/accent lab(15.7%), muted-foreground lab(65.6%), primary lab(90.7%) (near-white buttons), border white/10%, input white/15%, radius 0.625rem.
- Fonts: Geist (sans + headings) and Geist Mono (labels, counters like "resets in 13h").
- Layout: left sidebar 288px (back/forward + collapse at top, product name, search icon, "New Thread" filled row, nav items with lucide icons, collapsible "Recents", usage card, user row at bottom), resizable divider, workspace with page header (title + count + subtitle, primary pill button right, search pill), tabs as pills, empty states with centred icon tile + title + line + secondary pill, cards with dashed/hairline borders.
- Home: centred welcome ("What should we build today?") + big composer with tool chips under it (model, Tools, Project, Files).
