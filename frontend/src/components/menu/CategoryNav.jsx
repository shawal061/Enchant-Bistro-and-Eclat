import { useEffect, useRef, useState } from "react";

export const sectionId = (name) => `cat-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

// Sticky, horizontally scrolling category chips. The chip for the section
// on screen is highlighted; tapping a chip jumps to that section.
export default function CategoryNav({ categories }) {
  const [active, setActive] = useState(categories[0]);
  const listRef = useRef(null);

  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(sectionId(c))).filter(Boolean);
    if (!sections.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) {
          const top = visible.sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
          setActive(top.target.dataset.category);
        }
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [categories]);

  // Keep the active chip visible inside the scrolling row. Scroll only the
  // row: scrollIntoView would also move the page and cancel a section jump.
  useEffect(() => {
    const list = listRef.current;
    const chip = list?.querySelector('[aria-current="true"]');
    if (!chip) return;
    const left = chip.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + chip.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
    }
  }, [active]);

  const jump = (event, name) => {
    event.preventDefault();
    setActive(name);
    const section = document.getElementById(sectionId(name));
    if (!section) return;
    section.scrollIntoView({ behavior: "smooth", block: "start" }); // scroll-padding-top clears the sticky bars
    history.replaceState(null, "", `#${sectionId(name)}`);
    section.querySelector("h2")?.focus({ preventScroll: true });
  };

  if (categories.length < 2) return null;

  return (
    <nav className="category-nav" aria-label="Menu categories">
      <div className="container">
        <ul className="category-list" ref={listRef}>
          {categories.map((name) => (
            <li key={name}>
              <a
                href={`#${sectionId(name)}`}
                className="category-chip"
                aria-current={name === active ? "true" : undefined}
                onClick={(event) => jump(event, name)}
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
