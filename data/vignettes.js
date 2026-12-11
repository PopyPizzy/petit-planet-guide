// Vignettes: every one, with its setup checklist, size, reward and the creature it brings.
// From the owner's screenshots of a community site (reuse allowed, no credit needed). © COGNOSPHERE.
// vignettes: [slug, name, stars, size, reward (Lucasprouts), [[item, count], ...], creature it brings]
// An item in SLOTS is a kind of thing (any table, any flower...); any other item is a named piece.
// levels: Decorating Skill [title, what it unlocks]; need: total vignettes set up to reach a level (known ones only).
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.vignettes = {
  vignettes: [
    ["seating-nook", "Seating Nook", 1, 3, 200, [["Ginkgo Leaf Bench", 1], ["Fragrant Flowerbox #1", 1]]],
    ["picnic-meadow", "Picnic Meadow", 1, 2, 200, [["Table", 1], ["Seat", 1]]],
    ["vase-table", "Vase Table", 1, 2, 200, [["Table", 1], ["Potted Plant", 1]]],
    ["fenced-patch", "Fenced Patch", 1, 2, 200, [["Fence", 4]]],
    ["breezy-flowerbed", "Breezy Flowerbed", 2, 3, 300, [["Any Flower", 6]], "Harvester Ant"],
    ["riverside-thicket", "Riverside Thicket", 1, 4, 200, [["Shrub", 4]]],
    ["shaded-shrubs", "Shaded Shrubs", 1, 3, 200, [["Tree", 1], ["Shrub", 3]], "Green Tortoise Beetle"],
    ["waterside-blooms", "Waterside Blooms", 1, 4, 200, [["Flower", 2], ["Shrub", 2]], "Wandering Glider"],
    ["bonfire-party-spot", "Bonfire Party Spot", 3, 5, 400, [["Wildwood Bonfire", 1], ["Seat", 1], ["Tree", 2], ["Potted Plant", 2]]],
    ["harvest-display", "Harvest Display", 2, 2, 300, [["Harvest Cart", 1], ["Any Crop", 2]]],
    ["dreamcrop-garden", "Dreamcrop Garden", 3, 4, 400, [["Glowspire Round Table", 1], ["Dreamcrown Crop", 1], ["Grainharvester's Table", 1], ["Harvest Produce Pile", 1], ["Seat", 1]]],
    ["outdoor-bistro", "Outdoor Bistro", 3, 5, 400, [["Table", 2], ["Seat", 4], ["Any Food", 2], ["Green Street Patio Umbrella", 1], ["Food Fair Sign", 1], ["Fence", 4], ["Potted Plant", 1]]],
    ["stargazing-campsite", "Stargazing Campsite", 3, 4, 400, [["Radiant Star Bench", 1], ["Radiant Star Campfire", 1], ["Seat", 2], ["Radiant Star Streetlamp", 1], ["Radiant Star Jar", 1]]],
    ["beach-cinema", "Beach Cinema", 3, 6, 400, [["Under-the-Stars Cinema", 1], ["Seaside PA Speaker", 1], ["Seaside Popcorn Cart", 1], ["Professional Fill Light", 1], ["Professional Projector", 1], ["Mushwood Stool", 5], ["Potted Plant", 2]]],
    ["creekside-cookout", "Creekside Cookout", 2, 4, 300, [["Tree", 1], ["Table", 1], ["Simple Brazier Stand", 1], ["Grilled Dish", 1]], "Red-Striped Perch"],
    ["lantern-lit-sands", "Lantern-lit Sands", 3, 3, 400, [["Green Street Patio Umbrella", 1], ["Striped Beach Lounger", 1], ["Table", 1], ["Lighting", 1]], "Heart Cockle"],
    ["fieldside-retreat", "Fieldside Retreat", 2, 3, 300, [["Crop Plant", 4], ["Ol' Trusty Scarecrow", 1], ["Table", 1], ["Harvest Produce Pile", 1]]],
    ["daikabutomaru-funland", "Daikabutomaru Funland", 2, 3, 300, [["Tree", 1], ["Tree Fruit", 1], ["Table", 1], ["Seat", 1]]],
    ["explorers-camp", "Explorer's Camp", 2, 4, 300, [["Green Street Patio Umbrella", 1], ["Playground Decor", 1], ["Seat", 1]]],
    ["sunset-ocean-overlook", "Sunset Ocean Overlook", 2, 3, 300, [["Striped Beach Lounger", 1], ["Table", 1], ["Stew", 1]]],
    ["scenic-lookout", "Scenic Lookout", 2, 4, 300, [["Plant", 6], ["Seat", 1], ["Lighting", 1]]],
    ["masters-rest", "Master's Rest", 2, 3, 300, [["Hexian Flower Tree", 1], ["Table", 1], ["Dessert", 1]]],
    ["hybrid-patch", "Hybrid Patch", 2, 3, 300, [["Tree", 1], ["Table", 1], ["Vegetable Plant", 4]]],
    ["reflective-nook", "Reflective Nook", 2, 4, 300, [["Tree", 1], ["Shrub", 4], ["Simple Rattan Cushion", 1]]],
    ["plushie-inspiration-spot", "Plushie Inspiration Spot", 2, 4, 300, [["Flower", 6], ["Seat", 1], ["Plushie", 1]]],
    ["stone-appraisal-yard", "Stone Appraisal Yard", 2, 3, 300, [["Crystal Display Case", 1], ["Lighting", 1], ["Tree", 1]]],
    ["sunny-day-special", "Sunny-Day Special", 2, 2, 300, [["Table", 1], ["Seat", 2], ["Drink", 2]]],
    ["town-corner", "Town Corner", 1, 3, 200, [["Oldtown Utility Pole", 1], ["Stop Info Board", 1], ["Vintage Red Mailbox", 1]]],
    ["musical-steps", "Musical Steps", 2, 3, 300, [["Music Tile: Do", 1], ["Music Tile: Re", 1], ["Music Tile: Mi", 1]]],
    ["omni-garden", "Omni Garden", 2, 4, 300, [["Emerald Garden Arch", 1], ["Emerald Garden Gazebo", 1], ["Verdant Guardian Topiary", 2], ["Flower Plant", 4]]],
    ["foamy-spot", "Foamy Spot", 2, 2, 300, [["Bathtub", 1], ["Dawning Dew Shampoo Basket", 1], ["Shelf", 1]]],
    ["workstation", "Workstation", 2, 3, 300, [["Table", 1], ["Seat", 1], ["Computer", 1]]],
    ["lotus-court", "Lotus Court", 2, 4, 300, [["Nelumbra Sofa", 1], ["Nelumbra Scroll Stand", 1], ["Nelumbra Tea Table", 1], ["Nelumbra Floor Lamp", 1]]],
    ["breezy-haven", "Breezy Haven", 2, 4, 300, [["Baridi Loveseat", 1], ["Baridi Credenza", 1], ["Baridi Woven Armchair", 1], ["Baridi Woven Round Table", 1]]],
    ["stargazing-site", "Stargazing Site", 2, 3, 300, [["Table", 1], ["Quill Pen & Astrology Book", 1], ["Planette Globe", 1], ["Stargazer Telescope", 1]]],
    ["transit-stop", "Transit Stop", 2, 5, 300, [["Stop Info Board", 1], ["Red Vending Machine", 1], ["Bus Shelter", 1], ["Laneway Iron Trash Can", 1]]],
    ["autumn-barnyard", "Autumn Barnyard", 2, 4, 300, [["Grainharvester's Silo", 1], ["Autumn Reed Thicket", 1], ["Giant Crop Fair Statue", 1]]],
    ["construction-site", "Construction Site", 3, 4, 400, [["Construction Barrier", 2], ["Construction Planks", 1], ["Construction Sand Pile", 1], ["Construction Material Pile", 1], ["Construction Rack", 1]]],
    ["anchor-day-retreat", "Anchor Day Retreat", 3, 3, 400, [["Pink Bunny Bean Bag", 1], ["Coo-Cheep Standing Microphone", 1], ["Frosted Ivy Potted Plant", 1], ["Rattan Basket", 1]]],
    ["supermarket", "Supermarket", 3, 4, 400, [["Supermarket Freezer", 1], ["Supermarket Beverage Cooler", 1], ["Supermarket Checkout Counter", 1], ["Supermarket Cash Register", 1], ["Supermarket Basket Stand", 1], ["Supermarket Self-Checkout Machine", 1]]],
    ["birthday-party-spot", "Birthday Party Spot", 1, 3, 200, [["Maizeglow Round Table", 1], ["Birthday Cake", 1], ["Spring Bloom Round Chair", 1], ["Colorful Balloon Set #1", 1]]],
    ["blossom-patch", "Blossom Patch", 1, 3, 200, [["White Flower Plant", 1], ["Purple Flower Plant", 1], ["Red Flower Plant", 1]]]
  ],
  // Wild plants (Plants > Wild) that count as a Tree; every other wild plant is a Shrub (the owner's call).
  trees: ["Fir", "Apple Tree", "Bamboo", "Plum Tree", "Hexian Flower Tree", "Taffean Flower Tree", "Baobab Tree", "Dragon Blood Tree",
    "Mango Tree", "Avocado Tree", "Cactus", "Welcoming Pine"],
  levels: {
    1: ["Apprentice Decorator", "Unlock Vignette"],
    2: ["Aspiring Decorator", "Discover new Vignettes"],
    3: ["Skilled Decorator", "Discover new Vignettes"],
    4: ["Rising Tastemaker", "Unlock Blueprint"],
    5: ["Aesthetic Pioneer", "Unlock Blueprint customization and saving · Discover new Vignettes"],
    6: ["Avant-Garde Prodigy", "Discover new Vignettes"],
    7: ["Brilliant Art Icon", "Increase Blueprint customization and saving limits"],
    8: ["Master Scenecrafter", "Increase Blueprint customization and saving limits · Discover new Vignettes"],
    9: ["Grandmaster of Art", "Increase Blueprint customization and saving limits"]
  },
  need: { 6: 10 },
  // Decorating level rewards (owner's game screens, Dec 2026): [kind, furniture slug or null, name]. "?" = not known yet.
  rewards: {
    2: ["card", "spring-meadow-patch", "Spring Meadow Patch"], 3: ["card", "rounded-wooden-stand", "Rounded Wooden Stand"],
    4: ["card", "breezy-bloom-dining-table", "Breezy Bloom Dining Table"], 5: ["card", "good-eats-lightbox-sign", "Good Eats Lightbox Sign"],
    6: ["card", "pepper-streetlamp", "Pepper Streetlamp"], 7: ["?"], 8: ["?"], 9: ["title", null, "Grandmaster"]
  }
};
