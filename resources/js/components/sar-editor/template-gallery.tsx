import { useState } from 'react';
import { SarTemplate } from '@/types/sar';
import { cn } from '@/lib/utils';

type TemplateCategory = 'modern' | 'minimal' | 'classic';

/**
 * Gallery component that displays SAR templates grouped by their layout category.
 * All data comes from the `templates` prop – no hard‑coded example values.
 * Empty fields are omitted automatically.
 */
export function TemplateGallery({
  templates,
  onTemplateSelect,
}: {
  templates: SarTemplate[];
  onTemplateSelect: (template: SarTemplate) => void;
}) {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory>('modern');

  // Determine the category from a template's layoutKey.
  const getCategoryFromLayoutKey = (layoutKey: string): TemplateCategory => {
    switch (layoutKey) {
      case 'infographic-modern':
        return 'modern';
      case 'infographic-minimal':
        return 'minimal';
      default:
        return 'classic';
    }
  };

  // Group templates by inferred category.
  const categorizedTemplates: Record<TemplateCategory, SarTemplate[]> = {
    modern: [],
    minimal: [],
    classic: [],
  };
  templates.forEach((tpl) => {
    const cat = getCategoryFromLayoutKey(tpl.layoutKey) as TemplateCategory;
    categorizedTemplates[cat].push(tpl);
  });

  const filteredTemplates = categorizedTemplates[activeCategory] || [];

  return (
    <div className="space-y-4">
      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {(['modern', 'minimal', 'classic'] as TemplateCategory[]).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors',
              activeCategory === cat
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Templates grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredTemplates.map((template) => (
          <div
            key={template.id}
            onClick={() => onTemplateSelect(template)}
            className="group cursor-pointer overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg"
          >
            {/* Swatch preview – uses theme colors instead of an image */}
            <div className="relative flex aspect-[4/3] items-center justify-center gap-2 bg-muted p-6">
              <div className="flex items-center justify-center gap-2">
                <div
                  className="size-8 rounded-full border border-black/10"
                  style={{ backgroundColor: template.themeConfig.primary }}
                />
                <div
                  className="size-8 rounded-full border border-black/10"
                  style={{ backgroundColor: template.themeConfig.pill }}
                />
                <div
                  className="size-8 rounded-full border border-black/10"
                  style={{ backgroundColor: template.themeConfig.sec1_bg }}
                />
                <div
                  className="size-8 rounded-full border border-black/10"
                  style={{ backgroundColor: template.themeConfig.sec2_bg }}
                />
              </div>
              {template.isDefault && (
                <div className="absolute top-2 right-2 rounded bg-primary px-2 py-1 text-xs text-primary-foreground">
                  Default
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-2 p-4">
              <h3 className="truncate text-sm font-semibold">{template.formTitle}</h3>
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {template.description || 'รายงาน SAR Infographic'}
              </p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="capitalize">{activeCategory}</span>
                <span>•</span>
                <span>{template.layoutKey.replace('infographic-', '')} Layout</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {filteredTemplates.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          ไม่มีเทมเพลตในหมวดหมู่นี้
        </div>
      )}
    </div>
  );
}
