import { BlockRenderer } from "@/components/cms/Blocks";

export function CmsPage({ page }) {
  const sections = [...(page?.sections || [])]
    .filter((section) => section.is_enabled !== false)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  if (!sections.length) {
    return (
      <div className="container-x py-20 text-center text-sm text-muted-foreground">
        На этой странице пока нет блоков.
      </div>
    );
  }

  return (
    <div className="pb-4">
      {sections.map((section) => {
        const blocks = [...(section.blocks || [])]
          .filter((block) => block.is_enabled !== false)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        return (
          <section key={section.id} className="container-x mt-14 first:mt-10">
            {section.title && (
              <h2 className="mb-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {section.title}
              </h2>
            )}
            <div className="space-y-10">
              {blocks.map((block) => (
                <BlockRenderer key={block.id} block={block} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}