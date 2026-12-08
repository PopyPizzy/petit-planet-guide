// Creatures the owner has registered in the in-game Omnidex (read from their screenshots, Dec 2026).
// The app ticks each name once (remembered in pp.synced.v1), so unticking one later sticks.
// Fish are the ones with art in data/art.js; add new names here after each new batch of screenshots.
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.caughtInGame = {
  fish: ["Grass Carp", "Mosquitofish", "Red-Line Torpedo Barb", "Bluegill", "Rice Fish", "Shadow Bass", "Black Tilapia",
    "Hooksnout Carp", "Light's Bitterling", "Chum Salmon", "Pond Smelt", "Black Carp", "White Cloud Minnow", "Piranha",
    "Pink Square Anthias", "Bluelined Angelfish", "Anchovy", "Golden Threadfin Bream", "Silver Pomfret",
    "Longtail Butterfly Ray", "Regal Tang", "Blue Blanquillo", "Emperor Angelfish", "Large Yellow Croaker", "Sardine",
    "Bay Salmon", "Milkfish", "Clownfish", "Barred Spinefoot", "Kaluga", "Cherry Salmon", "Zebrafish",
    "Obscure Pufferfish", "Goldfish", "Silver Pacu", "Cod", "Orangeback Fairy-Wrasse", "Yellowfin Seabream",
    "Red Stingray", "Snowflake Moray", "Leopard Coral Grouper", "Canary Wrasse", "Calico Koi", "Red Tilapia",
    "Golden Wonder Killifish", "Phoenix Barb", "Small Yellow Croaker", "Blackfin Pearlfish"],
  bugs: ["Ground Beetle", "Forest Caterpillar Hunter", "Bumblebee", "Honeypot Ant", "Harvester Ant", "Bombardier Beetle",
    "Common Yellow Swallowtail", "Kabuto Beetle", "Silk Moth", "Indigo Beetle", "Elephant Hawk Moth",
    "Green Tortoise Beetle", "Leopard Gecko", "Rosalia Longhorn Beetle", "Common Tiger", "Firefly",
    "Azure Metallic Hedge Blue", "Common Bluebottle", "Wandering Glider", "Woolly Aphid", "Snowy Window Firefly",
    "Mantis", "Six-Spot Ground Beetle", "Dark Stag Beetle", "Butterfly Dragonfly", "Squeaking Silkmoth",
    "Jupiter Isopod", "Clown Isopod", "Scarlet Skimmer", "Dark Bee", "Yeti Isopod", "Odorous House Ant",
    "Candy Red Pill Millipede", "Satin Moth", "Yellow-Headed Yellowjacket", "Corrugated Leaf Beetle", "Crimson Tip",
    "Redbase Jezebel", "Empress Butterfly", "Cape Honey Bee", "Red False Acraea"],
  shore: ["True Lobster", "Hermit Crab", "Tiger Prawn", "Sea Urchin", "Red Egg Crab", "Flat Rock Crab",
    "Tuxedo Sea Urchin", "Pearl Oyster", "Moon Crab", "Banded Coral Shrimp", "Thorny Oyster", "Scalloped Spiny Lobster",
    "Bubble-Tip Anemone", "Sally Lightfoot Crab", "Purple Reef Lobster", "Strawberry Crab", "Blue Crab", "Langoustine",
    "Sea Pineapple", "Three-Spot Swimming Crab", "Brown Crab", "Red Spiny Lobster", "Milky Fiddler Crab",
    "Spear Lobster"]
};
