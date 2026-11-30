import { legalBlocks } from "../lib/legalDocuments";

// Texto escapado por React: nunca interpretar HTML ingresado en el administrador.
export default function LegalText({ content }: { content: string }) {
  return <div className="legal-content">{legalBlocks(content).map((block, index) =>
    block.kind === "heading" ? <h2 key={index}>{block.text}</h2>
      : block.kind === "list" ? <ul key={index}>{block.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
        : <p key={index}>{block.text}</p>)}</div>;
}
