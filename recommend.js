/* ============================================================
   recommend.js — reads LOCAL Simkl snapshots loaded via
   <script src="data/*.js">. No fetch, no CORS, no client_id
   needed at runtime. Writes into the same localStorage["movies"]
   that first_project.html reads.
   ============================================================ */

const STORAGE_KEY   = "movies";
const DISMISSED_KEY = "dismissedRecs";

/* ---- 1. The loaded snapshots ---- */
const LOCAL = {
  all:     window.SIMKL_ALL     || [],
  today:   window.SIMKL_TODAY   || [],
  action:  window.SIMKL_ACTION  || [],
  comedy:  window.SIMKL_COMEDY  || [],
  drama:   window.SIMKL_DRAMA   || [],
  horror:  window.SIMKL_HORROR  || [],
  romance: window.SIMKL_ROMANCE || []
};

/* ---- 2. Pick the source array for this request ---- */
function pickSource({ genre, surprise }) {
  if (surprise && LOCAL.today.length) return LOCAL.today;
  if (genre && LOCAL[genre] && LOCAL[genre].length) return LOCAL[genre];
  return LOCAL.all;   // fallback: filter the main list client-side
}

/* ---- 3. Simkl 1-10 → your 1-5 stars ---- */
function simklToStars(rating10) {
  if (!rating10 || rating10 <= 0) return 0;
  return Math.max(1, Math.min(5, Math.round(rating10 / 2)));
}

/* ---- 4. Convert one Simkl item into your watchlist shape ---- */
function simklItemToMovie(item, wantedGenre) {
  const rawGenres = Array.isArray(item.genres)
    ? item.genres.map(g => String(g).toLowerCase())
    : [];

  const known = ["action", "comedy", "drama", "horror", "romance"];
  let genre = "drama";
  if (wantedGenre && rawGenres.includes(wantedGenre)) {
    genre = wantedGenre;
  } else {
    const match = rawGenres.find(g => known.includes(g));
    if (match) genre = match;
  }

  const rating =
    (item.ratings && item.ratings.simkl && item.ratings.simkl.rating) ||
    (item.ratings && item.ratings.imdb  && item.ratings.imdb.rating)  ||
    (item.ratings && item.ratings.tmdb  && item.ratings.tmdb.rating)  ||
    0;

  return {
    Title: item.title,
    Genre: genre,
    Year: item.year || "—",
    Rate: String(simklToStars(rating)),
    Poster: item.poster || null,
    watched: false
  };
}

