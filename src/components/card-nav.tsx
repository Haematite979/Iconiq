"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export type CardNavLink = { label: string; href?: string; ariaLabel?: string };
export type CardNavItem = {
  label: string;
  description?: string;
  bgColor?: string;
  textColor?: string;
  links?: CardNavLink[];
};
export type CardNavCta = {
  label: string;
  href?: string;
  onClick?: (event: ReactMouseEvent<HTMLElement>) => void;
};

export type CardNavProps = {
  logo?: ReactNode;
  logoAlt?: string;
  logoHref?: string;
  items?: CardNavItem[];
  cta?: CardNavCta;
  /** Extra pills beside the CTA (session links). */
  secondary?: ReactNode;
  openOn?: "click" | "hover";
  cardEffect?: "rise" | "unfold" | "fade";
  stagger?: number;
  bounce?: number;
  speed?: number;
  cardHeight?: number;
  maxWidth?: number;
  menuLabel?: boolean;
  intro?: boolean;
  linkComponent?: ElementType;
  onLinkClick?: (
    link: CardNavLink,
    item: CardNavItem,
    event: ReactMouseEvent<HTMLElement>,
  ) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * React Bits "CardNav" — faithful port of the base component (registry
 * TS-CSS flavor): a floating glass pill with the burger on the left, the
 * logo dead-center and a pill CTA on the right; opening it grows the same
 * glass panel downward and cards rise into view on a spring with stagger.
 * Adapted for iconiq: primary-navy (#03045e) glass palette, next/link routing
 * and a `secondary` slot for the session pills.
 */

/* Palette: react-bits dark glass theme re-tinted to the iconiq primary navy
   (#03045e) — same glass design, hues shifted from neutral grey to navy. */
const PALETTE: Record<string, string> = {
  "--cn-panel": "rgba(10, 12, 28, 0.76)",
  "--cn-solid": "#0e1124",
  "--cn-edge": "rgba(158, 176, 255, 0.10)",
  "--cn-highlight": "rgba(198, 212, 255, 0.09)",
  "--cn-shadow":
    "0 24px 48px -20px rgba(2, 3, 40, 0.8), 0 6px 16px -8px rgba(2, 3, 40, 0.5)",
  "--cn-text": "#f3f4ff",
  "--cn-muted": "rgba(224, 230, 255, 0.56)",
  "--cn-hover": "rgba(148, 168, 255, 0.10)",
  "--cn-ring": "rgba(208, 218, 255, 0.55)",
  "--cn-tile": "linear-gradient(180deg, #1e2344 0%, #11142e 100%)",
  "--cn-tile-rim":
    "inset 0 0 0 1px rgba(158, 176, 255, 0.10), inset 0 1px 0 rgba(198, 212, 255, 0.12), 0 4px 10px -4px rgba(2, 3, 40, 0.6)",
  "--cn-cta": "linear-gradient(180deg, #ffffff 0%, #ebebf0 100%)",
  "--cn-cta-ink": "#03045e",
  "--cn-cta-shadow":
    "inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 6px 16px -6px rgba(2, 3, 40, 0.6)",
  "--cn-cta-hover": "brightness(0.94)",
};

const ROOT = "card-nav";
const PANEL = "card-nav__panel";
const RIM = "card-nav__rim";
const BAR = "card-nav__bar";
const MENU = "card-nav__menu";
const BURGER = "card-nav__burger";
const LINE_TOP = "card-nav__line card-nav__line--top";
const LINE_BOTTOM = "card-nav__line card-nav__line--bottom";
const MENU_LABEL = "card-nav__menu-label";
const WORD_OPEN = "card-nav__word card-nav__word--open";
const WORD_CLOSE = "card-nav__word card-nav__word--close";
const LOGO = "card-nav__logo";
const RIGHT = "card-nav__right";
const CTA = "card-nav__cta";
const CTA_WIDE = "card-nav__cta card-nav__cta--wide";
const END = "card-nav__end";
const CONTENT = "card-nav__content";
const CARDS = "card-nav__cards";
const CARD = "card-nav__card";
const CARD_HEAD = "card-nav__card-head";
const LABEL = "card-nav__label";
const DESCRIPTION = "card-nav__description";
const LINKS = "card-nav__links";
const LINK = "card-nav__link";
const ARROW = "card-nav__arrow";
const ARROW_OUT = "card-nav__arrow-icon card-nav__arrow-icon--out";
const ARROW_IN = "card-nav__arrow-icon card-nav__arrow-icon--in";

const NARROW = 560;
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Diagonal arrow used by card links: the out copy leaves, the in copy enters. */
function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 14 14"
      width="14"
      height="14"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3.5 10.5 10.5 3.5M4.75 3.5h5.75v5.75" />
    </svg>
  );
}

