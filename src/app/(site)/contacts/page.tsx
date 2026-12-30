import type { Metadata } from "next";
import { MapPin, Phone, MessageCircle, AtSign, Mail, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { HoverBorderGrid } from "@/components/motion/HoverBorderGrid";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import { CARD_GRID_GAP_CLASSNAME } from "@/lib/card-system";
import { CORPORATE_ADDRESS, CORPORATE_EMAIL, CORPORATE_MAP_URL } from "@/lib/contact-info";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Контакты",
  description: "Телефоны, WhatsApp, эл. почта, соцсети, адрес и часы работы AYPROM. Свяжитесь с нами для подбора гидрооборудования и запчастей.",
  alternates: { canonical: "/contacts" },
};

interface ContactCard {
  icon: LucideIcon;
  label: string;
  // When set, the whole card becomes a single tappable <a> (phone/email —
  // one clear action, and a full card is a much easier mobile tap target
  // than a thin line of text). Cards with no single action, or more than
  // one link (Соцсети), stay a plain <div> and use `content` instead.
  href?: string;
  value?: string;
  content?: React.ReactNode;
}

const linkClassName = "text-card-foreground transition-colors hover:text-primary";

const contactCards: ContactCard[] = [
  {
    icon: MapPin,
    label: "Адрес и часы работы",
    // График и география поставок живут в этой же карточке, а не в отдельных: сетка
    // карточек рассчитана на 2 и 3 колонки (6 штук), и лишняя карточка оставляла бы неполный ряд.
    content: (
      <>
        <a href={CORPORATE_MAP_URL} target="_blank" rel="noopener noreferrer" className={cn(linkClassName, "underline underline-offset-4")}>
          {CORPORATE_ADDRESS}
        </a>
        <p className="mt-1 font-normal text-muted-foreground">Пн–Сб, 09:00–18:00 · вс — выходной</p>
        <p className="mt-1 font-normal text-muted-foreground">Поставки: Кыргызстан и страны СНГ</p>
      </>
    ),
  },
  {
    icon: Phone,
    label: "Телефон",
    href: "tel:+996500461155",
    value: "+996 500 461 155",
  },
  {
    icon: Phone,
    label: "Доп. телефон",
    href: "tel:+996707170696",
    value: "+996 707 17 06 96",
  },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    href: "https://wa.me/996500461155",
    value: "+996 500 461 155",
  },
  {
    icon: AtSign,
    label: "Соцсети",
    content: (
      <span className="flex flex-wrap gap-x-2 gap-y-1">
        <a href="https://instagram.com/ayprom.kg" target="_blank" rel="noopener noreferrer" className={linkClassName}>
          Instagram
        </a>
        <span aria-hidden="true" className="text-muted-foreground">
          ·
        </span>
        <a href="https://tiktok.com/@ayprom.kg" target="_blank" rel="noopener noreferrer" className={linkClassName}>
          TikTok
        </a>
      </span>
    ),
  },
  {
    icon: Mail,
    label: "Эл. почта",
    href: `mailto:${CORPORATE_EMAIL}`,
    value: CORPORATE_EMAIL,
  },
];

function ContactCardBody({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1 text-sm font-medium text-card-foreground">{children}</div>
    </>
  );
}

export default function ContactsPage() {
  return (
    <Container className="py-16 sm:py-24">
      <Reveal>
        <SectionHeading
          as="h1"
          className="mx-auto text-center"
          eyebrow="Контакты"
          title="Свяжитесь с AYPROM"
          description="Позвоните, напишите в WhatsApp или Instagram либо приезжайте по адресу ниже."
        />
      </Reveal>

      <HoverBorderGrid className="mx-auto mt-12 max-w-4xl">
        <StaggerGroup className={cn("grid sm:grid-cols-2 lg:grid-cols-3", CARD_GRID_GAP_CLASSNAME)}>
          {contactCards.map((card) => (
            <StaggerItem key={card.label}>
              {card.href ? (
                <a
                  href={card.href}
                  data-hover-border-item
                  className="block h-full rounded-xl border border-card-edge bg-card p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <ContactCardBody icon={card.icon} label={card.label}>
                    {card.value}
                  </ContactCardBody>
                </a>
              ) : (
                <div className="h-full rounded-xl border border-border bg-card p-5">
                  <ContactCardBody icon={card.icon} label={card.label}>
                    {card.content}
                  </ContactCardBody>
                </div>
              )}
            </StaggerItem>
          ))}
        </StaggerGroup>
      </HoverBorderGrid>
    </Container>
  );
}
