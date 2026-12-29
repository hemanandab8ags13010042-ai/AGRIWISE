/**
 * Safe lightweight inline markdown formatter for AgriWise Assistant messages.
 * Supports bold (**text**), italic (*text*), inline code (`code`), bullet lists (* / - / •),
 * numbered lists (1. / 2.), headings (###), and paragraphs.
 * Renders pure React elements without dangerouslySetInnerHTML.
 */
function renderInline(text, keyPrefix) {
  const parts = [];
  const regex = /(\*\*(?:(?!\*\*).)+\*\*|`[^`]+`|\*(?!\s)(?:[^*\n]|(?<=\S)\*(?=\S))+?(?<!\s)\*)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-forest-950">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded bg-forest-900/8 px-1.5 py-0.5 font-mono text-[12px] text-forest-900"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function FormattedMessage({ content = '', isUser = false }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap">{content}</p>;
  }

  const lines = content.split('\n');
  const blocks = [];
  let listItems = [];
  let listType = 'ul';

  const flushList = (key) => {
    if (listItems.length > 0) {
      if (listType === 'ol') {
        blocks.push(
          <ol key={key} className="my-1.5 ml-5 list-decimal space-y-1 text-slate-700">
            {listItems.map((item, i) => (
              <li key={i}>{renderInline(item.text, `${key}-${i}`)}</li>
            ))}
          </ol>
        );
      } else {
        blocks.push(
          <ul key={key} className="my-1.5 ml-5 list-disc space-y-1 text-slate-700">
            {listItems.map((item, i) => (
              <li key={i}>{renderInline(item.text, `${key}-${i}`)}</li>
            ))}
          </ul>
        );
      }
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(`list-${idx}`);
      return;
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      flushList(`list-h-${idx}`);
      blocks.push(
        <h4 key={`h-${idx}`} className="pt-1.5 text-sm font-bold text-forest-950">
          {renderInline(trimmed.replace(/^#{1,4}\s+/, ''), `h-${idx}`)}
        </h4>
      );
      return;
    }
    if (/^[-•*]\s+/.test(trimmed)) {
      if (listItems.length > 0 && listType !== 'ul') flushList(`list-sw-${idx}`);
      listType = 'ul';
      listItems.push({ text: trimmed.replace(/^[-•*]\s+/, '') });
      return;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      if (listItems.length > 0 && listType !== 'ol') flushList(`list-sw-${idx}`);
      listType = 'ol';
      listItems.push({ text: trimmed.replace(/^\d+\.\s+/, '') });
      return;
    }
    flushList(`list-before-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInline(trimmed, `p-${idx}`)}
      </p>
    );
  });
  flushList('list-end');

  return <div className="space-y-1.5">{blocks}</div>;
}
