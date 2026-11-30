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

const stack = [
  { title: 'Web', technologies: 'Next.js, React, Tailwind CSS, IndexedDB and Service Workers' },
  { title: 'iPhone', technologies: 'React Native, Objective-C++ and SQLite' },
  { title: 'Shared game and AI', technologies: 'TypeScript rules, Open Sage, WebAssembly and Arkadium match data from Hugging Face' },
  { title: 'Testing', technologies: 'Jest, Playwright and axe-core' },
];

export function BuildCredits() {
  return (
    <>
      <ul className="mk-tool-credits">
        {tools.map(({ name, url, role }) => (
          <li key={name}>
            <a href={url}>{name} <span aria-hidden="true">↗</span></a>
            <span>{role}</span>
          </li>
        ))}
      </ul>
      <dl className="mk-tech-stack" aria-label="Technology stack">
        {stack.map(({ title, technologies }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{technologies}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
