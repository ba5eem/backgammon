const tools = [
  {
    name: 'OpenAI Codex',
    url: 'https://openai.com/codex/',
    role: 'Implementation, debugging and verification',
  },
  {
    name: 'Superpowers',
    url: 'https://github.com/obra/superpowers',
    role: 'Brainstorming, planning, test-driven development and review',
  },
];

export function BuildCredits() {
  return (
    <ul className="mk-tool-credits">
      {tools.map(({ name, url, role }) => (
        <li key={name}>
          <a href={url}>{name} <span aria-hidden="true">↗</span></a>
          <span>{role}</span>
        </li>
      ))}
    </ul>
  );
}
