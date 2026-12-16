# emran poh

cs phd @ smu-hci · how people work together when ai agents join the work

personal site: [emranpoh.github.io](https://emranpoh.github.io)

---

## run locally

```bash
git clone https://github.com/emranpoh/emranpoh.github.io.git
cd emranpoh.github.io
bundle install
npm ci
bundle exec jekyll serve
```

open http://localhost:4000

## stack

jekyll 4 · github pages (built by github actions) · scss

## structure

- `_data/` — pubs, presentations, events, projects, news, intro, authors, paper_methods
- `_includes/` — components and partials
- `_layouts/` — page templates
- `content/` — pages: home (`index.markdown`), `/work/`, papers (`research/`), events, talks, projects, the agent view, and redirect stubs (`redirects/`)
- `assets/` — css, images, fonts

## contact

emran.poh.2025[at]smu.edu.sg · [linkedin](https://linkedin.com/in/emranpoh) · [google scholar](https://scholar.google.com/citations?user=wYcrORkAAAAJ)

## checks before going live

Pushes to `master` are built and published by `.github/workflows/pages.yml`: Jekyll 4 from the Gemfile (same as local preview), CSS minified with PostCSS, then the page check below. If the check fails, nothing is published. (Settings → Pages → Source must be "GitHub Actions".)

`scripts/check-site.sh` builds a commit the same way, then opens every page in headless Chrome at 1280, 1512, 2560 and 390 px. It fails on sideways scrolling, a content column that is not 768px and centred, gallery tiles that are not square, images that do not load, broken internal links and JS errors. It takes about a minute.

A `pre-push` hook runs it on every push to `master` and blocks the push if anything fails (`git push --no-verify` skips it). Hooks are not part of the repo, so on a new clone copy it in: `cp scripts/pre-push .git/hooks/pre-push`.
