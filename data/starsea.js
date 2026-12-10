// Starsea: the zones you sail to, their islets and what each one holds.
// From the owner's screenshots of a community site (terms checked, no credit needed) and the in-game Starsea map.
// Map positions (pos) are % of the map picture. Islet names on the maps were matched with 柚子不是柚子's community guide.
// late: one of the 4 islets that appear once the 8 first ones have all been docked at.
// guess: Snowfall pairs that share a symbol (two sacks, two insects, two crabs): which one is which is not confirmed yet.
(function () {
  const HEXIA_BUGS = ["Kabuto Beetle", "Crimson Marsh Glider", "Azure Metallic Hedge Blue", "Common Bluebottle", "Forest Caterpillar Hunter",
    "Green Flat-Horned Leaf Beetle", "Empress Butterfly", "Green Tortoise Beetle", "Bombardier Beetle", "Common Flangetail", "Common Red Stag Beetle", "Common Mapwing"];
  const HEXIA_RIVER = ["Calico Koi", "Bluegill", "Rice Fish", "Sockeye Salmon", "Golden Wonder Killifish", "Phoenix Barb", "Giant Snakehead", "Dwarf Snakehead", "Red-Striped Perch"];
  const BAMBOO_RIVER = ["Calico Koi", "Rice Fish", "Shadow Bass", "Golden Wonder Killifish", "Phoenix Barb", "Giant Snakehead", "River Tonguesole", "Dwarf Snakehead", "Red-Striped Perch", "Spined Loach"];
  const NIGHTCAMP_SALT = ["Longtail Butterfly Ray", "Regal Tang", "Blue Blanquillo", "Large Yellow Croaker", "Blue Trim Parrotfish", "Red-Breasted Wrasse", "Royal Angelfish",
    "Leopard Whipray", "Clownfish", "Barred Spinefoot", "Giant Bluefin Tuna", "Fairy Basslet"];
  const WATERWHEEL_SALT = ["Longtail Butterfly Ray", "Regal Tang", "Large Yellow Croaker", "Blue Trim Parrotfish", "Red-Breasted Wrasse", "Royal Angelfish", "Leopard Whipray",
    "Clownfish", "Barred Spinefoot", "Fairy Basslet"];

  const TAFFEH_BUGS = ["Kabuto Beetle", "Azure Metallic Hedge Blue", "Common Bluebottle", "Forest Caterpillar Hunter", "Metallic Wood-Boring Beetle", "Red False Acraea",
    "Goliath Beetle", "Green Tortoise Beetle", "Bombardier Beetle", "Giant Flower Beetle"];
  const TAFFEH_NIGHT_BUGS = TAFFEH_BUGS.concat(["Owl Butterfly", "Ghostly Silkmoth"]);
  const NIGHTSHORE_RIVER = ["Rice Fish", "Shadow Bass", "Blackfin Pearlfish", "Speckled Peacock Bass", "Ropefish", "Blue Neon Cichlid", "Orange-Blotched Pacu", "Red-Striped Perch", "Spined Loach", "Royal Tetra"];
  const ORCHARD_RIVER = ["Bluegill", "Rice Fish", "Sockeye Salmon", "Blackfin Pearlfish", "Speckled Peacock Bass", "Blue Neon Cichlid", "Orange-Blotched Pacu", "Red-Striped Perch", "Hummingbird Tetra", "Royal Tetra"];
  const HARBOR_SALT = ["Longtail Butterfly Ray", "Regal Tang", "Large Yellow Croaker", "Blue Tang", "Four-Line Wrasse", "Yellowfin Tuna", "Rainbow Parrotfish", "Whiptail Stingray", "Clownfish", "Barred Spinefoot"];
  const JAR_SALT = ["Longtail Butterfly Ray", "Regal Tang", "Blue Blanquillo", "Large Yellow Croaker", "Blue Tang", "Four-Line Wrasse", "Yellowfin Tuna", "Whiptail Stingray", "Clownfish", "Barred Spinefoot", "Unicorn Sole"];

  const SNOW_BUGS = ["Kabuto Beetle", "Azure Metallic Hedge Blue", "Common Bluebottle", "Forest Caterpillar Hunter", "Green Tortoise Beetle", "Bombardier Beetle", "Spotless Ladybug",
    "Blushing Snail", "Blue Dasher", "Gold-Spotted Flower Chafer", "Army Ant", "Golden Emperor Moth", "Great Purple Hairstreak", "Blizzard Leopard Gecko", "White Scarab Beetle",
    "Giant Hornet", "Pale Grass Blue", "Giant Land Snail"];
  const SNOW_RIVER = ["Bluegill", "Rice Fish", "Sockeye Salmon", "Red-Striped Perch", "Mint Tetra", "Burton's Mouthbrooder", "Lyretail Killifish", "Redfin Pickerel", "Shiro Utsuri Koi",
    "Argus Snakehead", "Silver Arowana", "Giant Freshwater Stingray", "Whitespotted Pike", "Blackspotted Pike", "Noodlefish", "Red Garra"];
  const SNOW_SALT = ["Longtail Butterfly Ray", "Regal Tang", "Large Yellow Croaker", "Clownfish", "Barred Spinefoot", "King Salmon", "Orangeside Triggerfish", "Half-And-Half Chromis",
    "Leopard Flounder", "Peacock Sole", "Bluespotted Ribbontail Ray", "Round Ribbontail Ray", "Peacock Flounder", "Bluefin Tuna", "Sheepshead Wrasse", "Pinktail Triggerfish", "Brown-Marbled Grouper"];
  const SNOW_SHORE = ["Whiteleg Shrimp", "Calling Fiddler Crab", "Stained Collector Urchin", "True Lobster", "Heart Cockle", "Flat Rock Crab", "Banded Coral Shrimp", "Crystal Crab",
    "Electric Blue Hermit Crab", "Green Abalone", "Red Swimming Crab", "Calico Box Crab", "Deep-Sea Clawed Lobster", "Regal Thorny Oyster", "Fire Urchin", "Giant Isopod", "Round Bald Crab"];

  // Islet types: label, symbol and the job its bounty is about (null = depends on what lives there)
  const types = {
    ore: { label: "Ore", job: "mining" }, spec1: { label: "Specialty Island 1", job: "wood" }, spec2: { label: "Specialty Island 2", job: "wood" },
    crop: { label: "Crop", job: "harvest" }, salt: { label: "Saltwater Fish", job: "fishing" }, fresh: { label: "Freshwater Fish", job: "fishing" },
    insect: { label: "Insect", job: "bugs" }, shore: { label: "Shore-Dweller", job: "beach" },
    plusgame: { label: "PLUS Gameplay", job: null }, plusfish: { label: "PLUS River and Saltwater Fish", job: "fishing" },
    plusinsect: { label: "PLUS Insect", job: "bugs" }, plusbeach: { label: "PLUS Beachcombing", job: "beach" }
  };
  // [name, type, pos, specialties, creatures, flags] — flags: late, night, guess
  const I = function (n, t, pos, spec, c, f) { f = f || {}; return { n: n + (/Islet/.test(n) ? "" : " Islet"), t: t, pos: pos, spec: spec, c: c, late: !!f.late, night: !!f.night, guess: !!f.guess }; };

  window.PP_STARSEA = {
    types: types,
    zones: [
      { id: "h83", label: "Hexia Zone H83", short: "Hexia H83", map: "maps/map-h83.webp", ratio: 475 / 453, islets: [
        I("Ashen Ore", "ore", [55.2, 56.5], ["Stone", "Quartz", "Iron Ore", "Goldflux Ore", "White Bellflower", "Yellow Bellflower", "Teal Bellflower"], HEXIA_BUGS),
        I("Night Bamboo", "spec1", [47.2, 77.5], ["Bamboo", "Azalea Bush"], HEXIA_BUGS.concat(BAMBOO_RIVER), { night: 1 }),
        I("Garlic Garden", "crop", [27.8, 76.8], ["Bellflowers", "Garlic", "Strange Garlic", "Plump Garlic"], HEXIA_RIVER),
        I("Nightcamp", "salt", [13.7, 58.5], ["Purple Stock", "Pink Stock", "Teal Stock"], NIGHTCAMP_SALT, { night: 1 }),
        I("Lakeheart", "fresh", [55.2, 35.5], ["Teal Dwarf Dahlia"], HEXIA_RIVER),
        I("Seaside", "insect", [21.7, 47], ["Yellow Dwarf Dahlia", "Orange Dwarf Dahlia", "Teal Dwarf Dahlia"], HEXIA_BUGS),
        I("Autumnbreeze", "spec2", [69.7, 44.6], ["Ginkgo", "Gardenia Bush"], HEXIA_BUGS),
        I("Twin Beach", "shore", [73.5, 63.6], ["Dwarf Dahlias"], ["True Lobster", "Heart Cockle", "Tuxedo Sea Urchin", "Striped Hermit Crab", "Six-Rayed Star", "Candy-Striped Shrimp",
          "Rainbow Mantis Shrimp", "Banded Coral Shrimp", "Pronghorn Spiny Lobster"], { night: 1 }),
        I("Garden", "plusgame", [66.3, 83.2], ["Gardenia Bush", "Azalea Bush"], HEXIA_BUGS, { late: 1 }),
        I("Waterwheel", "plusfish", [40.2, 41.5], ["Bellflowers"], HEXIA_RIVER.concat(WATERWHEEL_SALT), { late: 1 }),
        I("Cabin", "plusinsect", [74.9, 19.2], ["Stocks"], HEXIA_BUGS, { late: 1 }),
        I("Reef", "plusbeach", [19.6, 32.7], ["Stocks"], ["True Lobster", "Heart Cockle", "Flat Rock Crab", "Fire Urchin", "Striped Hermit Crab", "Six-Rayed Star", "Candy-Striped Shrimp",
          "Rainbow Mantis Shrimp", "Banded Coral Shrimp", "Morning Sun Star"], { late: 1 })
      ] },
      { id: "t31", label: "Taffeh Zone T31", short: "Taffeh T31", map: "maps/map-t31.webp", ratio: 479 / 462, islets: [
        I("Orevale", "ore", [54.3, 41.1], ["Quartz", "Iron Ore", "Goldflux Ore", "White Moss Rose", "Yellow Moss Rose", "Purple Moss Rose", "Mango"], TAFFEH_BUGS),
        I("Nightshore", "spec1", [47.4, 19.9], ["Dragon Blood Tree", "Moss Roses"], TAFFEH_NIGHT_BUGS.concat(NIGHTSHORE_RIVER), { night: 1 }),
        I("Orchard", "crop", [30.7, 21.9], ["Desert Rose Shrub", "Dragon Fruit", "Strange Dragon Fruit", "Plump Dragon Fruit"], TAFFEH_BUGS.concat(ORCHARD_RIVER)),
        I("Harborside", "salt", [16.9, 39.2], ["Blue Agapanthus", "Purple Agapanthus", "White Agapanthus"], HARBOR_SALT),
        I("Fence", "insect", [47, 64.5], ["Bird of Paradise Bush"], TAFFEH_BUGS),
        I("Cascade", "fresh", [24.6, 53.2], ["Orange Canna", "Yellow Canna", "Red Canna"], ORCHARD_RIVER),
        I("Cactus", "spec2", [70.1, 49.4], ["Cactus", "Cannas"], TAFFEH_BUGS.concat(ORCHARD_RIVER)),
        I("Little Jar", "plusfish", [14, 60.2], ["Moss Roses"], NIGHTSHORE_RIVER.concat(JAR_SALT)),
        I("Night Market", "shore", [72, 33.1], ["Cannas"], ["True Lobster", "Heart Cockle", "Tuxedo Sea Urchin", "Banded Coral Shrimp", "Purple Scallop", "Angel Red Shrimp",
          "Hingebeak Shrimp", "Zebra Mantis Shrimp", "Flat-Clawed Hermit Crab", "Peacock Mantis Shrimp"], { late: 1, night: 1 }),
        I("Blue Cave", "plusbeach", [40.1, 54.8], ["Agapanthus"], ["Seashell", "True Lobster", "Heart Cockle", "Flat Rock Crab", "Fire Urchin", "Banded Coral Shrimp", "Purple Scallop",
          "Angel Red Shrimp", "Hingebeak Shrimp", "Zebra Mantis Shrimp", "Flat-Clawed Hermit Crab"], { late: 1 }),
        I("Evenbuzz", "plusinsect", [67.2, 19.3], ["Agapanthus"], TAFFEH_NIGHT_BUGS, { late: 1, night: 1 }),
        I("Claypot", "plusgame", [74.5, 73.6], ["Orange Canna", "Purple Moss Rose", "Blue Agapanthus", "White Agapanthus"], ORCHARD_RIVER, { late: 1 })
      ] },
      { id: "h84", label: "Season of Snowfall - Hexia Zone H84", short: "Snowfall H84", seasonal: true, opens: "2026-12-11", map: "maps/map-h84.webp", ratio: 490 / 393, islets: [
        I("Snowmine", "ore", [58, 31.3], ["Quartz", "Iron Ore", "Goldflux Ore", "Heavenly Bamboo Shrub", "Stocks"], SNOW_BUGS),
        I("Snowberry", "crop", [67.6, 60.1], ["Blueberry", "Strange Blueberry", "Plump Blueberry", "White Winter Adonis", "Red Winter Adonis", "Orange Winter Adonis", "Heavenly Bamboo Shrub"], SNOW_BUGS.concat(SNOW_RIVER)),
        I("Snowspring", "spec1", [54.1, 73], ["Welcoming Pine", "Bellflowers"], SNOW_BUGS.concat(SNOW_RIVER), { guess: 1 }),
        I("Islet of Paths", "salt", [47.8, 88.8], ["Winter Adonis"], SNOW_SALT),
        I("Countryside", "insect", [37.8, 60.1], ["Bellflowers", "Heavenly Bamboo Shrub"], SNOW_BUGS, { guess: 1 }),
        I("Little Pond", "fresh", [37.1, 78.9], ["Dwarf Dahlias"], SNOW_RIVER),
        I("Pinespring", "spec2", [23.3, 66.9], ["Welcoming Pine", "Winter Adonis"], SNOW_BUGS.concat(SNOW_RIVER), { guess: 1 }),
        I("Beach", "shore", [19.4, 55.5], ["Winter Adonis", "Heavenly Bamboo Shrub"], SNOW_SHORE, { guess: 1 }),
        I("Snowtide", "plusfish", [46.9, 44.5], ["Winter Adonis", "Heavenly Bamboo Shrub"], SNOW_RIVER.concat(["Shadow Bass", "Spined Loach"], SNOW_SALT, ["Blue Blanquillo"]), { late: 1 }),
        I("Snowy Boardwalk", "plusgame", [65.9, 46.1], ["Yellow Dwarf Dahlia", "Heavenly Bamboo Shrub"], SNOW_BUGS.concat(SNOW_RIVER), { late: 1 }),
        I("Snowfield", "plusinsect", [70.6, 75.8], ["Winter Adonis", "Heavenly Bamboo Shrub"], SNOW_BUGS, { late: 1, guess: 1 }),
        I("Lobster", "plusbeach", [83.3, 66.4], ["Stocks"], SNOW_SHORE, { late: 1, guess: 1 })
      ] }
    ]
  };
})();