/* ---- 5. Storage (identical contract to first_project.js) ---- */
function loadMovies() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}
function saveMovies(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}
function addToWatchlist(movie) {
  const list = loadMovies();
  const exists = list.some(m => String(m.Title).toLowerCase() === movie.Title.toLowerCase());
  if (exists) return false;
  list.push({
    Title: movie.Title,
    Genre: movie.Genre,
    Year: String(movie.Year),
    Rate: String(movie.Rate),
    Poster:  movie.Poster || null,
    watched: false
  });
  saveMovies(list);
  return true;
}
function loadDismissed() {
  try {
    const raw = JSON.parse(localStorage.getItem(DISMISSED_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

/* ---- 6. DOM refs + state ---- */
let dismissed = new Set(loadDismissed());

const recCountEl   = document.getElementById("recCount");
const listCountEl  = document.getElementById("listCount");
const topGenreEl   = document.getElementById("topGenre");
const genreSelect  = document.getElementById("recgenre");
const ratingSelect = document.getElementById("recrating");
const shuffleBtn   = document.getElementById("shuffle");
const unhideBtn    = document.getElementById("unhide");
const container    = document.getElementById("recommendations");
const toastEl      = document.getElementById("toast");

/* ---- 7. Small helpers ---- */
function posterUrl(posterPath, size = "_m") {
  if (!posterPath) {
    // Simkl's built-in "no picture" placeholder
    return "https://wsrv.nl/?url=https://simkl.in/poster_no_pic_c.png";
  }
  return `https://wsrv.nl/?url=https://simkl.in/posters/${posterPath}${size}.webp&q=90`;
}
function genreLabel(g) { return g.charAt(0).toUpperCase() + g.slice(1); }
function genreCounts(list) {
  const counts = {};
  list.forEach(m => {
    const g = String(m.Genre || "").toLowerCase();
    if (!g) return;
    counts[g] = (counts[g] || 0) + 1;
  });
  return counts;
}
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

/* ---- 8. Build recommendations from the local data ---- */
function getRecommendations({ genre, minStars, surprise }) {
  const list   = loadMovies();
  const inList = new Set(list.map(m => String(m.Title).toLowerCase()));

  const source = pickSource({ genre, surprise });
  if (!Array.isArray(source) || source.length === 0) {
    return { picks: [], empty: "data" };
  }

  const mapped = source
    .map(item => simklItemToMovie(item, genre))
    .filter(movie => {
      if (!movie.Title) return false;
      if (inList.has(movie.Title.toLowerCase())) return false;
      if (dismissed.has(movie.Title)) return false;
      if (minStars > 0 && Number(movie.Rate) < minStars) return false;
      if (genre && movie.Genre !== genre) return false;
      return true;
    });

  if (surprise) {
    for (let i = mapped.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mapped[i], mapped[j]] = [mapped[j], mapped[i]];
    }
  }

  return { picks: mapped.slice(0, 14), empty: null };
}

/* ---- 9. Card rendering ---- */
function buildCard(movie) {
  const card = document.createElement("div");
  card.classList.add("rec-card");

  const poster = document.createElement("img");
  poster.src = posterUrl(movie.Poster);
  poster.alt = movie.Title;
  poster.loading = "lazy";
  poster.style.width = "100%";
  poster.style.borderRadius = "8px";
  poster.style.marginBottom = "6px";
  card.appendChild(poster);

  const title = document.createElement("h4");
  title.textContent = movie.Title;

  const meta = document.createElement("p");
  meta.textContent = `${genreLabel(movie.Genre)} · ${movie.Year}`;

  const stars = document.createElement("p");
  stars.classList.add("stars");
  stars.textContent = "★".repeat(Number(movie.Rate)) + "☆".repeat(5 - Number(movie.Rate));

  const reason = document.createElement("p");
  reason.classList.add("reason");
  reason.textContent = "From Simkl trending";

  const actions = document.createElement("div");
  actions.classList.add("rec-actions");

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.classList.add("btn1");
  addBtn.textContent = "Add to watchlist";

  const skipBtn = document.createElement("button");
  skipBtn.type = "button";
  skipBtn.classList.add("btn1", "ghost");
  skipBtn.textContent = "Not interested";

  if (loadMovies().some(m => m.Title.toLowerCase() === movie.Title.toLowerCase())) {
    addBtn.textContent = "✓ Added";
    addBtn.disabled = true;
  }

  addBtn.addEventListener("click", () => {
    if (!addToWatchlist(movie)) {
      addBtn.textContent = "✓ Added";
      addBtn.disabled = true;
      showToast("Already in your watchlist");
      return;
    }
    addBtn.textContent = "✓ Added";
    addBtn.disabled = true;
    showToast(`"${movie.Title}" added`);
    refreshStats();
  });

  skipBtn.addEventListener("click", () => {
    dismissed.add(movie.Title);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify([...dismissed]));
    card.remove();
    recCountEl.textContent = container.querySelectorAll(".rec-card").length;
  });

  actions.append(addBtn, skipBtn);
  card.append(title, meta, stars, reason, actions);
  return card;
}

function renderPicks(picks, emptyReason) {
  container.innerHTML = "";
  if (picks.length === 0) {
    const empty = document.createElement("div");
    empty.classList.add("empty");
    empty.textContent = emptyReason === "data"
      ? "No local data found — run the download script to create data/all.js and data/today.js."
      : "No picks matched — try another genre, lower the rating filter, or hit “Unhide skipped”.";
    container.appendChild(empty);
    recCountEl.textContent = 0;
    return;
  }
  picks.forEach(p => container.appendChild(buildCard(p)));
  recCountEl.textContent = picks.length;
}

function refreshStats() {
  const list = loadMovies();
  const counts = genreCounts(list);
  let top = "—", best = 0;
  Object.keys(counts).forEach(g => {
    if (counts[g] > best) { best = counts[g]; top = genreLabel(g); }
  });
  listCountEl.textContent = list.length;
  topGenreEl.textContent = top;
}

function render(surprise) {
  const { picks, empty } = getRecommendations({
    genre: genreSelect.value,
    minStars: Number(ratingSelect.value) || 0,
    surprise: !!surprise
  });
  renderPicks(picks, empty);
  refreshStats();
}

/* ---- 10. Events ---- */
genreSelect.addEventListener("change", () => render(false));
ratingSelect.addEventListener("change", () => render(false));
shuffleBtn.addEventListener("click", () => render(true));
unhideBtn.addEventListener("click", () => {
  dismissed = new Set();
  localStorage.removeItem(DISMISSED_KEY);
  showToast("Skipped picks are back");
  render(false);
});

/* first paint */
render(false);