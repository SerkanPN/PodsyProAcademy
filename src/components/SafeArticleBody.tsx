import React from 'react';

/**
 * Normalizes raw or flattened Markdown content so both freshly generated articles
 * and older single-line articles (where newlines were flattened to double spaces)
 * render with clean headings, paragraphs, lists, and blockquotes.
 */
export function normalizeArticleMarkdown(raw: string): string {
  let text = (raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/\\n/g, '\n')
    .trim();

  if (!text) return '';

  const lineCount = text.split('\n').filter((l) => l.trim().length > 0).length;

  // If the entire article was flattened into 1-2 lines (e.g. double-space separators inside JSON),
  // restore proper Markdown block breaks cleanly.
  if (lineCount <= 2 && text.length > 180) {
    // 1. Put headings (## / ###) on their own lines
    text = text.replace(/\s+(#{2,3}\s+)/g, '\n\n$1');

    // 2. Break before double-spaced bullet or numbered items
    text = text.replace(/\s{2,}([-*]\s+)/g, '\n$1');
    text = text.replace(/\s{2,}(\d+\.\s+)/g, '\n$1');
    text = text.replace(/\s{2,}(>\s+)/g, '\n\n$1');

    // 3. Separate headings from body text when separated by 2+ spaces
    text = text.replace(/(#{2,3}\s+[^\n]+?)\s{2,}(?=[A-ZÇĞİÖŞÜ0-9*])/g, '$1\n\n');

    // 4. Separate paragraphs that were delimited by 2+ spaces
    text = text.replace(/\s{2,}/g, '\n\n');
  } else {
    // Even in multiline articles, ensure inline " ## " or " ### " starts a new block
    text = text.replace(/([^\n])\s+(#{2,3}\s+)/g, '$1\n\n$2');
  }

  // Promote a short standalone first line (no terminal punctuation, <= 85 chars) to an H2 heading
  // if the article starts with an unprefixed title line before a paragraph.
  const blocks = text.split('\n\n').map((b) => b.trim()).filter(Boolean);
  if (
    blocks.length >= 2 &&
    !blocks[0].startsWith('#') &&
    !blocks[0].startsWith('-') &&
    !blocks[0].startsWith('*') &&
    !blocks[0].startsWith('>') &&
    blocks[0].length <= 85 &&
    !/[.!?…:]$/.test(blocks[0])
  ) {
    blocks[0] = `## ${blocks[0]}`;
  }

  return blocks.join('\n\n');
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches **bold**, *italic*, `code`, or [label](https://...)
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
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
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push(
        <em key={`i-${key++}`} className="italic text-neutral-800 dark:text-neutral-200">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      tokens.push(
        <code
          key={`c-${key++}`}
          className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[13px] text-[#C94B0F] dark:bg-white/10 dark:text-orange-300"
        >
          {raw.slice(1, -1)}
        </code>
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
 * Formats a bullet/list item: if it begins with "Label: detail" (without explicit **),
 * emphasizes the short lead-in label cleanly for scannable editorial reading.
 */
function renderListItemText(item: string): React.ReactNode {
  if (!item.startsWith('**')) {
    const colonMatch = item.match(/^([^:]{2,48}):\s+(.+)$/);
    if (colonMatch) {
      return (
        <>
          <strong className="font-bold text-[#212121] dark:text-white">
            {colonMatch[1]}:
          </strong>{' '}
          {renderInline(colonMatch[2])}
        </>
      );
    }
  }
  return renderInline(item);
}

/**
 * Renders structured Markdown-like blog text safely into React JSX elements
 * without using dangerouslySetInnerHTML.
 */
export function SafeArticleBody({ content }: { content: string }) {
  const normalized = normalizeArticleMarkdown(content);
  const lines = normalized.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let key = 0;

  const flushLists = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${key++}`}
          className="my-5 space-y-2.5 pl-5 text-[15.5px] leading-[1.75] text-neutral-700 dark:text-neutral-300"
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="list-disc pl-1 marker:text-[#F1641E]">
              {renderListItemText(item)}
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
          className="my-5 space-y-2.5 pl-5 text-[15.5px] leading-[1.75] text-neutral-700 dark:text-neutral-300"
        >
          {orderedItems.map((item, idx) => (
            <li key={idx} className="list-decimal pl-1 marker:font-semibold marker:text-[#F1641E]">
              {renderListItemText(item)}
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
          className="mt-8 mb-3 font-display text-xl font-bold tracking-tight text-[#212121] dark:text-white"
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
          className="mt-10 first:mt-0 mb-4 border-b border-neutral-100 pb-2.5 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:border-white/10 dark:text-white"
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
          className="my-6 rounded-r-xl border-l-4 border-[#F1641E] bg-[#FFF8F4] px-5 py-4 text-[15px] leading-relaxed text-neutral-800 dark:bg-[#F1641E]/10 dark:text-neutral-200"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (orderedItems.length > 0) flushLists();
      listItems.push(line.slice(2).trim());
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listItems.length > 0) flushLists();
      orderedItems.push(orderedMatch[1].trim());
      continue;
    }

    flushLists();
    blocks.push(
      <p
        key={`p-${key++}`}
        className="my-4 text-[16px] leading-[1.8] text-neutral-700 dark:text-neutral-300"
      >
        {renderInline(line)}
      </p>
    );
  }

  flushLists();
  return <div className="max-w-none">{blocks}</div>;
}
