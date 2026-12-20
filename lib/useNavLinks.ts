import { useRouter } from "next/router";

// Site links shared by the navbar and the footer
export const navLinks = [
  { href: "/", label: "About Me" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
];

// The site links, marked against the current route
export function useNavLinks() {
  // Route pattern, e.g. "/blog/[slug]", so query strings and hashes don't matter
  const { pathname } = useRouter();

  return navLinks.map((link) => {
    const isCurrentPage = pathname === link.href;
    // Blog posts also highlight "Blog"
    const isActive = isCurrentPage || pathname.startsWith(`${link.href}/`);
    const ariaCurrent: "page" | "true" | undefined = isCurrentPage
      ? "page"
      : isActive
        ? "true"
        : undefined;

    return { ...link, isActive, ariaCurrent };
  });
}
