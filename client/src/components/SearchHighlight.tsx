import { Fragment } from "react";

interface SearchHighlightProps {
  text: string;
  highlight?: string;
  className?: string;
}

export function SearchHighlight({ text, highlight, className = "" }: SearchHighlightProps) {
  if (!highlight || !highlight.trim()) {
    return <span className={className}>{text}</span>;
  }

  const searchTerm = highlight.trim().toLowerCase();
  const textLower = text.toLowerCase();
  
  if (!textLower.includes(searchTerm)) {
    return <span className={className}>{text}</span>;
  }

  const parts = [];
  let currentIndex = 0;
  let searchIndex = textLower.indexOf(searchTerm);

  while (searchIndex !== -1) {
    // Add text before the highlight
    if (searchIndex > currentIndex) {
      parts.push({
        type: 'normal',
        text: text.slice(currentIndex, searchIndex),
        key: `normal-${currentIndex}`
      });
    }

    // Add highlighted text
    parts.push({
      type: 'highlight',
      text: text.slice(searchIndex, searchIndex + searchTerm.length),
      key: `highlight-${searchIndex}`
    });

    currentIndex = searchIndex + searchTerm.length;
    searchIndex = textLower.indexOf(searchTerm, currentIndex);
  }

  // Add remaining text
  if (currentIndex < text.length) {
    parts.push({
      type: 'normal',
      text: text.slice(currentIndex),
      key: `normal-${currentIndex}`
    });
  }

  return (
    <span className={className}>
      {parts.map((part) =>
        part.type === 'highlight' ? (
          <mark
            key={part.key}
            className="bg-yellow-200 dark:bg-yellow-700 px-0.5 rounded"
            data-testid="search-highlight"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={part.key}>{part.text}</Fragment>
        )
      )}
    </span>
  );
}