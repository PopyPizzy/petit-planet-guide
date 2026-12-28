// Offline support. Network first, so a new version shows up as soon as the phone is online;
// the cache is only used when there's no connection.
// Bump VERSION whenever app files or data change.
const VERSION = "pp-guide-v275";
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "onboard.js",
  "cloud.js",
  "sale.js",
  "crop-icons.js",
  "grow.js",
  "plants.js", "wardrobe.js", "theme.js", "data/wardrobe.js", "furniture.js", "data/furniture.js", "cards.js", "data/inspo.js", "breeding.js", "dye.js", "data/dye.js", "data/breeding.js", "icons/inspo-card.png", "itinerary.js", "bubbles.js", "icons/cat-furniture.png",
  "home.js", "catching.js", "gather.js", "data/bagref.js", "bagread.js", "bagimport.js", "img/bagrefs.png", "icons/bag-backpack.webp", "icons/mat-bamboo-log.webp", "icons/mat-baobab-wood.webp", "icons/mat-broken-seashell.webp", "icons/mat-broken-wood.webp", "icons/mat-cactus-fiber.webp", "icons/mat-dracaena-wood.webp", "icons/mat-fir-wood.webp", "icons/mat-flamewood.webp", "icons/mat-frostpine-wood.webp", "icons/mat-ginkgo-wood.webp", "icons/mat-goldflux-ore.webp", "icons/mat-iron-ore.webp", "icons/mat-meteorite-ore.webp", "icons/mat-pure-snowflake.webp", "icons/mat-quartz.webp", "icons/mat-raw-timber.webp", "icons/mat-snow-crystal.webp", "icons/mat-stone.webp", "icons/mat-tree-sap.webp", "icons/mat-unidentified-stone.webp", "icons/mat-coral-branch.webp", "icons/mat-wildgrass.webp", "icons/ing-egg.webp", "icons/ing-milk.webp", "icons/ing-meat.webp",
  "icons/skill-cook.png", "icons/nav-tools.png", "icons/nav-neighbors.png", "icons/cur-flower.png", "vignettes.js", "data/vignettes.js", "icons/portrait-skill-cooking.webp", "icons/portrait-skill-farming.webp", "icons/portrait-skill-delivery.webp", "icons/portrait-skill-decorating.webp", "icons/cur-sprout.png", "icons/cur-coin.png", "icons/cur-archiboo.png", "icons/cur-quirky-winter.png", "icons/cur-anchor.webp", "icons/omni-tome.png",
  "data/neighbors.js", "data/dish-effects.js", "icons/cat-plants.png", "icons/pl-crops.png", "icons/pl-flowers.png", "icons/pl-wild.png", "icons/pl-mushrooms.png", "icons/jr-gifts.png", "icons/jr-requests.png", "icons/jr-chats.png", "icons/jr-islet.png", "icons/jr-yunguo.png", "icons/jr-harpeno.png", "icons/jr-isaki.png", "icons/jr-manna.png", "icons/fx-power-spread.png", "icons/fx-anglers-strength.png", "icons/fx-lightfoot.png", "icons/fx-mighty-strike.png", "neighbors.js", "starsea.js", "data/starsea.js", "maps/map-h83.webp", "maps/map-t31.webp", "maps/map-h84.webp", "icons/tick-dock.png", "icons/tick-dock-off.png", "icons/tick-star.png", "icons/tick-star-off.png", "icons/tick-box.png", "icons/tick-box-off.png", "data/seasons.js", "icons/season-snowfall.png", "icons/season-snowfall-on.png", "icons/spec-stone.png", "icons/spec-quartz.png", "icons/spec-iron-ore.png", "icons/spec-goldflux-ore.png", "icons/trade-rack.png", "icons/isl-ore.png", "icons/isl-spec1.png", "icons/isl-crop.png", "icons/isl-salt.png", "icons/isl-fresh.png", "icons/isl-insect.png", "icons/isl-spec2.png", "icons/isl-shore.png", "icons/isl-plusgame.png", "icons/isl-plusfish.png", "icons/isl-plusinsect.png", "icons/isl-plusbeach.png", "img/neighbors/harpeno.png", "img/neighbors/yunguo.png", "img/neighbors/isaki.png", "img/neighbors/manna.png", "img/neighbors/tika.png", "img/neighbors/heyu.png", "img/neighbors/dorjelang.png", "img/neighbors/msafiri.png", "img/neighbors/medowlyn.png", "img/neighbors/rebella.png", "icons/ing-vegetables.png", "icons/ing-fruit.png",
  "icons/skill-farming.png",
  "icons/skill-delivery.png",
  "icons/nav-dough.png", "icons/nav-craft.png", "icons/todo-daily.png", "icons/todo-farm.png", "icons/todo-social.png", "icons/todo-dough.png",
  "icons.js",
  "fonts/nunito-latin.woff2",
  "data/fish.js",
  "data/bugs.js",
  "data/shore.js",
  "data/recipes.js",
  "data/collections.js",
  "data/art.js",
  "data/art-meow.js",
  "data/plants.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/cat-fish.png",
  "icons/cat-bugs.png",
  "icons/cat-shore.png",
  "icons/cat-recipes.png",
  "icons/type-simple.png",
  "icons/type-signature.png",
  "icons/type-banquet.png",
  "icons/type-secret.png",
  "icons/nav-omnidex.png",
  "icons/nav-cook.png",
  "icons/nav-planet.png",
  "icons/nav-catch.png",
  "icons/nav-home.png",
  "img/avatar/character.jpg",
  "img/avatar/outfit-hexia.jpg",
  "icons/galaxy-hexia.png",
  "icons/galaxy-taffeh.png",
  "icons/q-hat.png",
  "icons/q-hat-perfect.png",
  "icons/q-radiant.png",
  "icons/loc-aerial.png",
  "icons/loc-coastal-waters.png",
  "icons/loc-grassland.png",
  "icons/loc-lowland-lake.png",
  "icons/loc-mountain-lake.png",
  "icons/loc-near-cliffs.png",
  "icons/loc-near-crops.png",
  "icons/loc-near-flowers.png",
  "icons/loc-near-shrubs.png",
  "icons/loc-shore.png",
  "icons/loc-tree-trunk.png",
  "icons/loc-waterfall-downstream.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  // cache: "reload" skips the browser's HTTP cache, so the new cache never holds old files.
  event.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(VERSION).then((cache) =>
      fetch(req, { cache: "no-cache" })
        .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => cache.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error()))
    )
  );
});
