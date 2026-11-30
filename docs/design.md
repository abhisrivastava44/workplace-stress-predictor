# design.md - UI design system (updated Phase 8A)

## Product name
ManoVeda (Devanagari: मनोवेद). Logo: "ManoVeda" in primary blue with a small inline SVG mark,
"मनोवेद" in Noto Sans Devanagari as a smaller companion. No invented tagline or slogan.

## Feel
Calm, trustworthy, modern. Wellness tool — no alarming reds everywhere, no clinical look.
Generous whitespace, rounded cards, one clear action per screen.

## Colors (CSS variables — Phase 8A palette)
--primary: #0070C0           (primary blue — same blue as the presentation)
--primary-hover: #005A9E
--primary-tint: #E6F2FB
--heading: #0B3C5D           (deep navy for headings)
--accent: #0E9F9A            (teal — icons and shapes only, NOT for body text)
--accent-text: #0B7F7B       (darker teal — for any teal text so it passes AA contrast)
--bg: #F4F8FB
--surface: #FFFFFF
--text: #1F2937
--text-muted: #5B6B7B
--border: #E1E8EF

Risk levels (always paired with a text label and icon):
--risk-low: #16A34A    (bg tint #DCFCE7)
--risk-medium: #D97706 (bg tint #FEF3C7)
--risk-high: #DC2626   (bg tint #FEE2E2)

SHAP bars: increases stress = #EF4444, reduces stress = #22C55E.

Accessibility: all normal text must meet WCAG AA contrast against its background.
Teal #0E9F9A on white (#FFFFFF) fails AA — use it for icons/shapes only;
use --accent-text (#0B7F7B) for any teal text that must be readable.

## Typography
Fonts: "Inter" (Latin/UI) + "Noto Sans Devanagari" (for मनोवेद), both via Google Fonts.
Fallback: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif.
H1 32px/700 (color: --heading), H2 24px/600, H3 18px/600, body 16px/400, small 14px, line-height 1.6.

## Spacing and shape
8px spacing scale. Cards: radius 16px, 1px border (#E1E8EF), soft shadow (0 4px 16px rgba(0,0,0,0.06)).
Buttons: radius 12px, min-height 44px. Max content width 960px, centered.
Focus ring: 2px solid --primary, offset 2px, visible on all interactive elements.

## Layout
- Sticky Navbar on every page: ManoVeda logo left; nav links Home / How it works / Insights / About / Contact; "Start check-in" button right. Hamburger below ~820px (keyboard accessible, closes on route change and Escape). "Skip to content" link.
- Footer on every page: disclaimer (from /meta, fallback to PRD text), page links, GitHub/LinkedIn/Instagram, plain-text college line.
- Scroll-to-top on route change, document.title per page, SVG favicon, friendly 404.

## Pages and components
1. Home: hero (headline + explanation + 2 buttons + abstract SVG), trust strip (3 honest facts), "How it works" steps, "What you get" cards, "About the model" panel (/model-info), CTA band.
2. HowItWorks (/how-it-works): survey, model eval, SHAP, what-if, limitations, disclaimer, FAQ.
3. About (/about): project goals, team (from config/team.js), tech stack, data-ethics note.
4. Contact (/contact): one card for Abhi Kumar Srivastava with mailto and social links from config/contact.js.
5. Questionnaire: sticky progress bar under navbar, 4 steps + review. Options as radio-cards or dropdowns.
6. Result: stress badge, probability bars, gauge, factor chart, recommendations, disclaimer.
7. What-If: left column (modifiable selects + read-only), right column (before/after + delta).
8. Insights: stacked bar chart, table, test result, top drivers, caveats.
States: skeleton loaders, friendly error card with retry, empty state. "Waking up the server..." after 5s.

## Accessibility
AA contrast, 2px --primary focus ring on every interactive element, labels linked to inputs,
never color alone to show risk (always include text label), aria-live for results, 375px min-width.

## Tone of copy
Friendly and neutral: "Your estimated stress level", "What may be driving it", "Small changes to explore".
Never "diagnosis", "disorder", "clinical" about the app's output. The disclaimer is the only place
those phrases appear, and only in their exact verbatim wording from PRD.md section 11.
