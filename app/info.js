// Species field content. DRAFT: written from published sources, not yet reviewed by a mycologist.
window.INFO = {
  chanterelle: {
    level: 'care', levelText: 'Take care: one poisonous lookalike',
    checks: [
      'Underneath: blunt, forking ridges that run down onto the stem. Not sharp, blade-like gills.',
      'Growing out of the ground, usually under coast live oak. Not out of a stump or log.',
      'Pale inside when you tear the stem.',
      'One or a few together, not a big tight bouquet.'
    ],
    lookalikes: [
      { name: "Western jack-o'-lantern", bad: true, tell: 'Sharp true gills, grows in big clusters from stumps or buried roots, orange all the way through the stem. Poisonous.' }
    ],
    where: 'Under coast live oaks, in the leaf litter. On the Central Coast, finds pick up after the first big rains and peak around the end of December.',
    picking: "Cut at the base and brush the dirt off right there. Chanterelles hold onto soil, and it's much easier to clean them in the field."
  },
  black_trumpet: {
    level: 'easy', levelText: 'Beginner-friendly: hard to spot, easy to ID',
    checks: [
      'Dark grey to black, shaped like a funnel or a little trumpet.',
      'Underneath is smooth or faintly wrinkled. No gills.',
      'Hollow all the way down.',
      'Usually in tight clusters on the ground under tanoak, live oak or madrone.'
    ],
    lookalikes: [
      { name: 'No poisonous lookalikes commonly reported', bad: false, tell: 'The challenge is seeing them. They blend into dark leaf litter, so when you find one, stop and look carefully around it.' }
    ],
    where: 'Mixed woods with tanoak, coast live oak and madrone, often in mossy, shady spots. A winter and spring mushroom here.',
    picking: 'Pinch or cut them off at the base. They hold grit in the funnel, so split them lengthwise at home to rinse them.'
  },
  hedgehog: {
    level: 'easy', levelText: 'Beginner-friendly: no poisonous lookalikes',
    checks: [
      'Underneath: soft, pale spines or "teeth" hanging down. Not gills, not a sponge of pores.',
      'The spines rub off easily with a finger.',
      'Cream to pale orange cap, often lumpy, with an off-center stem.',
      'Growing from the ground, not from wood.'
    ],
    lookalikes: [
      { name: 'Chanterelles', bad: false, tell: 'Similar colour and habitat, but ridges underneath instead of teeth. Also edible.' },
      { name: "Lion's mane", bad: false, tell: 'Sometimes also called "hedgehog," but it grows on wood and has no cap at all.' }
    ],
    where: 'On the ground in mixed forest, often with oaks and conifers. Records are thin on the Central Coast, so treat the ratings here as a starting point.',
    picking: 'Cut at the base. Brush the spines off before cooking if they are full of dirt.'
  },
  lions_mane: {
    level: 'easy', levelText: 'Beginner-friendly: no poisonous lookalikes',
    checks: [
      'A white, shaggy ball of hanging spines, like icicles. No cap, no gills.',
      'Growing out of wood: a dead or wounded tree, log or stump, often oak.',
      'One solid lump with long spines. Branched, coral-like relatives are different species.',
      'White when fresh. Yellow or brown means it is past its best.'
    ],
    lookalikes: [
      { name: 'Other Hericium species (comb tooth, bear’s head)', bad: false, tell: 'Branched instead of one ball. Also edible, but not lion’s mane.' }
    ],
    where: "On oak and tanoak, sometimes high up a trunk. It often comes back to the same tree year after year, so note where you saw it.",
    picking: "Cut it from the wood and leave some behind. Don't wash it, because it soaks up water like a sponge. Brush it clean instead."
  },
  king_bolete: {
    level: 'care', levelText: 'Take care: some boletes make people sick',
    checks: [
      'Underneath is a sponge of tiny pores, not gills.',
      'Pores are white when young, turning yellow then olive with age.',
      'Pores and flesh do not turn blue when you press or cut them.',
      'A white, net-like pattern on the top of the stem.'
    ],
    lookalikes: [
      { name: 'Red-pored boletes', bad: true, tell: 'Red or orange pores that bruise blue. Leave every red-pored bolete alone.' },
      { name: 'Webcaps (Cortinarius)', bad: true, tell: 'Similar shape and colour from above, but they have gills underneath. Always flip it over.' }
    ],
    where: 'The California king grows mostly with pines, especially Monterey and Bishop pine. The queen bolete prefers mixed hardwood-conifer woods and shows up soon after the fall rains.',
    picking: 'Cut at the base and check for worm holes right away. Kings are often full of fly larvae, so slice them in the field and leave the wormy ones.'
  },
  morel: {
    level: 'care', levelText: 'Take care: poisonous false morels exist',
    checks: [
      'Cap covered in deep pits and ridges, like a honeycomb.',
      'Cut it in half lengthwise: hollow from the tip of the cap to the base of the stem.',
      'The cap is attached to the stem, not hanging free like a skirt.',
      'Always cook morels thoroughly. Raw morels make people sick.'
    ],
    lookalikes: [
      { name: 'False morels (Gyromitra)', bad: true, tell: 'Brain-like, wrinkled or saddle-shaped lobes instead of pits, and chambered or cottony inside. Toxic.' },
      { name: 'Verpa', bad: true, tell: 'Cap hangs free from the stem like a thimble, and the stem is stuffed with cotton.' }
    ],
    where: 'Wild morels are mostly a spring mushroom of higher, cooler mountains. They are uncommon on the Central Coast, so this map leans on the rest of California.',
    picking: 'Cut at the base and slice one open on the spot to check that it is hollow. Carry them in a basket, not a plastic bag.'
  }
};
window.FIRST_TRIP = {
  bring: ['A small knife', 'A basket or mesh bag (not plastic)', 'Wax paper or paper bags to keep each kind separate', 'A brush for dirt', 'Water, layers and a charged phone'],
  rules: [
    "Only take what you're confident about, and keep each kind in its own bag. If a poisonous one gets mixed in with the rest, throw out the whole batch.",
    "If you're not sure what something is, bring the whole mushroom, base and all. That's often the part an expert needs to see.",
    "Take only what you'll eat, and leave plenty behind. Step lightly; trampling hurts next year's crop.",
    "Before eating anything, get it checked in person. A local mycological society ID table is the best place to learn."
  ]
};
