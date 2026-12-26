export function XMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="img"
      aria-label="X"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M18.9 2H22l-7.1 8.1L23.3 22h-6.6l-5.2-7.2L5.2 22H2l8-9.1L2 2h6.8l4.7 6.4L18.9 2ZM17.8 20h1.8L7.8 3.9H5.9Z"
      />
    </svg>
  );
}
