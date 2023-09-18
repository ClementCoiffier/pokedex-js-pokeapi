// ===== Pokédex - PokeAPI =====
// Données récupérées depuis https://pokeapi.co (API stable et publique)

const API = "https://pokeapi.co/api/v2";

// Plages d'identifiants Pokémon par génération
const GEN_RANGES = {
  1: [1, 151],
  2: [152, 251],
  3: [252, 386],
  4: [387, 493],
  5: [494, 649],
  6: [650, 721],
  7: [722, 809],
  8: [810, 905],
};

// Correspondance type (anglais PokeAPI) -> nom français + couleur
const TYPES = {
  normal: { fr: "Normal", color: "#9099A1" },
  fire: { fr: "Feu", color: "#FF9D55" },
  water: { fr: "Eau", color: "#4F90D6" },
  electric: { fr: "Électrik", color: "#F4D23C" },
  grass: { fr: "Plante", color: "#63BC5A" },
  ice: { fr: "Glace", color: "#73CEC0" },
  fighting: { fr: "Combat", color: "#CE4069" },
  poison: { fr: "Poison", color: "#B567CE" },
  ground: { fr: "Sol", color: "#D97845" },
  flying: { fr: "Vol", color: "#738DDB" },
  psychic: { fr: "Psy", color: "#FA7179" },
  bug: { fr: "Insecte", color: "#90C12C" },
  rock: { fr: "Roche", color: "#C5B78C" },
  ghost: { fr: "Spectre", color: "#5269AC" },
  dragon: { fr: "Dragon", color: "#0B6DC3" },
  dark: { fr: "Ténèbres", color: "#5A5366" },
  steel: { fr: "Acier", color: "#5A8EA1" },
  fairy: { fr: "Fée", color: "#EC8FE6" },
};

// Index nom français -> couleur (pour les cartes et les filtres)
const COLOR_BY_FR = Object.fromEntries(
  Object.values(TYPES).map((t) => [t.fr, t.color])
);

function colorForType(frName) {
  return COLOR_BY_FR[frName] || "#9099A1";
}

// --- Éléments du DOM ---
const selectElem = document.querySelector("#generation");
const searchElem = document.querySelector("#search");
const typesElem = document.querySelector("#types");
const resetTypesBtn = document.querySelector("#reset-types");
const loaderElem = document.querySelector("#loader");
const messageElem = document.querySelector("#message");
const countElem = document.querySelector("#count");
const main = document.querySelector("main");

// --- État de l'application ---
const state = {
  generation: 1,
  type: "all",
  search: "",
  pokemons: [], // génération courante normalisée (cache)
};

// --- Affichage du loader / message ---
function showLoader(show) {
  loaderElem.hidden = !show;
}

