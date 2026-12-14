---
name: seo-check
description: >-
  Inspect a live site or web codebase for technical, on-page, schema, and trust-signal SEO issues, or verify launch
  readiness on a new domain: single-hop 301 host normalization, crawler and AI search bot access (Googlebot, Bingbot,
  OAI-SearchBot, PerplexityBot, Claude-SearchBot), template-split sitemaps and accurate lastmod dates, raw HTML versus
  client-rendered DOM parity, internal link architecture, template titles and headings, PageSpeed and Core Web Vitals
  diagnostics, JSON-LD markup, authorship and credibility signals, and Search Console verification. Read-only. Use when
  the user asks for an "SEO check", "SEO audit", "check SEO on this site", "pre-launch SEO checklist", "new domain SEO
  setup", "why isn't this page indexed", or "/seo-check". Not for copy editing (use proofreader) or visual styling
  (use design-mode).
license: MIT
metadata:
  author: frytg
  created-by-agent: droid
  category: engineering
updated: 2026-12-14
---

# SEO check

An SEO check delivers one evidence-grounded audit: a short verdict, up to 10 high-leverage fixes ordered by revenue
relevance, stack-specific code or config snippets (including JSON-LD), and a note on off-site metrics that require live
search data.

This skill is read-only. Never modify repository files, DNS records, or host settings during an audit unless the user
asks to apply changes afterward.

## When to use

- Reviewing a production site, frontend codebase, or crawl dataset for crawlability, indexation, link structure,
  template metadata, performance, structured data, and credibility gaps.
- Running a launch-readiness review on a newly registered domain or site migration before going live.
- Investigating why high-value URLs remain unindexed in Google Search Console.
- Verifying that search engines and AI search crawlers can retrieve core page content without client-side rendering
  failures or edge-rule blocks.

## Not for

- Grammar, clarity, or style edits on written text. Use `proofreader`.
- Visual layout, typography, or component styling. Use `design-mode`.
- Vulnerability hunting or trust-boundary reviews. Use `security-audit`.

## Audit standards

- **Observed facts only:** Report defects backed by repository templates, live HTTP responses, parsed HTML, crawl CSVs,
  Search Console exports, or PageSpeed Insights reports. When an input is missing, record the check as unverified
  rather than inferring behavior.
- **Measurable scope and exact remediation:** Pair every finding with the count of impacted URLs or templates, one
  concrete URL or file path, and the exact change needed for the site's framework, CDN, or CMS.
- **Commercial pages first:** Weight findings by business value. Product, service, pricing, and core landing templates
  outrank blog posts; unindexed legal notices, internal search routes, or tag archives are normally expected behavior.
- **Ignore outdated or noisy heuristics:** Skip keyword-density percentages, synthetic content-score tools, backlink
  disavow workflows, sitemap `priority` and `changefreq` tags, and `llms.txt` checks. Only flag competing internal URLs
  when two pages pursue the same query intent with an overlapping angle.
- **Realistic expectations:** Describe fixes in terms of crawl and ranking likelihood rather than assured positions.
  Allow a 28-day window for fresh trend reads and roughly a quarter before judging major template changes.
- **No synthetic trust assets:** When biographies, headshots, credentials, or first-party data are absent, request
  them from the owner instead of drafting placeholders.

## Workflow

### 1. Collect target context and available exports

Establish the domain (or local repository), core offering and audience, tech stack (framework, CMS, CDN/host), locales,
and whether the review targets an **established property** or a **new launch**. Ask for any missing essentials before
starting.

Ingest optional datasets when supplied:

1. Site crawl tables covering status codes, indexability, metadata, headings, canonicals, click depth, inbound links,
   response latency, and internal link graphs (captured with JS execution enabled when navigation is client-rendered).
2. Search Console `Indexing > Pages` breakdown showing indexed and excluded counts by reason.
3. One PageSpeed Insights run per distinct page template.

Without exports, audit the codebase routes directly and run live HTTP/HTML probes against representative URLs.

### 2. Classify templates and high-value routes

Cluster URLs or source routes by template (home, category/listing, product/service, pricing, editorial article,
comparison). Identify the **priority routes** expected to drive organic acquisition or conversions, and focus every
subsequent check on those templates first.

### 3. Inspect HTTP normalization, crawl access, and indexation

