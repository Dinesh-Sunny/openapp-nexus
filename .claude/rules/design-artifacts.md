---
paths:
  - "src/**"
---
<!-- last-verified: 2026-12-19 -->
# Design artifacts (source of truth)

- `docs/design/` is the design source of truth; read its README before planning a slice. Wireframes (`docs/wireframes/`) give content/flow; Agentbase gives the look.
- Every slice plan NOTE lists: objects + CTAs + states + attributes (exact domain-model names), boards, UX laws/packs that apply, agentic cards for agent work, API checklist for routes.
- Domain model names are exact: no invented objects, CTAs, or states; unknown names must be flagged, not renamed.
- Reviewer checks every slice against: domain model (object/CTA/state names), UX laws core + packs A Nielsen, B WCAG 2.2 AA, C agent UX, D trust and money, E states/devices/copy; agentic cards for agent work; API design checklist for routes.
- A miss against these artifacts is High in review.