function showMessage(text) {
  if (text) {
    messageElem.textContent = text;
    messageElem.hidden = false;
  } else {
    messageElem.hidden = true;
  }
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// --- Normalisation d'un Pokémon PokeAPI vers le format utilisé par l'app ---
function normalize(p) {
  const stat = {};
  for (const s of p.stats) stat[s.stat.name] = s.base_stat;

  const image =
    p.sprites?.other?.["official-artwork"]?.front_default ||
    p.sprites?.front_default ||
    "";

  return {
    id: p.id,
    name: capitalize(p.name),
    image,
    apiTypes: p.types.map((t) => ({
      name: TYPES[t.type.name]?.fr || capitalize(t.type.name),
    })),
    stats: {
      HP: stat.hp,
      attack: stat.attack,
      defense: stat.defense,
      special_attack: stat["special-attack"],
      special_defense: stat["special-defense"],
      speed: stat.speed,
    },
  };
}

// --- Récupération d'une génération ---
async function fetchGeneration(idGeneration) {
  showMessage("");
  showLoader(true);
  main.innerHTML = "";
  countElem.textContent = "";

  const [start, end] = GEN_RANGES[idGeneration];
  const ids = [];
  for (let i = start; i <= end; i++) ids.push(i);

  try {
    const results = await Promise.all(
      ids.map(async (id) => {
        const r = await fetch(`${API}/pokemon/${id}`);
        if (!r.ok) throw new Error(`Erreur ${r.status} sur le Pokémon ${id}`);
        return r.json();
      })
    );
    state.pokemons = results.map(normalize); // ordre conservé (par id)
  } catch (err) {
    state.pokemons = [];
    showMessage(
      "Impossible de charger les Pokémon. Vérifie ta connexion internet et réessaie."
    );
    console.error(err);
  } finally {
    showLoader(false);
  }
  render();
}

// --- Filtrage (type + recherche) puis affichage ---
function render() {
  const search = state.search.trim().toLowerCase();

  const liste = state.pokemons.filter((pokemon) => {
    const matchType =
      state.type === "all" ||
      pokemon.apiTypes.some((t) => t.name === state.type);
    const matchSearch =
      search === "" || pokemon.name.toLowerCase().includes(search);
    return matchType && matchSearch;
  });

  main.innerHTML = "";

  if (state.pokemons.length === 0) return; // une erreur a déjà été affichée

  if (liste.length === 0) {
    countElem.textContent = "";
    showMessage("Aucun Pokémon ne correspond à ta recherche.");
    return;
  }

  showMessage("");
  countElem.textContent = `${liste.length} Pokémon affiché${
    liste.length > 1 ? "s" : ""
  }`;

  const fragment = document.createDocumentFragment();
  for (const pokemon of liste) fragment.appendChild(createCard(pokemon));
  main.appendChild(fragment);
}

// --- Création d'une carte Pokémon ---
function createCard(pokemon) {
  const article = document.createElement("article");
  const color = colorForType(pokemon.apiTypes[0].name);

  const typesBadges = pokemon.apiTypes
    .map(
      (t) =>
        `<span class="type-badge" style="background-color:${colorForType(
          t.name
        )}">${t.name}</span>`
    )
    .join("");

  article.innerHTML = `
    <figure>
      <picture>
        <img src="${pokemon.image}" alt="Image ${pokemon.name}" loading="lazy" />
      </picture>
      <figcaption>
        <div class="types">${typesBadges}</div>
        <h2>${pokemon.name}</h2>
        <ol>
          <li><span>PV</span><b>${pokemon.stats.HP}</b></li>
          <li><span>Attaque</span><b>${pokemon.stats.attack}</b></li>
          <li><span>Défense</span><b>${pokemon.stats.defense}</b></li>
          <li><span>Atq. spé.</span><b>${pokemon.stats.special_attack}</b></li>
          <li><span>Déf. spé.</span><b>${pokemon.stats.special_defense}</b></li>
          <li><span>Vitesse</span><b>${pokemon.stats.speed}</b></li>
        </ol>
      </figcaption>
    </figure>`;

  article.style.borderColor = color;
  article.style.setProperty("--card-color", color);
  return article;
}

// --- Construction des filtres par type (sans appel réseau) ---
function addFilterTypes() {
  for (const key in TYPES) {
    const { fr, color } = TYPES[key];
    const div = document.createElement("div");
    div.className = "type-filter";
    div.dataset.type = fr;
    div.title = fr;
    div.style.backgroundColor = color;
    div.textContent = fr;

    div.addEventListener("click", () => {
      // Toggle : recliquer sur le type actif réaffiche tout
      state.type = state.type === fr ? "all" : fr;
      updateActiveType();
      render();
    });

    typesElem.appendChild(div);
  }
}

// --- Mise à jour visuelle du filtre actif ---
function updateActiveType() {
  document.querySelectorAll(".type-filter").forEach((el) => {
    el.classList.toggle("active", el.dataset.type === state.type);
  });
}

// --- Écouteurs d'événements ---
selectElem.addEventListener("change", () => {
  state.generation = selectElem.value;
  fetchGeneration(state.generation);
});

searchElem.addEventListener("input", () => {
  state.search = searchElem.value;
  render();
});

resetTypesBtn.addEventListener("click", () => {
  state.type = "all";
  searchElem.value = "";
  state.search = "";
  updateActiveType();
  render();
});

// --- Initialisation ---
addFilterTypes();
fetchGeneration(state.generation);
