// Crown mark in the style of the HMPPS identity: a solid single-colour crown
// that inherits the colour of its container.
export default function CrownMark({ className = "" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="22.6" y="1.6" width="2.8" height="8.2" rx="0.4" />
      <rect x="19.9" y="4.3" width="8.2" height="2.8" rx="0.4" />
      <circle cx="24" cy="12.4" r="2.2" />
      <path d="M22.5 14.7c-4.3 1.5-7.8 5.2-9.1 10.2l2.8.8c1.1-4.1 3.9-7.1 7.3-8.4l-1-2.6Z" />
      <path d="M25.5 14.7c4.3 1.5 7.8 5.2 9.1 10.2l-2.8.8c-1.1-4.1-3.9-7.1-7.3-8.4l1-2.6Z" />
      <path d="M12.7 24.4h22.6l1.7 7.4H11l1.7-7.4Z" />
      <rect x="10.2" y="33.2" width="27.6" height="6" rx="0.6" />
      <path d="M8.4 40.6h31.2l1.2 4.2H7.2l1.2-4.2Z" />
    </svg>
  );
}