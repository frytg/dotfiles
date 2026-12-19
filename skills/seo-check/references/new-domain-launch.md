# New-domain launch setup

Reference for `seo-check` step 9. Apply it when reviewing a pre-launch site, fresh domain, or property lacking search
telemetry. Report each missing item under **Launch and monitoring** in the audit output.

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
