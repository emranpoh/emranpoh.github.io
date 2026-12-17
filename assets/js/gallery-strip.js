// Gallery strip: shared overlay open/close, PDF viewer, and tile click-navigation logic
// (used by both the publications strip and the works strip)
(function () {
  var overlay = document.getElementById('gallery-overlay');
  var backdrop = document.getElementById('gallery-overlay-backdrop');
  var closeBtn = document.getElementById('gallery-overlay-close');
  var imageWrap = document.getElementById('gallery-overlay-image-wrap');
  var image = document.getElementById('gallery-overlay-image');
  var video = document.getElementById('gallery-overlay-video');
  var imageMeta = document.getElementById('gallery-overlay-image-meta');
  var sourceValue = document.getElementById('gallery-overlay-source-value');
  var typeValue = document.getElementById('gallery-overlay-type-value');
  var captionRow = document.getElementById('gallery-overlay-caption-row');
  var captionText = document.getElementById('gallery-overlay-caption-text');
  var captionBadge = document.getElementById('gallery-overlay-caption-badge');
  var dimsRow = document.getElementById('gallery-overlay-dims-row');
  var dimsValue = document.getElementById('gallery-overlay-dims-value');
  var title = document.getElementById('gallery-overlay-title');
  var authors = document.getElementById('gallery-overlay-authors');
  var venue = document.getElementById('gallery-overlay-venue');
  var abstract = document.getElementById('gallery-overlay-abstract');
  var linksWrap = document.getElementById('gallery-overlay-links');
  var pageLink = document.getElementById('gallery-overlay-page-link');
  var citationWrap = document.getElementById('gallery-overlay-citation-wrap');
  var citationEl = document.getElementById('gallery-overlay-citation');
  var copyBtn = document.getElementById('gallery-overlay-copy-btn');
  var resizeHandle = document.getElementById('gallery-overlay-resize-handle');
  var overlayContent = overlay ? overlay.querySelector('.gallery-overlay-content') : null;
  var seriesPrevBtn = document.getElementById('gallery-overlay-series-prev');
  var seriesNextBtn = document.getElementById('gallery-overlay-series-next');
  if (!overlay) return;

  // Keep the dialog a direct child of <body> so the rest of the page can be
  // made inert while it is open (keyboard and screen-reader users stay inside).
  if (overlay.parentNode !== document.body) document.body.appendChild(overlay);
  var lastOpener = null;
  function setPageInert(on) {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el === overlay || el.tagName === 'SCRIPT') return;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  var seriesTiles = [];
  var seriesIndex = -1;

  function tileHasContent(tile) {
    return !!(tile.getAttribute('data-gallery-image') || tile.getAttribute('data-gallery-video') || tile.getAttribute('data-gallery-url'));
  }

  function updateSeriesNav() {
    if (seriesTiles.length > 1) {
      seriesPrevBtn.classList.remove('is-hidden');
      seriesNextBtn.classList.remove('is-hidden');
      seriesPrevBtn.disabled = seriesIndex <= 0;
      seriesNextBtn.disabled = seriesIndex >= seriesTiles.length - 1;
    } else {
      seriesPrevBtn.classList.add('is-hidden');
      seriesNextBtn.classList.add('is-hidden');
    }
  }

  function stepSeries(delta) {
    var next = seriesIndex + delta;
    if (next < 0 || next >= seriesTiles.length) return;
    openOverlay(seriesTiles[next]);
  }

  if (resizeHandle && overlayContent) {
    var MIN_BODY_PCT = 20;
    var MAX_BODY_PCT = 60;
    var SNAP_STEP_PCT = 5;
    var isDraggingHandle = false;

    function setBodyWidthPct(pct) {
      pct = Math.max(MIN_BODY_PCT, Math.min(MAX_BODY_PCT, pct));
      pct = Math.round(pct / SNAP_STEP_PCT) * SNAP_STEP_PCT;
      overlayContent.style.setProperty('--overlay-body-width', pct + '%');
    }

    function onHandlePointerMove(e) {
      if (!isDraggingHandle) return;
      var rect = overlayContent.getBoundingClientRect();
      var pct = ((rect.right - e.clientX) / rect.width) * 100;
      setBodyWidthPct(pct);
    }

    function stopHandleDrag() {
      if (!isDraggingHandle) return;
      isDraggingHandle = false;
      resizeHandle.classList.remove('is-dragging');
      document.body.style.userSelect = '';
    }

    resizeHandle.addEventListener('pointerdown', function (e) {
      isDraggingHandle = true;
      resizeHandle.classList.add('is-dragging');
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });
    window.addEventListener('pointermove', onHandlePointerMove);
    window.addEventListener('pointerup', stopHandleDrag);
  }

  var LINK_LABELS = {
    doi: 'DOI',
    repository: 'Repository',
    program: 'Program',
    pdf: 'PDF'
  };

  function closeOverlay() {
    if (!overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    video.pause();
    setPageInert(false);
    if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
    lastOpener = null;
  }

  function openOverlay(tile) {
    var grid = tile.closest('.gallery-strip-grid');
    seriesTiles = grid ? Array.prototype.filter.call(grid.querySelectorAll('.gallery-strip-tile'), tileHasContent) : [];
    seriesIndex = seriesTiles.indexOf(tile);
    updateSeriesNav();

    var imgSrc = tile.getAttribute('data-gallery-image');
    var videoSrc = tile.getAttribute('data-gallery-video');
    var tileTitleForAlt = tile.getAttribute('data-gallery-title') || '';

    video.pause();
    video.removeAttribute('src');
    video.load();
    imageWrap.classList.remove('no-image', 'has-video');

    sourceValue.textContent = tile.getAttribute('data-gallery-source') || '';

    var explicitCaption = tile.getAttribute('data-gallery-image-caption');
    captionRow.style.display = explicitCaption ? '' : 'none';
    captionText.textContent = explicitCaption || '';
    var isHumanCaption = tile.getAttribute('data-gallery-caption-human') === 'true';
    captionBadge.style.display = isHumanCaption ? 'none' : '';
    captionText.classList.toggle('is-ai-caption', !isHumanCaption);
    imageMeta.classList.add('is-visible');

    if (videoSrc) {
      image.src = '';
      typeValue.textContent = 'video';
      dimsRow.style.display = 'none';
      imageWrap.classList.add('has-video');
      video.src = videoSrc;
    } else if (imgSrc) {
      typeValue.textContent = 'image';
      dimsRow.style.display = '';
      dimsValue.textContent = '';
      image.onload = function () {
        dimsValue.textContent = image.naturalWidth + ' × ' + image.naturalHeight;
      };
      image.src = imgSrc;
      // Describe the picture itself when a caption exists, else fall back to the title
      image.alt = tile.getAttribute('data-gallery-image-caption') || tileTitleForAlt;
    } else {
      image.src = '';
      typeValue.textContent = 'text';
      dimsRow.style.display = 'none';
      imageWrap.classList.add('no-image');
    }
    title.textContent = tile.getAttribute('data-gallery-title') || '';

    authors.innerHTML = '';
    var avatarsRaw = tile.getAttribute('data-gallery-author-avatars');
    var avatarList = [];
    if (avatarsRaw) {
      try { avatarList = JSON.parse(avatarsRaw) || []; } catch (e) { avatarList = []; }
    }
    avatarList.forEach(function (person) {
      if (!person || !person.name) return;
      var el = document.createElement(person.url ? 'a' : 'div');
      if (person.url) {
        el.href = person.url;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      }
      el.className = 'gallery-overlay-author' + (person.isMe ? ' gallery-overlay-author-me' : '');
      el.setAttribute('role', 'listitem');
      el.title = person.name;

      var circle = document.createElement('div');
      circle.className = 'gallery-overlay-author-circle';
      if (person.photo) {
        var img = document.createElement('img');
        img.src = person.photo;
        img.alt = '';
        circle.appendChild(img);
      } else {
        circle.textContent = person.initials || '';
      }
      el.appendChild(circle);

      if (person.isMe) {
        var dot = document.createElement('span');
        dot.className = 'gallery-overlay-author-me-dot';
        el.appendChild(dot);
      }

      authors.appendChild(el);
    });

    venue.textContent = tile.getAttribute('data-gallery-venue') || '';
    abstract.textContent = tile.getAttribute('data-gallery-abstract') || '';

    var pageUrl = tile.getAttribute('data-gallery-url');
    if (pageUrl) {
      pageLink.href = pageUrl;
      pageLink.style.display = '';
    } else {
      pageLink.removeAttribute('href');
      pageLink.style.display = 'none';
    }

    linksWrap.innerHTML = '';
    var linksRaw = tile.getAttribute('data-gallery-links');
    var linkTags = [];
    if (linksRaw) {
      try { linkTags = JSON.parse(linksRaw) || []; } catch (e) { linkTags = []; }
    }
    linkTags.forEach(function (tag) {
      if (!tag || !tag.url) return;
      var a = document.createElement('a');
      a.href = tag.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'gallery-overlay-link-btn';
      a.textContent = LINK_LABELS[tag.name] || tag.name;
      linksWrap.appendChild(a);
    });

    var citationText = (tile.getAttribute('data-gallery-citation') || '').trim();
    citationEl.textContent = citationText;
    citationWrap.style.display = citationText ? '' : 'none';

    var wasOpen = overlay.classList.contains('is-open');
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!wasOpen) {
      lastOpener = tile;
      setPageInert(true);
      closeBtn.focus();
    }
  }

  document.querySelectorAll('.gallery-strip-tile').forEach(function (tile) {
    // Tiles that go to a page are real <a href> links: let the browser handle them
    // (so Cmd-click and open-in-new-tab work).
    if (tile.tagName === 'A') return;
    tile.addEventListener('click', function () {
      var tileLink = tile.getAttribute('data-gallery-link');
      if (tileLink) {
        window.open(tileLink, '_blank', 'noopener,noreferrer');
        return;
      }
      var tileUrl = tile.getAttribute('data-gallery-url');
      var tileCount = parseInt(tile.getAttribute('data-gallery-count'), 10) || 0;
      var tileOpenPage = tile.getAttribute('data-gallery-open-page') === 'true';
      if (tileUrl && (tileCount > 1 || tileOpenPage)) {
        window.location.href = tileUrl;
        return;
      }
      openOverlay(tile);
    });
  });

  copyBtn.addEventListener('click', function () {
    var text = citationEl.textContent.trim();
    if (!text) return;
    navigator.clipboard.writeText(text).then(function () {
      var original = copyBtn.textContent;
      copyBtn.textContent = 'copied!';
      setTimeout(function () { copyBtn.textContent = original; }, 1500);
    });
  });

  seriesPrevBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    stepSeries(-1);
  });
  seriesNextBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    stepSeries(1);
  });

  backdrop.addEventListener('click', closeOverlay);
  closeBtn.addEventListener('click', closeOverlay);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeOverlay();
    if (!overlay.classList.contains('is-open')) return;
    if (e.key === 'ArrowLeft') stepSeries(-1);
    if (e.key === 'ArrowRight') stepSeries(1);
  });
})();
