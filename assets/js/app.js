(function () {
    "use strict";

    var ICONS = {
        potato:   '<path d="M7.5 3.6c4.4-.9 11 2.2 12.7 7 1.5 4.2-1.2 8.4-6.2 9.5-5.6 1.2-11.3-1.9-12.4-6.9C.5 8.4 3 4.6 7.5 3.6Z"/><circle cx="8" cy="9" r="1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="13.5" r="1" fill="currentColor" stroke="none"/><circle cx="9.5" cy="16" r="1" fill="currentColor" stroke="none"/>',
        shooting: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
        snake:    '<path d="M3.5 19h11a3.2 3.2 0 0 0 0-6.4H7.2a3.2 3.2 0 0 1 0-6.4h8.3"/><path d="M15.5 3.4h3.4a1.8 1.8 0 0 1 0 3.6h-3.4Z"/><circle cx="17.6" cy="5.2" r="0.9" fill="currentColor" stroke="none"/>',
        tetris:   '<rect x="3" y="11" width="6" height="6" rx="1"/><rect x="9" y="11" width="6" height="6" rx="1"/><rect x="15" y="11" width="6" height="6" rx="1"/><rect x="9" y="5" width="6" height="6" rx="1"/>',
        tiles:    '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6" fill="currentColor" stroke="none"/>',
        bricks:   '<rect x="3" y="3.5" width="5.4" height="3.4" rx="0.8"/><rect x="9.3" y="3.5" width="5.4" height="3.4" rx="0.8"/><rect x="15.6" y="3.5" width="5.4" height="3.4" rx="0.8"/><rect x="6.2" y="7.8" width="5.4" height="3.4" rx="0.8"/><rect x="12.5" y="7.8" width="5.4" height="3.4" rx="0.8"/><circle cx="12" cy="15.4" r="1.7" fill="currentColor" stroke="none"/><path d="M6.5 20.5h11"/>',
        bird:     '<path d="M4 13.5c0-4.4 3.4-8 7.8-8 3 0 5.4 1.6 6.7 4l2.5-.6-1.4 2.6c.2.7.3 1.4.3 2 0 4.4-3.6 7.5-8.1 7.5-1.6 0-3-.4-4.2-1.1L3.5 21l1-3.4C4.2 16.4 4 15 4 13.5Z"/><path d="M7 14.5c1.8-2 4.6-2.6 7-1.4-1 2.4-3.4 3.9-6 3.9-.6 0-1.1-.1-1.6-.3Z"/><circle cx="15.6" cy="9.6" r="1" fill="currentColor" stroke="none"/>',
        cards:    '<rect x="3.5" y="6.5" width="11" height="14.5" rx="2" transform="rotate(-8 9 13.75)"/><rect x="9.5" y="3" width="11" height="14.5" rx="2" fill="#1e1b4b" transform="rotate(7 15 10.25)"/><path d="m15 6.6.9 1.9 2.1.3-1.5 1.5.35 2.1L15 11.4l-1.85 1 .35-2.1-1.5-1.5 2.1-.3Z"/>',
        mine:     '<circle cx="12" cy="12" r="5.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/><circle cx="10.2" cy="10.2" r="1.1" fill="currentColor" stroke="none"/>',
        xo:       '<path d="M3.5 7.5l7 9M10.5 7.5l-7 9"/><circle cx="17" cy="12" r="4.2"/>',
        pong:     '<path d="M12 3.5v2.4M12 8.3v2.4M12 13.1v2.4M12 17.9v2.4"/><rect x="3" y="6" width="2.4" height="7" rx="1.2" fill="currentColor" stroke="none"/><rect x="18.6" y="11" width="2.4" height="7" rx="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8" r="1.8" fill="currentColor" stroke="none"/>',
        simon:    '<path d="M10.6 3.2A8.8 8.8 0 0 0 3.2 10.6h7.4Z"/><path d="M13.4 3.2a8.8 8.8 0 0 1 7.4 7.4h-7.4Z" fill="currentColor" stroke="none"/><path d="M3.2 13.4a8.8 8.8 0 0 0 7.4 7.4v-7.4Z"/><path d="M20.8 13.4a8.8 8.8 0 0 1-7.4 7.4v-7.4Z"/>',
        chess:    '<path d="M6.5 9.5v-6h3v2.5h5V3.5h3v6Z"/><path d="M9 9.5 8 17.5h8l-1-8M7 20.5v-3h10v3M5 20.5h14"/>',
        sudoku:   '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/><circle cx="6.7" cy="6.7" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="17.3" cy="17.3" r="1" fill="currentColor" stroke="none"/>',
        tower:    '<path d="M12 7V3.5h4l-1.2 1.5L16 6.5h-4"/><path d="M7 20.5V9l2-2h6l2 2v11.5M5 20.5h14M10 20.5v-4a2 2 0 0 1 4 0v4"/><circle cx="12" cy="11.5" r="1.4"/>',
        rocket:   '<path d="M12 3c3 2.6 4.5 6 4.5 10l-4.5 3-4.5-3C7.5 9 9 5.6 12 3Z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M7.5 13 4.5 17l3.5-.5M16.5 13l3 4-3.5-.5M12 16.5V21"/>',
        pacman:   '<path d="M19 7.1A8.5 8.5 0 1 0 19 16.9L12 12Z"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="21.5" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
        connect:  '<rect x="3.5" y="4" width="17" height="16" rx="2"/><circle cx="7" cy="7.5" r="1.6"/><circle cx="17" cy="16.5" r="1.6"/><circle cx="7" cy="16.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="10.3" cy="13.2" r="1.6" fill="currentColor" stroke="none"/><circle cx="13.6" cy="9.9" r="1.6" fill="currentColor" stroke="none"/><circle cx="16.9" cy="6.6" r="1.6" fill="currentColor" stroke="none"/>',
        reversi:  '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none"/>',
        checkers: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4h8v8h-8ZM4 12h8v8H4Z" fill="currentColor" stroke="none" opacity="0.55"/><circle cx="12" cy="12" r="3.2" fill="#1e1b4b"/><circle cx="12" cy="12" r="1.2"/>',
        sliding:  '<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><path d="M13.5 16.5h5M16.3 14.3l2.2 2.2-2.2 2.2"/>',
        crate:    '<rect x="4.5" y="4.5" width="15" height="15" rx="1.5"/><path d="M4.5 4.5l15 15M19.5 4.5l-15 15"/>',
        bomb:     '<circle cx="11" cy="14" r="6.5"/><path d="M14.5 8.8c.8-2.2 2.6-3.6 5-3.8M19.5 2.6v1.5M21.6 3.8l-1.3.8M17.6 3l.8 1.3"/><circle cx="8.8" cy="11.8" r="1.1" fill="currentColor" stroke="none"/>',
        asteroid: '<path d="M8 4l6-1 5 4 1.5 6-4 6-7 1.5L4 17 2.8 10Z"/><circle cx="9" cy="10" r="1.8"/><circle cx="15" cy="15" r="1.3"/><circle cx="15.5" cy="8" r="0.8" fill="currentColor" stroke="none"/>',
        frog:     '<circle cx="7.5" cy="7" r="2.6"/><circle cx="16.5" cy="7" r="2.6"/><path d="M4 14c0-3.3 3.6-5.5 8-5.5s8 2.2 8 5.5c0 3.6-3.6 6-8 6s-8-2.4-8-6Z"/><circle cx="7.5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="7" r="1" fill="currentColor" stroke="none"/><path d="M8.5 15.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8"/>',
        keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M8 12.5h.01M11.5 12.5h.01M15 12.5h.01"/><path d="M8 15.8h8"/>',
        code:     '<circle cx="4.8" cy="9" r="2.1"/><circle cx="9.6" cy="9" r="2.1" fill="currentColor" stroke="none"/><circle cx="14.4" cy="9" r="2.1"/><circle cx="19.2" cy="9" r="2.1" fill="currentColor" stroke="none"/><path d="M7 16.5h.01M10.3 16.5h.01M13.6 16.5h.01M16.9 16.5h.01"/>',
        hangman:  '<path d="M5 20.5h9M7.5 20.5v-17h9v3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M16.5 11.5v4.5M13.8 13.5l2.7-1.2 2.7 1.2M16.5 16l-2.4 3.5M16.5 16l2.4 3.5"/>',
        eye:      '<path d="M3 12c2.5-4 5.6-6 9-6s6.5 2 9 6c-2.5 4-5.6 6-9 6s-6.5-2-9-6Z"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
        dungeon:  '<path d="M5 20.5v-9a7 7 0 0 1 14 0v9M3.5 20.5h17M9 20.5v-7a3 3 0 0 1 6 0v7"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/>',
        geometry: '<rect x="3.5" y="12" width="7" height="7" rx="1.2"/><circle cx="7" cy="15.5" r="1" fill="currentColor" stroke="none"/><path d="M13 19l3.5-7 3.5 7ZM3 20.5h18"/>',
        nonogram: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 4v16M12 4v16M16 4v16M4 8h16M4 12h16M4 16h16"/><path d="M8 4h4v4H8ZM4 8h4v4H4ZM12 8h4v4h-4ZM8 12h4v4H8ZM16 16h4v4h-4Z" fill="currentColor" stroke="none"/>'
    };

    var grid = document.getElementById("grid");
    var empty = document.getElementById("empty");
    var emptyText = document.getElementById("emptyText");
    var searchInput = document.getElementById("search");
    var searchBox = document.getElementById("searchBox");
    var filtersBox = document.getElementById("filters");
    var langToggle = document.getElementById("langToggle");

    var GAMES = [];
    var MSG = {};
    var activeCategory = "All";
    var currentLang = localStorage.getItem("hub_lang") || "ar";

    function iconSvg(name) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
               'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
               (ICONS[name] || ICONS.tiles) + "</svg>";
    }

    function catLabel(cat) {
        if (cat === "All") return MSG.allCategory || (currentLang === "ar" ? "الكل" : "All");
        return (MSG.categories && MSG.categories[cat]) || cat;
    }

    function categories() {
        var seen = [];
        GAMES.forEach(function (g) {
            if (seen.indexOf(g.category) === -1) seen.push(g.category);
        });
        var order = ["Arcade", "Puzzle", "Strategy", "Casual"];
        seen.sort(function (a, b) {
            var ia = order.indexOf(a), ib = order.indexOf(b);
            if (ia === -1) ia = order.length;
            if (ib === -1) ib = order.length;
            return ia - ib || a.localeCompare(b);
        });
        return ["All"].concat(seen);
    }

    function countFor(cat) {
        if (cat === "All") return GAMES.length;
        return GAMES.filter(function (g) { return g.category === cat; }).length;
    }

    function renderFilters() {
        filtersBox.innerHTML = "";
        categories().forEach(function (cat) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "filter-btn";
            btn.setAttribute("aria-pressed", cat === activeCategory ? "true" : "false");
            btn.appendChild(document.createTextNode(catLabel(cat)));
            var n = document.createElement("span");
            n.className = "count";
            n.textContent = countFor(cat);
            btn.appendChild(n);
            btn.addEventListener("click", function () {
                activeCategory = cat;
                renderFilters();
                renderGames();
            });
            filtersBox.appendChild(btn);
        });
    }

    function makeCard(game) {
        var a = document.createElement("a");
        a.className = "card";
        a.href = game.file;
        a.style.setProperty("--accent", game.color);

        var top = document.createElement("div");
        top.className = "card-top";
        var icon = document.createElement("span");
        icon.className = "icon";
        icon.innerHTML = iconSvg(game.icon);

        var tags = document.createElement("span");
        tags.className = "card-tags";
        if (game.isNew) {
            var badge = document.createElement("span");
            badge.className = "new-badge";
            badge.textContent = MSG.badges.new;
            tags.appendChild(badge);
        }
        var tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = catLabel(game.category);
        tags.appendChild(tag);

        top.appendChild(icon);
        top.appendChild(tags);

        var h2 = document.createElement("h2");
        h2.textContent = game.title;

        var p = document.createElement("p");
        p.textContent = game.desc;

        a.appendChild(top);
        a.appendChild(h2);
        a.appendChild(p);

        if (game.isNew) {
            var difficulty = document.createElement("span");
            difficulty.className = "difficulty";
            difficulty.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' +
                '<path d="M5 19v-4M12 19V9M19 19V5"/></svg>' +
                MSG.badges.difficulty;
            a.appendChild(difficulty);
        }

        var arrowPath = currentLang === "ar"
            ? '<path d="M19 12H5M11 6l-6 6 6 6"/>'
            : '<path d="M5 12h14M13 6l6 6-6 6"/>';

        var play = document.createElement("span");
        play.className = "play";
        play.innerHTML = "<span>" + MSG.playNow + "</span>" +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            arrowPath + "</svg>";

        a.appendChild(play);
        return a;
    }

    function renderGames() {
        var q = searchInput.value.trim().toLowerCase();
        var shown = GAMES.filter(function (g) {
            if (activeCategory !== "All" && g.category !== activeCategory) return false;
            if (!q) return true;
            var haystack = g.title + " " + g.desc + " " + g.category + " " + catLabel(g.category) +
                (g.isNew ? " جديد new nightmare كابوس" : "");
            return haystack.toLowerCase().indexOf(q) !== -1;
        });

        grid.innerHTML = "";
        shown.forEach(function (g) { grid.appendChild(makeCard(g)); });

        empty.classList.toggle("show", shown.length === 0);
        grid.style.display = shown.length === 0 ? "none" : "";
        if (shown.length === 0) {
            if (q) {
                var tpl = activeCategory !== "All" ? MSG.empty.noMatchInCategory : MSG.empty.noMatch;
                emptyText.textContent = tpl
                    .replace("{query}", searchInput.value.trim())
                    .replace("{category}", catLabel(activeCategory));
            } else {
                emptyText.textContent = MSG.empty.emptyCategory;
            }
        }
    }

    function applyMessages() {
        document.documentElement.lang = currentLang;
        document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";

        document.title = MSG.pageTitle;
        document.getElementById("heroPill").textContent = MSG.heroPill;
        document.getElementById("siteTitle").textContent = MSG.siteTitle;
        document.getElementById("randomBtn").textContent = MSG.randomBtn;
        document.getElementById("searchLabel").textContent = MSG.searchLabel;
        searchInput.placeholder = MSG.searchPlaceholder;
        document.getElementById("clearSearch").setAttribute("aria-label", MSG.clearSearchAria);
        filtersBox.setAttribute("aria-label", MSG.filtersAria);
        document.getElementById("emptyTitle").textContent = MSG.empty.title;
        document.getElementById("reset").textContent = MSG.empty.resetBtn;

        if (langToggle) {
            langToggle.textContent = currentLang === "ar" ? "EN" : "عربي";
        }

        var newCount = GAMES.filter(function (g) { return g.isNew; }).length;
        document.getElementById("subtitle").textContent = MSG.subtitleTemplate
            .replace("{total}", GAMES.length)
            .replace("{newCount}", newCount);
    }

    function loadData() {
        return Promise.all([
            fetch("./assets/data/" + currentLang + ".json").then(function (r) {
                if (!r.ok) throw new Error("Failed to load " + currentLang + ".json");
                return r.json();
            }),
            fetch("./assets/data/games.json").then(function (r) {
                if (!r.ok) throw new Error("Failed to load games.json");
                return r.json();
            })
        ]).then(function (results) {
            MSG = results[0];
            GAMES = results[1];
            applyMessages();
            renderFilters();
            renderGames();
        }).catch(function (err) {
            console.error(err);
            document.getElementById("subtitle").textContent =
                currentLang === "ar"
                    ? "حصلت مشكلة في تحميل البيانات. شغّل الموقع من سيرفر محلي أو GitHub Pages."
                    : "Failed to load data. Please run from a local server or GitHub Pages.";
        });
    }

    function reset() {
        searchInput.value = "";
        searchBox.classList.remove("has-text");
        activeCategory = "All";
        renderFilters();
        renderGames();
    }

    function bindEvents() {
        searchInput.addEventListener("input", function () {
            searchBox.classList.toggle("has-text", searchInput.value.length > 0);
            renderGames();
        });

        document.getElementById("clearSearch").addEventListener("click", function () {
            searchInput.value = "";
            searchBox.classList.remove("has-text");
            renderGames();
            searchInput.focus();
        });

        document.getElementById("reset").addEventListener("click", reset);

        document.getElementById("randomBtn").addEventListener("click", function () {
            if (!GAMES.length) return;
            var pick = GAMES[Math.floor(Math.random() * GAMES.length)];
            window.location.href = pick.file;
        });

        if (langToggle) {
            langToggle.addEventListener("click", function () {
                currentLang = currentLang === "ar" ? "en" : "ar";
                localStorage.setItem("hub_lang", currentLang);
                loadData();
            });
        }

        document.addEventListener("keydown", function (e) {
            if (e.key === "/" && document.activeElement !== searchInput) {
                e.preventDefault();
                searchInput.focus();
            } else if (e.key === "Escape" && document.activeElement === searchInput) {
                searchInput.value = "";
                searchBox.classList.remove("has-text");
                renderGames();
                searchInput.blur();
            }
        });
    }

    bindEvents();
    loadData();
})();
