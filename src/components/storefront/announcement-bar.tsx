import Link from 'next/link';

interface AnnouncementBarProps {
  active: boolean;
  text: string;
  href?: string | null;
}

export function AnnouncementBar({ active, text, href }: AnnouncementBarProps) {
  if (!active || !text.trim()) return null;

  return (
    <div className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-canvas">
      {href ? (
        <Link href={href} className="hover:underline underline-offset-4">
          {text}
        </Link>
      ) : (
        <span>{text}</span>
      )}
    </div>
  );
}
