import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches **bold** or [label](https://...)
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`b-${key++}`} className="font-bold text-[#212121] dark:text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('[')) {
      const m = raw.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (m && /^https:\/\//i.test(m[2])) {
        tokens.push(
          <a
            key={`l-${key++}`}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#F1641E] underline decoration-[#F1641E]/50 underline-offset-4 hover:decoration-[#F1641E]"
          >
            {m[1]}
          </a>
        );
      } else {
        tokens.push(raw);
      }
    } else {
      tokens.push(raw);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

/**
 * Renders structured Markdown-like blog text safely into React JSX elements
 * without using dangerouslySetInnerHTML.
 */
export function SafeArticleBody({ content }: { content: string }) {
  const lines = (content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let key = 0;

  const flushLists = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${key++}`}
          className="my-4 space-y-2 pl-5 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300"
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="list-disc marker:text-[#F1641E]">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol
          key={`ol-${key++}`}
          className="my-4 space-y-2 pl-5 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300"
        >
          {orderedItems.map((item, idx) => (
            <li key={idx} className="list-decimal marker:font-semibold marker:text-[#F1641E]">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushLists();
      continue;
    }

    if (line.startsWith('### ')) {
      flushLists();
      blocks.push(
        <h3
          key={`h3-${key++}`}
          className="mt-7 mb-2 font-display text-xl font-bold tracking-tight text-[#212121] dark:text-white"
        >
          {renderInline(line.slice(4))}
        </h3>
      );
      continue;
    }

    if (line.startsWith('## ')) {
      flushLists();
      blocks.push(
        <h2
          key={`h2-${key++}`}
          className="mt-9 mb-3 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white"
        >
          {renderInline(line.slice(3))}
        </h2>
      );
      continue;
    }

    if (line.startsWith('> ')) {
      flushLists();
      blocks.push(
        <blockquote
          key={`bq-${key++}`}
          className="my-5 rounded-r-xl border-l-4 border-[#F1641E] bg-[#FFF8F4] px-5 py-3 text-sm italic leading-relaxed text-neutral-800 dark:bg-[#F1641E]/10 dark:text-neutral-200"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (orderedItems.length > 0) flushLists();
      listItems.push(line.slice(2));
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listItems.length > 0) flushLists();
      orderedItems.push(orderedMatch[1]);
      continue;
    }

    flushLists();
    blocks.push(
      <p
        key={`p-${key++}`}
        className="my-4 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300"
      >
        {renderInline(line)}
      </p>
    );
  }

  flushLists();
  return <div className="max-w-none">{blocks}</div>;
}
