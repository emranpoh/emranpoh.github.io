# emran poh

cs phd @ smu-hai lab · software learning, instructional design, and human agency with ai

personal site: [emranpoh.github.io](https://emranpoh.github.io)

---

## run locally

```bash
git clone https://github.com/emranpoh/emranpoh.github.io.git
cd emranpoh.github.io
bundle install
bundle exec jekyll serve
```

open http://localhost:4000

## stack

jekyll · github pages · scss

## structure

- `_data/` — publications, projects, cv, intro
- `_includes/` — components and partials
- `_layouts/` — page templates
- `content/` — pages (landing, research, cv, works)
- `assets/` — css, images, fonts

## contact

emran.poh.2025[at]smu.edu.sg · [linkedin](https://linkedin.com/in/emranpoh) · [google scholar](https://scholar.google.com/citations?user=wYcrORkAAAAJ)

## checks before going live

`scripts/check-site.sh` builds a commit with GitHub Pages' own Jekyll, then opens every page in headless Chrome at 1280, 1512, 2560 and 390 px. It fails on sideways scrolling, a content column that is not 768px and centred, gallery tiles that are not square, images that do not load, broken internal links and JS errors. It takes about a minute.

A `pre-push` hook runs it on every push to `master` and blocks the push if anything fails (`git push --no-verify` skips it). Hooks are not part of the repo, so on a new clone copy it in: `cp scripts/pre-push .git/hooks/pre-push`.
