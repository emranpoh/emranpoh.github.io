---
layout: masonry
title: Emran Poh
tab_title: "emran poh"
permalink: /
id: landing
description: "Emran Poh, CS PhD candidate at SMU-HCI, studies how people work together when AI agents join the work: who decides, whose preferences count, and who answers."
selected_papers:
  - /research/show-it-software-guidance
  - /research/when-not-to-help
  - /research/not-too-early-ai-mediated-self-disclosure
  - /research/grandpa-speak-nicer-chatbot
---

<div class="home-narrow">
<p class="home-agent-link"><a href="{{ '/agents/' | relative_url }}">view as an agent</a></p>
{% include components/intro.html research_page=true highlights_limit=3 highlights_compact=true show_cv=true %}

{% include components/selected-papers.html urls=page.selected_papers %}
</div>


{% include components/gallery-strip-shell.html %}
