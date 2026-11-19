type BrandProps = {
  className?: string;
};

export function Brand({ className = "" }: BrandProps) {
  return (
    <span className={`brand-lockup ${className}`.trim()}>
      <img
        className="brand-mark"
        src="/meet2do-logo.png"
        width={292}
        height={292}
        alt=""
        aria-hidden="true"
      />
      <span className="brand-wordmark">
        meet<span>2</span>do
      </span>
    </span>
  );
}
