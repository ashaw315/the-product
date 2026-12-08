// The stamps the product wears on its pages, with what each one means and the
// page it appears on. The legend and the reach table both read this list.
export type Stamp = { slug: string; name: string; meaning: string; page: string };

export const STAMPS: Stamp[] = [
  {
    slug: "built",
    name: "Built",
    meaning: "The work that has shipped and works on the live site.",
    page: "Homepage, in the first line beneath the headline",
  },
  {
    slug: "still-building",
    name: "Still building",
    meaning: "The part of the product that is still in progress.",
    page: "Homepage, beside the building stamp",
  },
  {
    slug: "deprecated",
    name: "Deprecated",
    meaning: "A surface a newer update has replaced. The original stays as the record.",
    page: "Homepage, beneath each update it has been replaced by",
  },
  {
    slug: "update",
    name: "Update",
    meaning: "A change that replaces earlier work, labelled with its sprint and department.",
    page: "Homepage, over the stamp it changes",
  },
];
