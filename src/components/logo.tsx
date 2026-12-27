"use client";

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="-112 -84 560 560"
      xmlns="http://www.w3.org/2000/svg"
      className={`logo-mark ${className || ""}`}
    >
      <path
        d="M28 196 98 0H238L308 196H336L280 266H203V336H133V266H56L0 196Z M168 0 138 84H198Z M133 98 98 196H133Z M203 98V196H238Z M133 196H203V266H133Z"
        fillRule="evenodd"
      />
    </svg>
  );
}
