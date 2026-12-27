export type CatalogueVariantShape = {
  variant_name: string;
  attributes?: Record<string, unknown> | null;
};

/**
 * The first catalogue seed used generic labels such as "Small size" and
 * "Per pack" as if they were real pack variants. Keep these out of
 * consumer selection and price reporting until exact market pack details
 * have been verified. Specific named brands, varieties and measured packs
 * remain selectable.
 */
export function isSpecificCatalogueVariant(variant: CatalogueVariantShape): boolean {
  const name = variant.variant_name.trim().toLowerCase();
  const genericLabels = new Set(['per pack', 'per item', 'small size', 'medium size', 'large size']);
  if (genericLabels.has(name)) return false;
  if (typeof variant.attributes?.size_label === 'string' && /^(small|medium|large)$/i.test(variant.attributes.size_label.trim())) return false;
  return true;
}
