import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '@/features/content/contact-form';
import { whatsappHref } from '@/lib/catalog';
import { settingsRepo } from '@/repositories/settings.repo';

// Served from the CDN and rebuilt in the background; admin edits and new orders refresh it at once.
export const revalidate = 300;

export default async function ContactPage() {
  const settings = await settingsRepo.get();

  const details = [
    { Icon: MapPin, label: 'Dhaka Studio', value: settings.storeAddress },
    { Icon: Phone, label: 'Phone', value: settings.contactPhone, href: `tel:${settings.contactPhone}` },
    {
      Icon: MessageCircle,
      label: 'WhatsApp',
      value: settings.contactWhatsapp,
      href: whatsappHref(settings.contactWhatsapp),
      external: true,
    },
    { Icon: Mail, label: 'Email', value: settings.contactEmail, href: `mailto:${settings.contactEmail}` },
    { Icon: Clock, label: 'Studio Hours', value: settings.openingHours },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <h1 className="font-serif text-[34px] font-medium italic text-ink sm:text-[44px]">Contact Us</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
        Questions about sizing, orders, or gift bundles? Our Dhaka studio team is happy to help.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 lg:grid-cols-12 lg:gap-10">
        <ul className="space-y-6 rounded-3xl bg-cream/70 p-6 text-sm sm:p-8 lg:col-span-5">
          {details.map(({ Icon, label, value, href, external }) => (
            <li key={label} className="flex items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-terracotta">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">{label}</p>
                {href ? (
                  <a
                    href={href}
                    {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                    className="mt-1 block break-words text-ink-muted transition-colors hover:text-ink"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="mt-1 text-ink-muted">{value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div className="lg:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
