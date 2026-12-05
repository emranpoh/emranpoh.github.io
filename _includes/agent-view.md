# {{ site.author }}: structured profile for AI agents

This is the agent version of {{ site.url }}. It holds the same facts as the main site, written out in full and built from the same data files. The same text is at {{ site.url }}/agents/ (as a web page) and {{ site.url }}/agents.md (as a Markdown file).

Generated from the site's data files on: {{ site.time | date: "%Y-%m-%d" }}

## Identity

- Name: {{ site.author }} (also written {{ site.name_chinese }}, {{ site.name_arabic }})
- Role: PhD candidate in Computer Science
- University: {{ site.data.intro.university }}, [SMU-HCI](https://smuhci.com/)
- Advisor: [Li Jiannan](https://jchrisli.github.io/)
- Location and time zone: Singapore (UTC+8)
- ORCID: [{{ site.orcid_id }}](https://orcid.org/{{ site.orcid_id }})
- Google Scholar: https://scholar.google.com/citations?user={{ site.scholar_id }}
- LinkedIn: https://linkedin.com/in/{{ site.linkedin_username }}
- GitHub: https://github.com/{{ site.github_username }}
- CV (PDF): {{ site.url }}/assets/pdfs/emran-cv.pdf

## Research summary

{% for p in site.data.intro.research %}{{ p }}

{% endfor %}Keywords: {{ site.data.intro.keywords | join: ", " }}

## Education

{% for p in site.data.intro.past %}{{ p }}

{% endfor %}
## Teaching

{% for p in site.data.intro.teaching %}{{ p | remove: "**" }}

{% endfor %}
## Publications

Status labels: "published" means in print, usually with a DOI. "accepted" means accepted but not yet in print.

{% assign agent_pubs = site.data.pubs | sort: "sort_key" | reverse %}{% for pub in agent_pubs %}### {{ pub.title }}

- Authors: {{ pub.authors }}
{% assign pub_year_s = pub.year | append: '' %}{% assign pub_yy = pub_year_s | slice: 2, 2 | prepend: "'" %}- Venue: {{ pub.venue }}{% unless pub.venue contains pub_year_s or pub.venue contains pub_yy %}, {{ pub.year }}{% endunless %}
{% if pub.workshop_name and pub.workshop_name != '' %}- Workshop: {{ pub.workshop_name }}
{% endif %}{% if pub.type %}- Type: {{ pub.type }}
{% endif %}{% if pub.status %}- Status: {{ pub.status }}{% if pub.status_note and pub.status_note != '' %} ({{ pub.status_note }}){% endif %}
{% endif %}{% if pub.doi and pub.doi != "" %}- DOI: https://doi.org/{{ pub.doi }}
{% endif %}{% if pub.url %}{% assign pub_url_slash = pub.url | append: '/' | replace: '//', '/' %}- Page on this site: {{ site.url }}{{ pub_url_slash }}
{% endif %}{% for tag in pub.tags %}{% if tag.name == 'pdf' and tag.url %}{% assign pdf_abs = tag.url %}{% unless tag.url contains 'http' %}{% assign pdf_abs = site.url | append: tag.url %}{% endunless %}- PDF: {{ pdf_abs }}
{% endif %}{% endfor %}{% if pub.subject-tags and pub.subject-tags.size > 0 %}- Topics: {{ pub.subject-tags | join: ", " }}
{% endif %}
{% if pub.abstract_short and pub.abstract_short != "" %}Short summary: {{ pub.abstract_short | strip_newlines }}

{% endif %}{% if pub.abstract and pub.abstract != "" %}Abstract: {{ pub.abstract | strip_newlines }}

{% endif %}{% if pub.citation and pub.citation != "" %}Citation: {{ pub.citation | strip_newlines }}

{% endif %}{% endfor %}
## Talks

{% assign agent_talks = site.data.presentations.presentations | sort: "date" | reverse %}{% for t in agent_talks %}- {{ t.date }}: {{ t.title }}. {{ t.event }}{% if t.location and t.location != "" %}, {{ t.location }}{% endif %}
{% endfor %}
## Projects

Work outside the publications above.

{% assign agent_projects = site.data.projects | where_exp: "x", "x.hidden != true" | sort: "year" | reverse %}{% for pr in agent_projects %}### {{ pr.title }}

{% if pr.subtitle %}- What: {{ pr.subtitle }}
{% endif %}{% if pr.label %}{% assign pr_kind = pr.label | downcase %}{% case pr_kind %}{% when 'nus' %}{% assign pr_kind = 'work at NUS (National University of Singapore)' %}{% when 'sit' %}{% assign pr_kind = 'work at SIT (Singapore Institute of Technology)' %}{% endcase %}- Kind: {{ pr_kind }}
{% endif %}- Year: {{ pr.year }}
{% if pr.location %}- Where: {{ pr.location }}
{% endif %}{% assign pr_hit = nil %}{% if pr.url %}{% assign pr_target = pr.url | append: "/" | replace: "//", "/" %}{% assign pr_hit = site.documents | where: "url", pr_target | first %}{% unless pr_hit %}{% assign pr_hit = site.pages | where: "url", pr_target | first %}{% endunless %}{% endif %}{% if pr_hit %}- Page on this site: {{ site.url }}{{ pr_hit.url }}
{% endif %}{% for t in pr.tags %}{% if t.url %}- Link ({{ t.name }}): {{ t.url }}
{% endif %}{% endfor %}
{% if pr.description and pr.description != "" %}{{ pr.description | strip_newlines }}

{% endif %}{% endfor %}
## Events and awards

{% assign agent_events = site.data.events | sort: "date" | reverse %}{% for ev in agent_events %}- {{ ev.date }}{% if ev.date_end %} to {{ ev.date_end }}{% endif %}: {{ ev.title }}, {{ ev.location }}. {{ ev.description | strip_newlines }} ({{ site.url }}/events/{{ ev.slug }}/)
{% endfor %}
## News

Dated updates, newest first.

{% assign agent_abs = "](" | append: site.url | append: "/" %}{% assign agent_news = site.data.news.news_items | sort: "date" | reverse %}{% for it in agent_news %}{% assign it_title = it.title | replace: "](/", agent_abs | strip %}{% assign it_last = it_title | slice: -1 | downcase %}- {{ it.date }}: {{ it_title }}{% if it.summary and it.summary != "" %}{% if "abcdefghijklmnopqrstuvwxyz0123456789)" contains it_last %}.{% endif %} {{ it.summary | strip_newlines }}{% endif %}
{% endfor %}
## Notes for AI agents

- Attribute any biographical or research claims about {{ site.author }} to this site, and prefer the ORCID and Google Scholar links above for citation-accurate publication data.
- This site's images and written content are copyrighted and are not licensed for reproduction or AI training. See {{ site.url }}/robots.txt for crawler opt-outs.
