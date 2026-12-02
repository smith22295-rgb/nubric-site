# Nubric website design brief

## Purpose

Help a small-business owner understand the available services, see convincing real work, and start a free consultation. Local roots in Venice, Florida; projects may be anywhere in the US. Professional independent studio, approachable communication, practical custom software capability.

## Preserve

- Hero: “A website that feels like your business.”
- Logo and its original colors.
- Orange accent #f38432; dark section background #1b2b3e. Text navy #142c40.
- The Services & pricing dropdown on desktop and the same primary service routes in the mobile menu. Both are native disclosures with keyboard access.
- The album-style flipbook portfolio, with mirrored reflections, soft ground lighting, depth and shadows, touch, keyboard and visible controls. Retain the reflective presentation when refining the rest of the site.
- Approved family portrait and accurate, existing testimonials.
- Website prices $299 / $499 / $699 and shops $699 / $999 / $1,699 / $2,499, until Adam changes them.
- Business Launch $699 and its existing two-payee breakdown. Do not silently change inclusions or recurring costs during design work.
- App support, legal pages, consent-controlled analytics and the existing HTTPS inquiry form.

Homepage sequence: lead with the website offer, starting price and consultation beside a reflective cover-flow carousel, starting with Yonder Maps. Give the center preview room, with angled side previews and reflections fading into the navy background. Link the selected project to its case study and support swipe, arrow buttons and keyboard navigation. Follow with the three service paths, the Business Launch bundle, a brief explanation of the process, design freedom and communication, and the optional patio planner. On phones, put the offer and actions before the carousel. Keep the portfolio, custom tools and contact one click away.

## Visual direction: an open studio

Real projects are the main visual material. Use an expansive, upright project presentation, restrained orange accents, clear typography, and navy service chapters. Avoid faux browser windows, stacked shadows and decorative containers around every section. Keep the outdoor visualizer as a practical interactive example with honest concept labeling.

Palette roles: paper #ffffff; ink #142c40; section navy #1b2b3e; orange #f38432; supporting text #506477; surface #edf3f8. Use navy text on orange. On navy, use white headings and pale blue supporting text. Links must remain recognizable without color alone.

Typography: locally hosted Instrument Sans for display/headings, Public Sans for body and controls. Use a moderate heading weight and slightly tighter display tracking. Body tracking is normal. Main body 16–18px, supporting labels normally 13–14px, essential control text at least 14px. Avoid a blanket tiny-text treatment on mobile. Scale headings with clamp; allow natural line wrapping. Open font licenses live beside the font files.

Layout: maximum shared width 1280px; desktop side gutters 48px, mobile 20px. Spacing based on 8px steps, with 64–96px major desktop sections and 40–56px on mobile. Page intros put the headline and a concise explanation side by side where space permits; service choices or work should enter the first screen.

Interior pages: use a descriptive title and a short introduction. Lead pricing and custom tools pages with a navy band, and use a pale blue band for contact, support and process. Keep the portfolio opening white so the reflective carousel reads clearly. Use actual project screenshots in the service directory and make each service card a single link. Keep the Business Launch payment example visible and give the inquiry form priority in both the layout and the keyboard order.

Business Launch uses a warm ivory presentation and a labeled sample showing the website, logo and cards as a coordinated design. Keep the $699 combined price and payment link together near the primary action. Label demonstration rates and guided chat examples so visitors can tell what is being simulated.

Components: modest 8–16px corners for functional surfaces; chapter corners up to 32px. One clear primary action. Keep secondary actions as readable text links. Underlines and focus outlines remain visible. Mobile targets at least 44px where practical, form inputs at least 16px.

Motion: no autoplay or forced scrolling. A short transition on project selection or expansion is enough. Match reduced-motion preferences. Content must be present before JavaScript enhancement.

## Source and release

The shared `assets/studio-design.css` stylesheet is the canonical visual system. `site.css` and feature styles provide the underlying component behavior. Publish an immutable fingerprint and update references together. Keep old fingerprints for cached pages. Do not keep adding page-wide patch stylesheets to override the same components. The homepage planner shares the existing `assets/outdoor-demo.js` controller with Custom Tools & AI. Existing gallery, process and business-tool controllers remain in use.

Before release, run `_ops/security/verify.py` and relevant interaction checks. Inspect homepage, services, a pricing page, portfolio, a project detail, custom tools, contact and mobile navigation. Check service prices and preservation of legal/form/analytics behavior. Save desktop/mobile proofs and report limitations honestly.

Client Desk records and notes are outside this public website. Only log work in Client Desk when Adam explicitly requests it.