1. **Single canonical host and direct `301` redirects:** Confirm that one canonical origin (`https://` plus either apex
   or `www`) serves `200`, while every alternate scheme, hostname, and slash variation resolves in a single `301` hop
   with no multi-hop chains or persistent `302`s:

   ```sh
   curl -sI http://example.com/ | grep -iE '^(http/|location:)'
   curl -sI https://www.example.com/ | grep -iE '^(http/|location:)'
   ```

2. **Residual noindex directives:** Inspect HTTP headers and document `<head>` markup across every core template for
   unintended `X-Robots-Tag` headers or `<meta name="robots">` blocks left over from preview environments:

   ```sh
   curl -sI https://example.com/ | grep -i 'x-robots-tag'
   curl -sL https://example.com/ | grep -i 'name="robots"'
   ```

3. **Indexability breakdown:** Calculate the indexable ratio across priority routes. For any excluded commercial page,
   pinpoint the exact mechanism (`noindex`, mismatched canonical, redirect, `4xx`/`5xx`, or `robots.txt` disallow) and
   the remedy.

4. **Crawler policy (`robots.txt` and CDN rules):** Check that `robots.txt` permits `Googlebot`, `Bingbot`, and AI
   search fetchers (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`) and references the sitemap index via
   `Sitemap:`. Do not block URLs in `robots.txt` to remove them from search results, since crawlers must fetch a page to
   observe `noindex`. On Cloudflare-fronted hosts, verify AI bot toggles do not inadvertently block dual-purpose search
   bots when restricting training crawlers (`OAI-SearchBot` can remain permitted while `GPTBot` is blocked).

5. **Canonical, sitemap, and link alignment:** Every indexable route should declare a self-referencing, absolute
   `https://` canonical on the primary host without tracking or pagination parameters. Confirm that `<link
   rel="canonical">`, the sitemap `<loc>`, and internal `<a href>` targets use identical URL strings.

6. **Template-scoped sitemaps and `lastmod` hygiene:** Favor separate child sitemaps per template listed in a sitemap
   index (respecting the `50,000`-URL / `50 MB` ceiling per file) so Search Console indexation can be segmented by
   template. Ensure priority pages are present, non-indexable or erroring URLs are omitted, and `lastmod` changes only
   when substantive page content changes rather than on every build.

7. **Error responses and exposed non-production hosts:** Verify nonexistent paths emit HTTP `404` (never soft-404 `200`
   pages) while offering navigation back to key pages. Flag publicly indexable staging, QA, or preview subdomains.

8. **Server HTML versus rendered DOM:** Diff raw `curl -sL` HTML against the post-JS DOM for each template. Call out
   core body text, pricing tables, headings, or navigation links injected solely by client JavaScript, as numerous
   search and AI fetchers parse raw HTML without running scripts.

9. **Search Console exclusions (when available):** Scope analysis to priority URLs. Treat `"Discovered - currently not
   indexed"` as a crawl-budget or internal-linking bottleneck, and `"Crawled - currently not indexed"` as a sign of weak
   differentiation, thin copy, or template duplication.

10. **Internationalization:** On localized sites, verify bidirectional `hreflang` annotations (with `x-default` where
    applicable) and valid `<html lang>` tags.

### 4. Review internal link structure

- List internal links hitting redirects (`3xx`) or error statuses (`4xx`/`5xx`), including source URL/file, anchor,
  linked destination, and resolved target.
- Identify internal links targeting `http://`, query-parameter variants (`?utm_*`, `?page=`), or non-canonical URLs.
- Flag `rel="nofollow"` applied to internal links pointing at priority routes.
- Confirm navigation uses standard `<a href>` elements instead of click-handler buttons or scripts lacking an `href`.
- Surface orphan URLs listed in sitemaps or Search Console without any inbound internal links.
- Flag priority routes buried deeper than 3 link hops from the homepage.
- Flag priority routes with fewer than 3 inbound internal links (or under 2 for newly shipped pages). Propose 3 to 5
  topically aligned source pages, the placement context, and specific anchor wording reflecting the destination topic
  without assigning identical anchors to distinct target URLs.
- Flag blank or non-descriptive anchors (`"click here"`, `"read more"`, `"learn more"`).

### 5. Review template-level on-page markup

- **`<title>` tags:** Highest-leverage on-page signal. Flag missing, repeated, truncated (beyond ~600px / ~60 chars),
  or poorly ordered titles that push the core topic to the end. For a fresh brand homepage, pair the brand name with a
  plain summary of what it does.
- **Meta descriptions:** Flag absent or duplicated descriptions where better summaries would support click-through rate.
- **Headings (`<h1>` and outline):** Flag absent, duplicated, or multiple `<h1>` elements per view. Define one clear
  heading hierarchy per template and replace decorative navbar or footer headings with `<p>` or `<span>`.
- **Substantive uniqueness:** Identify near-duplicate or thin priority pages. On data-driven or programmatic templates,
  confirm every generated URL adds distinct, useful information to avoid scaled-content spam issues.
- **Legacy tags and media optimization:** Flag obsolete `<meta name="keywords">` elements. Note oversized image files,
  unconverted JPEG/PNG assets that belong in WebP or AVIF, and missing descriptive `alt` text (classify media cleanup
  as lower-priority refinement unless it hurts LCP).

### 6. Evaluate performance, Core Web Vitals, and mobile usability

- Review one PageSpeed Insights report per template and list each actionable bottleneck individually (unused JS bundles,
  render-blocking stylesheets/scripts, unscaled images, lazy-loaded LCP hero media, missing text compression, high TTFB,
  LCP, or CLS) tied to the exact asset URL or bundle. Avoid broad comments without named resources.
- When a low-traffic or newly launched domain lacks 28-day CrUX field metrics in Search Console, base fixes on PSI lab
  diagnostics at the template level.
- Inspect mobile viewport behavior per template (meta viewport, horizontal scroll overflow, touch-target spacing, font
  legibility).

### 7. Inspect structured data (JSON-LD) and entity signals

Draft copy-ready JSON-LD snippets per template, correcting schema errors while preserving valid existing rating or
review markup:

- **Homepage:** `WebSite` declaring `name` and `alternateName` (used by Google for site-name display) alongside the
  narrowest accurate `Organization` or business subtype carrying `logo` and `sameAs` links to every official profile
  (GitHub, LinkedIn, X, YouTube). Verify a crawlable favicon larger than `48x48`.
- **Product or Service templates:** `Product` or `Service` markup consistent with on-page offer and pricing copy.
- **Editorial templates:** `BlogPosting` or `Article` specifying a real named `author`, `datePublished`, and
  `dateModified`.
- **Breadcrumbs:** `BreadcrumbList` aligned with visible breadcrumb trails.

Check compliance against Google Rich Results Test requirements.

### 8. Assess E-E-A-T and editorial credibility

Inspect the homepage, About, Contact, legal/privacy pages, and a sample of 5 to 8 articles or core pages directly:

- **Clear ownership and policies:** The About page identifies a real person or business with current details (location,
  dates), and Contact, legal, and privacy pages are reachable from the header or footer.
- **Verifiable authorship:** Articles credit a real named person with an authentic photo and relevant credentials bio.
  Flag anonymous team bylines, fictional personas, or AI-generated portraits.
- **Visible timestamps and factual alignment:** Display publish and last-modified dates; verify claims such as customer
  totals, operating years, and pricing agree across pages; check that outbound social links resolve cleanly.
- **Reviews and comparisons:** Comparison pages disclose evaluation criteria, references, review date, and affiliate
  relationships. Surface authentic customer feedback or note verified review platforms that can be integrated.
- **Primary experience and YMYL rigor:** Look for original captures, measurements, or first-hand commentary. For
  medical, financial, or legal subjects, flag articles lacking a named, qualified reviewer.

### 9. Check launch tooling and early Search Console workflow (new domains)

Apply this section when reviewing a pre-launch site, fresh domain, or property lacking search telemetry:

1. **Search verification and instant discovery:**
   - Register Google Search Console via a **Domain property** (DNS TXT record covering all subdomains and schemes)
     rather than a URL-prefix property. Submit every child sitemap, then inspect and request indexing for the homepage
     first and primary landing pages afterward.
   - Sync the verified property and sitemaps into **Bing Webmaster Tools** so Bing's AI Performance citation data is
     captured.
   - Enable **IndexNow** for participating engines (Bing, Yandex, Seznam, Naver, Yep): serve an 8-128 character key at
     `/{key}.txt` with the key as its body, and POST URL additions, updates, or removals (up to 10,000 per call) to
     `https://api.indexnow.org/indexnow`. Google does not consume IndexNow pings.

2. **Traffic and AI referral attribution:** Combine host-level first-party analytics with GA4 when used. In GA4, define
   a custom channel group named `"AI assistants"` matching Source regex
   `.*(chatgpt|openai|perplexity|copilot|gemini|claude).*` and order it **above Referral**.

3. **Early Search Console diagnostics (first two months):**
   - **Branded versus non-branded traffic:** Configure a custom RE2 query filter (`acme|acmee|acme inc`) in Performance
     to isolate genuine non-brand discovery weekly; external rank trackers often lag behind Search Console on fresh
     domains.
   - **Informational question discovery:** Apply RE2 filter `^(who|what|why|how|when|where|is|can|does)\b`
     (case-insensitive) to surface real user questions suitable for H2 subsections or dedicated guides.
   - **Near-page-one opportunities:** Sort queries in average positions `11-30` by impressions and strengthen those
     existing pages before publishing net-new URLs.
   - **AI answer tracking:** Monitor Search Console's Generative AI performance view and Bing AI Performance monthly
     once sufficient impressions accumulate.

4. **Content sequencing and cross-posting:** Roll out pages incrementally: start with a tight core (~5 brand pages:
   home, offering, pricing, about, live demo), follow with focused commercial landing pages (`[category] for [segment]`,
   `[competitor] alternative`, `[x] vs [y]`, `[category] pricing`) linked from brand-entry pages, add supporting topic
   guides cross-linked with their parent commercial pages, and leave programmatic templates for last only where genuine
   per-page data exists under a dedicated child sitemap. When republishing to third-party platforms (Medium, dev.to,
   Hashnode, LinkedIn), remember cross-domain `canonical` tags act only as hints (and LinkedIn offers none): wait for
   primary-domain indexation first or publish a shorter, platform-specific adaptation.

### 10. Rank fixes and document off-site blind spots

Order verified issues by expected business return (conversion templates ahead of editorial content) and highlight the
**top 10 actions** likely to move the needle most.

Always append the off-site factors that technical and source audits cannot verify without live search-market data:

- URL-level Search Console click-through gaps on non-brand commercial queries (high impressions, weak CTR, positions
  11-30).
- Target commercial keyword demand, realistic ranking difficulty relative to site authority, and top-3 SERP format mix
  (editorial guides signal informational intent; product, service, or listing pages signal transactional intent).
- Actual organic competitors, their ranking templates, and backlink parity.
- Branded query momentum and AI assistant citation share on commercial comparisons (`"best"`, `"review"`, `"pricing"`,
  `"alternative to"`).

## Output format

```markdown
**SEO verdict:** <1-2 sentences summarizing current readiness and the primary blocker>

## Top 10 priority actions

1. **<issue>** (Priority 1, <N URLs / template>) - <business impact>. Sample: `<URL or file>`. Fix: <exact change for
   the target stack>.

## Findings by layer

### Crawl and indexation

- <verified finding with affected count, sample, and fix>

### Internal linking

- <verified finding or "No issues observed in checked templates">

### On-page (by template)

- <template>: <title / meta / H1 / uniqueness finding and exact template rule>

### Speed and mobile

- <template>: <specific PSI bottleneck and offending resource>

### Structured data (JSON-LD)

- <template>: <schema gap + copy-ready JSON-LD>

### E-E-A-T and trust

- <verified credibility gap + real assets needed from the owner>

### Launch and monitoring (new domains only)

- <missing setup steps and Search Console filters>

## Verification gaps and blind spots

- <unrun checks and exact blocker, e.g., missing crawl CSV or no deployed URL>
- <off-site Search Console, SERP, backlink, and AI-citation data required next>
```

## Checklist

- [ ] Every reported issue was directly observed in source files, live HTTP/HTML checks, or provided exports.
- [ ] Commercial and conversion templates were prioritized ahead of utility or editorial routes.
- [ ] Redirects, canonicals, sitemaps, and internal `<a href>` targets resolve to the exact same URL string.
- [ ] Raw HTML versus client-rendered DOM and search/AI crawler access (`robots.txt`, CDN, `X-Robots-Tag`) were tested.
- [ ] Outdated SEO heuristics (keyword density, disavow, `llms.txt`) and fabricated trust signals were excluded.
- [ ] Off-site blind spots (Search Console queries, SERP format, backlinks, AI citations) are explicitly noted.
- [ ] No source files, DNS entries, or live configurations were altered during the read-only review.
