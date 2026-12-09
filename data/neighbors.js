// Neighbors: Bond, Journey and Keepsakes, read from the owner's Starcove screens (Dec 2026).
// Birthdays, gifts, roles and Archiboo costs are filled in from NiaDB (used with permission).
// Rewards: "flower" = the Journey reward currency, "coin" = gold coins, "sprout" = Lucasprouts.
window.PP_NEIGHBORS = {
  // Bond level -> title shown in Starcove
  bondTitle: { 1: "Familiar Face", 2: "Familiar Face", 3: "Like-Minded Buddy", 4: "Like-Minded Buddy", 5: "Like-Minded Buddy",
    6: "Heartfelt Bond", 7: "Heartfelt Bond", 8: "Kindred Soul" },
  // What reaching each Bond level unlocks
  bondUnlock: { 2: "Meet anytime", 3: "Invite to move in", 4: "Group photos", 5: "Suggest outfits",
    6: "Homi Decor · personal perk", 7: "Invite out", 8: "A title" },
  bondMax: 8,
  // Journey branches every Neighbor has: [goal, reward amount, reward kind]
  journey: [
    { key: "gifts", label: "Gifts", task: "Give {n} gifts to {name}", titles: ["A Token of Care", "A Lovely Touch", "Made for You"], steps: [[2, 100, "flower"], [20, 300, "flower"], [50, 10, "sprout"]] },
    { key: "requests", label: "Neighbor requests", task: "Complete {name}'s Neighbor requests {n} times", titles: ["Glad to Help", "Attentive Helper", "Wholehearted Support"], steps: [[2, 100, "flower"], [20, 300, "flower"], [50, 10, "sprout"]] },
    { key: "chats", label: "Chats", task: "Start {n} chats with {name}", titles: ["Instant Connection", "Share Everything", "Heartfelt Talks", "Heart-to-Heart", "Kindred Spirits"], steps: [[10, 100, "flower"], [30, 200, "flower"], [50, 200, "flower"], [100, 400, "flower"], [150, 10, "sprout"]] },
    { key: "islet", label: "Land on an Islet together", task: "Land on an Islet with {name} {n} times", titles: ["Side by Side", "Step by Step", "Together as One"], steps: [[3], [20, 300, "flower"], [50, 10, "sprout"]] }
  ],
  // Keepsakes: 11 steps, each needs the one before. Item steps are the Neighbor's own pieces.
  keepsakes: [[200, "coin0"], ["item"], [10, "sprout"], ["reaction"], [10, "sprout"], [400, "coin"], ["item"],
    [400, "coin"], [10, "sprout"], [10, "sprout"], ["luca"]],
  list: [
    { slug: "harpeno", name: "Harpeno", galaxy: "taffeh",
      own: { label: "Answer his quiz", task: "Answer Harpeno's quiz {n} times", titles: ["Learner Driver", "Seasoned Driver", "Ace Driver"], steps: [[3, 100, "flower"], [20, 300, "flower"], [50, 10, "sprout"]] },
      luca: [null, "A feather-shaped constellation in your sky."], cost: [0, 32], birthday: "12-07", loved: ["Harborlight Signal Mood Light","Carapulcra Stew","Harborlight Charging Bookcase","EV Charging Station"], liked: [], bff: "Route Patrol BFF Outfit" },
    { slug: "yunguo", name: "Yunguo", galaxy: "hexia",
      own: { label: "Harvest crops in her Crop Garden", task: "Harvest {n} crops in Yunguo's Crop Garden", titles: ["Green Thumb", "Fruitful Bounty", "Bumper Harvest"], steps: [[10, 100, "flower"], [50, 300, "flower"], [300, 10, "sprout"]] },
      luca: ["Bamboo Brooks", "Fills the planet's rivers with bamboo leaves."], cost: [0, 32], birthday: "09-19", loved: ["Granny's Veggie Fried Rice","Bamboo Apple Slushie","Apple","Bamboo Log"], liked: [], bff: "Abundant Harvest BFF Outfit" },
    { slug: "isaki", name: "Isaki", galaxy: "hexia",
      own: { label: "Beetle battles", task: "Complete {n} beetle battles with Isaki", titles: ["Beetle Battle Initiate", "Beetle Trainer", "Master Battle Beetle Trainer"], steps: [[3, 100, "flower"], [20, 300, "flower"], [50, 10, "sprout"]] },
      luca: ["Pawprint Sigil", "Paw-shaped stars in the planet's sky."], cost: [0, 32], birthday: "07-22", loved: ["Kabuto Beetle","Rustic Dog House","Golden Daikabutomaru Statue","Kabuto Rice Bun"], liked: [], bff: "Sproutling BFF Outfit" },
    { slug: "manna", name: "Manna", galaxy: "hexia",
      own: { label: "Spar in Wing Chun", task: "Spar in Wing Chun with Manna {n} times", titles: ["Martial Arts Novice", "Respected Master", "Living Legend"], steps: [[3, 100, "flower"], [20, 300, "flower"], [50, 10, "sprout"]] },
      luca: ["Wing Chun Flow", "Crimson petals across the planet's rivers."], cost: [0, 32], birthday: "02-22", loved: ["Peach Grove Master Wooden Dummy","Peach Grove Master Plum Blossom Poles","Professional Projector"], liked: [] },
    // From NiaDB (meowdb.com, used with permission), Dec 2026.
    { slug: "tika", name: "Tika", galaxy: "taffeh", own: null,
      luca: null, cost: [0, 32], birthday: "08-16", loved: ["Avocado","Chic Black Cat-Eye Sunglasses","Fruit Fiesta Donut","Avocuddle Experimental Planter Box"], liked: [] },
    { slug: "heyu", name: "Heyu", galaxy: "hexia", own: null,
      luca: [null, "Turns your planet's clouds into cranes."], cost: [0, 32], birthday: "02-15", loved: ["Crane of Longevity Calligraphy Set","Di San Xian","Leisurely Pause Tea Stove"], liked: [] },
    { slug: "dorjelang", name: "Dorjelang", galaxy: "hexia", own: null,
      luca: [null, "Turns your planet's cliffs rosy pink."], cost: [0, 32], birthday: "05-02", loved: ["Caterpillar Fungus Herbal Remedy","Cloudherder's Hatmaking Chest"], liked: [], bff: "Yakgenuity BFF Outfit" },
    { slug: "msafiri", name: "Msafiri", galaxy: "taffeh", own: null,
      luca: null, cost: [0, 32], birthday: "08-08", loved: ["Grainharvester's Haystacks","Yellowbloom Potted Cactus","Handmade Tabby Cat Plushie","Sunny Orange Sneakers","Golden Savanna Tumbleweed"], liked: [], bff: "Sandfarer BFF Outfit" },
    { slug: "medowlyn", name: "Medowlyn", galaxy: "norvan", own: null,
      luca: [null, "Sheep-shaped clouds over your planet."], cost: [0, 32], birthday: "07-05", loved: ["Wildgrass","Sleepymoon Nightgown","Cloudlet Cookies","Fluffy Clouds Plushie"], liked: [], bff: "Cotton Clouds BFF Outfit" },
    { slug: "rebella", name: "Rebella", galaxy: "norvan", own: null,
      luca: [null, "Gray cliffs set with gemstones."], cost: [0, 32], birthday: "02-09", loved: ["Goldflux Ore","BBQ Meatshrooms"], liked: [], bff: "Ripped by Design BFF Outfit" }
  ],
  // Where the owner stood on 9 Dec 2026 (used once, when the app first opens with Neighbors).
  start: {
    archiboos: 39,
    people: {
      harpeno: { met: true, lives: true, bond: 4, keep: 1, j: { gifts: 2 } },
      yunguo: { met: true, lives: true, bond: 5, keep: 1, j: { gifts: 2, requests: 2, chats: 5, islet: 11 } },
      isaki: { met: true, lives: true, bond: 4, keep: 1, j: { gifts: 2, islet: 3 } },
      manna: { met: true, lives: false, bond: 1, keep: 1, j: {} }
    }
  }
};
