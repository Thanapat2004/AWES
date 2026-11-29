import { useState, useCallback, useMemo } from 'react';
import type { VisualElement } from '@/types/sar';

export function useVisualEditor(initialElements: VisualElement[]) {
    const [elements, setElements] = useState<VisualElement[]>(initialElements);
    const [history, setHistory] = useState<VisualElement[][]>([
        initialElements,
    ]);
    const [historyIndex, setHistoryIndex] = useState(0);

    const updateElements = useCallback(
        (
            newElements:
                | VisualElement[]
                | ((prev: VisualElement[]) => VisualElement[]),
        ) => {
            setElements((prev) => {
                const next =
                    typeof newElements === 'function'
                        ? newElements(prev)
                        : newElements;

                // Add to history
                const newHistory = history.slice(0, historyIndex + 1);
                newHistory.push(next);
                if (newHistory.length > 50) newHistory.shift(); // Limit history

                setHistory(newHistory);
                setHistoryIndex(newHistory.length - 1);

                return next;
            });
        },
        [history, historyIndex],
    );

    const undo = useCallback(() => {
        if (historyIndex > 0) {
            const nextIndex = historyIndex - 1;
            setHistoryIndex(nextIndex);
            setElements(history[nextIndex]);
        }
    }, [history, historyIndex]);

    const redo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            const nextIndex = historyIndex + 1;
            setHistoryIndex(nextIndex);
            setElements(history[nextIndex]);
        }
    }, [history, historyIndex]);

    const addElement = useCallback(
        (element: Omit<VisualElement, 'id' | 'zIndex'>) => {
            const id = `new-${Date.now()}`;
            const zIndex =
                elements.length > 0
                    ? Math.max(...elements.map((e) => e.zIndex)) + 1
                    : 1;
            updateElements([
                ...elements,
                { ...element, id, zIndex } as VisualElement,
            ]);
        },
        [elements, updateElements],
    );

    const removeElement = useCallback(
        (id: string | number) => {
            updateElements(elements.filter((e) => e.id !== id));
        },
        [elements, updateElements],
    );

    const updateElementStyle = useCallback(
        (id: string | number, style: Partial<VisualElement['style']>) => {
            updateElements(
                elements.map((e) =>
                    e.id === id ? { ...e, style: { ...e.style, ...style } } : e,
                ),
            );
        },
        [elements, updateElements],
    );

    const updateElementContent = useCallback(
        (id: string | number, content: any) => {
            updateElements(
                elements.map((e) =>
                    e.id === id
                        ? { ...e, content: { ...e.content, ...content } }
                        : e,
                ),
            );
        },
        [elements, updateElements],
    );

    return {
        elements,
        undo,
        redo,
        canUndo: historyIndex > 0,
        canRedo: historyIndex < history.length - 1,
        addElement,
        removeElement,
        updateElementStyle,
        updateElementContent,
        setElements,
    };
}
