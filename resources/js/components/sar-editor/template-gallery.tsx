import { useState } from 'react';
import { TemplateInfo, TemplateCategory, SarLayoutKey, SarThemeConfig } from '@/types/sar';

export function TemplateGallery({
    onTemplateSelect,
}: {
    onTemplateSelect: (template: TemplateInfo) => void;
}) {
    const [activeCategory, setActiveCategory] = useState<TemplateCategory>('modern');

    const templates: TemplateInfo[] = [
        // Modern Templates
        {
            id: 1,
            name: 'Modern Professional',
            category: 'modern',
            thumbnail: '/templates/modern-professional.png',
            description: 'Professional layout with clean lines and modern typography',
            layoutKey: 'infographic-modern',
            themeConfig: {
                primary: '#2563eb',
                pill: '#dbeafe',
                pill_text: '#1e40af',
                sec1_bg: '#f8fafc',
                sec2_bg: '#ffffff',
                sec3_bg: '#f1f5f9',
                sec4_bg: '#ffffff',
                sec5_bg: '#f8fafc',
                sec6_bg: '#ffffff',
                footer_credit: '#64748b',
            },
        },
        {
            id: 2,
            name: 'Modern Academic',
            category: 'modern',
            thumbnail: '/templates/modern-academic.png',
            description: 'Academic-focused design with scholarly aesthetics',
            layoutKey: 'infographic-modern',
            themeConfig: {
                primary: '#1e40af',
                pill: '#eff6ff',
                pill_text: '#1e3a8a',
                sec1_bg: '#ffffff',
                sec2_bg: '#f8fafc',
                sec3_bg: '#eff6ff',
                sec4_bg: '#ffffff',
                sec5_bg: '#f8fafc',
                sec6_bg: '#ffffff',
                footer_credit: '#1e40af',
            },
        },

        // Minimal Templates
        {
            id: 3,
            name: 'Minimal Clean',
            category: 'minimal',
            thumbnail: '/templates/minimal-clean.png',
            description: 'Clean and minimal design with focus on content',
            layoutKey: 'infographic-minimal',
            themeConfig: {
                primary: '#000000',
                pill: '#f5f5f5',
                pill_text: '#374151',
                sec1_bg: '#ffffff',
                sec2_bg: '#ffffff',
                sec3_bg: '#ffffff',
                sec4_bg: '#ffffff',
                sec5_bg: '#ffffff',
                sec6_bg: '#ffffff',
                footer_credit: '#9ca3af',
            },
        },
        {
            id: 4,
            name: 'Minimal White',
            category: 'minimal',
            thumbnail: '/templates/minimal-white.png',
            description: 'Pure white background with subtle accents',
            layoutKey: 'infographic-minimal',
            themeConfig: {
                primary: '#374151',
                pill: '#f9fafb',
                pill_text: '#4b5563',
                sec1_bg: '#ffffff',
                sec2_bg: '#ffffff',
                sec3_bg: '#ffffff',
                sec4_bg: '#ffffff',
                sec5_bg: '#ffffff',
                sec6_bg: '#ffffff',
                footer_credit: '#d1d5db',
            },
        },

        // Corporate Templates
        {
            id: 5,
            name: 'Corporate Blue',
            category: 'corporate',
            thumbnail: '/templates/corporate-blue.png',
            description: 'Professional corporate design with blue accents',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#1e3a8a',
                pill: '#dbeafe',
                pill_text: '#1e40af',
                sec1_bg: '#eff6ff',
                sec2_bg: '#ffffff',
                sec3_bg: '#dbeafe',
                sec4_bg: '#eff6ff',
                sec5_bg: '#dbeafe',
                sec6_bg: '#ffffff',
                footer_credit: '#1e3a8a',
            },
        },
        {
            id: 6,
            name: 'Corporate Navy',
            category: 'corporate',
            thumbnail: '/templates/corporate-navy.png',
            description: 'Navy blue corporate theme for formal presentations',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#1e293b',
                pill: '#f1f5f9',
                pill_text: '#334155',
                sec1_bg: '#f8fafc',
                sec2_bg: '#ffffff',
                sec3_bg: '#f1f5f9',
                sec4_bg: '#ffffff',
                sec5_bg: '#f8fafc',
                sec6_bg: '#ffffff',
                footer_credit: '#475569',
            },
        },

        // Academic Templates
        {
            id: 7,
            name: 'Academic Gold',
            category: 'academic',
            thumbnail: '/templates/academic-gold.png',
            description: 'Elegant academic design with gold accents',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#b45309',
                pill: '#fef3c7',
                pill_text: '#92400e',
                sec1_bg: '#fffbeb',
                sec2_bg: '#ffffff',
                sec3_bg: '#fef3c7',
                sec4_bg: '#fffbeb',
                sec5_bg: '#fef3c7',
                sec6_bg: '#ffffff',
                footer_credit: '#b45309',
            },
        },
        {
            id: 8,
            name: 'Academic Red',
            category: 'academic',
            thumbnail: '/templates/academic-red.png',
            description: 'Bold academic design with red accents for emphasis',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#dc2626',
                pill: '#fee2e2',
                pill_text: '#991b1b',
                sec1_bg: '#fef2f2',
                sec2_bg: '#ffffff',
                sec3_bg: '#fee2e2',
                sec4_bg: '#fef2f2',
                sec5_bg: '#fee2e2',
                sec6_bg: '#ffffff',
                footer_credit: '#dc2626',
            },
        },

        // Government Templates
        {
            id: 9,
            name: 'Government Official',
            category: 'government',
            thumbnail: '/templates/government-official.png',
            description: 'Official government document style with formal layout',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#166534',
                pill: '#dcfce7',
                pill_text: '#166534',
                sec1_bg: '#f0fdf4',
                sec2_bg: '#ffffff',
                sec3_bg: '#dcfce7',
                sec4_bg: '#f0fdf4',
                sec5_bg: '#dcfce7',
                sec6_bg: '#ffffff',
                footer_credit: '#166534',
            },
        },
        {
            id: 10,
            name: 'Government Blue',
            category: 'government',
            thumbnail: '/templates/government-blue.png',
            description: 'Government document with authoritative blue theme',
            layoutKey: 'infographic-classic',
            themeConfig: {
                primary: '#1e40af',
                pill: '#dbeafe',
                pill_text: '#1e3a8a',
                sec1_bg: '#eff6ff',
                sec2_bg: '#ffffff',
                sec3_bg: '#dbeafe',
                sec4_bg: '#eff6ff',
                sec5_bg: '#dbeafe',
                sec6_bg: '#ffffff',
                footer_credit: '#1e40af',
            },
        },

        // Premium Templates
        {
            id: 11,
            name: 'Premium Elegant',
            category: 'premium',
            thumbnail: '/templates/premium-elegant.png',
            description: 'Luxurious design with premium typography and effects',
            layoutKey: 'infographic-modern',
            themeConfig: {
                primary: '#7c3aed',
                pill: '#ede9fe',
                pill_text: '#6b21a8',
                sec1_bg: '#faf5ff',
                sec2_bg: '#ffffff',
                sec3_bg: '#ede9fe',
                sec4_bg: '#faf5ff',
                sec5_bg: '#ede9fe',
                sec6_bg: '#ffffff',
                footer_credit: '#7c3aed',
            },
        },
        {
            id: 12,
            name: 'Premium Gradient',
            category: 'premium',
            thumbnail: '/templates/premium-gradient.png',
            description: 'Modern gradient backgrounds with premium feel',
            layoutKey: 'infographic-modern',
            themeConfig: {
                primary: '#8b5cf6',
                pill: '#f3e8ff',
                pill_text: '#7c3aed',
                sec1_bg: '#f5f3ff',
                sec2_bg: '#ffffff',
                sec3_bg: '#ede9fe',
                sec4_bg: '#f5f3ff',
                sec5_bg: '#ede9fe',
                sec6_bg: '#ffffff',
                footer_credit: '#8b5cf6',
            },
        },
    ];

    const filteredTemplates = templates.filter((t) => t.category === activeCategory);

    return (
        <div className="space-y-4">
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2">
                {(['modern', 'minimal', 'corporate', 'academic', 'government', 'premium'] as TemplateCategory[]).map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={cn(
                            'px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors',
                            activeCategory === cat
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-muted-foreground hover:bg-muted/80',
                        )}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Templates Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredTemplates.map((template) => (
                    <div
                        key={template.id}
                        onClick={() => onTemplateSelect(template)}
                        className="group cursor-pointer rounded-xl border bg-card overflow-hidden hover:shadow-lg transition-shadow"
                    >
                        {/* Thumbnail */}
                        <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                            <img
                                src={template.thumbnail}
                                alt={template.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            {template.isDefault && (
                                <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                                    Default
                                </div>
                            )}
                        </div>

                        {/* Info */}
                        <div className="p-3 space-y-2">
                            <h3 className="font-semibold text-sm truncate">
                                {template.name}
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                                {template.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State */}
            {filteredTemplates.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                    No templates available in this category.
                </div>
            )}
        </div>
    );
}