export default function CardNav({
  logo,
  logoAlt = "Logo",
  logoHref = "/",
  items = [],
  cta,
  secondary,
  openOn = "click",
  cardEffect = "rise",
  stagger = 0.12,
  bounce = 0.2,
  speed = 1,
  cardHeight = 176,
  maxWidth = 800,
  menuLabel = true,
  intro = true,
  linkComponent: LinkComponentProp = Link,
  onLinkClick,
  ariaLabel = "Main",
  className = "",
  style,
}: CardNavProps) {
  const LinkComponent = LinkComponentProp as unknown as React.FC<
    Record<string, unknown>
  >;
  const contentId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const engineRef = useRef<{ wake: () => void; refresh: () => void } | null>(
    null,
  );
  const leaveRef = useRef(0);
  const barRef = useRef<HTMLDivElement>(null);
  const introRef = useRef(intro);
  const [openState, setOpenState] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [shown, setShown] = useState(false);

  const hasCta = Boolean(cta);
  const hasSecondary = Boolean(secondary);
  const open = openState;

  const settings = {
    open,
    cardEffect,
    stagger: clamp(stagger, 0, 0.3),
    bounce: clamp(bounce, 0, 1),
    speed: clamp(speed, 0.2, 3),
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const vars: Record<string, string> = {
    ...PALETTE,
    "--cn-max": `${maxWidth}px`,
    "--cn-bar": "60px",
    "--cn-inset": "8px",
    "--cn-gap": "8px",
    "--cn-radius": "18px",
    "--cn-logo": "30px",
    "--cn-card": `${cardHeight}px`,
    "--cn-blur": "blur(20px) saturate(1.6)",
  };

  const setOpen = (next: boolean) => {
    if (next === open) return;
    setOpenState(next);
  };
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  /* Spring engine: drives panel height + per-card rise on one spring. */
  useEffect(() => {
    const panel = panelRef.current;
    const content = contentRef.current;
    if (!panel || !content) return undefined;
    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const state = {
      p: settingsRef.current.open ? 1 : 0,
      v: 0,
      height: content.offsetHeight,
      bar: 60,
    };
    let raf = 0;
    let last = 0;

    const render = () => {
      const s = settingsRef.current;
      state.bar =
        parseFloat(getComputedStyle(panel).getPropertyValue("--cn-bar")) || 60;
      panel.style.height = `${state.bar + Math.max(0, state.p) * state.height}px`;
      const cards = cardRefs.current.filter(
        (card): card is HTMLDivElement => card !== null,
      );
      const count = cards.length;
      const lag = count > 1 ? Math.min(s.stagger, 0.7 / (count - 1)) : 0;
      const span = 1 - lag * (count - 1);
      cards.forEach((card, index) => {
        const local = clamp((state.p - index * lag) / Math.max(span, 0.05), 0, 1);
        const e = easeOut(local);
        if (s.cardEffect === "unfold") {
          card.style.transform = `translateY(${(1 - e) * -10}px) rotateX(${(1 - e) * -72}deg)`;
          card.style.opacity = `${clamp(local * 1.8, 0, 1)}`;
          card.style.filter = "";
        } else if (s.cardEffect === "fade") {
          card.style.transform = `translateY(${(1 - e) * 6}px)`;
          card.style.opacity = `${e}`;
          card.style.filter = e < 0.999 ? `blur(${(1 - e) * 6}px)` : "";
        } else {
          card.style.transform = `translateY(${(1 - e) * 26}px) scale(${0.97 + 0.03 * e})`;
          card.style.opacity = `${e}`;
          card.style.filter = "";
        }
      });
    };

    const tick = (now: number) => {
      raf = 0;
      const s = settingsRef.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = s.open ? 1 : 0;
      if (reduce) {
        state.p = target;
        state.v = 0;
      } else {
        const k = 160 * s.speed * s.speed;
        const zeta = s.open ? 1 - 0.68 * s.bounce : 1;
        const steps = Math.ceil(dt / (1 / 240));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          state.v += (-k * (state.p - target) - 2 * zeta * Math.sqrt(k) * state.v) * h;
          state.p += state.v * h;
        }
      }
      const done = Math.abs(state.p - target) < 0.0005 && Math.abs(state.v) < 0.002;
      if (done) {
        state.p = target;
        state.v = 0;
      }
      render();
      if (done && target === 0) setShown(false);
      if (!done) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    engineRef.current = {
      wake,
      refresh: () => {
        state.height = content.offsetHeight;
        render();
      },
    };

    render();
    const observer = new ResizeObserver(() => {
      state.height = content.offsetHeight;
      render();
    });
    observer.observe(content);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      engineRef.current = null;
    };
  }, [items.length, hasCta, hasSecondary, narrow]);

  useLayoutEffect(() => {
    if (open) setShown(true);
    engineRef.current?.refresh();
    engineRef.current?.wake();
  }, [open]);

  useEffect(() => {
    engineRef.current?.refresh();
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const measure = () => setNarrow(root.offsetWidth < NARROW);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpenRef.current(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenRef.current(false);
      menuRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(leaveRef.current), []);

  /* Intro: the panel unfolds from a pill into its rounded shape, then the
     bar children rise in one by one. */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const bar = barRef.current;
    if (!panel || !bar || !introRef.current) return;
    introRef.current = false;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const radius =
      parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 18;
    panel.animate(
      [
        {
          clipPath: `inset(0px ${Math.max(0, (width - height) / 2)}px round ${height / 2}px)`,
          opacity: 0,
        },
        { clipPath: `inset(0px 0px round ${radius}px)`, opacity: 1 },
      ],
      { duration: 820, easing: EASE_OUT, fill: "backwards" },
    );
    Array.from(bar.children).forEach((child, index) => {
      child.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 560, delay: 220 + index * 70, easing: EASE_OUT, fill: "backwards" },
      );
    });
  }, []);

  const hover = openOn === "hover";

  const onPointerEnter = (event: ReactPointerEvent) => {
    if (!hover || event.pointerType === "touch") return;
    window.clearTimeout(leaveRef.current);
    setOpen(true);
  };

  const onPointerLeave = (event: ReactPointerEvent) => {
    if (!hover || event.pointerType === "touch") return;
    window.clearTimeout(leaveRef.current);
    leaveRef.current = window.setTimeout(() => setOpenRef.current(false), 160);
  };

  const anchor = (
    target: CardNavLink | CardNavCta,
    props: Record<string, unknown>,
    children: ReactNode,
  ) => {
    if (!target.href) {
      return (
        <button type="button" {...props}>
          {children}
        </button>
      );
    }
    return (
      <LinkComponent href={target.href} {...props}>
        {children}
      </LinkComponent>
    );
  };

  const ctaButton = (target: CardNavCta, wide: boolean) =>
    anchor(
      target,
      {
        className: wide ? CTA_WIDE : CTA,
        tabIndex: wide && !open ? -1 : undefined,
        onClick: (event: ReactMouseEvent<HTMLElement>) => {
          target.onClick?.(event);
          if (wide) setOpen(false);
        },
      },
      target.label,
    );

  return (
    <div
      ref={rootRef}
      className={[ROOT, className].filter(Boolean).join(" ")}
      data-open={open ? "" : undefined}
      data-shown={shown || open ? "" : undefined}
      data-narrow={narrow ? "" : undefined}
      style={{ ...vars, ...style } as CSSProperties}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <nav ref={panelRef} className={PANEL} aria-label={ariaLabel}>
        <div ref={barRef} className={BAR}>
          <button
            ref={menuRef}
            type="button"
            className={MENU}
            data-icon-only={menuLabel ? undefined : ""}
            aria-expanded={open}
            aria-controls={contentId}
            aria-label={menuLabel ? undefined : open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            <span className={BURGER} aria-hidden="true">
              <span className={LINE_TOP} />
              <span className={LINE_BOTTOM} />
            </span>
            {menuLabel && (
              <span className={MENU_LABEL}>
                <span className={WORD_OPEN} aria-hidden={open}>
                  Menu
                </span>
                <span className={WORD_CLOSE} aria-hidden={!open}>
                  Close
                </span>
              </span>
            )}
          </button>

          {logo && (
            <LinkComponent href={logoHref} className={LOGO} aria-label={logoAlt}>
              {typeof logo === "string" ? (
                <img src={logo} alt="" draggable={false} />
              ) : (
                logo
              )}
            </LinkComponent>
          )}

          <div className={RIGHT}>
            {secondary && !narrow && secondary}
            {cta && !narrow && ctaButton(cta, false)}
          </div>
        </div>

        <div ref={contentRef} id={contentId} className={CONTENT} aria-hidden={!open}>
          <div className={CARDS}>
            {items.map((item, index) => (
              <div
                key={`${item.label}-${index}`}
                ref={(element) => {
                  cardRefs.current[index] = element;
                }}
                className={CARD}
                data-tinted={item.bgColor ? "" : undefined}
                style={
                  item.bgColor
                    ? { background: item.bgColor, color: item.textColor }
                    : undefined
                }
              >
                <div className={CARD_HEAD}>
                  <span className={LABEL}>{item.label}</span>
                  {item.description && (
                    <p className={DESCRIPTION}>{item.description}</p>
                  )}
                </div>
                <ul className={LINKS}>
                  {(item.links ?? []).map((link, linkIndex) => (
                    <li key={`${link.label}-${linkIndex}`}>
                      {anchor(
                        link,
                        {
                          className: LINK,
                          "aria-label": link.ariaLabel,
                          tabIndex: open ? undefined : -1,
                          onClick: (event: ReactMouseEvent<HTMLElement>) => {
                            onLinkClick?.(link, item, event);
                            setOpen(false);
                          },
                        },
                        <>
                          <span className={ARROW} aria-hidden="true">
                            <ArrowUpRight className={ARROW_OUT} />
                            <ArrowUpRight className={ARROW_IN} />
                          </span>
                          {link.label}
                        </>,
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {(narrow && cta) || (narrow && secondary) ? (
            <div
              ref={(element) => {
                cardRefs.current[items.length] = element;
              }}
              className={END}
            >
              {cta && narrow && ctaButton(cta, true)}
              {secondary && narrow && (
                <div className="card-nav__secondary-narrow">{secondary}</div>
              )}
            </div>
          ) : null}
        </div>
        <span className={RIM} />
      </nav>
    </div>
  );
}
