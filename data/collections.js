// Petit Planet — Omnidex collections (sets). Complete a set by catching every member once.
// Compiled from meowdb.com creature pages ("Where to find" → set). Reward per completed set: 10 Omni-Vouchers (in-game, Dec 2026).
// Row format: [set name, [member names], reward or null]. Sets and members are in the game Omnidex order (Dec 2026).
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.collections = {
  // Creatures not caught yet were placed from their silhouettes; same-shaped ones may swap once caught.
  fish: [
    ["Over the Flowing Streams: Snowfall",["Noodlefish","Red Garra","Mint Tetra","Burton's Mouthbrooder","Lyretail Killifish","Redfin Pickerel","Shiro Utsuri Koi","Argus Snakehead","Silver Arowana","Giant Freshwater Stingray","Whitespotted Pike","Blackspotted Pike"],"10 Omni-Vouchers"],
    ["Over the Abyssal Deeps: Snowfall",["Pinktail Triggerfish","Brown-Marbled Grouper","King Salmon","Orangeside Triggerfish","Half-And-Half Chromis","Peacock Flounder","Peacock Sole","Round Ribbontail Ray","Bluespotted Ribbontail Ray","Leopard Flounder","Bluefin Tuna","Sheepshead Wrasse"],"10 Omni-Vouchers"],
    ["Gliding Through the Seasons",["Grass Carp","Rainbow Trout","Mosquitofish","Red-Line Torpedo Barb","Redmoon Snakehead","Bluegill","Rice Fish","Shadow Bass","Golden Rainbow Trout","Sockeye Salmon","Black Tilapia","Spined Loach","Eel Loach","Yellow Dappled Koi","Hooksnout Carp","Light's Bitterling","Red-Striped Perch","Red-Spotted Loach","Chum Salmon","Pond Smelt"],"10 Omni-Vouchers"],
    ["Gliding Through the Seasons: Specialty",["Black Carp","White Cloud Minnow","Piranha","Oscar","Pink Square Anthias","Bluelined Angelfish","Anchovy","Red Hind"],"10 Omni-Vouchers"],
    ["Into the Open Sea",["Golden Threadfin Bream","Blackspot Tuskfish","Silver Pomfret","Longtail Butterfly Ray","Regal Tang","Blue Blanquillo","Moonfish","Emperor Angelfish","Large Yellow Croaker","Sardine","Ornate Angelfish","Bay Salmon","Yellow Boxfish","Milkfish","Clownfish","Barred Spinefoot"],"10 Omni-Vouchers"],
    ["Wintertide Denizens",["Kaluga","Arapaima","Cherry Salmon","Zebrafish","Obscure Pufferfish","Goldfish","Alligator Gar","Rainbow Shiner","Silver Pacu","Gold Leopard Dojo Loach","Cod","Tiger Puffer","Orangeback Fairy-Wrasse","Smallscale Toothfish","Seagrass Wrasse","Yellowfin Seabream","Red Stingray","Snowflake Moray","Ocean Sunfish","Leopard Coral Grouper"],"10 Omni-Vouchers"],
    ["Springtide Roamers",["Target Puffer","Golden Puffer","Fire Eel","Rose Danio","Taimen","Sweetfish","Neon Tetra","Obscure Snakehead","Sharpbelly","River Trout","Yellowback Demoiselle","Whitetail Dascyllus","Golden Pinecone Fish","Spiny Hatchetfish","Canary Wrasse","Peppermint Angelfish","Leatherjacket Fish","Bluecheek Butterflyfish","Black-Saddled Coral Grouper"],"10 Omni-Vouchers"],
    ["Serene Islet Waters (Hexia)",["Calico Koi","Red Tilapia","Golden Wonder Killifish","Phoenix Barb","Giant Snakehead","River Tonguesole","Dwarf Snakehead","Spaghetti Eel"],"10 Omni-Vouchers"],
    ["Azure Islet Waters (Hexia)",["Small Yellow Croaker","Blue Trim Parrotfish","Red-Breasted Wrasse","Royal Angelfish","Leopard Whipray","Giant Bluefin Tuna","Fairy Basslet","Turbot"],"10 Omni-Vouchers"],
    ["Serene Islet Waters (Taffeh)",["Blackfin Pearlfish","Speckled Peacock Bass","Ropefish","Blue Neon Cichlid","Orange-Blotched Pacu","Electric Yellow Cichlid","Royal Tetra","Hummingbird Tetra"],"10 Omni-Vouchers"],
    ["Azure Islet Waters (Taffeh)",["Blue Tang","Four-Line Wrasse","Yellowfin Tuna","Rainbow Parrotfish","Whiptail Stingray","Gray Angelfish","Largetooth Flounder","Unicorn Sole"],"10 Omni-Vouchers"]
  ],
  bugs: [
    ["Entomic Chorus of the Forest: Snowfall",["Spotless Ladybug","Blushing Snail","White Scarab Beetle","Giant Hornet","Pale Grass Blue","Giant Land Snail","Blue Dasher","Gold-Spotted Flower Chafer","Army Ant","Golden Emperor Moth","Great Purple Hairstreak","Blizzard Leopard Gecko"],"10 Omni-Vouchers"],
    ["Chorus of All Seasons: Ground",["Ground Beetle","Forest Caterpillar Hunter","Black Chafer Beetle","Bumblebee","Honeypot Ant","Harvester Ant","White-Lipped Snail","Bombardier Beetle","Common Yellow Swallowtail"],"10 Omni-Vouchers"],
    ["Chorus of All Seasons: Eye Level",["Kabuto Beetle","Silk Moth","Indigo Beetle","Elephant Hawk Moth","Veil Hook Moth","Green Tortoise Beetle","Leopard Gecko","Rosalia Longhorn Beetle"],"10 Omni-Vouchers"],
    ["Chorus of All Seasons: Overhead",["Common Tiger","Firefly","Azure Metallic Hedge Blue","Common Bluebottle","Wandering Glider","Red-Necked Longhorn Beetle","Blue Riverdamselfly","Woolly Aphid","Snowy Window Firefly"],"10 Omni-Vouchers"],
    ["Chorus of All Seasons: Specialty",["Mantis","Aurora Swallowtail","Six-Spot Ground Beetle","Sunset Moth","Hummingbird Hawkmoth","Dark Stag Beetle","Savagei Stag Beetle","Dung Beetle"],"10 Omni-Vouchers"],
    ["Chirps in the Winter Sun",["Butterfly Dragonfly","Squeaking Silkmoth","Guava Skipper","Morgan's Sphinx Moth","Jupiter Isopod","Clown Isopod","Scarlet Skimmer","Dark Bee","Spider Wasp","Yeti Isopod","Odorous House Ant","Candy Red Pill Millipede","Metallic Comb-Clawed Beetle","Satin Moth","Yellow-Headed Yellowjacket","Corrugated Leaf Beetle","Stinky Giant Mountain Ant"],"10 Omni-Vouchers"],
    ["Spring Dawn Chorus",["Orchid Mantis","Honey Bee","Five-Bar Swordtail","Oleander Hawk Moth","Unicolored Scarab Beetle","Crimson Tip","Coffee Clearwing Moth","Milu Stag Beetle","Jewel Beetle","Constable Butterfly","Jade Baron","Moon Moth","Helena Morpho","Green-Banded Urania","Banded Skimmer","Rimmed Window Firefly","Small Tortoiseshell"],"10 Omni-Vouchers"],
    ["Islet Flutterers (Hexia)",["Crimson Marsh Glider","Redbase Jezebel","Sixbar Swordtail","Green Flat-Horned Leaf Beetle","Empress Butterfly","Common Flangetail","Common Red Stag Beetle","Common Mapwing"],"10 Omni-Vouchers"],
    ["Islet Flutterers (Taffeh)",["Metallic Wood-Boring Beetle","Cape Honey Bee","Red False Acraea","Goliath Beetle","Owl Butterfly","Giant Helicopter Damselfly","Giant Flower Beetle","Ghostly Silkmoth"],"10 Omni-Vouchers"]
  ],
  shore: [
    ["Where the Tides Break: Snowfall",["Crystal Crab","Electric Blue Hermit Crab","Whiteleg Shrimp","Calling Fiddler Crab","Stained Collector Urchin","Green Abalone","Red Swimming Crab","Calico Box Crab","Deep-Sea Clawed Lobster","Regal Thorny Oyster","Giant Isopod","Round Bald Crab"],"10 Omni-Vouchers"],
    ["Tides of the Turning Year",["True Lobster","Hermit Crab","Tiger Prawn","Sea Urchin","Red Egg Crab","Heart Cockle","Flat Rock Crab","Tuxedo Sea Urchin","Pearl Oyster","Neptune Lobster","Fire Urchin","Spiny Blind Lobster","Deep-Sea Coral Crab","Moon Crab","Banded Coral Shrimp","Thorny Oyster","Scalloped Spiny Lobster","Fiddler Crab","Sea Cactus","Bubble-Tip Anemone","Keeltail Mantis Shrimp","Tuberculate Pebble Crab"],"10 Omni-Vouchers"],
    ["Tides of the Turning Year: Specialty",["Ornate Rock Lobster","Red Spotted Porcelain Crab","Sally Lightfoot Crab","Pink Spiny Lobster"],"10 Omni-Vouchers"],
    ["Winter Tides Rising",["Royal Cloak Scallop","Melo Melo","Purple Reef Lobster","Strawberry Crab","Blue Crab","Langoustine","Sea Pineapple","Three-Spot Swimming Crab","Brown Crab","Red Spiny Lobster","Green Rock Lobster","Argus Spiny Lobster","Milky Fiddler Crab","Spear Lobster"],"10 Omni-Vouchers"],
    ["Spring on the Shore",["Pea Pebble Crab","Skunk Cleaner Shrimp","Mantis Shrimp","Green Sea Urchin","Painted Lobster","Striped Bumblebee Shrimp","Multicolored Spiny Oyster","Magnificent Anemone Shrimp","Ribbed Cockle","Blue Lobster","Razor Clam","Sand Striker","Golden Mantis Shrimp","Skeleton Panda Sea Squirt"],"10 Omni-Vouchers"],
    ["Islet Strand (Hexia)",["Striped Hermit Crab","Six-Rayed Star","Candy-Striped Shrimp","Rainbow Mantis Shrimp","Black Crab","Cushion Star","Morning Sun Star","Pronghorn Spiny Lobster"],"10 Omni-Vouchers"],
    ["Islet Strand (Taffeh)",["Purple Scallop","Angel Red Shrimp","Hingebeak Shrimp","Zebra Mantis Shrimp","Flat-Clawed Hermit Crab","Flower Crab","Peacock Mantis Shrimp","Disk Abalone"],"10 Omni-Vouchers"]
  ]
};

// Category "Collection Progress" bar: one point per creature registered in the Omnidex.
// steps = point totals that give a reward; the last one gives a special tool (from the in-game screen, Dec 2026).
window.PP_DATA.milestones = {
  fish: { steps: [20, 45, 70, 100], step: "Omni-Vouchers", final: "special fishing rod" },
  bugs: { steps: [15, 30, 45, 65], step: "Omni-Vouchers", final: "special bug net" },
  shore: { steps: [10, 25, 40, 60], step: "Omni-Vouchers", final: "special shore tool" }
};