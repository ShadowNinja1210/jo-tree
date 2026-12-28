import type { Block, Inline } from "@/lib/markdown";
import { markdown } from "@/lib/markdown";

type Tick = (line: number, done: boolean) => void;

/** Text as it reads. Without `tick`, the boxes only show what is done. */
export function Markdown({ source, tick }: { source: string; tick?: Tick }) {
  return markdown(source).map((block, index) => <BlockView key={index} block={block} tick={tick} />);
}

const words = (parts: Inline[]) =>
  parts.map((part, index) => {
    if (part.kind === "text") return part.text;
    if (part.kind === "code") return <code key={index}>{part.text}</code>;
    if (part.kind === "bold") return <strong key={index}>{words(part.parts)}</strong>;
    return (
      <a key={index} href={part.href} target="_blank" rel="noreferrer">
        {words(part.parts)}
      </a>
    );
  });

const indent = (depth: number) => (depth ? { marginLeft: `${depth * 1.25}rem` } : undefined);

function BlockView({ block, tick }: { block: Block; tick?: Tick }) {
  if (block.kind === "heading") return <h4>{words(block.parts)}</h4>;
  if (block.kind === "paragraph") return <p>{words(block.parts)}</p>;
  if (block.kind === "code") {
    return (
      <pre>
        <code>{block.text}</code>
      </pre>
    );
  }
  if (block.kind === "table") {
    return (
      <div className="table-box">
        <table>
          <thead>
            <tr>
              {block.head.map((cell, index) => (
                <th key={index}>
                  <div>{words(cell)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, at) => (
                  <td key={at}>
                    <div>{words(cell)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (block.list === "check") {
    return (
      <ul className="checks">
        {block.items.map((item) => (
          <li key={item.line} style={indent(item.depth)}>
            <label>
              <input
                type="checkbox"
                checked={item.done}
                disabled={!tick}
                onChange={tick && ((event) => tick(item.line, event.target.checked))}
              />
              <span>{words(item.parts)}</span>
            </label>
          </li>
        ))}
      </ul>
    );
  }
  const items = block.items.map((item) => (
    <li key={item.line} style={indent(item.depth)}>
      {words(item.parts)}
    </li>
  ));
  return block.list === "number" ? <ol start={block.start}>{items}</ol> : <ul>{items}</ul>;
}
