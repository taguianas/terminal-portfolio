const LINK_RE = /(https?:\/\/[^\s)]+)/g;

// Turns URLs inside plain text into links.
// `onUrl` lets the desktop open http links in the fake Firefox.
export default function Linkify({ text, onUrl }) {
  const parts = text.split(LINK_RE);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    return (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[#5aa2ff] underline decoration-dotted underline-offset-2 hover:decoration-solid"
        onClick={(e) => {
          e.stopPropagation();
          if (onUrl) {
            e.preventDefault();
            onUrl(part);
          }
        }}
      >
        {part}
      </a>
    );
  });
}
