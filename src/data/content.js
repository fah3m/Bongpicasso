/**
 * Static site content (not edited from the admin panel).
 * Moved verbatim out of products.js so that file only deals with pieces.
 * If you later want an admin editor for notes, move workshopNotes into
 * notes.json using the same pattern as products.json.
 */

export const editorialStyling = {
  caption: "Editorial styling study — Agni jacket (from styling board)",
  views: [
    {
      id: "portrait",
      label: "Portrait",
      src: "/img/agni-editorial-portrait.webp",
      width: 380,
      height: 472,
      alt: "Editorial styling portrait wearing the black leather Agni jacket with flame-painted collar and red tinted glasses",
    },
    {
      id: "back",
      label: "Back view",
      src: "/img/agni-editorial-back.webp",
      width: 314,
      height: 492,
      alt: "Editorial rear view of the Agni painted leather jacket styled in dark studio lighting",
    },
  ],
};

export const processSteps = [
  {
    step: "01",
    title: "Sketch",
    copy: "Chalk geometry and motif proportion are ruled directly onto paper templates before hide is touched.",
    image: null,
    caption: "01 Sketch — plain studio table photo pending",
    alt: "Chalk grid and motif sketch ruled on kraft pattern paper beside leatherworking dividers",
  },
  {
    step: "02",
    title: "Cut",
    copy: "Full-grain buffalo or goat panels are cut by hand knife and skived cleanly along seam allowances.",
    image: "/img/theyyam-shoulder.webp",
    imgWidth: 258,
    imgHeight: 414,
    caption: "02 Cut — stitched shoulder panel",
    alt: "Close-up of ribbed mahogany leather shoulder panels and double-stitched seam allowances",
  },
  {
    step: "03",
    title: "Paint",
    copy: "Flexible acrylic leather pigment is laid in thin coats so brushwork bends with the hide without flaking.",
    image: "/img/theyyam-pattern.webp",
    imgWidth: 320,
    imgHeight: 414,
    caption: "03 Paint — freehand brushwork",
    alt: "Close-up of hand-painted crimson and cream brushwork over dark leather grain",
  },
  {
    step: "04",
    title: "Stud",
    copy: "Every hole is awl-punched by hand and chandi nickel or brass studs are peened down over an iron anvil.",
    image: "/img/indra-collar.webp",
    imgWidth: 326,
    imgHeight: 422,
    caption: "04 Stud — hand-set hardware",
    alt: "Close-up of metal pyramid and cone studs set along a quilted leather collar and shoulder",
  },
];

export const workshopNotes = [
  {
    id: "acrylic-over-hide",
    date: "Placeholder note · 01",
    title: "Why thin acrylic coats hold better on moving leather",
    excerpt:
      "Heavy single-pass paint cracks at the elbow. Four thin layers move with the grain.",
    image: "/img/agni-chest.webp",
    imgWidth: 242,
    imgHeight: 498,
    alt: "Close-up of hand-painted Devanagari lettering and metal zipper pull on grained black leather",
  },
  {
    id: "crediting-motifs",
    date: "Placeholder note · 02",
    title: "Naming Theyyam, Kolam, and Kalamkari cleanly",
    excerpt:
      "Every motif cites the craft lineage it draws from, and sacred imagery never touches footwear.",
    image: "/img/theyyam-face.webp",
    imgWidth: 330,
    imgHeight: 414,
    alt: "Close-up of the painted Theyyam face motif and beaded border on dark mahogany hide",
  },
  {
    id: "stud-spacing",
    date: "Placeholder note · 03",
    title: "Hand-punching stud spacing along a curved lapel",
    excerpt:
      "Dividers set 18mm intervals so rivets sit square to the stitched edge without puckering hide.",
    image: "/img/theyyam-collar.webp",
    imgWidth: 274,
    imgHeight: 414,
    alt: "Close-up of metal snap studs and collar zip hardware along curved mahogany leather",
  },
  {
    id: "burnished-edges",
    date: "Placeholder note · 04",
    title: "Beeswax edge burnishing on 4mm harness straps",
    excerpt:
      "Raw strap edges are bevelled, damped, and slicked with wood until the fibres seal.",
    image: null,
    alt: "Wooden edge slicker resting beside a burnished dark bridle leather belt edge",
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
];
