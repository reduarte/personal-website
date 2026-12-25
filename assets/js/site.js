(function () {
  'use strict';

  // Put a place on the page in the address bar, so that it can be linked to and Back returns from it.
  // A page shown inside another page's frame (a file preview, for one) is not allowed to: carry on without.
  function setAddress(hash) {
    try {
      if (window.history && history.pushState) { history.pushState(null, '', hash); }
    } catch (e) { /* not allowed here */ }
  }

  // The contact email. The page holds the address in two parts (layouts/partials/site/email.html), so
  // that the whole address and a mailto: link are never in the served HTML, where harvesters look.
  // Here the parts become a normal link. An element marked data-email-keep keeps its own words
  // ("Email"); any other shows the address.
  Array.prototype.forEach.call(document.querySelectorAll('[data-email-user]'), function (el) {
    var address = el.getAttribute('data-email-user') + '@' + el.getAttribute('data-email-domain');
    var link = el.tagName === 'A' ? el : document.createElement('a');
    link.href = 'mail' + 'to:' + address;
    if (link !== el) {
      link.textContent = address;
      el.textContent = '';
      el.appendChild(link);
    }
  });

  // Abstracts: collapsed by default, opened one at a time or all together.
  var toggles = Array.prototype.slice.call(document.querySelectorAll('.toggle[aria-controls]'));

  function setOpen(button, open) {
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) { return; }
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.classList.toggle('is-open', open);
  }

  toggles.forEach(function (button) {
    button.addEventListener('click', function () {
      setOpen(button, button.getAttribute('aria-expanded') !== 'true');
    });
  });

  var all = document.querySelector('[data-toggle-all]');
  if (all) {
    all.addEventListener('click', function () {
      var open = all.getAttribute('aria-pressed') !== 'true';
      toggles.forEach(function (button) { setOpen(button, open); });
      all.setAttribute('aria-pressed', open ? 'true' : 'false');
      all.textContent = open ? 'Hide all abstracts' : 'Show all abstracts';
    });
  }

  // A paper's "Related ..." link goes to the Media section and marks the matching pieces.
  var note = document.querySelector('[data-related-note]');

  function clearRelated() {
    Array.prototype.forEach.call(document.querySelectorAll('.is-related'), function (el) {
      el.classList.remove('is-related');
    });
    if (note) { note.hidden = true; }
  }

  Array.prototype.forEach.call(document.querySelectorAll('a[data-related]'), function (link) {
    link.addEventListener('click', function (event) {
      var topic = link.getAttribute('data-related');
      var items = Array.prototype.slice.call(document.querySelectorAll('[data-topic="' + topic + '"]'));
      if (!items.length) { return; }
      event.preventDefault();
      clearRelated();
      items.forEach(function (el) {
        el.classList.add('is-related');
        var hidden = el.closest('details');
        if (hidden) { hidden.open = true; }
      });
      if (note) {
        note.querySelector('cite').textContent = link.getAttribute('data-related-title');
        note.hidden = false;
      }
      var top = Math.min.apply(null, items.map(function (el) {
        return el.getBoundingClientRect().top + window.pageYOffset;
      }));
      setAddress('#media-' + topic);
      // Keep the section heading in view when the first marked piece sits near it.
      var section = document.getElementById('opinion');
      var limit = section ? section.getBoundingClientRect().top + window.pageYOffset - 92 : 0;
      window.scrollTo(0, Math.max(limit, top - Math.round(window.innerHeight * 0.3)));
    });
  });

  var clear = document.querySelector('[data-related-clear]');
  if (clear) { clear.addEventListener('click', clearRelated); }

  // Topics. A section with data-topics has topic buttons, a map of its entries, and the entries
  // themselves (each with data-theme and an id, w-<key>). A topic button or a bubble of the map filters
  // the list; a mark of the map goes to its entry. The maps are drawn by research-map-sections.js.
  var slice = function (list) { return Array.prototype.slice.call(list); };
  var target = null;
  var quietUntil = 0;  // while the page scrolls back to a map, entries passing under the pointer are not pointed at

  function clearTarget() {
    if (!target) { return; }
    target.classList.remove('is-target');
    var back = target.querySelector('.backmap');
    if (back) { back.parentNode.removeChild(back); }
    target = null;
  }

  function scrollToEl(el, gap) {
    var bar = document.querySelector('.site-header');
    var top = el.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - gap;
    window.scrollTo(0, Math.max(0, top));
  }

  // Show one entry: open the list it sits in, mark it, bring it into view. box: the map it was picked on.
  function showEntry(el, box) {
    clearTarget();
    var folded = el.closest('details');
    if (folded) { folded.open = true; }
    el.classList.add('is-target');
    target = el;
    if (box) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'link-btn backmap';
      back.textContent = 'Back to the map';
      back.addEventListener('click', function () {
        var key = el.id.slice(2);
        clearTarget();
        quietUntil = Date.now() + 1800;
        scrollToEl(box, 24);
        if (box.rmapPoint) { box.rmapPoint(key); }
      });
      (el.querySelector('.row__body') || el).appendChild(back);
    }
    scrollToEl(el, 20);
    var title = el.querySelector('.work__title, .row__title');
    if (title) {
      title.setAttribute('tabindex', '-1');
      try { title.focus({ preventScroll: true }); } catch (e) { /* older browsers scroll; harmless */ }
    }
  }

  var sections = slice(document.querySelectorAll('[data-topics]')).map(function (section) {
    var noun = section.getAttribute('data-topics');
    var chips = slice(section.querySelectorAll('.chip'));
    var entries = slice(section.querySelectorAll('[data-theme]'));
    var groups = slice(section.querySelectorAll('.group')).filter(function (g) { return g.querySelector('[data-theme]'); });
    var folds = slice(section.querySelectorAll('details.more')).filter(function (d) { return d.querySelector('[data-theme]'); });
    var box = section.querySelector('[data-research-map]');
    var status = section.querySelector('[data-topics-status]');
    var note = section.querySelector('[data-topics-note]');
    var current = '';

    function apply(topic, fromMap) {
      current = topic;
      var shown = 0;
      var name = '';
      var color = '';
      chips.forEach(function (chip) {
        var on = chip.getAttribute('data-topic') === topic;
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on && topic) {
          name = chip.textContent.replace(/\s*\d+\s*$/, '').trim();
          color = chip.querySelector('.chip__dot').style.background;
        }
      });
      entries.forEach(function (el) {
        var on = !topic || el.getAttribute('data-theme') === topic;
        el.hidden = !on;
        if (on) { shown += 1; }
      });
      groups.forEach(function (group) {
        var n = group.querySelectorAll('[data-theme]:not([hidden])').length;
        group.hidden = !n;
        var link = section.querySelector('.toc a[href="#' + group.id + '"]');
        if (link) {
          link.querySelector('.n').textContent = n;
          link.parentNode.classList.toggle('is-empty', !n);
        }
      });
      // "Show earlier" lists open while a topic is chosen, so that everything on the topic shows.
      folds.forEach(function (fold) {
        if (topic) {
          if (!fold.open) { fold.open = true; fold.setAttribute('data-opened-by-filter', ''); }
        } else if (fold.hasAttribute('data-opened-by-filter')) {
          fold.removeAttribute('data-opened-by-filter');
          if (!(target && fold.contains(target))) { fold.open = false; }
        }
      });
      if (target && target.hidden) { clearTarget(); }
      if (status) {
        status.textContent = topic ? shown + ' ' + noun + (shown === 1 ? '' : 's') + ' on ' + name
          : 'All ' + entries.length + ' ' + noun + 's';
      }
      // beside the list, which topic is showing and a way back to all of it
      if (note) {
        note.hidden = !topic;
        var label = note.querySelector('[data-topics-name]');
        label.textContent = '';
        if (topic) {
          var dot = document.createElement('span');
          dot.className = 'topic-tag__dot';
          dot.style.background = color;
          label.appendChild(dot);
          label.appendChild(document.createTextNode(name + ': ' + shown + ' of ' + entries.length));
        }
      }
      if (!fromMap && box && box.rmapTheme) { box.rmapTheme(topic || null); }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var topic = chip.getAttribute('data-topic');
        apply(topic === current ? '' : topic);
      });
    });

    var clearAll = section.querySelector('[data-topics-clear]');
    if (clearAll) { clearAll.addEventListener('click', function () { apply(''); }); }

    if (box) {
      box.addEventListener('rmap:theme', function (event) { apply(event.detail.theme || '', true); });
      box.addEventListener('rmap:select', function (event) {
        var el = document.getElementById('w-' + event.detail.key);
        if (!el || !section.contains(el)) { return; }  // not listed here: the map shows its own card
        event.preventDefault();
        if (el.hidden) { apply(''); }
        showEntry(el, box);
        setAddress('#' + el.id);
      });
      // The map is drawn again when its width crosses over to the narrow layout.
      box.addEventListener('rmap:ready', function () { if (current && box.rmapTheme) { box.rmapTheme(current); } });
      // Pointing at an entry of the list shows where it sits on the map.
      entries.forEach(function (el) {
        el.addEventListener('mouseenter', function () {
          if (box.rmapPoint && Date.now() > quietUntil) { box.rmapPoint(el.id.slice(2)); }
        });
        el.addEventListener('mouseleave', function () {
          if (box.rmapPoint && Date.now() > quietUntil) { box.rmapPoint(null); }
        });
      });
    }

    return { has: function (el) { return section.contains(el); }, show: function (el) { if (el.hidden) { apply(''); } } };
  });

  // An address that names an entry (#w-key), on arrival or from a link on the page.
  function showFromAddress() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (id.indexOf('w-') !== 0) { clearTarget(); return; }
    var el = document.getElementById(id);
    if (!el) { return; }
    sections.forEach(function (s) { if (s.has(el)) { s.show(el); } });
    showEntry(el, null);
  }
  window.addEventListener('hashchange', showFromAddress);
  if (location.hash.indexOf('#w-') === 0) {
    // after the maps above the entry are drawn, so that it does not move again
    window.addEventListener('load', showFromAddress);
  }

  // Mark the section in view in the top navigation.
  var links = {};
  Array.prototype.forEach.call(document.querySelectorAll('.nav a'), function (a) {
    if (a.hash) { links[a.hash.slice(1)] = a; }
  });
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
        if (links[entry.target.id]) { links[entry.target.id].setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['about'].concat(Object.keys(links)).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { observer.observe(el); }
    });
  }
})();
