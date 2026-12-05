const icons = {
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  heart:
    "M20.8 4.8a5.4 5.4 0 0 0-7.6 0L12 6l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l8.8 8.8 8.8-8.8a5.4 5.4 0 0 0 0-7.6Z",
  plus: "M12 5v14M5 12h14",
  profile:
    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  settings:
    "M10 2h4l.6 2.8 2 .9L19 4.3l2.7 2.7-1.4 2.4.9 2L24 12v3l-2.8.6-.9 2 1.4 2.4L19 22l-2.4-1.4-2 .9L14 24h-4l-.6-2.5-2-.9L5 22l-2.7-2 1.4-2.4-.9-2L0 15v-3l2.8-.6.9-2L2.3 7 5 4.3l2.4 1.4 2-.9ZM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  ticket:
    "M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1ZM15 5v2m0 4v2m0 4v2",
};

export function CatalogIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox={name === "settings" ? "-1 -1 26 26" : "0 0 24 24"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
