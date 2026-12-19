/* ============================================================
   Potato Arcade — ألعاب خفيفة (home)
   Data: assets/data/games.json + ar.json / en.json (UI strings).
   Extra UI strings that have no key in ar/en.json yet live in
   EXTRA below so both languages stay complete.
   ============================================================ */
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

    /* Extra strings (favorites / recent / theme / stats / footer).
       Kept here because ar.json/en.json must keep identical keys. */
    var EXTRA = {
        ar: {
            favorites: "المفضلة",
            favAdd: "ضيف «{title}» للمفضلة",
            favRemove: "شيل «{title}» من المفضلة",
            recentTitle: "⏰ لعبتها قريب",
            recentClear: "امسح الكل",
            statGames: "لعبة",
            statCats: "أقسام",
            statNew: "جديدة ✨",
            resultsAll: "بنعرض كل الـ{total} لعبة 🎉",
            resultsSome: "بنعرض {shown} من {total} لعبة",
            noFavorites: "لسه معندكش ألعاب مفضلة — دوس على القلب ❤️ في أي لعبة تعجبك وهتظهر هنا.",
            themeToDark: "فعّل الوضع الليلي 🌙",
            themeToLight: "فعّل الوضع النهاري ☀️",
            langToggleAria: "Switch to English",
            footerText: "32 لعبة خفيفة تلعبها فورًا في المتصفح — بدون تحميل وبدون تسجيل 🥔",
            footerHint: "دوس <kbd>/</kbd> للبحث بسرعة، و<kbd>Esc</kbd> لمسحه"
        },
        en: {
            favorites: "Favorites",
            favAdd: "Add “{title}” to favorites",
            favRemove: "Remove “{title}” from favorites",
            recentTitle: "⏰ Recently played",
            recentClear: "Clear all",
            statGames: "games",
            statCats: "categories",
            statNew: "brand new ✨",
            resultsAll: "Showing all {total} games 🎉",
            resultsSome: "Showing {shown} of {total} games",
            noFavorites: "No favorites yet — tap the heart ❤️ on any game you love and it will show up here.",
            themeToDark: "Switch to night mode 🌙",
            themeToLight: "Switch to day mode ☀️",
            langToggleAria: "التبديل للعربي",
            footerText: "32 light games you can play instantly in your browser — no downloads, no sign-up 🥔",
            footerHint: "Press <kbd>/</kbd> to search fast, <kbd>Esc</kbd> to clear it"
        }
    };

    /* English card titles/descriptions (games.json itself stays Arabic;
       keyed by the exact file path from games.json). */
    var EN_GAMES = {
        "./games/potato-game/index.html": ["Golden Potato Chase", "Catch golden potatoes and stars while dodging knives and hot pans."],
        "./games/chess.html": ["Chess", "Full chess against an AI with move evaluation."],
        "./games/sudoku.html": ["Sudoku", "Puzzles with a guaranteed unique solution and hints that teach the idea."],
        "./games/tower-defense/index.html": ["Tower Defense – Frontline", "6 battlefields, 9 towers and 30 waves of enemy convoys. Survive to unlock endless mode."],
        "./games/space-shooter.html": ["Space Shooter", "Varied enemies, homing missiles, and a boss every 5 waves."],
        "./games/pac-man.html": ["Pac-Man", "A neon maze and four ghosts, each with its own style."],
        "./games/connect-four.html": ["Connect 4", "Challenge the AI and dodge double traps."],
        "./games/reversi.html": ["Reversi", "The disc-flipping game with a best-move heat map."],
        "./games/checkers.html": ["Checkers", "Chain jumps and kings against a nightmare level."],
        "./games/sliding-puzzle.html": ["Sliding Puzzle", "Arrange the picture tiles from 3×3 up to 6×6."],
        "./games/sokoban.html": ["Sokoban", "20 crate-pushing levels with unlimited undo."],
        "./games/bomberman.html": ["Bomberman", "Chain explosions, special powers, and a danger meter."],
        "./games/asteroids.html": ["Asteroids", "Space physics, exploding rocks, and a boss every 5 waves."],
        "./games/frogger.html": ["Frogger", "Cross Cairo traffic and ride logs over the Nile."],
        "./games/typing-attack.html": ["Typing Attack", "Type Arabic and English words before they fall into the sea."],
        "./games/mastermind.html": ["Mastermind", "Crack the code with a live possibilities counter."],
        "./games/hangman.html": ["Hangman (Words)", "137 Arabic words with a hint and a real fact each."],
        "./games/stroop.html": ["Stroop Color Test", "Focus on the real color, not the word, and race the clock."],
        "./games/dungeon.html": ["The Dungeon", "Descend into the dark, fight, and see how long you survive."],
        "./games/geometry-dash.html": ["Geometry Dash", "4 rhythm levels up to 160 BPM with secret coins."],
        "./games/nonogram.html": ["Nonogram", "16 hidden mosaic pictures that reveal in color as you solve."],
        "./games/shooting/index.html": ["BLACKLINE", "Survive waves of enemies across four 3D maps in this tactical shooting game."],
        "./games/snake.html": ["Snake", "Eat and grow without biting yourself — watch for the golden apple."],
        "./games/tetris.html": ["Tetris", "Stack the blocks, clear rows, and rack up points."],
        "./games/2048.html": ["2048", "Merge matching numbers until you reach 2048."],
        "./games/breakout.html": ["Breakout", "Smash all the bricks with the ball and grab the gifts."],
        "./games/flappy.html": ["Flappy Bird", "One tap to fly — slip between the pipes."],
        "./games/memory.html": ["Memory Game", "Flip the cards and find every matching pair."],
        "./games/minesweeper.html": ["Minesweeper", "Read the numbers, flag the mines, clear the whole board."],
        "./games/xo.html": ["Tic-Tac-Toe (XO)", "Tic-tac-toe against the computer, up to impossible."],
        "./games/pong.html": ["Pong", "The classic duel against the computer or a friend."],
        "./games/simon.html": ["Simon", "Watch the colors, hear the tones, repeat the sequence."]
    };

    var CATEGORY_ICONS = {
        Action: ICONS.shooting,
        All: '<path d="M4 5.5h16M4 12h16M4 18.5h10"/>',
        Arcade: '<path d="M7 8h10a5 5 0 0 1 5 5v1.5a3 3 0 0 1-5.4 1.8L15 14.5H9l-1.6 1.8A3 3 0 0 1 2 14.5V13a5 5 0 0 1 5-5Z"/><path d="M7.5 11v3M6 12.5h3"/><circle cx="16" cy="11.2" r=".9" fill="currentColor" stroke="none"/><circle cx="18.2" cy="13.4" r=".9" fill="currentColor" stroke="none"/>',
        Puzzle: '<path d="M10 4a2.2 2.2 0 1 1 4.4 0c.6.5 1.6.4 2.6.4V10c-1.6 0-2.2.7-2.2 2s.6 2 2.2 2v5.6h-5.4c0-1.6-.7-2.2-2-2.2s-2 .6-2 2.2H3V14c1.6 0 2.2-.7 2.2-2S4.6 10 3 10V4.4h5.4c.6 0 1.2-.2 1.6-.4Z"/>',
        Casual: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 10h.01M15.5 10h.01M8 15c1.2 1.6 6.8 1.6 8 0"/>',
        Strategy: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
        Favorites: '<path d="M12 20.5C6 16.5 3 13.3 3 9.6 3 6.8 5.1 4.8 7.7 4.8c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4 2.6 0 4.7 2 4.7 4.8 0 3.7-3 6.9-9 10.9Z"/>'
    };

    /* ---------- tiny storage helpers (never throw) ---------- */
    function storeGet(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) { return fallback; }
    }
    function storeSet(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
    function storeRaw(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
    }

    /* ---------- state ---------- */
    var grid = document.getElementById("grid");
    var empty = document.getElementById("empty");
    var emptyText = document.getElementById("emptyText");
    var searchInput = document.getElementById("search");
    var searchBox = document.getElementById("searchBox");
    var filtersBox = document.getElementById("filters");
    var langToggle = document.getElementById("langToggle");
    var themeToggle = document.getElementById("themeToggle");
    var resultsCount = document.getElementById("resultsCount");
    var recentSection = document.getElementById("recentSection");
    var recentRow = document.getElementById("recentRow");

    var GAMES = [];
    var MSG = {};
    var activeCategory = "All";
    var currentLang = document.documentElement.lang === "en" ? "en" : "ar";
    var currentTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    var favorites = storeGet("hub_favorites", []);
    var recent = storeGet("hub_recent", []);
    if (!Array.isArray(favorites)) favorites = [];
    if (!Array.isArray(recent)) recent = [];

    // Derive old single-file URLs from the catalog so saved games survive a move.
    function migrateSavedPaths(files, storageKey) {
        var updated = files.map(function (file) {
            var game = GAMES.find(function (g) {
                return g.file.replace("/index.html", ".html") === file;
            });
            return game ? game.file : file;
        }).filter(function (file, index, list) {
            return list.indexOf(file) === index;
        });
        if (updated.some(function (file, i) { return file !== files[i]; }) ||
            updated.length !== files.length) storeSet(storageKey, updated);
        return updated;
    }

    function extra() { return EXTRA[currentLang]; }
    function gameTitle(g) {
        return currentLang === "en" && EN_GAMES[g.file] ? EN_GAMES[g.file][0] : g.title;
    }
    function gameDesc(g) {
        return currentLang === "en" && EN_GAMES[g.file] ? EN_GAMES[g.file][1] : g.desc;
    }
    function iconSvg(name) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
               'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
               (ICONS[name] || ICONS.tiles) + "</svg>";
    }
    function smallIcon(path) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
               'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
    }
    function catLabel(cat) {
        if (cat === "All") return MSG.allCategory || (currentLang === "ar" ? "الكل" : "All");
        if (cat === "Favorites") return extra().favorites;
        return (MSG.categories && MSG.categories[cat]) || cat;
    }
    function categories() {
        var order = ["Arcade", "Puzzle", "Casual", "Strategy"];
        var seen = order.filter(function (c) {
            return GAMES.some(function (g) { return g.category === c; });
        });
        GAMES.forEach(function (g) {
            if (seen.indexOf(g.category) === -1) seen.push(g.category);
        });
        return ["All"].concat(seen, ["Favorites"]);
    }
    function countFor(cat) {
        if (cat === "All") return GAMES.length;
        if (cat === "Favorites") {
            return GAMES.filter(function (g) { return favorites.indexOf(g.file) !== -1; }).length;
        }
        return GAMES.filter(function (g) { return g.category === cat; }).length;
    }
    function rememberPlayed(file) {
        recent = [file].concat(recent.filter(function (f) { return f !== file; })).slice(0, 8);
        storeSet("hub_recent", recent);
    }

    /* ---------- rendering ---------- */
    function renderFilters() {
        filtersBox.innerHTML = "";
        categories().forEach(function (cat) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "filter-btn";
            btn.dataset.cat = cat;
            btn.setAttribute("aria-pressed", cat === activeCategory ? "true" : "false");
            var ic = document.createElement("span");
            ic.className = "f-icon";
            ic.innerHTML = smallIcon(CATEGORY_ICONS[cat] || CATEGORY_ICONS.All);
            btn.appendChild(ic);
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

    function makeCard(game, index) {
        var isFav = favorites.indexOf(game.file) !== -1;
        var card = document.createElement("article");
        card.className = "card";
        card.dataset.cat = game.category;
        card.style.setProperty("--accent", game.color || "#ffd93d");
        card.style.setProperty("--i", Math.min(index, 16));

        var link = document.createElement("a");
        link.className = "card-link";
        link.href = game.file;
        link.addEventListener("click", function () { rememberPlayed(game.file); });

        var art = document.createElement("div");
        art.className = "card-art";
        art.innerHTML = '<span class="art-sun" aria-hidden="true"></span>' +
                        '<span class="art-cloud" aria-hidden="true"></span>';
        var icon = document.createElement("span");
        icon.className = "card-icon";
        icon.innerHTML = iconSvg(game.icon);
        art.appendChild(icon);
        if (game.isNew) {
            var badge = document.createElement("span");
            badge.className = "new-badge";
            badge.textContent = "✨ " + MSG.badges.new;
            art.appendChild(badge);
        }
        link.appendChild(art);

        var body = document.createElement("div");
        body.className = "card-body";

        var tags = document.createElement("div");
        tags.className = "card-tags";
        var tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = catLabel(game.category);
        tags.appendChild(tag);
        if (game.isNew) {
            var difficulty = document.createElement("span");
            difficulty.className = "difficulty";
            difficulty.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true">' +
                '<path d="M5 19v-4M12 19V9M19 19V5"/></svg>' + MSG.badges.difficulty;
            tags.appendChild(difficulty);
        }
        body.appendChild(tags);

        var h2 = document.createElement("h2");
        h2.textContent = gameTitle(game);
        body.appendChild(h2);

        var p = document.createElement("p");
        p.textContent = gameDesc(game);
        body.appendChild(p);

        var arrowPath = currentLang === "ar"
            ? '<path d="M19 12H5M11 6l-6 6 6 6"/>'
            : '<path d="M5 12h14M13 6l6 6-6 6"/>';
        var play = document.createElement("span");
        play.className = "play";
        play.innerHTML = "<span>" + MSG.playNow + "</span>" +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            arrowPath + "</svg>";
        body.appendChild(play);
        link.appendChild(body);
        card.appendChild(link);

        var fav = document.createElement("button");
        fav.type = "button";
        fav.className = "fav-btn";
        fav.dataset.file = game.file;
        fav.setAttribute("aria-pressed", isFav ? "true" : "false");
        fav.setAttribute("aria-label",
            (isFav ? extra().favRemove : extra().favAdd).replace("{title}", gameTitle(game)));
        fav.innerHTML = smallIcon(CATEGORY_ICONS.Favorites);
        fav.addEventListener("click", function () { toggleFavorite(game, fav); });
        card.appendChild(fav);

        return card;
    }

    function toggleFavorite(game, btn) {
        var i = favorites.indexOf(game.file);
        var nowFav = i === -1;
        if (nowFav) favorites.push(game.file); else favorites.splice(i, 1);
        storeSet("hub_favorites", favorites);
        btn.setAttribute("aria-pressed", nowFav ? "true" : "false");
        btn.setAttribute("aria-label",
            (nowFav ? extra().favRemove : extra().favAdd).replace("{title}", gameTitle(game)));
        btn.classList.remove("pop");
        void btn.offsetWidth; /* restart the pop animation */
        btn.classList.add("pop");
        renderFilters(); /* keep the Favorites count fresh */
        if (activeCategory === "Favorites" && !nowFav) renderGames();
    }

    function matches(game, q) {
        if (activeCategory === "Favorites" && favorites.indexOf(game.file) === -1) return false;
        if (activeCategory !== "All" && activeCategory !== "Favorites" &&
            game.category !== activeCategory) return false;
        if (!q) return true;
        var en = EN_GAMES[game.file] || ["", ""];
        var haystack = [game.title, game.desc, en[0], en[1], game.id, game.category,
                        catLabel(game.category),
                        game.isNew ? "جديد new nightmare كابوس" : ""].join(" ");
        return haystack.toLowerCase().indexOf(q) !== -1;
    }

    function renderGames() {
        var q = searchInput.value.trim().toLowerCase();
        var shown = GAMES.filter(function (g) { return matches(g, q); });

        grid.innerHTML = "";
        shown.forEach(function (g, i) { grid.appendChild(makeCard(g, i)); });

        empty.classList.toggle("show", shown.length === 0);
        grid.style.display = shown.length === 0 ? "none" : "";
        if (shown.length === 0) {
            if (q) {
                var tpl = activeCategory !== "All" ? MSG.empty.noMatchInCategory : MSG.empty.noMatch;
                emptyText.textContent = tpl
                    .replace("{query}", searchInput.value.trim())
                    .replace("{category}", catLabel(activeCategory));
            } else if (activeCategory === "Favorites") {
                emptyText.textContent = extra().noFavorites;
            } else {
                emptyText.textContent = MSG.empty.emptyCategory;
            }
        }

        if (!GAMES.length) { resultsCount.textContent = ""; return; }
        resultsCount.textContent = shown.length === GAMES.length
            ? extra().resultsAll.replace("{total}", GAMES.length)
            : extra().resultsSome.replace("{shown}", shown.length).replace("{total}", GAMES.length);
    }

    function renderRecent() {
        var items = recent
            .map(function (file) {
                return GAMES.filter(function (g) { return g.file === file; })[0];
            })
            .filter(Boolean);
        recentSection.hidden = items.length === 0;
        recentRow.innerHTML = "";
        items.forEach(function (game) {
            var a = document.createElement("a");
            a.className = "recent-item";
            a.href = game.file;
            a.addEventListener("click", function () { rememberPlayed(game.file); });
            var art = document.createElement("span");
            art.className = "recent-art";
            art.style.background = "linear-gradient(160deg, " +
                (game.color || "#ffd93d") + ", #ffffff88)";
            art.innerHTML = iconSvg(game.icon);
            var name = document.createElement("span");
            name.className = "recent-name";
            name.textContent = gameTitle(game);
            a.appendChild(art);
            a.appendChild(name);
            recentRow.appendChild(a);
        });
    }

    function renderStats() {
        var cats = categories().length - 2; /* minus All + Favorites */
        var newCount = GAMES.filter(function (g) { return g.isNew; }).length;
        document.getElementById("statGames").textContent = GAMES.length;
        document.getElementById("statCats").textContent = cats;
        document.getElementById("statNew").textContent = newCount;
        document.getElementById("statGamesLabel").textContent = extra().statGames;
        document.getElementById("statCatsLabel").textContent = extra().statCats;
        document.getElementById("statNewLabel").textContent = extra().statNew;
        return newCount;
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
        document.getElementById("recentTitle").textContent = extra().recentTitle;
        document.getElementById("recentClear").textContent = extra().recentClear;
        document.getElementById("footerText").textContent = extra().footerText;
        document.getElementById("footerHint").innerHTML = extra().footerHint;
        langToggle.textContent = currentLang === "ar" ? "EN" : "عربي";
        langToggle.setAttribute("aria-label", extra().langToggleAria);
        applyTheme(currentTheme, false);

        var newCount = renderStats();
        document.getElementById("subtitle").textContent = MSG.subtitleTemplate
            .replace("{total}", GAMES.length)
            .replace("{newCount}", newCount);
    }

    function renderAll() {
        applyMessages();
        renderFilters();
        renderGames();
        renderRecent();
    }

    /* ---------- theme ---------- */
    function applyTheme(theme, persist) {
        currentTheme = theme === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", currentTheme);
        themeToggle.setAttribute("aria-pressed", currentTheme === "dark" ? "true" : "false");
        themeToggle.setAttribute("aria-label",
            currentTheme === "dark" ? extra().themeToLight : extra().themeToDark);
        var meta = document.getElementById("themeColor");
        if (meta) meta.setAttribute("content", currentTheme === "dark" ? "#2a1660" : "#7dd3fc");
        if (persist) storeRaw("hub_theme", currentTheme);
    }

    /* ---------- data loading ---------- */
    function fetchJson(url) {
        return fetch(url, { cache: "no-cache" }).then(function (r) {
            if (!r.ok) throw new Error("Failed to load " + url);
            return r.json();
        });
    }
    function loadData() {
        var jobs = [fetchJson("./assets/data/" + currentLang + ".json")];
        if (!GAMES.length) jobs.push(fetchJson("./assets/data/games.json"));
        return Promise.all(jobs).then(function (results) {
            MSG = results[0];
            if (results[1]) {
                GAMES = results[1];
                favorites = migrateSavedPaths(favorites, "hub_favorites");
                recent = migrateSavedPaths(recent, "hub_recent");
            }
            renderAll();
        }).catch(function (err) {
            console.error(err);
            document.getElementById("subtitle").textContent =
                (MSG.error && MSG.error.loadFailed) ||
                (currentLang === "ar"
                    ? "حصلت مشكلة في تحميل البيانات. شغّل الموقع من سيرفر محلي أو GitHub Pages."
                    : "Failed to load data. Please run from a local server or GitHub Pages.");
        });
    }

    function reset() {
        searchInput.value = "";
        searchBox.classList.remove("has-text");
        activeCategory = "All";
        renderFilters();
        renderGames();
    }

    /* ---------- events ---------- */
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
            rememberPlayed(pick.file);
            window.location.href = pick.file;
        });

        langToggle.addEventListener("click", function () {
            currentLang = currentLang === "ar" ? "en" : "ar";
            storeRaw("hub_lang", currentLang);
            loadData();
        });

        themeToggle.addEventListener("click", function () {
            applyTheme(currentTheme === "dark" ? "light" : "dark", true);
        });

        document.getElementById("recentClear").addEventListener("click", function () {
            recent = [];
            storeSet("hub_recent", recent);
            renderRecent();
        });

        document.addEventListener("keydown", function (e) {
            var tag = (document.activeElement && document.activeElement.tagName) || "";
            var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
            if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            } else if (e.key === "Escape" && document.activeElement === searchInput) {
                searchInput.value = "";
                searchBox.classList.remove("has-text");
                renderGames();
                searchInput.blur();
            }
        });
    }

    applyTheme(currentTheme, false);
    bindEvents();
    loadData();
})();
