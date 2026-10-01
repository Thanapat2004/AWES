import { Fragment } from 'react';

/** Renders plain config text, turning **x** into bold (no HTML in the config). */
export function RichText({ text }: { text: string }) {
    return (
        <>
            {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
                part.startsWith('**') && part.endsWith('**') ? (
                    <strong key={i} className="font-semibold text-foreground">
                        {part.slice(2, -2)}
                    </strong>
                ) : (
                    <Fragment key={i}>
                        {part.replace(/\*([^*]+)\*/g, '$1')}
                    </Fragment>
                ),
            )}
        </>
    );
}
