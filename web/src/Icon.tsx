const PATHS = {
  search: "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM11 11l3.5 3.5",
  close: "M4 4l8 8M12 4l-8 8",
  down: "M3.5 6l4.5 4.5L12.5 6",
  out: "M6 3.5H3.5v9h9V10M9 3h4v4M13 3L7.5 8.5",
  download: "M8 2v7.5M4.8 6.6 8 9.8l3.2-3.2M3 13h10",
  check: "M3 8.5l3.2 3.2L13 5",
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className={`icon ${name}`} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
