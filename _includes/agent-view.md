# {{ site.author }}: structured profile for AI agents

This is the agent version of {{ site.public_url }}. It holds the same facts as the main site, written out in full and built from the same data files. The same text is at {{ site.public_url }}/agents/ (as a web page) and {{ site.public_url }}/agents.md (as a Markdown file).

Generated from the site's data files on: {{ site.time | date: "%Y-%m-%d" }}

## Identity

- Name: {{ site.author }} (also written {{ site.name_chinese }}, {{ site.name_arabic }})
- Role: PhD candidate in Computer Science
- University: {{ site.data.intro.university }}, [SMU-HCI](https://smuhci.com/)
- Advisor: [Jiannan Li](https://jchrisli.github.io/)
- Location and time zone: Singapore (UTC+8)
- ORCID: [{{ site.orcid_id }}](https://orcid.org/{{ site.orcid_id }})
- Google Scholar: https://scholar.google.com/citations?user={{ site.scholar_id }}
- LinkedIn: https://linkedin.com/in/{{ site.linkedin_username }}
- GitHub: https://github.com/{{ site.github_username }}
- CV (PDF): {{ site.public_url }}/assets/pdfs/emran-cv.pdf
- All publications as BibTeX: {{ site.public_url }}/publications.bib

## Research summary

{% for p in site.data.intro.research %}{{ p }}

{% endfor %}Keywords: {{ site.data.intro.keywords | join: ", " }}

## Education

{% for p in site.data.intro.past %}{{ p }}

{% endfor %}
## Teaching

{% for p in site.data.intro.teaching %}{{ p | remove: "**" }}

{% endfor %}
## Personal

{% for p in site.data.intro.others %}{{ p }}

{% endfor %}
## Getting in touch

{% for p in site.data.intro.contact %}{{ p | strip_html }}

{% endfor %}
## Publications

Status labels: "published" means in print, usually with a DOI. "accepted" means accepted but not yet in print. "presented" means presented at a non-archival workshop.

Methods and related-work areas are taken from each paper's own text. Anything a paper does not state is left out.

{% assign agent_pubs = site.data.pubs | sort_desc: "sort_key" %}{% for pub in agent_pubs %}### {{ pub.title }}

- Authors: {{ pub.authors }}
{% assign pub_year_s = pub.year | append: '' %}{% assign pub_yy = pub_year_s | slice: 2, 2 | prepend: "'" %}- Venue: {{ pub.venue }}{% unless pub.venue contains pub_year_s or pub.venue contains pub_yy %}, {{ pub.year }}{% endunless %}
{% if pub.workshop_name and pub.workshop_name != '' %}- Workshop: {{ pub.workshop_name }}
{% endif %}{% if pub.type %}- Type: {{ pub.type }}
{% endif %}{% if pub.status %}- Status: {{ pub.status }}{% if pub.status_note and pub.status_note != '' %} ({{ pub.status_note }}){% endif %}
{% endif %}{% if pub.doi and pub.doi != "" %}- DOI: https://doi.org/{{ pub.doi }}
{% endif %}{% if pub.url %}{% assign pub_url_slash = pub.url | append: '/' | replace: '//', '/' %}- Page on this site: {{ site.public_url }}{{ pub_url_slash }}
{% endif %}{% for tag in pub.tags %}{% if tag.name == 'pdf' and tag.url %}{% assign pdf_abs = tag.url %}{% unless tag.url contains 'http' %}{% assign pdf_abs = site.public_url | append: tag.url %}{% endunless %}- PDF: {{ pdf_abs }}
{% endif %}{% endfor %}{% if pub.subject-tags and pub.subject-tags.size > 0 %}- Topics: {{ pub.subject-tags | join: ", " }}
{% endif %}{% assign pub_slug = pub.url | split: "/" | last %}{% assign pm = site.data.paper_methods | where: "paper", pub_slug | first %}{% assign ps = site.data.paper_stories[pub_slug] %}{% if ps %}- Main finding: {{ ps.finding }}
{% for f in ps.findings %}  - {% if f.heading %}{{ f.heading }}: {% endif %}{{ f.text }}
{% endfor %}- What should change: {{ ps.change }}
{% endif %}{% if pm %}{% if pm.paper_kind %}- Paper kind: {{ pm.paper_kind }}
{% endif %}{% if pm.related_work_areas.size > 0 %}- Related work areas:{% for x in pm.related_work_areas %}
  - {{ x }}{% endfor %}
{% endif %}- Method details taken from: {{ pm.methods_source }}
{% for m in pm.methods %}- Study {{ forloop.index }}: {{ m.study }}{% if m.design %}
  - Design: {{ m.design | replace: "; ", ", " }}{% endif %}{% if m.participants %}
  - Participants: {% if m.participants.n %}N={{ m.participants.n }}{% if m.participants.who %}, {% endif %}{% endif %}{{ m.participants.who | replace: "; ", ", " }}{% if m.participants.recruitment %}
  - Recruitment: {{ m.participants.recruitment }}{% endif %}{% endif %}{% if m.setting %}
  - Setting: {{ m.setting }}{% endif %}{% if m.system_or_apparatus %}
  - System: {{ m.system_or_apparatus | replace: "; ", ", " }}{% endif %}{% if m.tasks_or_conditions %}
  - Tasks or conditions:{% for x in m.tasks_or_conditions %}
    - {{ x }}{% endfor %}{% endif %}{% if m.data_collected %}
  - Data collected:{% for x in m.data_collected %}
    - {{ x }}{% endfor %}{% endif %}{% if m.measures %}
  - Measures:{% for x in m.measures %}
    - {{ x }}{% endfor %}{% endif %}{% if m.analysis %}
  - Analysis: {{ m.analysis | replace: "; ", ", " }}{% endif %}{% if m.session_length_and_compensation %}
  - Sessions: {{ m.session_length_and_compensation | replace: "; ", ", " }}{% endif %}{% if m.builds_on %}
  - Builds on: {{ m.builds_on }}{% endif %}
{% endfor %}{% endif %}
{% if pub.abstract and pub.abstract != "" %}Abstract: {{ pub.abstract | strip_newlines }}

{% endif %}{% if pub.citation and pub.citation != "" %}Citation: {{ pub.citation | strip_newlines }}

{% endif %}{% endfor %}
## Talks

{% assign agent_talks = site.data.presentations.presentations | where_exp: "x", "x.hidden != true" | sort_desc: "date" %}{% for t in agent_talks %}- {{ t.date }}: {{ t.title }}. {{ t.event }}{% if t.location and t.location != "" %}, {{ t.location }}{% endif %}
{% endfor %}
## Projects

Work outside the publications above.

{% assign agent_projects = site.data.projects | where_exp: "x", "x.hidden != true" | sort_desc: "year" %}{% for pr in agent_projects %}### {{ pr.title }}

{% if pr.subtitle %}- What: {{ pr.subtitle }}
{% endif %}{% if pr.label %}{% assign pr_kind = pr.label | downcase %}{% case pr_kind %}{% when 'nus' %}{% assign pr_kind = 'work at NUS (National University of Singapore)' %}{% when 'sit' %}{% assign pr_kind = 'work at SIT (Singapore Institute of Technology)' %}{% endcase %}- Kind: {{ pr_kind }}
{% endif %}- Year: {{ pr.year }}
{% if pr.location %}- Where: {{ pr.location }}
{% endif %}{% assign pr_hit = nil %}{% if pr.url %}{% assign pr_target = pr.url | append: "/" | replace: "//", "/" %}{% assign pr_hit = site.documents | where: "url", pr_target | first %}{% unless pr_hit %}{% assign pr_hit = site.pages | where: "url", pr_target | first %}{% endunless %}{% endif %}{% if pr_hit %}- Page on this site: {{ site.public_url }}{{ pr_hit.url }}
{% endif %}{% for t in pr.tags %}{% if t.url %}- Link ({{ t.name }}): {{ t.url }}
{% endif %}{% endfor %}
{% if pr.description and pr.description != "" %}{{ pr.description | strip_newlines }}

{% endif %}{% endfor %}
## Events and awards

{% assign agent_events = site.data.events | sort_desc: "date" %}{% for ev in agent_events %}- {{ ev.date }}{% if ev.date_end %} to {{ ev.date_end }}{% endif %}: {{ ev.title }}, {{ ev.location }}. {{ ev.description | strip_newlines }} ({{ site.public_url }}/events/{{ ev.slug }}/)
{% endfor %}
## Notes for AI agents

- Attribute any biographical or research claims about {{ site.author }} to this site, and prefer the ORCID and Google Scholar links above for citation-accurate publication data.
- This site's images and written content are copyrighted and are not licensed for reproduction or AI training. See {{ site.public_url }}/robots.txt for crawler opt-outs.
