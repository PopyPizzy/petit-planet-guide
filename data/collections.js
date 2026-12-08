// Petit Planet — Omnidex collections (sets). Complete a set by catching every member once.
// Compiled from meowdb.com creature pages ("Where to find" → set). Reward per completed set: 10 Omni-Vouchers (in-game, Dec 2026).
// Row format: [set name, [member names], reward or null]
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.collections = {
  fish: [
    ["Gliding Through the Seasons", ["Black Tilapia", "Bluegill", "Chum Salmon", "Eel Loach", "Golden Rainbow Trout",
      "Grass Carp", "Hooksnout Carp", "Light's Bitterling", "Mosquitofish", "Pond Smelt", "Rainbow Trout",
      "Red-Line Torpedo Barb", "Red-Spotted Loach", "Red-Striped Perch", "Redmoon Snakehead", "Rice Fish", "Shadow Bass",
      "Sockeye Salmon", "Spined Loach", "Yellow Dappled Koi"], "10 Omni-Vouchers"],
    ["Gliding Through the Seasons: Specialty", ["Anchovy", "Black Carp", "Bluelined Angelfish", "Oscar",
      "Pink Square Anthias", "Piranha", "Red Hind", "White Cloud Minnow"], "10 Omni-Vouchers"],
    ["Into the Open Sea", ["Barred Spinefoot", "Bay Salmon", "Blackspot Tuskfish", "Blue Blanquillo", "Clownfish",
      "Emperor Angelfish", "Golden Threadfin Bream", "Large Yellow Croaker", "Longtail Butterfly Ray", "Milkfish",
      "Moonfish", "Ornate Angelfish", "Regal Tang", "Sardine", "Silver Pomfret", "Yellow Boxfish"], "10 Omni-Vouchers"],
    ["Springtide Roamers", ["Black-Saddled Coral Grouper", "Bluecheek Butterflyfish", "Canary Wrasse", "Fire Eel",
      "Golden Pinecone Fish", "Golden Puffer", "Leatherjacket Fish", "Neon Tetra", "Obscure Snakehead",
      "Peppermint Angelfish", "River Trout", "Rose Danio", "Sharpbelly", "Spiny Hatchetfish", "Sweetfish", "Taimen",
      "Target Puffer", "Whitetail Dascyllus", "Yellowback Demoiselle"], "10 Omni-Vouchers"],
    ["Wintertide Denizens", ["Alligator Gar", "Arapaima", "Cherry Salmon", "Cod", "Gold Leopard Dojo Loach", "Goldfish",
      "Kaluga", "Leopard Coral Grouper", "Obscure Pufferfish", "Ocean Sunfish", "Orangeback Fairy-Wrasse",
      "Rainbow Shiner", "Red Stingray", "Seagrass Wrasse", "Silver Pacu", "Smallscale Toothfish", "Snowflake Moray",
      "Tiger Puffer", "Yellowfin Seabream", "Zebrafish"], "10 Omni-Vouchers"],
    ["Serene Islet Waters (Hexia)", ["Calico Koi", "Dwarf Snakehead", "Giant Snakehead", "Golden Wonder Killifish",
      "Phoenix Barb", "Red Tilapia", "River Tonguesole", "Spaghetti Eel"], "10 Omni-Vouchers"],
    ["Serene Islet Waters (Taffeh)", ["Blackfin Pearlfish", "Blue Neon Cichlid", "Electric Yellow Cichlid",
      "Hummingbird Tetra", "Orange-Blotched Pacu", "Ropefish", "Royal Tetra", "Speckled Peacock Bass"], "10 Omni-Vouchers"],
    ["Azure Islet Waters (Hexia)", ["Blue Trim Parrotfish", "Fairy Basslet", "Giant Bluefin Tuna", "Leopard Whipray",
      "Red-Breasted Wrasse", "Royal Angelfish", "Small Yellow Croaker", "Turbot"], "10 Omni-Vouchers"],
    ["Azure Islet Waters (Taffeh)", ["Blue Tang", "Four-Line Wrasse", "Gray Angelfish", "Largetooth Flounder",
      "Rainbow Parrotfish", "Unicorn Sole", "Whiptail Stingray", "Yellowfin Tuna"], "10 Omni-Vouchers"]
  ],
  bugs: [
    ["Chorus of All Seasons: Overhead", ["Azure Metallic Hedge Blue", "Blue Riverdamselfly", "Common Bluebottle",
      "Common Tiger", "Firefly", "Red-Necked Longhorn Beetle", "Snowy Window Firefly", "Wandering Glider", "Woolly Aphid"], "10 Omni-Vouchers"],
    ["Chorus of All Seasons: Eye Level", ["Elephant Hawk Moth", "Green Tortoise Beetle", "Indigo Beetle", "Kabuto Beetle",
      "Leopard Gecko", "Rosalia Longhorn Beetle", "Silk Moth", "Veil Hook Moth"], "10 Omni-Vouchers"],
    ["Chorus of All Seasons: Ground", ["Black Chafer Beetle", "Bombardier Beetle", "Bumblebee", "Common Yellow Swallowtail",
      "Forest Caterpillar Hunter", "Ground Beetle", "Harvester Ant", "Honeypot Ant", "White-Lipped Snail"], "10 Omni-Vouchers"],
    ["Chorus of All Seasons: Specialty", ["Aurora Swallowtail", "Dark Stag Beetle", "Dung Beetle", "Hummingbird Hawkmoth",
      "Mantis", "Savagei Stag Beetle", "Six-Spot Ground Beetle", "Sunset Moth"], "10 Omni-Vouchers"],
    ["Spring Dawn Chorus", ["Banded Skimmer", "Coffee Clearwing Moth", "Constable Butterfly", "Crimson Tip",
      "Five-Bar Swordtail", "Green-Banded Urania", "Helena Morpho", "Honey Bee", "Jade Baron", "Jewel Beetle",
      "Milu Stag Beetle", "Moon Moth", "Oleander Hawk Moth", "Orchid Mantis", "Rimmed Window Firefly",
      "Small Tortoiseshell", "Unicolored Scarab Beetle"], "10 Omni-Vouchers"],
    ["Chirps in the Winter Sun", ["Butterfly Dragonfly", "Candy Red Pill Millipede", "Clown Isopod",
      "Corrugated Leaf Beetle", "Dark Bee", "Guava Skipper", "Jupiter Isopod", "Metallic Comb-Clawed Beetle",
      "Morgan's Sphinx Moth", "Odorous House Ant", "Satin Moth", "Scarlet Skimmer", "Spider Wasp", "Squeaking Silkmoth",
      "Stinky Giant Mountain Ant", "Yellow-Headed Yellowjacket", "Yeti Isopod"], "10 Omni-Vouchers"],
    ["Islet Flutterers (Hexia)", ["Common Flangetail", "Common Mapwing", "Common Red Stag Beetle", "Crimson Marsh Glider",
      "Empress Butterfly", "Green Flat-Horned Leaf Beetle", "Redbase Jezebel", "Sixbar Swordtail"], "10 Omni-Vouchers"],
    ["Islet Flutterers (Taffeh)", ["Cape Honey Bee", "Ghostly Silkmoth", "Giant Flower Beetle",
      "Giant Helicopter Damselfly", "Goliath Beetle", "Metallic Wood-Boring Beetle", "Owl Butterfly", "Red False Acraea"], "10 Omni-Vouchers"]
  ],
  shore: [
    ["Tides of the Turning Year", ["Banded Coral Shrimp", "Bubble-Tip Anemone", "Deep-Sea Coral Crab", "Fiddler Crab",
      "Fire Urchin", "Flat Rock Crab", "Heart Cockle", "Hermit Crab", "Keeltail Mantis Shrimp", "Moon Crab",
      "Neptune Lobster", "Pearl Oyster", "Red Egg Crab", "Scalloped Spiny Lobster", "Sea Cactus", "Sea Urchin",
      "Spiny Blind Lobster", "Thorny Oyster", "Tiger Prawn", "True Lobster", "Tuberculate Pebble Crab",
      "Tuxedo Sea Urchin"], "10 Omni-Vouchers"],
    ["Tides of the Turning Year: Specialty", ["Ornate Rock Lobster", "Pink Spiny Lobster", "Red Spotted Porcelain Crab",
      "Sally Lightfoot Crab"], "10 Omni-Vouchers"],
    ["Spring on the Shore", ["Blue Lobster", "Golden Mantis Shrimp", "Green Sea Urchin", "Magnificent Anemone Shrimp",
      "Mantis Shrimp", "Multicolored Spiny Oyster", "Painted Lobster", "Pea Pebble Crab", "Razor Clam", "Ribbed Cockle",
      "Sand Striker", "Skeleton Panda Sea Squirt", "Skunk Cleaner Shrimp", "Striped Bumblebee Shrimp"], "10 Omni-Vouchers"],
    ["Winter Tides Rising", ["Argus Spiny Lobster", "Blue Crab", "Brown Crab", "Green Rock Lobster", "Langoustine",
      "Melo Melo", "Milky Fiddler Crab", "Purple Reef Lobster", "Red Spiny Lobster", "Royal Cloak Scallop",
      "Sea Pineapple", "Spear Lobster", "Strawberry Crab", "Three-Spot Swimming Crab"], "10 Omni-Vouchers"],
    ["Islet Strand (Hexia)", ["Black Crab", "Candy-Striped Shrimp", "Cushion Star", "Morning Sun Star",
      "Pronghorn Spiny Lobster", "Rainbow Mantis Shrimp", "Six-Rayed Star", "Striped Hermit Crab"], "10 Omni-Vouchers"],
    ["Islet Strand (Taffeh)", ["Angel Red Shrimp", "Disk Abalone", "Flat-Clawed Hermit Crab", "Flower Crab",
      "Hingebeak Shrimp", "Peacock Mantis Shrimp", "Purple Scallop", "Zebra Mantis Shrimp"], "10 Omni-Vouchers"]
  ]
};

// Category "Collection Progress" bar: one point per creature registered in the Omnidex.
// steps = point totals that give a reward; the last one gives a special tool (from the in-game screen, Dec 2026).
window.PP_DATA.milestones = {
  fish: { steps: [20, 45, 70, 100], step: "Omni-Vouchers", final: "special fishing rod" },
  bugs: { steps: [15, 30, 45, 65], step: "Omni-Vouchers", final: "special bug net" },
  shore: { steps: [10, 25, 40, 60], step: "Omni-Vouchers", final: "special shore tool" }
};