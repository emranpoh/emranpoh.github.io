# Before pushing

1. `scripts/check-site.sh` builds the commit the same way GitHub does and opens every page in
   headless Chrome at 1280, 1512, 2560 and 390 px (the pre-push hook runs it on pushes to master).
2. Changed `_data/pubs.yml`? Run `python3 scripts/make-bib.py` and commit `publications.bib`.
   Then rebuild the CV (`~/work/projects/cv/make.sh`) and copy both PDFs into `assets/pdfs/`.
3. New images: put originals in `assets/images-source/`, run `npm run build:images` and
   `scripts/make-thumbs.sh`. The pre-commit hook blocks images with GPS data.
4. Preview at localhost:4000 (and desktop width in Chrome), push only when the change is approved.
5. Audit profile and findings: `AUDIT.md` and `audits/` (local only, never committed).
