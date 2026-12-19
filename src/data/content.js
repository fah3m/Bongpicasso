/**
 * Static site content (not edited from the admin panel).
 * Moved verbatim out of products.js so that file only deals with pieces.
 * If you later want an admin editor for notes, move workshopNotes into
 * notes.json using the same pattern as products.json.
 *
 * All image paths are empty on purpose. Fill in each `src` / `image`
 * when the real photos are ready.
 */

export const editorialStyling = {
  caption: "Editorial styling study (placeholder)",
  views: [
    {
      id: "portrait",
      label: "Portrait",
      src: "",
      width: 380,
      height: 472,
      alt: "Placeholder 1",
    },
    {
      id: "back",
      label: "Back view",
      src: "",
      width: 314,
      height: 492,
      alt: "Placeholder 2",
    },
  ],
};

export const processSteps = [
  {
    step: "01",
    title: "Sketch",
    copy: "Chalk geometry and motif proportion are ruled directly onto paper templates before hide is touched.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    caption: "01 Sketch",
    alt: "Placeholder 3",
  },
  {
    step: "02",
    title: "Cut",
    copy: "Full-grain buffalo or goat panels are cut by hand knife and skived cleanly along seam allowances.",
    image: "",
    imgWidth: 258,
    imgHeight: 414,
    caption: "02 Cut",
    alt: "Placeholder 4",
  },
  {
    step: "03",
    title: "Paint",
    copy: "Flexible acrylic leather pigment is laid in thin coats so brushwork bends with the hide without flaking.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    caption: "03 Paint",
    alt: "Placeholder 5",
  },
  {
    step: "04",
    title: "Stud",
    copy: "Every hole is awl-punched by hand and chandi nickel or brass studs are peened down over an iron anvil.",
    image: "",
    imgWidth: 326,
    imgHeight: 422,
    caption: "04 Stud",
    alt: "Placeholder 6",
  },
];

export const workshopNotes = [
  {
    id: "pigment-mixing",
    date: "Placeholder note · 01",
    title: "Mixing sindoor red and haldi yellow from a small palette",
    excerpt:
      "Three base pigments and a jar of medium cover every colour on the bench, so repeat orders match.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    alt: "Placeholder 7",
  },
  {
    id: "hide-selection",
    date: "Placeholder note · 02",
    title: "Choosing a hide: buffalo for jackets, goat for small goods",
    excerpt:
      "Buffalo holds heavy studding on a jacket body. Goat stays supple enough for card sleeves and pouches.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    alt: "Placeholder 8",
  },
  {
    id: "kolam-geometry",
    date: "Placeholder note · 03",
    title: "Ruling a Kolam grid before the first brush stroke",
    excerpt:
      "Dots go down first in chalk, then a single unbroken line loops around them. Nothing is traced twice.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    alt: "Placeholder 9",
  },
  {
    id: "care-guide",
    date: "Placeholder note · 04",
    title: "Caring for painted leather between wears",
    excerpt:
      "Wipe with a dry cloth, keep it off radiators, and rest it on a wide hanger. Skip leather soap on painted panels.",
    image: "",
    imgWidth: 320,
    imgHeight: 414,
    alt: "Placeholder 10",
  },
];

export const craftCredentials = [
  {
    marker: "[1]",
    heading: "How each piece is made",
    stat: 14,
    unit: "hours",
    label: "Average brushwork and setting time per jacket (studio estimate)",
    detail:
      "Measured from chalk layout through four sealed pigment coats and hand-peened hardware.",
  },
  {
    marker: "[2]",
    heading: "What it is made of",
    stat: 64,
    unit: "studs",
    label:
      "Hand-set chandi nickel or cast brass rivets on a full jacket (placeholder spec)",
    detail:
      "Set through 1.4mm buffalo hide or 4mm bridle leather with zero synthetic backing.",
  },
  {
    marker: "[3]",
    heading: "How the colour is sealed",
    stat: 4,
    unit: "coats",
    label: "Thin pigment layers on every painted panel (placeholder spec)",
    detail:
      "Each coat is dried overnight and flexed by hand before the next one goes on.",
  },
  {
    marker: "[4]",
    heading: "How long a commission takes",
    stat: 6,
    unit: "weeks",
    label:
      "Typical turnaround from agreed design to delivery (placeholder estimate)",
    detail:
      "Made in a home studio in Bournemouth, one piece at a time, so the queue stays short.",
  },
];
