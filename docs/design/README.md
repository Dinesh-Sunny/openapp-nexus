# Openapp design source of truth (exported 19 Dec 2026)
Exported from Dinesh's claude.ai artifacts so builders can read them. The originals stay the masters; re-export after changes.
- `domain-model/` - OOUX domain model v0.9 (object map, nested object matrix, CTA matrix, states, attributes, context/knowledge). Source: claude.ai/artifact/PRknwUeLQuWzjwh9JrhD8G
- `checklists/api-contract.md` - API contract design doc v0.6 (openapi.yaml is generated from it)
- `checklists/ooux-checklist.md` - OOUX/ORCA checks O, R, C, A, P, X
- `checklists/ux-laws-*.md` - Laws of UX checklist, law cards, packs (Nielsen, WCAG 2.2 AA, AI agent UX, trust and money, states/devices/copy) + the 30 rules
- `checklists/api-design-checklist.md` + `agentic-*-cards.md` - API design checks and agentic principle cards (AWS lens, AI Design Blueprint, MCP tools, context engineering)
How to use per slice: objects/CTAs/states/attributes from the domain model; screens pass the UX laws core laws + packs; agent behaviour passes the agentic cards; routes pass the API checklist.
